import os
import shutil
import threading
import traceback
import uuid
from pathlib import Path
from typing import Dict, Optional

from fastapi import BackgroundTasks, FastAPI, File, Form, Header, HTTPException, UploadFile
from fastapi.responses import FileResponse
from pydantic import BaseModel

from downloader import download_from_url
from transcriber import extract_audio, get_media_duration, transcribe_to_paragraphs

WORKER_TMP = Path("/tmp/cadence_worker")
WORKER_MEDIA = WORKER_TMP / "media"
WORKER_TMP.mkdir(parents=True, exist_ok=True)
WORKER_MEDIA.mkdir(parents=True, exist_ok=True)

WORKER_SECRET = os.getenv("WORKER_SECRET", "").strip()

app = FastAPI(title="Cadence Media & Whisper Worker", version="2.0.0")

WORKER_JOBS: Dict[str, Dict] = {}
WORKER_JOBS_LOCK = threading.Lock()


class YouTubeWorkerRequest(BaseModel):
    url: str
    language: str = "auto"
    title: Optional[str] = None


def _log(msg: str) -> None:
    print(f"[cadence-worker] {msg}", flush=True)


def _check_secret(x_worker_secret: Optional[str]) -> None:
    if WORKER_SECRET and x_worker_secret != WORKER_SECRET:
        raise HTTPException(status_code=403, detail="Unauthorized worker request.")


def _safe_unlink(path: Path) -> None:
    try:
        if path.exists():
            path.unlink()
    except OSError:
        pass


def _set_worker_job(job_id: str, **kwargs) -> None:
    with WORKER_JOBS_LOCK:
        if job_id not in WORKER_JOBS:
            WORKER_JOBS[job_id] = {
                "worker_job_id": job_id,
                "status": "pending",
                "progress": 0,
                "message": "",
                "result": None,
                "error": None,
            }
        WORKER_JOBS[job_id].update(kwargs)


def _run_transcribe_job(
    worker_job_id: str,
    video_path: Path,
    wav_path: Path,
    language: str,
) -> None:
    try:
        _log(f"job={worker_job_id} extracting audio from {video_path.name} (lang={language})")
        _set_worker_job(
            worker_job_id,
            status="extracting",
            progress=25,
            message="Ses kanalı PTS senkronu ile çıkarılıyor...",
        )
        extract_audio(video_path, wav_path)
        duration = get_media_duration(video_path)

        def on_progress(pct: int, msg: str) -> None:
            _set_worker_job(worker_job_id, status="transcribing", progress=pct, message=msg)

        paragraphs = transcribe_to_paragraphs(
            wav_path,
            silence_threshold=1.2,
            language=language,
            progress_cb=on_progress,
        )
        _log(f"job={worker_job_id} completed ({len(paragraphs)} paragraphs, {duration:.1f}s)")
        _set_worker_job(
            worker_job_id,
            status="completed",
            progress=100,
            message="Transkripsiyon tamamlandı!",
            result={"duration": duration, "paragraphs": paragraphs},
        )
    except Exception as exc:
        _log(f"job={worker_job_id} ERROR: {exc}")
        traceback.print_exc()
        _set_worker_job(
            worker_job_id,
            status="error",
            progress=0,
            message="Transkripsiyon sırasında hata oluştu.",
            error=str(exc),
        )
    finally:
        _safe_unlink(video_path)
        _safe_unlink(wav_path)


def _run_url_job(
    worker_job_id: str,
    url: str,
    language: str,
    custom_title: Optional[str] = None,
) -> None:
    token = worker_job_id
    wav_path = WORKER_TMP / f"{token}.wav"
    video_path: Optional[Path] = None
    try:
        _log(f"job={worker_job_id} fetching URL: {url} (lang={language})")
        _set_worker_job(
            worker_job_id,
            status="downloading",
            progress=10,
            message="Video / ses bağlantısından indiriliyor...",
        )

        def on_dl(pct: int, msg: str) -> None:
            _set_worker_job(worker_job_id, status="downloading", progress=pct, message=msg)

        video_path, fetched_title, dl_duration = download_from_url(
            url, WORKER_MEDIA, token, progress_cb=on_dl
        )
        title = (custom_title or "").strip() or fetched_title
        _log(f"job={worker_job_id} fetched '{title}' -> {video_path.name}")

        _set_worker_job(
            worker_job_id,
            status="extracting",
            progress=48,
            message="Ses kanalı PTS senkronu ile çıkarılıyor...",
        )
        extract_audio(video_path, wav_path)
        duration = get_media_duration(video_path) or dl_duration

        def on_progress(pct: int, msg: str) -> None:
            _set_worker_job(worker_job_id, status="transcribing", progress=pct, message=msg)

        paragraphs = transcribe_to_paragraphs(
            wav_path,
            silence_threshold=1.2,
            language=language,
            progress_cb=on_progress,
        )
        _log(f"job={worker_job_id} completed '{title}' ({len(paragraphs)} paragraphs)")
        _set_worker_job(
            worker_job_id,
            status="completed",
            progress=92,
            message="Transkripsiyon tamamlandı, video API'ye aktarılıyor...",
            result={
                "title": title,
                "duration": duration,
                "paragraphs": paragraphs,
                "media_file": video_path.name,
                "media_ext": video_path.suffix.lower() or ".mp4",
            },
        )
    except Exception as exc:
        if video_path:
            _safe_unlink(video_path)
        _log(f"job={worker_job_id} YouTube ERROR: {exc}")
        traceback.print_exc()
        _set_worker_job(
            worker_job_id,
            status="error",
            progress=0,
            message="YouTube videosu indirilemedi veya işlenemedi.",
            error=str(exc),
        )
    finally:
        _safe_unlink(wav_path)


@app.get("/worker/health")
def health():
    return {
        "status": "ok",
        "service": "cadence-worker",
        "model": os.getenv("WHISPER_MODEL", "tiny"),
    }


@app.post("/worker/transcribe")
async def worker_transcribe(
    file: UploadFile = File(...),
    language: str = Form("auto"),
    x_worker_secret: Optional[str] = Header(default=None),
):
    _check_secret(x_worker_secret)

    worker_job_id = uuid.uuid4().hex[:12]
    suffix = Path(file.filename or "video.mp4").suffix.lower() or ".mp4"
    video_path = WORKER_TMP / f"{worker_job_id}{suffix}"
    wav_path = WORKER_TMP / f"{worker_job_id}.wav"

    with video_path.open("wb") as buffer:
        shutil.copyfileobj(file.file, buffer)

    _set_worker_job(
        worker_job_id,
        status="pending",
        progress=15,
        message="Dosya worker'a ulaştı, sıraya alınıyor...",
    )
    t = threading.Thread(
        target=_run_transcribe_job,
        args=(worker_job_id, video_path, wav_path, language),
        daemon=True,
    )
    t.start()
    return {"worker_job_id": worker_job_id, "status": "pending"}


@app.post("/worker/url")
@app.post("/worker/youtube")
def worker_url(
    req: YouTubeWorkerRequest,
    x_worker_secret: Optional[str] = Header(default=None),
):
    _check_secret(x_worker_secret)

    worker_job_id = uuid.uuid4().hex[:12]
    _set_worker_job(
        worker_job_id,
        status="pending",
        progress=8,
        message="Video görevi worker'da başlatılıyor...",
    )
    t = threading.Thread(
        target=_run_url_job,
        args=(worker_job_id, req.url.strip(), req.language, req.title),
        daemon=True,
    )
    t.start()
    return {"worker_job_id": worker_job_id, "status": "pending"}


@app.get("/worker/jobs/{worker_job_id}")
def get_worker_job(
    worker_job_id: str,
    x_worker_secret: Optional[str] = Header(default=None),
):
    _check_secret(x_worker_secret)
    with WORKER_JOBS_LOCK:
        job = WORKER_JOBS.get(worker_job_id)
    if not job:
        raise HTTPException(status_code=404, detail="Worker job not found.")
    return job


@app.get("/worker/media/{filename}")
def worker_media(
    filename: str,
    background_tasks: BackgroundTasks,
    x_worker_secret: Optional[str] = Header(default=None),
):
    _check_secret(x_worker_secret)
    safe_name = Path(filename).name
    target = WORKER_MEDIA / safe_name
    if not target.is_file():
        raise HTTPException(status_code=404, detail="Worker media file not found.")
    background_tasks.add_task(_safe_unlink, target)
    return FileResponse(str(target))
