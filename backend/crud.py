"""
crud.py — Data access layer (Create, Read, Update, Delete).

All database operations are centralised here so that main.py stays thin
and the logic is easy to unit-test independently of FastAPI.
"""

from sqlalchemy.orm import Session
from models import User, Role, Notification, NotificationRecipient
from schemas import NotificationCreate


# ── Read operations ───────────────────────────────────────────────────────

def get_users(db: Session) -> list[User]:
    """Return all users with their roles eagerly loaded by SQLAlchemy."""
    return db.query(User).all()


def get_roles(db: Session) -> list[Role]:
    """Return all roles ordered by id (insertion order)."""
    return db.query(Role).order_by(Role.id).all()


def get_notifications_for_user(db: Session, user_id: int) -> list[NotificationRecipient]:
    """
    Return all NotificationRecipient rows for a user, joined to the Notification
    table and ordered newest-first so the feed shows the latest at the top.
    """
    return (
        db.query(NotificationRecipient)
        .filter(NotificationRecipient.user_id == user_id)
        .join(Notification)
        .order_by(Notification.created_at.desc())
        .all()
    )


# ── Write operations ──────────────────────────────────────────────────────

def create_notification(
    db: Session, data: NotificationCreate
) -> tuple[Notification, list[NotificationRecipient]]:
    """
    Persist a new Notification and create one NotificationRecipient row
    for every user who should receive it.

    Returns:
        (Notification, list[NotificationRecipient]) — both fully refreshed.
    """
    # Insert the notification header
    notif = Notification(
        title=data.title,
        message=data.message,
        target=data.target,
    )
    db.add(notif)
    db.flush()  # get notif.id without committing yet

    # Determine the recipient users
    if data.target == "all":
        # Broadcast: every user in the system receives it
        users = db.query(User).all()
    else:
        # Role-filtered: only users whose role_id is in the requested list
        users = db.query(User).filter(User.role_id.in_(data.role_ids)).all()

    # Create one recipient row per user
    recipients: list[NotificationRecipient] = []
    for user in users:
        r = NotificationRecipient(
            notification_id=notif.id,
            user_id=user.id,
            is_read=False,
        )
        db.add(r)
        recipients.append(r)

    db.commit()
    db.refresh(notif)

    # Refresh each recipient so their auto-generated IDs are populated
    for r in recipients:
        db.refresh(r)

    return notif, recipients


def mark_read(db: Session, recipient_id: int) -> NotificationRecipient | None:
    """Set is_read=True for a given recipient row. Returns None if not found."""
    r = (
        db.query(NotificationRecipient)
        .filter(NotificationRecipient.id == recipient_id)
        .first()
    )
    if r:
        r.is_read = True
        db.commit()
        db.refresh(r)
    return r


def mark_unread(db: Session, recipient_id: int) -> NotificationRecipient | None:
    """Set is_read=False for a given recipient row. Returns None if not found."""
    r = (
        db.query(NotificationRecipient)
        .filter(NotificationRecipient.id == recipient_id)
        .first()
    )
    if r:
        r.is_read = False
        db.commit()
        db.refresh(r)
    return r
