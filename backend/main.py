import shutil
import threading
import uuid
from pathlib import Path
from typing import Dict, List

from fastapi import Body, Depends, FastAPI, File, Form, HTTPException, UploadFile
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel

import auth
import database
from downloader import download_youtube_video
from models import JobStatus, Project, ProjectUpdate, YouTubeRequest
from transcriber import extract_audio, get_media_duration, transcribe_to_paragraphs


class LoginRequest(BaseModel):
    username: str
    password: str

BASE_DIR = Path(__file__).resolve().parent
MEDIA_DIR = database.STORAGE_ROOT / "media"
TMP_DIR = database.STORAGE_ROOT / "tmp"

MEDIA_DIR.mkdir(parents=True, exist_ok=True)
TMP_DIR.mkdir(parents=True, exist_ok=True)
database.init_db()

app = FastAPI(title="Cadence API", version="1.0.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

JOBS: Dict[str, Dict] = {}
JOBS_LOCK = threading.Lock()


def _set_job(job_id: str, **kwargs) -> None:
    with JOBS_LOCK:
        if job_id not in JOBS:
            JOBS[job_id] = {
                "job_id": job_id,
                "status": "pending",
                "progress": 0,
                "message": "",
                "project_id": None,
                "error": None,
            }
        JOBS[job_id].update(kwargs)


def _process_media_job(
    job_id: str,
    project_id: str,
    title: str,
    source_type: str,
    source_url: str | None,
    video_path: Path,
    language: str = "auto",
) -> None:
    wav_path = TMP_DIR / f"{project_id}.wav"
    try:
        _set_job(job_id, status="extracting", progress=50, message="Ses kanalı ayrıştırılıyor...")
        extract_audio(video_path, wav_path)
        duration = get_media_duration(video_path)

        def on_progress(pct: int, msg: str) -> None:
            _set_job(job_id, status="transcribing", progress=pct, message=msg)

        paragraphs = transcribe_to_paragraphs(
            wav_path, silence_threshold=1.2, language=language, progress_cb=on_progress
        )

        database.create_project(
            project_id=project_id,
            title=title,
            source_type=source_type,
            source_url=source_url,
            media_filename=video_path.name,
            duration=duration,
            paragraphs=paragraphs,
        )

        _set_job(
            job_id,
            status="completed",
            progress=100,
            message="Transkripsiyon tamamlandı!",
            project_id=project_id,
        )
    except Exception as exc:
        _set_job(
            job_id,
            status="error",
            progress=0,
            message="İşlem sırasında hata oluştu.",
            error=str(exc),
        )
    finally:
        if wav_path.exists():
            try:
                wav_path.unlink()
            except OSError:
                pass


def _process_youtube_job(job_id: str, project_id: str, url: str, language: str = "auto") -> None:
    try:
        _set_job(job_id, status="downloading", progress=8, message="YouTube bağlantısı hazırlanıyor...")

        def on_dl(pct: int, msg: str) -> None:
            _set_job(job_id, status="downloading", progress=pct, message=msg)

        video_path, title, _duration = download_youtube_video(url, MEDIA_DIR, project_id, progress_cb=on_dl)
        _process_media_job(job_id, project_id, title, "youtube", url, video_path, language=language)
    except Exception as exc:
        _set_job(
            job_id,
            status="error",
            progress=0,
            message="YouTube videosu indirilemedi.",
            error=str(exc),
        )


@app.get("/api/health")
def health():
    return {
        "status": "ok",
        "service": "cadence-api",
    }


@app.post("/api/auth/login")
def admin_login(req: LoginRequest):
    if not os.getenv("ADMIN_PASSWORD"):
        raise HTTPException(
            status_code=503,
            detail="Sunucuda ADMIN_PASSWORD ortam değişkeni tanımlı değil.",
        )
    if not auth.verify_credentials(req.username, req.password):
        raise HTTPException(status_code=401, detail="Kullanıcı adı veya şifre hatalı.")
    token = auth.create_token(req.username.strip())
    return {"token": token, "username": req.username.strip(), "is_admin": True}


@app.get("/api/auth/me")
def admin_me(username: str | None = Depends(auth.get_optional_admin)):
    return {"is_admin": bool(username), "username": username}


@app.get("/media/{filename}")
def serve_media(filename: str):
    safe_name = Path(filename).name
    path = MEDIA_DIR / safe_name
    if not path.is_file():
        raise HTTPException(status_code=404, detail="Medya dosyası bulunamadı.")
    return FileResponse(str(path))


@app.get("/api/ielts")
def get_ielts():
    return {"state": database.get_ielts_state()}


@app.put("/api/ielts")
def put_ielts(payload: Dict = Body(...)):
    saved = database.save_ielts_state(payload)
    return {"state": saved}


@app.get("/api/projects", response_model=List[Project])
def list_projects(light: bool = False):
    if light:
        return database.list_projects_light()
    return database.list_projects()


@app.get("/api/projects/{project_id}", response_model=Project)
def get_project(project_id: str):
    proj = database.get_project(project_id)
    if not proj:
        raise HTTPException(status_code=404, detail="Proje bulunamadı.")
    return proj


@app.post("/api/projects/upload", response_model=JobStatus)
async def upload_video(
    file: UploadFile = File(...),
    language: str = Form("auto"),
    _admin: str = Depends(auth.require_admin),
):
    allowed = {".mp4", ".webm", ".mov", ".mkv", ".m4a", ".mp3", ".wav"}
    suffix = Path(file.filename or "video.mp4").suffix.lower() or ".mp4"
    if suffix not in allowed:
        raise HTTPException(status_code=400, detail=f"Desteklenmeyen dosya formatı: {suffix}")

    project_id = uuid.uuid4().hex[:12]
    job_id = uuid.uuid4().hex[:12]
    dest_path = MEDIA_DIR / f"{project_id}{suffix}"

    with dest_path.open("wb") as buffer:
        shutil.copyfileobj(file.file, buffer)

    title = Path(file.filename or "Yüklenen Video").stem
    _set_job(job_id, status="pending", progress=5, message="Video yüklendi, kuyruğa alınıyor...")

    t = threading.Thread(
        target=_process_media_job,
        args=(job_id, project_id, title, "upload", None, dest_path, language),
        daemon=True,
    )
    t.start()

    return JOBS[job_id]


@app.post("/api/projects/url", response_model=JobStatus)
@app.post("/api/projects/youtube", response_model=JobStatus)
def import_youtube(req: YouTubeRequest, _admin: str = Depends(auth.require_admin)):
    url = req.url.strip()
    if not url:
        raise HTTPException(status_code=400, detail="Geçerli bir video URL'i girin.")

    project_id = uuid.uuid4().hex[:12]
    job_id = uuid.uuid4().hex[:12]
    _set_job(job_id, status="pending", progress=5, message="YouTube görevi başlatılıyor...")

    t = threading.Thread(
        target=_process_youtube_job,
        args=(job_id, project_id, url, req.language),
        daemon=True,
    )
    t.start()

    return JOBS[job_id]


@app.put("/api/projects/{project_id}", response_model=Project)
def update_project(
    project_id: str,
    payload: ProjectUpdate,
    admin_user: str | None = Depends(auth.get_optional_admin),
):
    if (payload.title is not None or payload.paragraphs is not None) and not admin_user:
        raise HTTPException(
            status_code=401,
            detail="Video veya transkript düzenlemek için admin girişi gereklidir.",
        )
    paragraphs = [p.model_dump() for p in payload.paragraphs] if payload.paragraphs is not None else None
    typing_stats = (
        {k: v.model_dump() for k, v in payload.typing_stats.items()}
        if payload.typing_stats is not None
        else None
    )
    updated = database.update_project(
        project_id=project_id,
        title=payload.title,
        paragraphs=paragraphs,
        vocab_notes=payload.vocab_notes,
        typing_stats=typing_stats,
    )
    if not updated:
        raise HTTPException(status_code=404, detail="Proje bulunamadı.")
    return updated


@app.delete("/api/projects/{project_id}")
def delete_project(project_id: str, _admin: str = Depends(auth.require_admin)):
    removed = database.delete_project(project_id)
    if not removed:
        raise HTTPException(status_code=404, detail="Proje bulunamadı.")
    media_filename = removed.get("media_filename")
    if media_filename:
        media_path = MEDIA_DIR / media_filename
        if media_path.exists():
            try:
                media_path.unlink()
            except OSError:
                pass
    return {"deleted": True, "id": project_id}


def _retranscribe_project_job(
    job_id: str,
    project_id: str,
    video_path: Path,
    language: str = "auto",
) -> None:
    wav_path = TMP_DIR / f"{project_id}_re.wav"
    try:
        _set_job(job_id, status="extracting", progress=25, message="Ses kanalı PTS senkronu ile çıkarılıyor...")
        extract_audio(video_path, wav_path)

        def on_progress(pct: int, msg: str) -> None:
            _set_job(job_id, status="transcribing", progress=pct, message=msg)

        paragraphs = transcribe_to_paragraphs(
            wav_path, silence_threshold=1.2, language=language, progress_cb=on_progress
        )
        database.update_project(project_id=project_id, paragraphs=paragraphs)

        _set_job(
            job_id,
            status="completed",
            progress=100,
            message="Transkript yüksek hassasiyetle güncellendi!",
            project_id=project_id,
        )
    except Exception as exc:
        _set_job(
            job_id,
            status="error",
            progress=0,
            message="Yeniden transkripsiyon sırasında hata oluştu.",
            error=str(exc),
        )
    finally:
        if wav_path.exists():
            try:
                wav_path.unlink()
            except OSError:
                pass


@app.post("/api/projects/{project_id}/retranscribe", response_model=JobStatus)
def retranscribe_project(
    project_id: str,
    language: str = "auto",
    _admin: str = Depends(auth.require_admin),
):
    proj = database.get_project(project_id)
    if not proj:
        raise HTTPException(status_code=404, detail="Proje bulunamadı.")
    media_filename = proj.get("media_filename")
    if not media_filename:
        raise HTTPException(status_code=400, detail="Bu projede yeniden işlenecek medya dosyası yok.")
    video_path = MEDIA_DIR / media_filename
    if not video_path.exists():
        raise HTTPException(status_code=404, detail="Medya dosyası diskte bulunamadı.")

    job_id = uuid.uuid4().hex[:12]
    _set_job(job_id, status="pending", progress=10, message="Parçalı yeniden transkripsiyon başlatılıyor...")

    t = threading.Thread(
        target=_retranscribe_project_job,
        args=(job_id, project_id, video_path, language),
        daemon=True,
    )
    t.start()
    return JOBS[job_id]


@app.get("/api/jobs/{job_id}", response_model=JobStatus)
def get_job(job_id: str):
    with JOBS_LOCK:
        job = JOBS.get(job_id)
    if not job:
        raise HTTPException(status_code=404, detail="İş bulunamadı.")
    return job


# Serve built React SPA in production (single-container deployment)
FRONTEND_DIST = BASE_DIR.parent / "frontend" / "dist"
if FRONTEND_DIST.exists():
    assets_dir = FRONTEND_DIST / "assets"
    if assets_dir.exists():
        app.mount("/assets", StaticFiles(directory=str(assets_dir)), name="assets")

    @app.get("/{full_path:path}")
    def serve_spa(full_path: str):
        if full_path.startswith("api/") or full_path.startswith("media/"):
            raise HTTPException(status_code=404, detail="Not found")
        candidate = FRONTEND_DIST / full_path
        if full_path and candidate.is_file():
            return FileResponse(str(candidate))
        return FileResponse(str(FRONTEND_DIST / "index.html"))
