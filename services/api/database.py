import json
import os
import sqlite3
from datetime import datetime, timezone
from pathlib import Path
from typing import Any, Dict, List, Optional

BASE_DIR = Path(__file__).resolve().parent


def _resolve_storage_root() -> Path:
    data_mount = Path("/data")
    if data_mount.exists() and os.access(data_mount, os.W_OK):
        return data_mount
    return BASE_DIR


def _normalize_db_url(raw: str) -> str:
    url = raw.strip()
    if url.startswith("postgres://"):
        url = "postgresql://" + url[len("postgres://") :]
    return url


DATABASE_URL = _normalize_db_url(os.getenv("DATABASE_URL", ""))
USE_POSTGRES = bool(DATABASE_URL)

STORAGE_ROOT = _resolve_storage_root()
DATA_DIR = STORAGE_ROOT / "data"
DB_PATH = DATA_DIR / "cadence.db"

_PH = "%s" if USE_POSTGRES else "?"


def _now_iso() -> str:
    return datetime.now(timezone.utc).isoformat()


def _get_conn():
    if USE_POSTGRES:
        import psycopg
        from psycopg.rows import dict_row

        return psycopg.connect(DATABASE_URL, row_factory=dict_row, autocommit=False)
    DATA_DIR.mkdir(parents=True, exist_ok=True)
    conn = sqlite3.connect(str(DB_PATH), check_same_thread=False)
    conn.row_factory = sqlite3.Row
    return conn


def init_db() -> None:
    with _get_conn() as conn:
        cur = conn.cursor()
        cur.execute(
            """
            CREATE TABLE IF NOT EXISTS projects (
                id TEXT PRIMARY KEY,
                title TEXT NOT NULL,
                source_type TEXT NOT NULL,
                source_url TEXT,
                media_filename TEXT,
                media_url TEXT,
                duration REAL DEFAULT 0.0,
                paragraphs_json TEXT NOT NULL,
                vocab_notes_json TEXT NOT NULL DEFAULT '{}',
                typing_stats_json TEXT NOT NULL DEFAULT '{}',
                created_at TEXT NOT NULL,
                updated_at TEXT NOT NULL
            )
            """
        )
        # Safe migration for existing SQLite databases created before media_url column
        if not USE_POSTGRES:
            try:
                cur.execute("ALTER TABLE projects ADD COLUMN media_url TEXT")
            except sqlite3.OperationalError:
                pass
        cur.execute(
            """
            CREATE TABLE IF NOT EXISTS ielts_state (
                id INTEGER PRIMARY KEY CHECK (id = 1),
                state_json TEXT NOT NULL,
                updated_at TEXT NOT NULL
            )
            """
        )
        conn.commit()


def _row_to_dict(row: Any) -> Dict[str, Any]:
    r = dict(row)
    media_filename = r.get("media_filename")
    stored_media_url = r.get("media_url")
    resolved_media_url = stored_media_url or (f"/media/{media_filename}" if media_filename else None)
    return {
        "id": r["id"],
        "title": r["title"],
        "source_type": r["source_type"],
        "source_url": r.get("source_url"),
        "media_filename": media_filename,
        "media_url": resolved_media_url,
        "duration": r.get("duration") or 0.0,
        "paragraphs": json.loads(r.get("paragraphs_json") or "[]"),
        "vocab_notes": json.loads(r.get("vocab_notes_json") or "{}"),
        "typing_stats": json.loads(r.get("typing_stats_json") or "{}"),
        "created_at": r["created_at"],
        "updated_at": r["updated_at"],
    }


def list_projects() -> List[Dict[str, Any]]:
    with _get_conn() as conn:
        cur = conn.cursor()
        cur.execute("SELECT * FROM projects ORDER BY updated_at DESC")
        rows = cur.fetchall()
    return [_row_to_dict(r) for r in rows]


def list_projects_light() -> List[Dict[str, Any]]:
    """Fast metadata-only list (omits heavy paragraphs_json for instant initial load)."""
    with _get_conn() as conn:
        cur = conn.cursor()
        cur.execute(
            """
            SELECT id, title, source_type, source_url, media_filename, media_url,
                   duration, created_at, updated_at
            FROM projects
            ORDER BY updated_at DESC
            """
        )
        rows = cur.fetchall()
    result: List[Dict[str, Any]] = []
    for row in rows:
        r = dict(row)
        media_filename = r.get("media_filename")
        stored_url = r.get("media_url")
        result.append(
            {
                "id": r["id"],
                "title": r["title"],
                "source_type": r["source_type"],
                "source_url": r.get("source_url"),
                "media_filename": media_filename,
                "media_url": stored_url or (f"/media/{media_filename}" if media_filename else None),
                "duration": r.get("duration") or 0.0,
                "paragraphs": [],
                "vocab_notes": {},
                "typing_stats": {},
                "created_at": r["created_at"],
                "updated_at": r["updated_at"],
            }
        )
    return result


def get_project(project_id: str) -> Optional[Dict[str, Any]]:
    with _get_conn() as conn:
        cur = conn.cursor()
        cur.execute(f"SELECT * FROM projects WHERE id = {_PH}", (project_id,))
        row = cur.fetchone()
    return _row_to_dict(row) if row else None


def create_project(
    project_id: str,
    title: str,
    source_type: str,
    source_url: Optional[str],
    media_filename: Optional[str],
    duration: float,
    paragraphs: List[Dict[str, Any]],
    vocab_notes: Optional[Dict[str, str]] = None,
    typing_stats: Optional[Dict[str, Any]] = None,
    media_url: Optional[str] = None,
) -> Dict[str, Any]:
    now = _now_iso()
    placeholders = ", ".join([_PH] * 12)
    with _get_conn() as conn:
        cur = conn.cursor()
        cur.execute(
            f"""
            INSERT INTO projects (
                id, title, source_type, source_url, media_filename, media_url,
                duration, paragraphs_json, vocab_notes_json, typing_stats_json,
                created_at, updated_at
            ) VALUES ({placeholders})
            """,
            (
                project_id,
                title,
                source_type,
                source_url,
                media_filename,
                media_url,
                duration,
                json.dumps(paragraphs, ensure_ascii=False),
                json.dumps(vocab_notes or {}, ensure_ascii=False),
                json.dumps(typing_stats or {}, ensure_ascii=False),
                now,
                now,
            ),
        )
        conn.commit()
    return get_project(project_id)  # type: ignore[return-value]


def update_project(
    project_id: str,
    title: Optional[str] = None,
    paragraphs: Optional[List[Dict[str, Any]]] = None,
    vocab_notes: Optional[Dict[str, str]] = None,
    typing_stats: Optional[Dict[str, Any]] = None,
) -> Optional[Dict[str, Any]]:
    existing = get_project(project_id)
    if not existing:
        return None

    new_title = title if title is not None else existing["title"]
    new_paragraphs = paragraphs if paragraphs is not None else existing["paragraphs"]
    new_notes = vocab_notes if vocab_notes is not None else existing["vocab_notes"]
    new_stats = typing_stats if typing_stats is not None else existing["typing_stats"]
    now = _now_iso()

    with _get_conn() as conn:
        cur = conn.cursor()
        cur.execute(
            f"""
            UPDATE projects
            SET title = {_PH}, paragraphs_json = {_PH}, vocab_notes_json = {_PH},
                typing_stats_json = {_PH}, updated_at = {_PH}
            WHERE id = {_PH}
            """,
            (
                new_title,
                json.dumps(new_paragraphs, ensure_ascii=False),
                json.dumps(new_notes, ensure_ascii=False),
                json.dumps(new_stats, ensure_ascii=False),
                now,
                project_id,
            ),
        )
        conn.commit()
    return get_project(project_id)


def delete_project(project_id: str) -> Optional[Dict[str, Any]]:
    existing = get_project(project_id)
    if not existing:
        return None
    with _get_conn() as conn:
        cur = conn.cursor()
        cur.execute(f"DELETE FROM projects WHERE id = {_PH}", (project_id,))
        conn.commit()
    return existing


def get_ielts_state() -> Optional[Dict[str, Any]]:
    with _get_conn() as conn:
        cur = conn.cursor()
        cur.execute("SELECT state_json FROM ielts_state WHERE id = 1")
        row = cur.fetchone()
    if not row:
        return None
    r = dict(row)
    return json.loads(r["state_json"])


def save_ielts_state(state: Dict[str, Any]) -> Dict[str, Any]:
    now = _now_iso()
    with _get_conn() as conn:
        cur = conn.cursor()
        cur.execute(
            f"""
            INSERT INTO ielts_state (id, state_json, updated_at)
            VALUES (1, {_PH}, {_PH})
            ON CONFLICT(id) DO UPDATE SET state_json = excluded.state_json, updated_at = excluded.updated_at
            """,
            (json.dumps(state, ensure_ascii=False), now),
        )
        conn.commit()
    return state
