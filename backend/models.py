"""
Tables.

    Role 1--* User 1--* Recipient *--1 Notification *--* Role

A notification is stored once. Each person it reaches gets a Recipient row,
which holds when that person read it.
"""

from datetime import datetime, timezone

from sqlalchemy import Column, DateTime, ForeignKey, String, Table, Text, UniqueConstraint
from sqlalchemy.orm import Mapped, mapped_column, relationship

from database import Base


def now() -> datetime:
    return datetime.now(timezone.utc)


notification_roles = Table(
    "notification_roles",
    Base.metadata,
    Column("notification_id", ForeignKey("notifications.id"), primary_key=True),
    Column("role_id", ForeignKey("roles.id"), primary_key=True),
)


class Role(Base):
    __tablename__ = "roles"

    id: Mapped[int] = mapped_column(primary_key=True)
    name: Mapped[str] = mapped_column(String(50), unique=True)


class User(Base):
    __tablename__ = "users"

    id: Mapped[int] = mapped_column(primary_key=True)
    name: Mapped[str] = mapped_column(String(100))
    role_id: Mapped[int] = mapped_column(ForeignKey("roles.id"), index=True)

    role: Mapped[Role] = relationship()


class Notification(Base):
    __tablename__ = "notifications"

    id: Mapped[int] = mapped_column(primary_key=True)
    title: Mapped[str] = mapped_column(String(120))
    message: Mapped[str] = mapped_column(Text)
    target: Mapped[str] = mapped_column(String(10))  # "all" or "roles"
    sender_id: Mapped[int] = mapped_column(ForeignKey("users.id"))
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=now)

    sender: Mapped[User] = relationship()
    # The roles picked by the sender. Empty when target is "all".
    roles: Mapped[list[Role]] = relationship(secondary=notification_roles, order_by=Role.id)
    recipients: Mapped[list["Recipient"]] = relationship(back_populates="notification")


class Recipient(Base):
    __tablename__ = "notification_recipients"
    __table_args__ = (UniqueConstraint("user_id", "notification_id"),)

    id: Mapped[int] = mapped_column(primary_key=True)
    notification_id: Mapped[int] = mapped_column(ForeignKey("notifications.id"), index=True)
    user_id: Mapped[int] = mapped_column(ForeignKey("users.id"))
    read_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), default=None)

    notification: Mapped[Notification] = relationship(back_populates="recipients")
    user: Mapped[User] = relationship()
