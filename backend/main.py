"""
Rolecall API.

There is no login. The caller says who they are with an X-User-Id header, and
the server checks that person's role on every request. That is enough for a
demo with a "view as" switcher. It is not authentication.
"""

from contextlib import asynccontextmanager
from pathlib import Path
from typing import Annotated

from fastapi import BackgroundTasks, Depends, FastAPI, Header, HTTPException, WebSocket, WebSocketDisconnect
from fastapi.staticfiles import StaticFiles
from sqlalchemy.orm import Session

import notifications as store
from database import Base, SessionLocal, engine, get_db
from live import hub
from models import Recipient, User
from schemas import (
    InboxItem,
    NotificationBase,
    NotificationCreate,
    ReadUpdate,
    RoleOut,
    SentItem,
    UserOut,
    UserWithUnread,
)
from seed import seed


@asynccontextmanager
async def lifespan(_: FastAPI):
    Base.metadata.create_all(engine)
    with SessionLocal() as db:
        seed(db)
    yield


app = FastAPI(title="Rolecall API", version="2.0.0", lifespan=lifespan)

Db = Annotated[Session, Depends(get_db)]


def current_user(db: Db, x_user_id: Annotated[int, Header()]) -> User:
    user = db.get(User, x_user_id)
    if user is None:
        raise HTTPException(401, "No such person.")
    return user


def admin(user: Annotated[User, Depends(current_user)]) -> User:
    if user.role.name != "Admin":
        raise HTTPException(403, "Only admins can do this.")
    return user


CurrentUser = Annotated[User, Depends(current_user)]
Admin = Annotated[User, Depends(admin)]


def inbox_item(copy: Recipient) -> InboxItem:
    base = NotificationBase.model_validate(copy.notification)
    return InboxItem(
        **base.model_dump(), sender=copy.notification.sender.name, read_at=copy.read_at
    )


@app.get("/api/health")
def health():
    return {"status": "ok"}


@app.get("/api/users")
def list_users(db: Db) -> list[UserWithUnread]:
    return [
        UserWithUnread(**UserOut.model_validate(user).model_dump(), unread=unread)
        for user, unread in store.users_with_unread(db)
    ]


@app.get("/api/roles")
def list_roles(db: Db) -> list[RoleOut]:
    return store.roles(db)


@app.get("/api/notifications")
def my_inbox(db: Db, user: CurrentUser) -> list[InboxItem]:
    return [inbox_item(copy) for copy in store.inbox(db, user.id)]


@app.get("/api/notifications/sent")
def list_sent(db: Db, _: Admin) -> list[SentItem]:
    return store.sent(db)


@app.post("/api/notifications", status_code=201)
def send_notification(
    data: NotificationCreate, db: Db, sender: Admin, background: BackgroundTasks
) -> SentItem:
    """Store it, then push it to everyone it reaches and to every admin's sent list."""
    try:
        notification = store.create(db, sender, data)
    except store.UnknownRole as error:
        raise HTTPException(422, str(error)) from error

    result = SentItem.model_validate(notification)
    for copy in notification.recipients:
        event = {"type": "notification", "data": inbox_item(copy).model_dump(mode="json")}
        background.add_task(hub.send, [copy.user_id], event)
    background.add_task(
        hub.send, store.admin_ids(db), {"type": "sent", "data": result.model_dump(mode="json")}
    )
    return result


@app.patch("/api/notifications/{notification_id}")
def mark(
    notification_id: int, change: ReadUpdate, db: Db, user: CurrentUser, background: BackgroundTasks
) -> InboxItem:
    copy = store.set_read(db, user.id, notification_id, change.is_read)
    if copy is None:
        raise HTTPException(404, "That notification was not sent to you.")
    announce_reads(db, user.id, background)
    return inbox_item(copy)


@app.post("/api/notifications/read-all", status_code=204)
def mark_all(db: Db, user: CurrentUser, background: BackgroundTasks) -> None:
    store.read_all(db, user.id)
    announce_reads(db, user.id, background)


def announce_reads(db: Session, reader_id: int, background: BackgroundTasks) -> None:
    """Tell admins, and the reader's own other tabs, to refresh what they show."""
    background.add_task(hub.send, {reader_id, *store.admin_ids(db)}, {"type": "reads"})


@app.websocket("/ws/{user_id}")
async def live_updates(socket: WebSocket, user_id: int):
    """Server to client only. Whatever the client sends is ignored."""
    await socket.accept()
    with SessionLocal() as db:
        known = db.get(User, user_id) is not None
    if not known:
        await socket.close(code=1008, reason="No such person.")
        return

    hub.add(user_id, socket)
    try:
        while True:
            await socket.receive_text()
    except WebSocketDisconnect:
        pass
    finally:
        hub.remove(user_id, socket)


# After `npm run build`, this one server also serves the interface.
dist = Path(__file__).parent.parent / "frontend" / "dist"
if dist.is_dir():
    app.mount("/", StaticFiles(directory=dist, html=True), name="frontend")
