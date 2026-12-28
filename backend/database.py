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


STORAGE_ROOT = _resolve_storage_root()
DATA_DIR = STORAGE_ROOT / "data"
DB_PATH = DATA_DIR / "cadence.db"


def _now_iso() -> str:
    return datetime.now(timezone.utc).isoformat()


def _get_conn() -> sqlite3.Connection:
    DATA_DIR.mkdir(parents=True, exist_ok=True)
    conn = sqlite3.connect(str(DB_PATH), check_same_thread=False)
    conn.row_factory = sqlite3.Row
    return conn


def init_db() -> None:
    with _get_conn() as conn:
        conn.execute(
            """
            CREATE TABLE IF NOT EXISTS projects (
                id TEXT PRIMARY KEY,
                title TEXT NOT NULL,
                source_type TEXT NOT NULL,
                source_url TEXT,
                media_filename TEXT,
                duration REAL DEFAULT 0.0,
                paragraphs_json TEXT NOT NULL,
                vocab_notes_json TEXT NOT NULL DEFAULT '{}',
                typing_stats_json TEXT NOT NULL DEFAULT '{}',
                created_at TEXT NOT NULL,
                updated_at TEXT NOT NULL
            )
            """
        )
        conn.execute(
            """
            CREATE TABLE IF NOT EXISTS ielts_state (
                id INTEGER PRIMARY KEY CHECK (id = 1),
                state_json TEXT NOT NULL,
                updated_at TEXT NOT NULL
            )
            """
        )
        conn.commit()


def _row_to_dict(row: sqlite3.Row) -> Dict[str, Any]:
    media_filename = row["media_filename"]
    return {
        "id": row["id"],
        "title": row["title"],
        "source_type": row["source_type"],
        "source_url": row["source_url"],
        "media_filename": media_filename,
        "media_url": f"/media/{media_filename}" if media_filename else None,
        "duration": row["duration"] or 0.0,
        "paragraphs": json.loads(row["paragraphs_json"] or "[]"),
        "vocab_notes": json.loads(row["vocab_notes_json"] or "{}"),
        "typing_stats": json.loads(row["typing_stats_json"] or "{}"),
        "created_at": row["created_at"],
        "updated_at": row["updated_at"],
    }


def list_projects() -> List[Dict[str, Any]]:
    with _get_conn() as conn:
        rows = conn.execute(
            "SELECT * FROM projects ORDER BY updated_at DESC"
        ).fetchall()
    return [_row_to_dict(r) for r in rows]


def list_projects_light() -> List[Dict[str, Any]]:
    with _get_conn() as conn:
        rows = conn.execute(
            """
            SELECT id, title, source_type, source_url, media_filename,
                   duration, created_at, updated_at
            FROM projects
            ORDER BY updated_at DESC
            """
        ).fetchall()
    result: List[Dict[str, Any]] = []
    for r in rows:
        media_filename = r["media_filename"]
        result.append(
            {
                "id": r["id"],
                "title": r["title"],
                "source_type": r["source_type"],
                "source_url": r["source_url"],
                "media_filename": media_filename,
                "media_url": f"/media/{media_filename}" if media_filename else None,
                "duration": r["duration"] or 0.0,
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
        row = conn.execute(
            "SELECT * FROM projects WHERE id = ?", (project_id,)
        ).fetchone()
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
) -> Dict[str, Any]:
    now = _now_iso()
    with _get_conn() as conn:
        conn.execute(
            """
            INSERT INTO projects (
                id, title, source_type, source_url, media_filename,
                duration, paragraphs_json, vocab_notes_json, typing_stats_json,
                created_at, updated_at
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
            """,
            (
                project_id,
                title,
                source_type,
                source_url,
                media_filename,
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
        conn.execute(
            """
            UPDATE projects
            SET title = ?, paragraphs_json = ?, vocab_notes_json = ?,
                typing_stats_json = ?, updated_at = ?
            WHERE id = ?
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
        conn.execute("DELETE FROM projects WHERE id = ?", (project_id,))
        conn.commit()
    return existing


def get_ielts_state() -> Optional[Dict[str, Any]]:
    with _get_conn() as conn:
        row = conn.execute(
            "SELECT state_json FROM ielts_state WHERE id = 1"
        ).fetchone()
    if not row:
        return None
    return json.loads(row["state_json"])


def save_ielts_state(state: Dict[str, Any]) -> Dict[str, Any]:
    now = _now_iso()
    with _get_conn() as conn:
        conn.execute(
            """
            INSERT INTO ielts_state (id, state_json, updated_at)
            VALUES (1, ?, ?)
            ON CONFLICT(id) DO UPDATE SET state_json = excluded.state_json, updated_at = excluded.updated_at
            """,
            (json.dumps(state, ensure_ascii=False), now),
        )
        conn.commit()
    return state
