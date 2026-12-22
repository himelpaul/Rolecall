"""Demo people, roles and a few notices. Does nothing if roles already exist."""

from datetime import timedelta

from sqlalchemy import select
from sqlalchemy.orm import Session

from models import Notification, Recipient, Role, User, now

ROLES = ["Admin", "Manager", "Editor", "Viewer", "Support"]

PEOPLE = [
    ("Himel", "Admin"),
    ("Mahi", "Manager"),
    ("Arun", "Editor"),
    ("Borun", "Viewer"),
    ("Dip", "Support"),
    ("Nayeem", "Manager"),
]

# title, message, roles (None means everyone), age, who has read it
NOTICES = [
    (
        "Office closed on Thursday",
        "The office is closed this Thursday. Support stays on call by phone.",
        None,
        timedelta(days=3),
        ["Himel", "Mahi", "Arun", "Dip"],
    ),
    (
        "New leave form for managers",
        "Please use the new form for January leave requests. The old one stops working on the 31st.",
        ["Manager"],
        timedelta(days=1, hours=4),
        ["Nayeem"],
    ),
    (
        "Site down for an hour tonight",
        "We are moving to a new server at 11 PM. Save your drafts before then, "
        "and tell anyone who calls that it will be back by midnight.",
        ["Editor", "Support"],
        timedelta(hours=2),
        ["Dip"],
    ),
]


def seed(db: Session) -> bool:
    if db.scalar(select(Role.id).limit(1)):
        return False

    roles = {name: Role(name=name) for name in ROLES}
    for role in roles.values():
        db.add(role)
        db.flush()  # one at a time, so ids follow the order above

    people = {}
    for name, role in PEOPLE:
        people[name] = User(name=name, role=roles[role])
        db.add(people[name])
        db.flush()

    for title, message, targets, age, read_by in NOTICES:
        sent_at = now() - age
        db.add(
            Notification(
                title=title,
                message=message,
                target="roles" if targets else "all",
                roles=[roles[name] for name in targets or []],
                sender=people["Himel"],
                created_at=sent_at,
                recipients=[
                    Recipient(
                        user=person,
                        read_at=sent_at + timedelta(minutes=20) if name in read_by else None,
                    )
                    for name, person in people.items()
                    if not targets or person.role.name in targets
                ],
            )
        )
    db.commit()
    return True
