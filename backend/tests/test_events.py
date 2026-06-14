"""Event lifecycle, reviews, votes, join flow, and AI-review tests."""
from datetime import datetime, timezone

import pytest


DEFAULT_RATINGS = {"Food": 5, "Drama": 4, "Alcohol": 3, "Conversation": 5}


def _register(client, email, password="Passw0rd!", name=None):
    r = client.post("/register", json={"email": email, "name": name or email.split("@")[0], "password": password})
    assert r.status_code == 200, r.text
    login = client.post("/login", data={"username": email, "password": password})
    assert login.status_code == 200, login.text
    return login.json()["access_token"]


def _h(token):
    return {"Authorization": f"Bearer {token}"}


def _create_event(client, token, title="Friendsgiving"):
    r = client.post(
        "/events",
        headers=_h(token),
        json={"title": title, "event_date": datetime.now(timezone.utc).isoformat(), "description": "d"},
    )
    assert r.status_code == 200, r.text
    return r.json()


# ── create / get ──────────────────────────────────────────────────────────
def test_create_event_requires_auth(client):
    r = client.post("/events", json={"title": "X", "event_date": datetime.now(timezone.utc).isoformat()})
    assert r.status_code == 401


def test_create_event_returns_invite_code_and_status(client):
    token = _register(client, "host@y.com")
    ev = _create_event(client, token)
    assert ev["status"] == "upcoming"
    assert len(ev["invite_code"]) == 8


def test_get_event_host_can_view_nonparticipant_403(client):
    host = _register(client, "host@y.com")
    ev = _create_event(client, host)
    assert client.get(f"/events/{ev['id']}", headers=_h(host)).status_code == 200

    stranger = _register(client, "stranger@y.com")
    assert client.get(f"/events/{ev['id']}", headers=_h(stranger)).status_code == 403


def test_get_event_404(client):
    token = _register(client, "host@y.com")
    assert client.get("/events/99999", headers=_h(token)).status_code == 404


# ── lifecycle ─────────────────────────────────────────────────────────────
def test_start_end_lifecycle_host_only(client):
    host = _register(client, "host@y.com")
    ev = _create_event(client, host)
    eid = ev["id"]

    # non-host can't start
    other = _register(client, "other@y.com")
    assert client.post(f"/events/{eid}/start", headers=_h(other)).status_code == 403

    # host starts -> live
    r = client.post(f"/events/{eid}/start", headers=_h(host))
    assert r.status_code == 200 and r.json()["status"] == "live"
    # can't start again
    assert client.post(f"/events/{eid}/start", headers=_h(host)).status_code == 400

    # host ends -> ended
    r = client.post(f"/events/{eid}/end", headers=_h(host))
    assert r.status_code == 200 and r.json()["status"] == "ended"


def test_delete_event_host_only(client):
    host = _register(client, "host@y.com")
    ev = _create_event(client, host)
    stranger = _register(client, "s@y.com")
    assert client.delete(f"/events/{ev['id']}", headers=_h(stranger)).status_code == 403
    assert client.delete(f"/events/{ev['id']}", headers=_h(host)).status_code == 200


# ── join flow ─────────────────────────────────────────────────────────────
def test_join_event_and_duplicate_guard(client):
    host = _register(client, "host@y.com")
    ev = _create_event(client, host)
    guest = _register(client, "guest@y.com")

    r = client.post("/events/join", headers=_h(guest),
                    json={"invite_code": ev["invite_code"], "display_name": "Uncle Chaos"})
    assert r.status_code == 200
    assert r.json()["display_name"] == "Uncle Chaos"

    # duplicate join blocked
    dup = client.post("/events/join", headers=_h(guest),
                      json={"invite_code": ev["invite_code"], "display_name": "Again"})
    assert dup.status_code == 400


def test_join_bad_code_404(client):
    guest = _register(client, "guest@y.com")
    r = client.post("/events/join", headers=_h(guest),
                    json={"invite_code": "NOPE0000", "display_name": "x"})
    assert r.status_code == 404


def test_my_events_lists_hosted(client):
    host = _register(client, "host@y.com")
    _create_event(client, host, title="Mine")
    r = client.get("/users/me/events", headers=_h(host))
    assert r.status_code == 200
    body = r.json()
    titles = [e["title"] for e in body.get("hosted", body) ] if isinstance(body, dict) else []
    # Endpoint shape may be {hosted, joined}; assert our event appears somewhere
    assert "Mine" in str(body)


# ── reviews ───────────────────────────────────────────────────────────────
def _ended_event(client, host_token):
    ev = _create_event(client, host_token)
    client.post(f"/events/{ev['id']}/start", headers=_h(host_token))
    client.post(f"/events/{ev['id']}/end", headers=_h(host_token))
    return ev


def test_review_requires_ended_event(client):
    host = _register(client, "host@y.com")
    ev = _create_event(client, host)  # still upcoming
    r = client.post(f"/events/{ev['id']}/reviews", headers=_h(host),
                    json={"ratings": DEFAULT_RATINGS, "review_text": "t", "memorable_moments": "m"})
    assert r.status_code == 400


def test_review_happy_path_and_duplicate_block(client):
    host = _register(client, "host@y.com")
    ev = _ended_event(client, host)  # host is auto-joined as guest
    payload = {"ratings": DEFAULT_RATINGS, "review_text": "Great", "memorable_moments": "Pie"}
    r = client.post(f"/events/{ev['id']}/reviews", headers=_h(host), json=payload)
    assert r.status_code == 200, r.text

    # duplicate review blocked
    dup = client.post(f"/events/{ev['id']}/reviews", headers=_h(host), json=payload)
    assert dup.status_code == 400


def test_review_non_guest_403(client):
    host = _register(client, "host@y.com")
    ev = _ended_event(client, host)
    stranger = _register(client, "stranger@y.com")
    r = client.post(f"/events/{ev['id']}/reviews", headers=_h(stranger),
                    json={"ratings": DEFAULT_RATINGS, "review_text": "t", "memorable_moments": "m"})
    assert r.status_code == 403


def test_review_rating_out_of_range_422(client):
    host = _register(client, "host@y.com")
    ev = _ended_event(client, host)
    bad = dict(DEFAULT_RATINGS, Food=9)
    r = client.post(f"/events/{ev['id']}/reviews", headers=_h(host),
                    json={"ratings": bad, "review_text": "t", "memorable_moments": "m"})
    assert r.status_code == 422  # caught by schema validator


def test_review_mismatched_categories_400(client):
    host = _register(client, "host@y.com")
    ev = _ended_event(client, host)
    r = client.post(f"/events/{ev['id']}/reviews", headers=_h(host),
                    json={"ratings": {"Food": 5}, "review_text": "t", "memorable_moments": "m"})
    assert r.status_code == 400


def test_review_listing_and_voting(client):
    host = _register(client, "host@y.com")
    ev = _ended_event(client, host)
    client.post(f"/events/{ev['id']}/reviews", headers=_h(host),
                json={"ratings": DEFAULT_RATINGS, "review_text": "t", "memorable_moments": "m"})
    reviews = client.get(f"/events/{ev['id']}/reviews")
    assert reviews.status_code == 200
    rid = reviews.json()[0]["id"]

    # vote
    v = client.post(f"/reviews/{rid}/vote", headers=_h(host), json={"vote_type": 1})
    assert v.status_code == 200
    # bad vote type
    bad = client.post(f"/reviews/{rid}/vote", headers=_h(host), json={"vote_type": 5})
    assert bad.status_code == 400


# ── AI review (mocked LLM) ────────────────────────────────────────────────
def test_ai_review_uses_mocked_generator(client, monkeypatch):
    host = _register(client, "host@y.com")
    ev = _ended_event(client, host)

    import app.main as main
    monkeypatch.setattr(main, "generate_ai_review", lambda prompt: {
        "ratings": DEFAULT_RATINGS, "review": "Karen says hi", "memorable_moment": "the casserole",
    })
    r = client.post(f"/events/{ev['id']}/ai-review", headers=_h(host),
                    json={"persona_type": "karen", "persona_name": "Aunt Karen"})
    assert r.status_code == 200, r.text
    body = r.json()
    assert body["is_ai_generated"] is True
    assert body["ai_persona_name"] == "Aunt Karen"
