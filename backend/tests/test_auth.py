"""Authentication & token-expiration tests.

Covers the reported bug ("users had to re-create accounts / re-login") and the
session-stability fixes: token expiry, secret rotation, sliding-session refresh,
and the CWD-independent DB path.
"""
from datetime import timedelta

import pytest
from jose import jwt

from app import auth


# ── password hashing ──────────────────────────────────────────────────────
def test_hash_and_verify_password_roundtrip():
    hashed = auth.hash_password("hunter2")
    assert hashed != "hunter2"
    assert auth.verify_password("hunter2", hashed) is True
    assert auth.verify_password("wrong", hashed) is False


def test_hash_password_is_salted():
    assert auth.hash_password("same") != auth.hash_password("same")


# ── token creation / expiry ───────────────────────────────────────────────
def test_create_access_token_is_decodable_with_claims():
    tok = auth.create_access_token({"sub": "a@b.com", "user_id": 1})
    payload = jwt.decode(tok, auth.SECRET_KEY, algorithms=[auth.ALGORITHM])
    assert payload["sub"] == "a@b.com"
    assert payload["user_id"] == 1
    assert "exp" in payload and "iat" in payload


def test_expired_token_is_rejected():
    tok = auth.create_access_token({"sub": "a@b.com", "user_id": 1},
                                   expires_delta=timedelta(seconds=-1))
    with pytest.raises(jwt.ExpiredSignatureError):
        jwt.decode(tok, auth.SECRET_KEY, algorithms=[auth.ALGORITHM])


def test_token_signed_with_other_secret_is_rejected():
    """The 'forced re-login on restart' bug: a token signed with a different
    secret must fail to validate (hence the secret must be persisted)."""
    tok = jwt.encode({"sub": "a@b.com", "user_id": 1}, "OTHER", algorithm=auth.ALGORITHM)
    with pytest.raises(jwt.JWTError):
        jwt.decode(tok, auth.SECRET_KEY, algorithms=[auth.ALGORITHM])


def test_invite_code_generation():
    code = auth.generate_invite_code()
    assert len(code) == 8
    assert code.isupper() or any(ch.isdigit() for ch in code)
    assert auth.generate_invite_code() != auth.generate_invite_code()


# ── login / register endpoints ────────────────────────────────────────────
def test_register_then_login_returns_token(client):
    r = client.post("/register", json={"email": "x@y.com", "name": "X", "password": "pw12345!"})
    assert r.status_code == 200, r.text
    login = client.post("/login", data={"username": "x@y.com", "password": "pw12345!"})
    assert login.status_code == 200
    body = login.json()
    assert body["token_type"] == "bearer"
    assert body["access_token"]
    assert body["email"] == "x@y.com"


def test_login_wrong_password_401(client):
    client.post("/register", json={"email": "x@y.com", "name": "X", "password": "Right-pw1"})
    bad = client.post("/login", data={"username": "x@y.com", "password": "Wrong-pw1"})
    assert bad.status_code == 401


def test_duplicate_email_rejected(client):
    client.post("/register", json={"email": "dup@y.com", "name": "A", "password": "Passw0rd!"})
    again = client.post("/register", json={"email": "dup@y.com", "name": "B", "password": "Passw0rd!"})
    assert again.status_code == 400


def test_weak_password_rejected(client):
    r = client.post("/register", json={"email": "weak@y.com", "name": "W", "password": "short"})
    assert r.status_code == 422


# ── protected route + sliding-session refresh ─────────────────────────────
def test_protected_route_requires_valid_token(client):
    assert client.post("/refresh").status_code == 401
    assert client.post("/refresh", headers={"Authorization": "Bearer garbage"}).status_code == 401


def test_refresh_issues_new_token(registered_user, client):
    token = registered_user["access_token"]
    r = client.post("/refresh", headers={"Authorization": f"Bearer {token}"})
    assert r.status_code == 200
    assert r.json()["access_token"]
    assert r.json()["email"] == registered_user["creds"]["email"]


def test_expired_token_denied_on_protected_route(registered_user, client):
    expired = auth.create_access_token(
        {"sub": registered_user["creds"]["email"], "user_id": registered_user["user_id"]},
        expires_delta=timedelta(seconds=-1),
    )
    r = client.post("/refresh", headers={"Authorization": f"Bearer {expired}"})
    assert r.status_code == 401


# ── DB path fix (CWD-independence) ────────────────────────────────────────
def test_dev_sqlite_path_is_absolute():
    from app import database
    assert database.DATABASE_URL.startswith("sqlite:////"), database.DATABASE_URL
