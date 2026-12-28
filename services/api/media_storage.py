import mimetypes
import os
from pathlib import Path
from typing import Optional

import httpx

SUPABASE_URL = os.getenv("SUPABASE_URL", "").strip().rstrip("/")
SUPABASE_SERVICE_KEY = os.getenv("SUPABASE_SERVICE_KEY", "").strip()
SUPABASE_BUCKET = os.getenv("SUPABASE_BUCKET", "media").strip() or "media"


def _log(msg: str) -> None:
    print(f"[media-storage] {msg}", flush=True)


def is_cloud_storage_enabled() -> bool:
    return bool(SUPABASE_URL and SUPABASE_SERVICE_KEY)


def _headers(extra: Optional[dict] = None) -> dict:
    h = {
        "Authorization": f"Bearer {SUPABASE_SERVICE_KEY}",
        "apikey": SUPABASE_SERVICE_KEY,
    }
    if extra:
        h.update(extra)
    return h


def ensure_bucket() -> None:
    if not is_cloud_storage_enabled():
        return
    try:
        with httpx.Client(timeout=20.0) as client:
            resp = client.post(
                f"{SUPABASE_URL}/storage/v1/bucket",
                headers=_headers({"Content-Type": "application/json"}),
                json={"id": SUPABASE_BUCKET, "name": SUPABASE_BUCKET, "public": True},
            )
            if resp.status_code in (200, 201, 409):
                _log(f"Bucket '{SUPABASE_BUCKET}' ready.")
            else:
                _log(f"Bucket check returned {resp.status_code}: {resp.text[:200]}")
    except Exception as exc:
        _log(f"ensure_bucket warning: {exc}")


def upload_video(local_path: Path, filename: str) -> Optional[str]:
    """Upload a local video file to Supabase Storage and return its public URL."""
    if not is_cloud_storage_enabled() or not local_path.is_file():
        return None
    content_type, _ = mimetypes.guess_type(filename)
    if not content_type:
        content_type = "video/mp4"
    try:
        with local_path.open("rb") as f:
            data = f.read()
        with httpx.Client(timeout=180.0) as client:
            resp = client.post(
                f"{SUPABASE_URL}/storage/v1/object/{SUPABASE_BUCKET}/{filename}",
                headers=_headers(
                    {
                        "Content-Type": content_type,
                        "x-upsert": "true",
                    }
                ),
                content=data,
            )
        if resp.status_code not in (200, 201):
            _log(f"Upload failed ({resp.status_code}): {resp.text[:300]}")
            return None
        public_url = f"{SUPABASE_URL}/storage/v1/object/public/{SUPABASE_BUCKET}/{filename}"
        _log(f"Uploaded {filename} -> {public_url}")
        return public_url
    except Exception as exc:
        _log(f"Upload error for {filename}: {exc}")
        return None


def delete_video(filename: str) -> None:
    if not is_cloud_storage_enabled() or not filename:
        return
    try:
        with httpx.Client(timeout=20.0) as client:
            client.delete(
                f"{SUPABASE_URL}/storage/v1/object/{SUPABASE_BUCKET}/{filename}",
                headers=_headers(),
            )
    except Exception as exc:
        _log(f"Delete warning for {filename}: {exc}")


def download_to_local(media_url: str, dest_path: Path) -> Optional[Path]:
    if not media_url or not (media_url.startswith("http://") or media_url.startswith("https://")):
        return None
    try:
        dest_path.parent.mkdir(parents=True, exist_ok=True)
        with httpx.Client(timeout=180.0) as client:
            with client.stream("GET", media_url) as resp:
                resp.raise_for_status()
                with dest_path.open("wb") as out:
                    for chunk in resp.iter_bytes():
                        out.write(chunk)
        return dest_path
    except Exception as exc:
        _log(f"Download error for {media_url}: {exc}")
        return None
