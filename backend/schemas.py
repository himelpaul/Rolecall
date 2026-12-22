"""Request and response shapes."""

from datetime import datetime, timezone
from typing import Annotated, Literal

from pydantic import AfterValidator, BaseModel, ConfigDict, StringConstraints, model_validator


def as_utc(value: datetime) -> datetime:
    """Always send an offset, so a browser never reads UTC as its local time."""
    return value.replace(tzinfo=timezone.utc) if value.tzinfo is None else value


UtcTime = Annotated[datetime, AfterValidator(as_utc)]
Title = Annotated[str, StringConstraints(strip_whitespace=True, min_length=1, max_length=120)]
Message = Annotated[str, StringConstraints(strip_whitespace=True, min_length=1, max_length=2000)]


class Out(BaseModel):
    model_config = ConfigDict(from_attributes=True)


class RoleOut(Out):
    id: int
    name: str


class UserOut(Out):
    id: int
    name: str
    role: RoleOut


class UserWithUnread(UserOut):
    unread: int


class NotificationCreate(BaseModel):
    title: Title
    message: Message
    target: Literal["all", "roles"]
    role_ids: list[int] = []

    @model_validator(mode="after")
    def roles_match_target(self):
        if self.target == "roles" and not self.role_ids:
            raise ValueError("Pick at least one role, or send to everyone.")
        if self.target == "all":
            self.role_ids = []
        return self


class NotificationBase(Out):
    id: int
    title: str
    message: str
    target: Literal["all", "roles"]
    roles: list[RoleOut]
    created_at: UtcTime


class InboxItem(NotificationBase):
    """A notification as one recipient sees it."""

    sender: str
    read_at: UtcTime | None


class ReceiptOut(Out):
    user: UserOut
    read_at: UtcTime | None


class SentItem(NotificationBase):
    """A notification as admins see it, with who has read it."""

    recipients: list[ReceiptOut]


class ReadUpdate(BaseModel):
    is_read: bool
