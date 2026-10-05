"""
migrate_sqlite_to_neon.py - Migrates all SQLite data to Neon PostgreSQL
Correct FK-safe insertion order with boolean type casting.
"""
import sqlite3, os

from dotenv import load_dotenv
load_dotenv(dotenv_path=os.path.join(os.path.dirname(__file__), ".env"))

SQLITE_PATH = os.path.join(os.path.dirname(__file__), "instance", "healthconnect.db")

from app import create_app
from app.extensions import db
from sqlalchemy import text

app = create_app()

BOOL_COLUMNS = {"is_active", "is_read", "is_approved"}

def cast_row(row_dict):
    result = {}
    for k, v in row_dict.items():
        if k in BOOL_COLUMNS and isinstance(v, int):
            result[k] = bool(v)
        else:
            result[k] = v
    return result

def migrate_table(pg, sqlite_conn, table, seq_col="id"):
    rows = sqlite_conn.execute(f"SELECT * FROM {table}").fetchall()
    if not rows:
        print(f"  ⚠  {table}: no rows")
        return 0
    cols = list(rows[0].keys())
    ph = ", ".join([f":{c}" for c in cols])
    col_str = ", ".join(cols)
    inserted = 0
    for row in rows:
        row_dict = cast_row(dict(zip(cols, tuple(row))))
        sql = f"INSERT INTO {table} ({col_str}) VALUES ({ph}) ON CONFLICT ({seq_col}) DO NOTHING"
        pg.execute(text(sql), row_dict)
        inserted += 1
    pg.execute(text(
        f"SELECT setval(pg_get_serial_sequence('{table}', '{seq_col}'), "
        f"COALESCE((SELECT MAX({seq_col}) FROM {table}), 1))"
    ))
    print(f"  ✅ {table}: {inserted} rows migrated")
    return inserted

def run():
    sqlite_conn = sqlite3.connect(SQLITE_PATH)
    sqlite_conn.row_factory = sqlite3.Row
    print(f"\n📂 Source: {SQLITE_PATH}")
    print(f"🌐 Target: Neon PostgreSQL\n")

    with app.app_context():
        with db.engine.begin() as pg:
            # 1. users first (no dependencies)
            migrate_table(pg, sqlite_conn, "users")
            # 2. events (no user FK)
            migrate_table(pg, sqlite_conn, "events")
            # 3. bookings depends on users + events
            migrate_table(pg, sqlite_conn, "bookings")
            # 4. tokens depends on bookings + events
            migrate_table(pg, sqlite_conn, "tokens")
            # 5. health_records depends on users + events + tokens
            migrate_table(pg, sqlite_conn, "health_records")
            # 6. notifications depends on users
            migrate_table(pg, sqlite_conn, "notifications")

    sqlite_conn.close()
    print("\n🎉 All data migrated to Neon PostgreSQL!\n")

if __name__ == "__main__":
    run()
