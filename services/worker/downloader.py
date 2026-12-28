from pathlib import Path
from typing import Callable, Optional, Tuple
from urllib.parse import unquote, urlparse

import httpx
import yt_dlp

DIRECT_MEDIA_EXTS = {".mp4", ".webm", ".mov", ".mkv", ".mp3", ".m4a", ".wav"}


def _infer_direct_ext(url: str, content_type: str = "") -> Optional[str]:
    parsed = urlparse(url)
    suffix = Path(unquote(parsed.path)).suffix.lower()
    if suffix in DIRECT_MEDIA_EXTS:
        return suffix
    ct = content_type.lower().split(";")[0].strip()
    if ct == "video/mp4":
        return ".mp4"
    if ct == "video/webm":
        return ".webm"
    if ct in ("audio/mpeg", "audio/mp3"):
        return ".mp3"
    if ct in ("audio/mp4", "audio/x-m4a", "audio/m4a"):
        return ".m4a"
    if ct in ("audio/wav", "audio/x-wav"):
        return ".wav"
    if ct.startswith("video/"):
        return ".mp4"
    if ct.startswith("audio/"):
        return ".mp3"
    return None


def _download_direct_media(
    url: str,
    output_dir: Path,
    project_id: str,
    ext: str,
    progress_cb: Optional[Callable[[int, str], None]] = None,
) -> Tuple[Path, str, float]:
    output_dir.mkdir(parents=True, exist_ok=True)
    dest = output_dir / f"{project_id}{ext}"
    parsed = urlparse(url)
    stem = Path(unquote(parsed.path)).stem.replace("-", " ").replace("_", " ").strip()
    title = stem or "Web Video"

    if progress_cb:
        progress_cb(12, "Medya dosyası indiriliyor...")

    with httpx.Client(timeout=180.0, follow_redirects=True) as client:
        with client.stream("GET", url) as resp:
            resp.raise_for_status()
            total = int(resp.headers.get("content-length") or 0)
            downloaded = 0
            with dest.open("wb") as out:
                for chunk in resp.iter_bytes(chunk_size=65536):
                    out.write(chunk)
                    downloaded += len(chunk)
                    if progress_cb and total > 0:
                        pct = min(42, int(12 + (downloaded / total) * 30))
                        progress_cb(pct, "Medya dosyası indiriliyor...")

    return dest, title, 0.0


def download_from_url(
    url: str,
    output_dir: Path,
    project_id: str,
    progress_cb: Optional[Callable[[int, str], None]] = None,
) -> Tuple[Path, str, float]:
    """
    Download video/audio from a direct media URL (.mp4/.mp3/...) or any site
    supported by yt-dlp (TED.com, Vimeo, Dailymotion, SoundCloud, podcasts, YouTube).
    """
    direct_ext = _infer_direct_ext(url)
    if not direct_ext:
        try:
            with httpx.Client(timeout=10.0, follow_redirects=True) as client:
                head = client.head(url)
                ct = head.headers.get("content-type", "")
                if ct.startswith("video/") or ct.startswith("audio/"):
                    direct_ext = _infer_direct_ext(url, ct)
        except Exception:
            pass

    if direct_ext:
        return _download_direct_media(url, output_dir, project_id, direct_ext, progress_cb)

    return download_youtube_video(url, output_dir, project_id, progress_cb)


def download_youtube_video(
    url: str,
    output_dir: Path,
    project_id: str,
    progress_cb: Optional[Callable[[int, str], None]] = None,
) -> Tuple[Path, str, float]:
    """
    Download a video (up to 720p mp4) from any yt-dlp supported site.
    Returns (filepath, title, duration_seconds).
    """
    output_dir.mkdir(parents=True, exist_ok=True)
    outtmpl = str(output_dir / f"{project_id}.%(ext)s")

    def hook(d: dict) -> None:
        if not progress_cb:
            return
        if d.get("status") == "downloading":
            total = d.get("total_bytes") or d.get("total_bytes_estimate") or 0
            downloaded = d.get("downloaded_bytes") or 0
            if total > 0:
                pct = min(40, int(10 + (downloaded / total) * 30))
                progress_cb(pct, "Video indiriliyor...")
        elif d.get("status") == "finished":
            progress_cb(42, "Video birleştiriliyor...")

    ydl_opts = {
        "format": "bestvideo[height<=720][ext=mp4]+bestaudio[ext=m4a]/best[ext=mp4]/best",
        "outtmpl": outtmpl,
        "merge_output_format": "mp4",
        "noplaylist": True,
        "quiet": True,
        "no_warnings": True,
        "progress_hooks": [hook],
    }

    with yt_dlp.YoutubeDL(ydl_opts) as ydl:
        info = ydl.extract_info(url, download=True)
        title = info.get("title") or "Web Video"
        duration = float(info.get("duration") or 0.0)

    expected_mp4 = output_dir / f"{project_id}.mp4"
    if expected_mp4.exists():
        return expected_mp4, title, duration

    matches = sorted(output_dir.glob(f"{project_id}.*"))
    if not matches:
        raise FileNotFoundError("İndirilen video dosyası bulunamadı.")
    return matches[0], title, duration
