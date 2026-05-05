"""
models.py — SQLAlchemy ORM models.

Entity relationship:
  Role 1──* User 1──* NotificationRecipient *──1 Notification

Each Notification can target "all" users or a subset filtered by role.
The NotificationRecipient join table stores per-user read state so that
marking a notification read for Alice does not affect Bob's read state.
"""

from datetime import datetime
from sqlalchemy import Column, Integer, String, Text, Boolean, DateTime, ForeignKey
from sqlalchemy.orm import relationship
from database import Base


class Role(Base):
    """Represents a user role (Admin, Manager, Editor, Viewer, Support)."""
    __tablename__ = "roles"

    id   = Column(Integer, primary_key=True, index=True)
    name = Column(String(50), unique=True, nullable=False)

    # One role → many users
    users = relationship("User", back_populates="role")


class User(Base):
    """A pre-seeded application user assigned to exactly one role."""
    __tablename__ = "users"

    id      = Column(Integer, primary_key=True, index=True)
    name    = Column(String(100), nullable=False)
    role_id = Column(Integer, ForeignKey("roles.id"), nullable=False)

    role       = relationship("Role", back_populates="users")
    recipients = relationship("NotificationRecipient", back_populates="user")


class Notification(Base):
    """
    A notification message dispatched by an Admin.
    'target' is either 'all' (broadcast) or 'roles' (filtered by role_ids).
    """
    __tablename__ = "notifications"

    id         = Column(Integer, primary_key=True, index=True)
    title      = Column(String(200), nullable=False)
    message    = Column(Text, nullable=False)
    created_at = Column(DateTime, default=datetime.utcnow, nullable=False)
    # "all" → sent to everyone; "roles" → sent to users matching selected roles
    target     = Column(String(20), nullable=False)

    recipients = relationship("NotificationRecipient", back_populates="notification")


class NotificationRecipient(Base):
    """
    Join table between Notification and User.
    Stores per-user delivery + read state for each notification.
    One row = one (notification, user) pair.
    """
    __tablename__ = "notification_recipients"

    id              = Column(Integer, primary_key=True, index=True)
    notification_id = Column(Integer, ForeignKey("notifications.id"), nullable=False)
    user_id         = Column(Integer, ForeignKey("users.id"), nullable=False)
    is_read         = Column(Boolean, default=False, nullable=False)

    notification = relationship("Notification", back_populates="recipients")
    user         = relationship("User", back_populates="recipients")
