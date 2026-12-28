import os
import re
import subprocess
from pathlib import Path
from typing import Any, Callable, Dict, List, Optional

_whisper_model = None
_whisper_device = None


def get_media_duration(path: Path) -> float:
    cmd = [
        "ffprobe",
        "-v",
        "error",
        "-show_entries",
        "format=duration",
        "-of",
        "default=noprint_wrappers=1:nokey=1",
        str(path),
    ]
    try:
        res = subprocess.run(cmd, capture_output=True, text=True, check=True)
        return float(res.stdout.strip() or 0.0)
    except Exception:
        return 0.0


def extract_audio(video_path: Path, wav_path: Path) -> Path:
    wav_path.parent.mkdir(parents=True, exist_ok=True)
    cmd = [
        "ffmpeg",
        "-y",
        "-i",
        str(video_path),
        "-vn",
        "-acodec",
        "pcm_s16le",
        "-ar",
        "16000",
        "-ac",
        "1",
        str(wav_path),
    ]
    subprocess.run(cmd, capture_output=True, text=True, check=True)
    return wav_path


def get_whisper_model():
    global _whisper_model, _whisper_device
    if _whisper_model is not None:
        return _whisper_model

    from faster_whisper import WhisperModel

    model_name = os.getenv("WHISPER_MODEL", "base.en")

    # Try CUDA float16 first, cleanly fall back to CPU int8
    try:
        _whisper_model = WhisperModel(model_name, device="cuda", compute_type="float16")
        _whisper_device = "cuda"
    except Exception:
        _whisper_model = WhisperModel(model_name, device="cpu", compute_type="int8")
        _whisper_device = "cpu"

    return _whisper_model


def _clean_word(text: str) -> str:
    return re.sub(r"\s+", " ", text).strip()


def _ends_sentence(text: str) -> bool:
    stripped = text.strip()
    return bool(stripped) and stripped[-1] in ".?!"


def transcribe_to_paragraphs(
    wav_path: Path,
    silence_threshold: float = 1.2,
    progress_cb: Optional[Callable[[int, str], None]] = None,
) -> List[Dict[str, Any]]:
    if progress_cb:
        progress_cb(60, "Whisper modeli yükleniyor...")

    model = get_whisper_model()

    if progress_cb:
        progress_cb(70, "İngilizce konuşma analiz ediliyor...")

    segments, _info = model.transcribe(
        str(wav_path),
        language="en",
        word_timestamps=True,
        vad_filter=True,
        beam_size=5,
    )

    all_words: List[Dict[str, Any]] = []
    for seg in segments:
        if getattr(seg, "words", None):
            for w in seg.words:
                cleaned = _clean_word(w.word)
                if not cleaned:
                    continue
                all_words.append(
                    {
                        "word": cleaned,
                        "start": round(float(w.start), 3),
                        "end": round(float(w.end), 3),
                        "probability": round(float(getattr(w, "probability", 1.0)), 3),
                    }
                )
        else:
            cleaned = _clean_word(seg.text)
            if not cleaned:
                continue
            tokens = cleaned.split(" ")
            dur = max(0.1, float(seg.end) - float(seg.start))
            step = dur / max(1, len(tokens))
            for i, tok in enumerate(tokens):
                all_words.append(
                    {
                        "word": tok,
                        "start": round(float(seg.start) + i * step, 3),
                        "end": round(float(seg.start) + (i + 1) * step, 3),
                        "probability": 1.0,
                    }
                )

    if progress_cb:
        progress_cb(90, "Paragraflar ve zaman damgaları oluşturuluyor...")

    if not all_words:
        return []

    sentences: List[Dict[str, Any]] = []
    cur_words: List[Dict[str, Any]] = []
    gap_after_sentence: List[float] = []

    for i, w in enumerate(all_words):
        cur_words.append(w)
        next_gap = 0.0
        if i + 1 < len(all_words):
            next_gap = max(0.0, all_words[i + 1]["start"] - w["end"])

        should_split = (
            _ends_sentence(w["word"])
            or next_gap > silence_threshold
            or len(cur_words) >= 28
            or i == len(all_words) - 1
        )
        if should_split:
            sent_text = " ".join(item["word"] for item in cur_words)
            sent_id = f"s-{len(sentences) + 1}"
            sentences.append(
                {
                    "id": sent_id,
                    "start": cur_words[0]["start"],
                    "end": cur_words[-1]["end"],
                    "text": sent_text,
                    "words": cur_words,
                }
            )
            gap_after_sentence.append(next_gap)
            cur_words = []

    paragraphs: List[Dict[str, Any]] = []
    cur_sents: List[Dict[str, Any]] = []

    for i, sent in enumerate(sentences):
        cur_sents.append(sent)
        gap = gap_after_sentence[i]
        should_break_para = (
            gap > silence_threshold
            or len(cur_sents) >= 4
            or i == len(sentences) - 1
        )
        if should_break_para:
            paragraphs.append(
                {
                    "id": f"p-{len(paragraphs) + 1}",
                    "start": cur_sents[0]["start"],
                    "end": cur_sents[-1]["end"],
                    "sentences": cur_sents,
                }
            )
            cur_sents = []

    return paragraphs
