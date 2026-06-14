"""Security hardening tests (Part C): admin gating, AI-job auth, constraints."""
import os

import pytest
from sqlalchemy.exc import IntegrityError

from app import models, auth


def _make_user(db, email, is_admin=False):
    u = models.User(
        email=email, name=email.split("@")[0],
        hashed_password=auth.hash_password("Passw0rd!"),
        user_type="attendee", is_admin=is_admin,
    )
    db.add(u)
    db.commit()
    db.refresh(u)
    return u


def _token(user):
    return auth.create_access_token({"sub": user.email, "user_id": user.id})


# ── /test endpoint removed ────────────────────────────────────────────────
def test_test_endpoint_removed(client):
    assert client.get("/test").status_code == 404


# ── admin gating ──────────────────────────────────────────────────────────
def test_admin_endpoints_reject_non_admin(client, db_session):
    user = _make_user(db_session, "normal@y.com", is_admin=False)
    h = {"Authorization": f"Bearer {_token(user)}"}
    assert client.get("/admin/feedback", headers=h).status_code == 403
    assert client.get("/admin/events", headers=h).status_code == 403


def test_admin_endpoints_allow_admin(client, db_session):
    admin = _make_user(db_session, "admin@y.com", is_admin=True)
    h = {"Authorization": f"Bearer {_token(admin)}"}
    assert client.get("/admin/feedback", headers=h).status_code == 200
    assert client.get("/admin/events", headers=h).status_code == 200


def test_admin_endpoints_require_auth(client):
    assert client.get("/admin/feedback").status_code == 401
    assert client.get("/admin/events").status_code == 401


# ── AI job cron secret ────────────────────────────────────────────────────
def test_ai_job_rejects_without_secret(client):
    assert client.post("/admin/process-ai-guests").status_code == 401


def test_ai_job_rejects_wrong_secret(client, monkeypatch):
    monkeypatch.setenv("CRON_SECRET", "right-secret")
    r = client.post("/admin/process-ai-guests", headers={"X-Cron-Secret": "wrong"})
    assert r.status_code == 401


def test_ai_job_accepts_correct_secret(client, monkeypatch):
    monkeypatch.setenv("CRON_SECRET", "right-secret")
    r = client.post("/admin/process-ai-guests", headers={"X-Cron-Secret": "right-secret"})
    assert r.status_code == 200


# ── unique constraints ────────────────────────────────────────────────────
def test_event_guest_unique_constraint(db_session):
    host = _make_user(db_session, "host@y.com")
    ev = models.Event(title="E", event_date=__import__("datetime").datetime.now(),
                       host_id=host.id, invite_code="ABC12345")
    db_session.add(ev); db_session.commit(); db_session.refresh(ev)
    db_session.add(models.EventGuest(event_id=ev.id, user_id=host.id, display_name="A"))
    db_session.commit()
    db_session.add(models.EventGuest(event_id=ev.id, user_id=host.id, display_name="B"))
    with pytest.raises(IntegrityError):
        db_session.commit()


def test_review_vote_unique_constraint(db_session):
    u = _make_user(db_session, "voter@y.com")
    host = _make_user(db_session, "h2@y.com")
    ev = models.Event(title="E", event_date=__import__("datetime").datetime.now(),
                      host_id=host.id, invite_code="XYZ98765")
    db_session.add(ev); db_session.commit(); db_session.refresh(ev)
    rv = models.Review(event_id=ev.id, user_id=u.id, ratings={"Food": 5}, review_text="x")
    db_session.add(rv); db_session.commit(); db_session.refresh(rv)
    db_session.add(models.ReviewVote(review_id=rv.id, user_id=u.id, vote_type=1))
    db_session.commit()
    db_session.add(models.ReviewVote(review_id=rv.id, user_id=u.id, vote_type=-1))
    with pytest.raises(IntegrityError):
        db_session.commit()
