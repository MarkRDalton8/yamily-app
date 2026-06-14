"""One-time data copy: SQLite -> Postgres (Neon).

Prereqs:
  1. Provision the target Postgres and run migrations FIRST so the schema exists:
       DATABASE_URL=<postgres-url> alembic upgrade head
  2. Then run this copy:
       SOURCE_SQLITE_URL="sqlite:////abs/path/backend/yamily.db" \
       TARGET_DATABASE_URL="postgresql://...neon.tech/yamily?sslmode=require" \
       python scripts/migrate_sqlite_to_postgres.py

It copies every table in dependency order and prints row counts for verification.
Idempotency is NOT guaranteed — run against a freshly-migrated, empty target.
"""
import os
import sys

from sqlalchemy import create_engine, select, insert

sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
from app.database import Base  # noqa: E402
from app import models  # noqa: E402,F401  (register tables)


def main() -> int:
    src_url = os.environ.get("SOURCE_SQLITE_URL")
    dst_url = os.environ.get("TARGET_DATABASE_URL")
    if not src_url or not dst_url:
        print("Set SOURCE_SQLITE_URL and TARGET_DATABASE_URL", file=sys.stderr)
        return 2

    src = create_engine(src_url)
    dst = create_engine(dst_url)

    total = 0
    with src.connect() as sconn:
        for table in Base.metadata.sorted_tables:  # dependency order
            rows = [dict(r._mapping) for r in sconn.execute(select(table))]
            if not rows:
                print(f"{table.name:20s} 0")
                continue
            with dst.begin() as dconn:
                dconn.execute(insert(table), rows)
            total += len(rows)
            print(f"{table.name:20s} {len(rows)}")

    print(f"\nCopied {total} rows across {len(Base.metadata.sorted_tables)} tables.")

    # Verification: compare counts
    print("\nVerifying row counts (source -> target):")
    ok = True
    with src.connect() as sconn, dst.connect() as dconn:
        for table in Base.metadata.sorted_tables:
            s = sconn.execute(select(table)).rowcount if False else len(
                list(sconn.execute(select(table)))
            )
            d = len(list(dconn.execute(select(table))))
            flag = "OK" if s == d else "MISMATCH"
            if s != d:
                ok = False
            print(f"  {table.name:20s} {s} -> {d}  {flag}")
    return 0 if ok else 1


if __name__ == "__main__":
    raise SystemExit(main())
