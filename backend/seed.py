"""
seed.py — Idempotent database seeder.

Inserts 5 roles and 6 users if they don't already exist.
Safe to run multiple times — it simply skips if the roles table is non-empty.

Pre-seeded data:
  Roles: Admin, Manager, Editor, Viewer, Support
  Users:
    Alice  → Admin
    Bob    → Manager
    Carol  → Editor
    David  → Viewer
    Eve    → Support
    Frank  → Manager
"""

from database import SessionLocal, engine
import models

# Ensure tables exist before we try to seed them
models.Base.metadata.create_all(bind=engine)


def seed() -> None:
    """
    Insert seed data into the database.
    Skips silently if data is already present (idempotent).
    """
    db = SessionLocal()
    try:
        # Guard: skip if roles are already seeded
        if db.query(models.Role).count() > 0:
            print("[seed] Already seeded - skipping.")
            return

        # ── Insert the 5 roles ───────────────────────────────
        role_names = ["Admin", "Manager", "Editor", "Viewer", "Support"]
        role_map: dict[str, models.Role] = {}

        for name in role_names:
            role = models.Role(name=name)
            db.add(role)
            db.flush()             # populate role.id without committing
            role_map[name] = role

        # ── Insert the 6 pre-defined users ───────────────────
        users_data = [
            ("Himel", "Admin"),    # Default admin — sees the Admin Panel
            ("Mahi",   "Manager"),
            ("Arun", "Editor"),
            ("Borun", "Viewer"),
            ("Dip",   "Support"),
            ("Nayeem", "Manager"),  # Second manager for role-filter demos
        ]

        for name, role_name in users_data:
            user = models.User(name=name, role_id=role_map[role_name].id)
            db.add(user)

        db.commit()
        print("[seed] Success: 5 roles + 6 users created successfully.")

    except Exception as exc:
        db.rollback()
        print(f"[seed] Error during seeding: {exc}")
    finally:
        db.close()


if __name__ == "__main__":
    seed()
