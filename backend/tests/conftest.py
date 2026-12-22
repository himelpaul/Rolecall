"""
Tests run on a throwaway SQLite file by default. To run them on PostgreSQL,
point TEST_DATABASE_URL at an empty database: its tables are dropped each time.
"""

import os
import sys
import tempfile
from pathlib import Path

sys.path.insert(0, str(Path(__file__).parent.parent))
os.environ["DATABASE_URL"] = os.getenv(
    "TEST_DATABASE_URL", f"sqlite:///{tempfile.mkdtemp()}/test.db"
)

import pytest
from fastapi.testclient import TestClient

from database import Base, engine
from main import app


@pytest.fixture
def client():
    Base.metadata.drop_all(engine)
    with TestClient(app) as client:
        yield client


@pytest.fixture
def people(client):
    """Name to id."""
    return {user["name"]: user["id"] for user in client.get("/api/users").json()}


@pytest.fixture
def role_ids(client):
    return {role["name"]: role["id"] for role in client.get("/api/roles").json()}


@pytest.fixture
def as_(people):
    """Headers for acting as someone, by name."""
    return lambda name: {"X-User-Id": str(people[name])}
