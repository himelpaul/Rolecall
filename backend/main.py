"""
main.py — FastAPI application entry-point.

Responsibilities:
  - Configure CORS for the Vite dev server
  - Auto-create DB tables and seed roles/users on startup
  - Manage WebSocket connections (one per user)
  - Expose REST endpoints for users, roles, and notifications
"""

from typing import Dict, List

from fastapi import FastAPI, Depends, WebSocket, WebSocketDisconnect, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy.orm import Session

import models
import crud
import schemas
from database import engine, get_db
from seed import seed  # idempotent seed function

# ---------------------------------------------------------------------------
# 1. Auto-create all tables on startup (idempotent — safe to run every time)
# ---------------------------------------------------------------------------
models.Base.metadata.create_all(bind=engine)

# ---------------------------------------------------------------------------
# 2. Seed the database with default roles and users (skips if already seeded)
# ---------------------------------------------------------------------------
seed()

# ---------------------------------------------------------------------------
# 3. FastAPI application
# ---------------------------------------------------------------------------
app = FastAPI(
    title="Rolecall Notification API",
    version="1.0.0",
    description="Real-time, role-based notification system with WebSocket push delivery.",
)

# CORS — allow the Vite dev server to talk to this API
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173"],  # Vite default port
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


# ---------------------------------------------------------------------------
# 4. WebSocket connection manager
# ---------------------------------------------------------------------------

class ConnectionManager:
    """
    Maintains one active WebSocket per user_id.
    When a user switches accounts in the UI, the old socket is closed and a
    new one is opened for the new user_id — so each user always has at most
    one live connection.
    """

    def __init__(self):
        # Maps user_id → active WebSocket instance
        self.active: Dict[int, WebSocket] = {}

    async def connect(self, user_id: int, ws: WebSocket) -> None:
        await ws.accept()
        self.active[user_id] = ws

    def disconnect(self, user_id: int) -> None:
        self.active.pop(user_id, None)

    async def send_to_user(self, user_id: int, payload: dict) -> None:
        """Push a JSON payload to a specific user's socket (if connected)."""
        ws = self.active.get(user_id)
        if ws:
            try:
                await ws.send_json(payload)
            except Exception:
                # Socket died without a clean close — remove silently
                self.disconnect(user_id)


manager = ConnectionManager()


# ---------------------------------------------------------------------------
# 5. Helper: serialize a NotificationRecipient row into the API response shape
# ---------------------------------------------------------------------------

def _serialize_recipient(r) -> dict:
    """Convert a NotificationRecipient ORM row to a JSON-serialisable dict."""
    return {
        "id":           r.notification.id,
        "title":        r.notification.title,
        "message":      r.notification.message,
        "created_at":   r.notification.created_at.isoformat(),
        "target":       r.notification.target,
        "recipient_id": r.id,       # NotificationRecipient PK — used for mark-read calls
        "is_read":      r.is_read,
    }


# ---------------------------------------------------------------------------
# 6. REST endpoints
# ---------------------------------------------------------------------------

@app.get("/", tags=["Health"])
def read_root():
    """Root endpoint to check if API is running."""
    return {"message": "Welcome to Rolecall API. Please visit /docs for API documentation.", "status": "running"}

@app.get("/users", response_model=List[schemas.UserOut], tags=["Users"])
def get_users(db: Session = Depends(get_db)):
    """Return all seeded users with their role information."""
    return crud.get_users(db)


@app.get("/roles", response_model=List[schemas.RoleOut], tags=["Roles"])
def get_roles(db: Session = Depends(get_db)):
    """Return all available roles."""
    return crud.get_roles(db)


@app.post("/notifications", response_model=schemas.NotificationOut, tags=["Notifications"])
async def create_notification(
    data: schemas.NotificationCreate,
    db: Session = Depends(get_db),
):
    """
    Create a notification and dispatch it to the appropriate recipients.

    - target='all'   → every user receives it
    - target='roles' → only users whose role_id is in role_ids receive it

    After committing to DB, each connected recipient gets an instant
    WebSocket push so their UI updates without polling.
    """
    notif, recipients = crud.create_notification(db, data)

    # Real-time push to each connected recipient via WebSocket
    for r in recipients:
        payload = {
            "id":           notif.id,
            "title":        notif.title,
            "message":      notif.message,
            "created_at":   notif.created_at.isoformat(),
            "target":       notif.target,
            "recipient_id": r.id,
            "is_read":      False,
        }
        await manager.send_to_user(r.user_id, payload)

    # Return the notification info (using the first recipient's id for the response)
    first = recipients[0] if recipients else None
    return {
        "id":           notif.id,
        "title":        notif.title,
        "message":      notif.message,
        "created_at":   notif.created_at,
        "target":       notif.target,
        "recipient_id": first.id if first else 0,
        "is_read":      False,
    }


@app.get(
    "/notifications/{user_id}",
    response_model=List[schemas.NotificationOut],
    tags=["Notifications"],
)
def get_notifications(user_id: int, db: Session = Depends(get_db)):
    """Return all notifications for a given user, newest first."""
    rows = crud.get_notifications_for_user(db, user_id)
    return [_serialize_recipient(r) for r in rows]


@app.patch(
    "/notifications/read/{recipient_id}",
    response_model=schemas.NotificationOut,
    tags=["Notifications"],
)
def mark_read(recipient_id: int, db: Session = Depends(get_db)):
    """Mark a specific notification as read for a user."""
    r = crud.mark_read(db, recipient_id)
    if not r:
        raise HTTPException(status_code=404, detail="Recipient row not found")
    return _serialize_recipient(r)


@app.patch(
    "/notifications/unread/{recipient_id}",
    response_model=schemas.NotificationOut,
    tags=["Notifications"],
)
def mark_unread(recipient_id: int, db: Session = Depends(get_db)):
    """Mark a specific notification as unread for a user."""
    r = crud.mark_unread(db, recipient_id)
    if not r:
        raise HTTPException(status_code=404, detail="Recipient row not found")
    return _serialize_recipient(r)


# ---------------------------------------------------------------------------
# 7. WebSocket endpoint — one per user
# ---------------------------------------------------------------------------

@app.websocket("/ws/{user_id}")
async def websocket_endpoint(websocket: WebSocket, user_id: int):
    """
    Persistent WebSocket connection for a user.
    The server only pushes messages; the client never needs to send data.
    We still receive (and discard) any incoming frames to keep the connection alive.
    """
    await manager.connect(user_id, websocket)
    try:
        while True:
            # Block until the client sends something (we just discard it).
            # This keeps the coroutine alive so the connection stays open.
            await websocket.receive_text()
    except WebSocketDisconnect:
        manager.disconnect(user_id)
