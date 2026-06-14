"""Live-feed comment + comment-vote + feedback tests."""
from datetime import datetime, timezone


def _register(client, email, password="Passw0rd!"):
    client.post("/register", json={"email": email, "name": email.split("@")[0], "password": password})
    return client.post("/login", data={"username": email, "password": password}).json()["access_token"]


def _h(token):
    return {"Authorization": f"Bearer {token}"}


def _event(client, token):
    r = client.post("/events", headers=_h(token),
                    json={"title": "E", "event_date": datetime.now(timezone.utc).isoformat()})
    return r.json()


# ── comments ──────────────────────────────────────────────────────────────
def test_comment_requires_auth(client):
    assert client.post("/events/1/comments", json={"comment_text": "hi"}).status_code == 401


def test_comment_non_guest_403(client):
    host = _register(client, "host@y.com")
    ev = _event(client, host)
    stranger = _register(client, "s@y.com")
    r = client.post(f"/events/{ev['id']}/comments", headers=_h(stranger), json={"comment_text": "hi"})
    assert r.status_code == 403


def test_comment_happy_path_uses_pseudonym(client):
    host = _register(client, "host@y.com")
    ev = _event(client, host)
    guest = _register(client, "guest@y.com")
    client.post("/events/join", headers=_h(guest),
                json={"invite_code": ev["invite_code"], "display_name": "Uncle Chaos"})
    r = client.post(f"/events/{ev['id']}/comments", headers=_h(guest), json={"comment_text": "lol"})
    assert r.status_code == 200, r.text
    assert r.json()["commenter_name"] == "Uncle Chaos"
    assert r.json()["upvotes"] == 0


def test_comment_invalid_photo_format_400(client):
    host = _register(client, "host@y.com")
    ev = _event(client, host)
    r = client.post(f"/events/{ev['id']}/comments", headers=_h(host),
                    json={"comment_text": "x", "photo_url": "not-a-data-url"})
    assert r.status_code == 400


def test_comment_list_and_vote(client):
    host = _register(client, "host@y.com")
    ev = _event(client, host)
    c = client.post(f"/events/{ev['id']}/comments", headers=_h(host), json={"comment_text": "hi"})
    cid = c.json()["id"]

    listing = client.get(f"/events/{ev['id']}/comments", headers=_h(host))
    assert listing.status_code == 200 and len(listing.json()) == 1

    v = client.post(f"/comments/{cid}/vote", headers=_h(host), json={"vote_type": 1})
    assert v.status_code == 200
    bad = client.post(f"/comments/{cid}/vote", headers=_h(host), json={"vote_type": 7})
    assert bad.status_code == 400


def test_comment_delete_author_only(client):
    host = _register(client, "host@y.com")
    ev = _event(client, host)
    guest = _register(client, "guest@y.com")
    client.post("/events/join", headers=_h(guest),
                json={"invite_code": ev["invite_code"], "display_name": "G"})
    c = client.post(f"/events/{ev['id']}/comments", headers=_h(guest), json={"comment_text": "mine"})
    cid = c.json()["id"]
    # non-author cannot delete
    assert client.delete(f"/comments/{cid}", headers=_h(host)).status_code == 403
    # author can
    assert client.delete(f"/comments/{cid}", headers=_h(guest)).status_code == 200


# ── feedback ──────────────────────────────────────────────────────────────
def test_feedback_anonymous_allowed(client):
    r = client.post("/feedback", json={"feedback_type": "bug", "message": "broken"})
    assert r.status_code == 200
    assert r.json()["status"] == "new"


def test_feedback_authenticated_autofills(client):
    token = _register(client, "user@y.com")
    r = client.post("/feedback", headers=_h(token),
                    json={"feedback_type": "feature", "message": "add dark mode"})
    assert r.status_code == 200
    assert r.json()["user_id"] is not None


# ── summary (public) ──────────────────────────────────────────────────────
def test_event_summary_public_no_auth(client):
    host = _register(client, "host@y.com")
    ev = _event(client, host)
    r = client.get(f"/events/{ev['id']}/summary")
    assert r.status_code == 200
    assert "summary" in r.json()


def test_event_summary_404(client):
    assert client.get("/events/99999/summary").status_code == 404
