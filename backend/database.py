"""
database.py — SQLAlchemy engine and session factory.

Reads DATABASE_URL from the environment (via .env) to connect to PostgreSQL.
"""

import os
from dotenv import load_dotenv
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker, declarative_base

# Load environment variables from the .env file in the same directory
load_dotenv()

# Require PostgreSQL connection string
DATABASE_URL: str = os.getenv(
    "DATABASE_URL",
    "postgresql://postgres:postgres@localhost:5432/notifications_db",
)

engine = create_engine(DATABASE_URL)

# Each request gets its own short-lived session
SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)

# Shared declarative base — all ORM models inherit from this
Base = declarative_base()


def get_db():
    """
    FastAPI dependency that yields a database session.
    Guarantees the session is closed after the request, even if an error occurs.
    """
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()
