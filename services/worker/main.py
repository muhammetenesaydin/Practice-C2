import os
import shutil
import uuid
from pathlib import Path
from typing import Optional

from fastapi import BackgroundTasks, FastAPI, File, Form, Header, HTTPException, UploadFile
from fastapi.responses import FileResponse
from pydantic import BaseModel

from downloader import download_youtube_video
from transcriber import extract_audio, get_media_duration, transcribe_to_paragraphs

WORKER_TMP = Path("/tmp/cadence_worker")
WORKER_MEDIA = WORKER_TMP / "media"
WORKER_TMP.mkdir(parents=True, exist_ok=True)
WORKER_MEDIA.mkdir(parents=True, exist_ok=True)

WORKER_SECRET = os.getenv("WORKER_SECRET", "").strip()

app = FastAPI(title="Cadence Media & Whisper Worker", version="1.0.0")


class YouTubeWorkerRequest(BaseModel):
    url: str
    language: str = "auto"


def _check_secret(x_worker_secret: Optional[str]) -> None:
    if WORKER_SECRET and x_worker_secret != WORKER_SECRET:
        raise HTTPException(status_code=403, detail="Unauthorized worker request.")


def _safe_unlink(path: Path) -> None:
    try:
        if path.exists():
            path.unlink()
    except OSError:
        pass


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

    token = uuid.uuid4().hex[:12]
    suffix = Path(file.filename or "video.mp4").suffix.lower() or ".mp4"
    video_path = WORKER_TMP / f"{token}{suffix}"
    wav_path = WORKER_TMP / f"{token}.wav"

    try:
        with video_path.open("wb") as buffer:
            shutil.copyfileobj(file.file, buffer)

        extract_audio(video_path, wav_path)
        duration = get_media_duration(video_path)
        paragraphs = transcribe_to_paragraphs(
            wav_path,
            silence_threshold=1.2,
            language=language,
        )
        return {"duration": duration, "paragraphs": paragraphs}
    except Exception as exc:
        raise HTTPException(status_code=500, detail=str(exc))
    finally:
        _safe_unlink(video_path)
        _safe_unlink(wav_path)


@app.post("/worker/youtube")
def worker_youtube(
    req: YouTubeWorkerRequest,
    x_worker_secret: Optional[str] = Header(default=None),
):
    _check_secret(x_worker_secret)

    token = uuid.uuid4().hex[:12]
    wav_path = WORKER_TMP / f"{token}.wav"
    video_path: Optional[Path] = None

    try:
        video_path, title, dl_duration = download_youtube_video(
            req.url.strip(), WORKER_MEDIA, token
        )
        extract_audio(video_path, wav_path)
        duration = get_media_duration(video_path) or dl_duration
        paragraphs = transcribe_to_paragraphs(
            wav_path,
            silence_threshold=1.2,
            language=req.language,
        )
        return {
            "title": title,
            "duration": duration,
            "paragraphs": paragraphs,
            "media_file": video_path.name,
            "media_ext": video_path.suffix.lower() or ".mp4",
        }
    except Exception as exc:
        if video_path:
            _safe_unlink(video_path)
        raise HTTPException(status_code=500, detail=str(exc))
    finally:
        _safe_unlink(wav_path)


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
    # Delete temporary file after streaming to cadence-api
    background_tasks.add_task(_safe_unlink, target)
    return FileResponse(str(target))
