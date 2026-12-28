import os
import shutil
import threading
import time
import traceback
import uuid
from pathlib import Path
from typing import Dict, List

import httpx
from fastapi import Body, Depends, FastAPI, File, Form, HTTPException, UploadFile
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse
from pydantic import BaseModel

import auth
import database
import media_storage
from models import JobStatus, Project, ProjectUpdate, YouTubeRequest


class LoginRequest(BaseModel):
    username: str
    password: str

BASE_DIR = Path(__file__).resolve().parent
MEDIA_DIR = database.STORAGE_ROOT / "media"
TMP_DIR = database.STORAGE_ROOT / "tmp"

MEDIA_DIR.mkdir(parents=True, exist_ok=True)
TMP_DIR.mkdir(parents=True, exist_ok=True)
database.init_db()
media_storage.ensure_bucket()


def _log(msg: str) -> None:
    print(f"[cadence-api] {msg}", flush=True)


def _normalize_worker_url(raw: str) -> str:
    url = raw.strip().rstrip("/")
    if not url:
        return "http://127.0.0.1:8001"
    if not url.startswith("http://") and not url.startswith("https://"):
        url = f"https://{url}"
    return url


WORKER_URL = _normalize_worker_url(os.getenv("WORKER_URL", "http://127.0.0.1:8001"))
WORKER_SECRET = os.getenv("WORKER_SECRET", "").strip()
WORKER_TIMEOUT = float(os.getenv("WORKER_TIMEOUT", "120"))
POLL_MAX_SECONDS = float(os.getenv("WORKER_POLL_MAX_SECONDS", "900"))

_log(f"Starting cadence-api with WORKER_URL={WORKER_URL}")

app = FastAPI(title="Cadence Core API", version="2.1.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

JOBS: Dict[str, Dict] = {}
JOBS_LOCK = threading.Lock()


def _worker_headers() -> Dict[str, str]:
    if WORKER_SECRET:
        return {"X-Worker-Secret": WORKER_SECRET}
    return {}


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


def _poll_worker_job(
    client: httpx.Client,
    worker_job_id: str,
    api_job_id: str,
) -> Dict:
    deadline = time.monotonic() + POLL_MAX_SECONDS
    while time.monotonic() < deadline:
        resp = client.get(
            f"{WORKER_URL}/worker/jobs/{worker_job_id}",
            headers=_worker_headers(),
            timeout=30.0,
        )
        if resp.status_code != 200:
            raise RuntimeError(
                f"Worker job durumu alınamadı ({resp.status_code}): {resp.text[:300]}"
            )
        st = resp.json()
        status = st.get("status", "transcribing")
        if status == "completed":
            return st.get("result") or {}
        if status == "error":
            raise RuntimeError(st.get("error") or st.get("message") or "Worker hatası.")

        _set_job(
            api_job_id,
            status=status,
            progress=int(st.get("progress") or 30),
            message=st.get("message") or "İşleniyor...",
        )
        time.sleep(2.0)

    raise TimeoutError("Worker işlemi zaman aşımına uğradı.")


def _dispatch_upload_job(
    job_id: str,
    project_id: str,
    title: str,
    video_path: Path,
    language: str,
) -> None:
    try:
        _log(f"job={job_id} uploading {video_path.name} to {WORKER_URL}/worker/transcribe")
        _set_job(
            job_id,
            status="transcribing",
            progress=15,
            message="Video worker servisine gönderiliyor...",
        )
        with httpx.Client(timeout=WORKER_TIMEOUT) as client:
            with video_path.open("rb") as f:
                resp = client.post(
                    f"{WORKER_URL}/worker/transcribe",
                    headers=_worker_headers(),
                    files={"file": (video_path.name, f, "application/octet-stream")},
                    data={"language": language},
                )
            if resp.status_code != 200:
                raise RuntimeError(f"Worker hatası ({resp.status_code}): {resp.text[:300]}")
            worker_job_id = resp.json()["worker_job_id"]
            data = _poll_worker_job(client, worker_job_id, job_id)

        cloud_url = None
        if media_storage.is_cloud_storage_enabled():
            _set_job(
                job_id,
                status="extracting",
                progress=96,
                message="Video kalıcı depolamaya yükleniyor...",
            )
            cloud_url = media_storage.upload_video(video_path, video_path.name)

        database.create_project(
            project_id=project_id,
            title=title,
            source_type="upload",
            source_url=None,
            media_filename=video_path.name,
            media_url=cloud_url,
            duration=float(data.get("duration") or 0.0),
            paragraphs=data.get("paragraphs") or [],
        )
        if cloud_url and video_path.exists():
            try:
                video_path.unlink()
            except OSError:
                pass
        _log(f"job={job_id} completed project={project_id} cloud={bool(cloud_url)}")
        _set_job(
            job_id,
            status="completed",
            progress=100,
            message="Transkripsiyon tamamlandı!",
            project_id=project_id,
        )
    except Exception as exc:
        _log(f"job={job_id} upload ERROR: {exc}")
        traceback.print_exc()
        _set_job(
            job_id,
            status="error",
            progress=0,
            message="İşlem sırasında hata oluştu.",
            error=str(exc),
        )


def _dispatch_youtube_job(
    job_id: str,
    project_id: str,
    url: str,
    language: str,
    custom_title: str | None = None,
) -> None:
    try:
        _log(f"job={job_id} dispatching URL to {WORKER_URL}/worker/url")
        _set_job(
            job_id,
            status="downloading",
            progress=10,
            message="Video bağlantısı worker'a iletiliyor...",
        )
        with httpx.Client(timeout=WORKER_TIMEOUT) as client:
            resp = client.post(
                f"{WORKER_URL}/worker/url",
                headers=_worker_headers(),
                json={"url": url, "language": language, "title": custom_title},
            )
            if resp.status_code != 200:
                raise RuntimeError(f"Worker hatası ({resp.status_code}): {resp.text[:300]}")
            worker_job_id = resp.json()["worker_job_id"]
            data = _poll_worker_job(client, worker_job_id, job_id)

            media_file = data["media_file"]
            media_ext = data.get("media_ext", ".mp4")
            local_path = MEDIA_DIR / f"{project_id}{media_ext}"

            _set_job(
                job_id,
                status="extracting",
                progress=94,
                message="Video API depolamasına aktarılıyor...",
            )
            with client.stream(
                "GET",
                f"{WORKER_URL}/worker/media/{media_file}",
                headers=_worker_headers(),
                timeout=WORKER_TIMEOUT,
            ) as stream_resp:
                stream_resp.raise_for_status()
                with local_path.open("wb") as out:
                    for chunk in stream_resp.iter_bytes():
                        out.write(chunk)

        cloud_url = None
        if media_storage.is_cloud_storage_enabled():
            _set_job(
                job_id,
                status="extracting",
                progress=97,
                message="Video kalıcı depolamaya yükleniyor...",
            )
            cloud_url = media_storage.upload_video(local_path, local_path.name)

        database.create_project(
            project_id=project_id,
            title=data.get("title") or "YouTube Video",
            source_type="youtube",
            source_url=url,
            media_filename=local_path.name,
            media_url=cloud_url,
            duration=float(data.get("duration") or 0.0),
            paragraphs=data.get("paragraphs") or [],
        )
        if cloud_url and local_path.exists():
            try:
                local_path.unlink()
            except OSError:
                pass
        _log(f"job={job_id} YouTube completed project={project_id} cloud={bool(cloud_url)}")
        _set_job(
            job_id,
            status="completed",
            progress=100,
            message="Transkripsiyon tamamlandı!",
            project_id=project_id,
        )
    except Exception as exc:
        _log(f"job={job_id} YouTube ERROR: {exc}")
        traceback.print_exc()
        _set_job(
            job_id,
            status="error",
            progress=0,
            message="YouTube videosu işlenemedi.",
            error=str(exc),
        )


def _dispatch_retranscribe_job(
    job_id: str,
    project_id: str,
    video_path: Path,
    language: str,
) -> None:
    try:
        _log(f"job={job_id} retranscribing project={project_id} via {WORKER_URL}")
        _set_job(
            job_id,
            status="transcribing",
            progress=15,
            message="Video yeniden işlenmek üzere worker'a gönderiliyor...",
        )
        with httpx.Client(timeout=WORKER_TIMEOUT) as client:
            with video_path.open("rb") as f:
                resp = client.post(
                    f"{WORKER_URL}/worker/transcribe",
                    headers=_worker_headers(),
                    files={"file": (video_path.name, f, "application/octet-stream")},
                    data={"language": language},
                )
            if resp.status_code != 200:
                raise RuntimeError(f"Worker hatası ({resp.status_code}): {resp.text[:300]}")
            worker_job_id = resp.json()["worker_job_id"]
            data = _poll_worker_job(client, worker_job_id, job_id)

        database.update_project(
            project_id=project_id,
            paragraphs=data.get("paragraphs") or [],
        )
        _log(f"job={job_id} retranscribe completed project={project_id}")
        _set_job(
            job_id,
            status="completed",
            progress=100,
            message="Transkript yüksek hassasiyetle güncellendi!",
            project_id=project_id,
        )
    except Exception as exc:
        _log(f"job={job_id} retranscribe ERROR: {exc}")
        traceback.print_exc()
        _set_job(
            job_id,
            status="error",
            progress=0,
            message="Yeniden transkripsiyon sırasında hata oluştu.",
            error=str(exc),
        )


@app.get("/api/health")
def health():
    return {
        "status": "ok",
        "service": "cadence-api",
        "worker_url": WORKER_URL,
        "db": "postgres" if database.USE_POSTGRES else "sqlite",
        "cloud_storage": media_storage.is_cloud_storage_enabled(),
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
    _set_job(job_id, status="pending", progress=10, message="Video alındı, worker'a gönderiliyor...")

    t = threading.Thread(
        target=_dispatch_upload_job,
        args=(job_id, project_id, title, dest_path, language),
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
    _set_job(job_id, status="pending", progress=10, message="Video görevi worker'a iletiliyor...")

    t = threading.Thread(
        target=_dispatch_youtube_job,
        args=(job_id, project_id, url, req.language, req.title),
        daemon=True,
    )
    t.start()
    return JOBS[job_id]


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
    video_path = MEDIA_DIR / Path(media_filename).name
    if not video_path.exists():
        stored_url = proj.get("media_url") or ""
        if stored_url.startswith("http://") or stored_url.startswith("https://"):
            downloaded = media_storage.download_to_local(
                stored_url, TMP_DIR / Path(media_filename).name
            )
            if downloaded:
                video_path = downloaded
    if not video_path.exists():
        raise HTTPException(status_code=404, detail="Medya dosyası diskte bulunamadı.")

    job_id = uuid.uuid4().hex[:12]
    _set_job(job_id, status="pending", progress=10, message="Parçalı yeniden transkripsiyon başlatılıyor...")

    t = threading.Thread(
        target=_dispatch_retranscribe_job,
        args=(job_id, project_id, video_path, language),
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
        media_storage.delete_video(media_filename)
        media_path = MEDIA_DIR / media_filename
        if media_path.exists():
            try:
                media_path.unlink()
            except OSError:
                pass
    return {"deleted": True, "id": project_id}


@app.get("/api/jobs/{job_id}", response_model=JobStatus)
def get_job(job_id: str):
    with JOBS_LOCK:
        job = JOBS.get(job_id)
    if not job:
        raise HTTPException(status_code=404, detail="İş bulunamadı.")
    return job
