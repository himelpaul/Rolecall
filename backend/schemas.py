"""
schemas.py — Pydantic models for request validation and response serialisation.

Pydantic v2 is used (FastAPI ≥ 0.100 requires it).
The `model_config = {"from_attributes": True}` setting allows ORM objects to
be passed directly to these schemas without converting to dicts first.
"""

from datetime import datetime
from typing import List
from pydantic import BaseModel, field_validator


# ---------------------------------------------------------------------------
# Role schemas
# ---------------------------------------------------------------------------

class RoleOut(BaseModel):
    """Outbound role representation (id + name only)."""
    id:   int
    name: str

    model_config = {"from_attributes": True}


# ---------------------------------------------------------------------------
# User schemas
# ---------------------------------------------------------------------------

class UserOut(BaseModel):
    """Outbound user representation including the nested role."""
    id:   int
    name: str
    role: RoleOut

    model_config = {"from_attributes": True}


# ---------------------------------------------------------------------------
# Notification schemas
# ---------------------------------------------------------------------------

class NotificationCreate(BaseModel):
    """
    Inbound payload for creating a notification.

    Fields:
      title    — Short headline for the notification.
      message  — Full body text.
      target   — "all" to broadcast; "roles" to target specific roles.
      role_ids — List of role IDs when target == "roles" (empty for 'all').
    """
    title:    str
    message:  str
    target:   str        # "all" | "roles"
    role_ids: List[int] = []

    @field_validator("target")
    @classmethod
    def validate_target(cls, v: str) -> str:
        """Ensure target is one of the accepted values."""
        if v not in {"all", "roles"}:
            raise ValueError("target must be 'all' or 'roles'")
        return v


class NotificationOut(BaseModel):
    """
    Outbound notification representation.
    'recipient_id' is the NotificationRecipient PK — used by the frontend
    to call the mark-read / mark-unread endpoints.
    """
    id:           int
    title:        str
    message:      str
    created_at:   datetime
    target:       str
    recipient_id: int    # NotificationRecipient.id for this (user, notification) pair
    is_read:      bool

    model_config = {"from_attributes": True}
