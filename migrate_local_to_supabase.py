"""
One-shot migration tool: pushes local SQLite projects & video files
into Supabase PostgreSQL + Supabase Storage so localhost and Vercel
share the exact same library.

Usage:
  backend/.venv/bin/python migrate_local_to_supabase.py
"""
import json
import os
import sqlite3
import sys
from pathlib import Path

ROOT_DIR = Path(__file__).resolve().parent
API_DIR = ROOT_DIR / "services" / "api"
sys.path.insert(0, str(API_DIR))


def load_dotenv(path: Path) -> None:
    if not path.is_file():
        return
    for raw in path.read_text(encoding="utf-8").splitlines():
        line = raw.strip()
        if not line or line.startswith("#") or "=" not in line:
            continue
        k, v = line.split("=", 1)
        k = k.strip()
        v = v.strip().strip('"').strip("'")
        if k and k not in os.environ:
            os.environ[k] = v


def main() -> None:
    load_dotenv(ROOT_DIR / ".env")

    db_url = os.getenv("DATABASE_URL", "").strip()
    if not db_url:
        print("ERROR: DATABASE_URL is missing. Create /home/enes/Desktop/çeviri/.env first.")
        sys.exit(1)

    import database
    import media_storage

    if not database.USE_POSTGRES:
        print("ERROR: DATABASE_URL did not activate PostgreSQL mode.")
        sys.exit(1)

    database.init_db()
    media_storage.ensure_bucket()

    sqlite_candidates = [
        ROOT_DIR / "services" / "api" / "data" / "cadence.db",
        ROOT_DIR / "backend" / "data" / "cadence.db",
    ]
    media_dirs = [
        ROOT_DIR / "services" / "api" / "media",
        ROOT_DIR / "backend" / "media",
    ]

    migrated = 0
    skipped = 0
    seen_ids = set()

    for db_file in sqlite_candidates:
        if not db_file.is_file():
            continue
        print(f"Scanning local SQLite: {db_file}")
        conn = sqlite3.connect(str(db_file))
        conn.row_factory = sqlite3.Row
        try:
            rows = conn.execute("SELECT * FROM projects").fetchall()
        except sqlite3.OperationalError:
            rows = []
        conn.close()

        for row in rows:
            r = dict(row)
            pid = r["id"]
            if pid in seen_ids:
                continue
            seen_ids.add(pid)

            if database.get_project(pid):
                print(f"  [SKIP] Already in Supabase: {r['title']} ({pid})")
                skipped += 1
                continue

            media_filename = r.get("media_filename")
            cloud_url = None
            if media_filename and media_storage.is_cloud_storage_enabled():
                local_media = None
                for mdir in media_dirs:
                    cand = mdir / media_filename
                    if cand.is_file():
                        local_media = cand
                        break
                if local_media:
                    print(f"  [UPLOAD] {local_media.name} -> Supabase Storage ...")
                    cloud_url = media_storage.upload_video(local_media, media_filename)
                else:
                    print(f"  [WARN] Media file not found locally: {media_filename}")

            database.create_project(
                project_id=pid,
                title=r["title"],
                source_type=r["source_type"],
                source_url=r.get("source_url"),
                media_filename=media_filename,
                media_url=cloud_url,
                duration=float(r.get("duration") or 0.0),
                paragraphs=json.loads(r.get("paragraphs_json") or "[]"),
                vocab_notes=json.loads(r.get("vocab_notes_json") or "{}"),
                typing_stats=json.loads(r.get("typing_stats_json") or "{}"),
            )
            print(f"  [OK] Migrated: {r['title']} ({pid})")
            migrated += 1

    print(f"\nDone! Migrated: {migrated}, Skipped: {skipped}")


if __name__ == "__main__":
    main()
