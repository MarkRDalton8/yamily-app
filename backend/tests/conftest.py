import os

# Must be set before importing the app (auth.py requires it at import time).
os.environ.setdefault("JWT_SECRET_KEY", "test-secret-key")
os.environ["APP_ENV"] = "development"

import pytest
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker
from sqlalchemy.pool import StaticPool
from fastapi.testclient import TestClient

from app.database import Base, get_db
from app import models  # noqa: F401  (ensure models register on Base)
from app.main import app

# Disable rate limiting during tests (many auth calls share one client IP).
app.state.limiter.enabled = False


@pytest.fixture()
def db_session():
    """Fresh in-memory SQLite per test (StaticPool keeps one shared connection)."""
    engine = create_engine(
        "sqlite://",
        connect_args={"check_same_thread": False},
        poolclass=StaticPool,
    )
    Base.metadata.create_all(bind=engine)
    TestingSessionLocal = sessionmaker(bind=engine, autoflush=False, autocommit=False)
    db = TestingSessionLocal()
    try:
        yield db
    finally:
        db.close()
        Base.metadata.drop_all(bind=engine)


@pytest.fixture()
def client(db_session):
    def override_get_db():
        yield db_session

    app.dependency_overrides[get_db] = override_get_db
    with TestClient(app) as c:
        yield c
    app.dependency_overrides.clear()


@pytest.fixture()
def registered_user(client):
    """Register a user and return its credentials + login token."""
    creds = {"email": "tester@example.com", "name": "Tester", "password": "Sup3rSecret!"}
    r = client.post("/register", json=creds)
    assert r.status_code == 200, r.text
    login = client.post(
        "/login",
        data={"username": creds["email"], "password": creds["password"]},
    )
    assert login.status_code == 200, login.text
    return {"creds": creds, **login.json()}
