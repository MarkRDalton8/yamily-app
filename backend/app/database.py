import os
from pathlib import Path
from sqlalchemy import create_engine
from sqlalchemy.ext.declarative import declarative_base
from sqlalchemy.orm import sessionmaker

# Anchor relative SQLite paths to the backend directory so the database location
# NEVER depends on the process working directory. Previously the URL was
# "sqlite:///./yamily.db", which resolves against the CWD — so starting the app
# from a different directory (e.g. systemd vs a manual run) opened a *different,
# empty* database and made existing users appear to vanish.
BASE_DIR = Path(__file__).resolve().parent.parent  # .../backend
APP_ENV = os.getenv("APP_ENV", "development")

DATABASE_URL = os.getenv("DATABASE_URL")

if not DATABASE_URL:
    # In production we refuse to silently fall back to a local SQLite file.
    if APP_ENV == "production":
        raise RuntimeError(
            "DATABASE_URL must be set in production. Refusing to fall back to SQLite."
        )
    # Development default: an ABSOLUTE SQLite path (CWD-independent).
    DATABASE_URL = f"sqlite:///{BASE_DIR / 'yamily.db'}"
elif DATABASE_URL.startswith("sqlite:///./") or DATABASE_URL.startswith("sqlite:///../"):
    # Normalize any relative SQLite URL to an absolute one anchored at BASE_DIR.
    rel = DATABASE_URL.replace("sqlite:///", "", 1)
    DATABASE_URL = f"sqlite:///{(BASE_DIR / rel).resolve()}"

is_sqlite = DATABASE_URL.startswith("sqlite")

# SQLite needs check_same_thread; Postgres benefits from pre-ping + pooling.
connect_args = {"check_same_thread": False} if is_sqlite else {}
engine_kwargs = {} if is_sqlite else {
    "pool_pre_ping": True,
    "pool_size": 5,
    "max_overflow": 10,
}
engine = create_engine(DATABASE_URL, connect_args=connect_args, **engine_kwargs)

# Session factory
SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)

# Base class for our models
Base = declarative_base()


# Dependency to get a DB session
def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()
