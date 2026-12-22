"""Database engine and session, configured by DATABASE_URL in backend/.env."""

import os

from dotenv import load_dotenv
from sqlalchemy import create_engine
from sqlalchemy.orm import DeclarativeBase, sessionmaker

load_dotenv()


def driver_url(url: str) -> str:
    """Name the psycopg2 driver explicitly.

    Hosts hand out postgres:// or postgresql:// URLs, and SQLAlchemy's default
    driver for those changed between 2.0 and 2.1.
    """
    for prefix in ("postgres://", "postgresql://"):
        if url.startswith(prefix):
            return "postgresql+psycopg2://" + url[len(prefix):]
    return url


DATABASE_URL = driver_url(
    os.getenv("DATABASE_URL", "postgresql://postgres:postgres@localhost:5432/rolecall")
)

engine = create_engine(DATABASE_URL, pool_pre_ping=True)
SessionLocal = sessionmaker(bind=engine, autoflush=False)


class Base(DeclarativeBase):
    pass


def get_db():
    with SessionLocal() as db:
        yield db
