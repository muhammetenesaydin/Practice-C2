import logging
import os
import shutil
import threading
from pathlib import Path
from typing import Optional

logger = logging.getLogger("cadence.hf_sync")

_HF_TOKEN = os.getenv("HF_TOKEN", "").strip()
_HF_DATASET_REPO = os.getenv("HF_DATASET_REPO", "").strip()

_upload_lock = threading.Lock()
_debounce_timer: Optional[threading.Timer] = None


def is_sync_enabled() -> bool:
    return bool(_HF_TOKEN and _HF_DATASET_REPO)


def _get_api():
    from huggingface_hub import HfApi

    return HfApi(token=_HF_TOKEN)


def init_sync(db_path: Path) -> None:
    """
    On startup, ensure the private HF Dataset repo exists and restore cadence.db
    if a backup exists there. Safe no-op when HF_TOKEN / HF_DATASET_REPO are unset.
    """
    if not is_sync_enabled():
        return
    try:
        from huggingface_hub import hf_hub_download

        api = _get_api()
        api.create_repo(
            repo_id=_HF_DATASET_REPO,
            repo_type="dataset",
            private=True,
            exist_ok=True,
        )
        db_path.parent.mkdir(parents=True, exist_ok=True)
        try:
            downloaded = hf_hub_download(
                repo_id=_HF_DATASET_REPO,
                filename="cadence.db",
                repo_type="dataset",
                token=_HF_TOKEN,
            )
            shutil.copy2(downloaded, db_path)
            logger.info("Restored cadence.db from HF Dataset %s", _HF_DATASET_REPO)
        except Exception:
            logger.info("No existing cadence.db in %s yet (first run).", _HF_DATASET_REPO)
    except Exception as exc:
        logger.warning("HF Dataset init_sync skipped due to error: %s", exc)


def _upload_db_now(db_path: Path) -> None:
    if not is_sync_enabled() or not db_path.exists():
        return
    with _upload_lock:
        try:
            api = _get_api()
            api.upload_file(
                path_or_fileobj=str(db_path),
                path_in_repo="cadence.db",
                repo_id=_HF_DATASET_REPO,
                repo_type="dataset",
                commit_message="Sync cadence.db",
            )
        except Exception as exc:
            logger.warning("Failed to upload cadence.db to HF Dataset: %s", exc)


def sync_db_async(db_path: Path, delay_sec: float = 2.0) -> None:
    """Debounced background upload of cadence.db so rapid edits coalesce."""
    global _debounce_timer
    if not is_sync_enabled():
        return
    if _debounce_timer is not None:
        _debounce_timer.cancel()
    _debounce_timer = threading.Timer(delay_sec, _upload_db_now, args=(db_path,))
    _debounce_timer.daemon = True
    _debounce_timer.start()


def _upload_media_now(filepath: Path) -> None:
    if not is_sync_enabled() or not filepath.exists():
        return
    try:
        api = _get_api()
        api.upload_file(
            path_or_fileobj=str(filepath),
            path_in_repo=f"media/{filepath.name}",
            repo_id=_HF_DATASET_REPO,
            repo_type="dataset",
            commit_message=f"Sync media {filepath.name}",
        )
    except Exception as exc:
        logger.warning("Failed to upload media %s to HF Dataset: %s", filepath.name, exc)


def sync_media_async(filepath: Path) -> None:
    if not is_sync_enabled():
        return
    t = threading.Thread(target=_upload_media_now, args=(filepath,), daemon=True)
    t.start()


def ensure_media_local(filename: str, media_dir: Path) -> Optional[Path]:
    """Return local media path if available, otherwise restore on-demand from HF Dataset."""
    safe_name = Path(filename).name
    local_path = media_dir / safe_name
    if local_path.is_file():
        return local_path
    if not is_sync_enabled():
        return None
    try:
        from huggingface_hub import hf_hub_download

        media_dir.mkdir(parents=True, exist_ok=True)
        downloaded = hf_hub_download(
            repo_id=_HF_DATASET_REPO,
            filename=f"media/{safe_name}",
            repo_type="dataset",
            token=_HF_TOKEN,
        )
        shutil.copy2(downloaded, local_path)
        return local_path
    except Exception as exc:
        logger.warning("Could not fetch media/%s from HF Dataset: %s", safe_name, exc)
        return None
