"""Database queries. Nothing here knows about HTTP or WebSockets."""

from sqlalchemy import func, select, update
from sqlalchemy.orm import Session, joinedload, selectinload

from models import Notification, Recipient, Role, User, now
from schemas import NotificationCreate


class UnknownRole(ValueError):
    pass


def users_with_unread(db: Session) -> list[tuple[User, int]]:
    unread = (
        select(Recipient.user_id, func.count().label("total"))
        .where(Recipient.read_at.is_(None))
        .group_by(Recipient.user_id)
        .subquery()
    )
    rows = db.execute(
        select(User, func.coalesce(unread.c.total, 0))
        .outerjoin(unread, unread.c.user_id == User.id)
        .options(joinedload(User.role))
        .order_by(User.role_id, User.id)
    )
    return [(user, total) for user, total in rows]


def roles(db: Session) -> list[Role]:
    return list(db.scalars(select(Role).order_by(Role.id)))


def admin_ids(db: Session) -> list[int]:
    return list(db.scalars(select(User.id).join(User.role).where(Role.name == "Admin")))


def inbox(db: Session, user_id: int) -> list[Recipient]:
    """Everything sent to one person, newest first."""
    return list(
        db.scalars(
            select(Recipient)
            .join(Recipient.notification)
            .where(Recipient.user_id == user_id)
            .options(
                joinedload(Recipient.notification).joinedload(Notification.sender),
                joinedload(Recipient.notification).selectinload(Notification.roles),
            )
            .order_by(Notification.created_at.desc(), Notification.id.desc())
        )
    )


def sent(db: Session, notification_id: int | None = None) -> list[Notification]:
    """Sent notifications with their read receipts, newest first."""
    query = (
        select(Notification)
        .options(
            selectinload(Notification.roles),
            selectinload(Notification.recipients)
            .joinedload(Recipient.user)
            .joinedload(User.role),
        )
        .order_by(Notification.created_at.desc(), Notification.id.desc())
    )
    if notification_id is not None:
        query = query.where(Notification.id == notification_id)
    found = list(db.scalars(query))
    for notification in found:
        notification.recipients.sort(key=lambda r: (r.user.role_id, r.user_id))
    return found


def create(db: Session, sender: User, data: NotificationCreate) -> Notification:
    """Store a notification and one recipient row for each person it reaches."""
    picked = list(db.scalars(select(Role).where(Role.id.in_(data.role_ids)).order_by(Role.id)))
    if len(picked) != len(set(data.role_ids)):
        raise UnknownRole("One of those roles does not exist.")

    audience = select(User.id)
    if data.target == "roles":
        audience = audience.where(User.role_id.in_(data.role_ids))

    notification = Notification(
        title=data.title,
        message=data.message,
        target=data.target,
        sender_id=sender.id,
        roles=picked,
        recipients=[Recipient(user_id=user_id) for user_id in db.scalars(audience)],
    )
    db.add(notification)
    db.commit()
    return sent(db, notification.id)[0]


def set_read(db: Session, user_id: int, notification_id: int, is_read: bool) -> Recipient | None:
    """Change one person's own copy. None if it was never sent to them."""
    copy = db.scalar(
        select(Recipient).where(
            Recipient.user_id == user_id, Recipient.notification_id == notification_id
        )
    )
    if copy is None:
        return None
    if is_read != (copy.read_at is not None):
        copy.read_at = now() if is_read else None
        db.commit()
    return copy


def read_all(db: Session, user_id: int) -> None:
    db.execute(
        update(Recipient)
        .where(Recipient.user_id == user_id, Recipient.read_at.is_(None))
        .values(read_at=now())
    )
    db.commit()
