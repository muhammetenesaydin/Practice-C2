from pathlib import Path
from typing import Callable, Optional, Tuple
from urllib.parse import unquote, urlparse

import yt_dlp

DIRECT_MEDIA_EXTS = {".mp4", ".webm", ".mov", ".mkv", ".mp3", ".m4a", ".wav"}


def download_from_url(
    url: str,
    output_dir: Path,
    project_id: str,
    progress_cb: Optional[Callable[[int, str], None]] = None,
) -> Tuple[Path, str, float]:
    """Download video/audio from direct media URL or any yt-dlp supported site."""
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
        parsed = urlparse(url)
        fallback_title = Path(unquote(parsed.path)).stem.replace("-", " ").replace("_", " ").strip()
        title = info.get("title") or fallback_title or "Web Video"
        duration = float(info.get("duration") or 0.0)

    expected_mp4 = output_dir / f"{project_id}.mp4"
    if expected_mp4.exists():
        return expected_mp4, title, duration

    matches = sorted(output_dir.glob(f"{project_id}.*"))
    if not matches:
        raise FileNotFoundError("İndirilen video dosyası bulunamadı.")
    return matches[0], title, duration
