import math
import os
import re
import subprocess
import wave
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
    """
    Extract 16kHz mono PCM WAV locked strictly to video PTS (0.000s)
    so variable-frame-rate or YouTube streams never drift out of sync.
    """
    wav_path.parent.mkdir(parents=True, exist_ok=True)
    cmd = [
        "ffmpeg",
        "-y",
        "-i",
        str(video_path),
        "-vn",
        "-af",
        "aresample=async=1000:first_pts=0,dynaudnorm=f=150:g=15",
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

    model_name = os.getenv("WHISPER_MODEL", "small")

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


def _norm_token(text: str) -> str:
    return re.sub(r"[^\w]+", "", text.lower(), flags=re.UNICODE)


def _deduplicate_words(words: List[Dict[str, Any]]) -> List[Dict[str, Any]]:
    """Collapse overlap/stutter duplicate tokens and repeated n-gram Whisper loops."""
    if not words:
        return []

    # 1. Remove immediate identical consecutive words within 0.6s
    cleaned: List[Dict[str, Any]] = [words[0]]
    for w in words[1:]:
        prev = cleaned[-1]
        gap = max(0.0, w["start"] - prev["end"])
        nw = _norm_token(w["word"])
        np = _norm_token(prev["word"])
        if nw and nw == np and gap <= 0.6:
            prev["end"] = max(prev["end"], w["end"])
            continue
        cleaned.append(w)

    # 2. Collapse consecutive repeated n-gram phrases (2..6 words)
    changed = True
    while changed:
        changed = False
        out: List[Dict[str, Any]] = []
        i = 0
        n_total = len(cleaned)
        while i < n_total:
            matched_k = 0
            for k in range(6, 1, -1):
                if i + 2 * k <= n_total:
                    a = [_norm_token(x["word"]) for x in cleaned[i : i + k]]
                    b = [_norm_token(x["word"]) for x in cleaned[i + k : i + 2 * k]]
                    if all(a) and a == b:
                        matched_k = k
                        break
            if matched_k:
                out.extend(cleaned[i : i + matched_k])
                i += 2 * matched_k
                changed = True
            else:
                out.append(cleaned[i])
                i += 1
        cleaned = out

    return cleaned


def _slice_wav_chunk(
    src_wav: wave.Wave_read,
    start_frame: int,
    end_frame: int,
    dest_path: Path,
) -> None:
    src_wav.setpos(start_frame)
    frames = src_wav.readframes(max(0, end_frame - start_frame))
    with wave.open(str(dest_path), "wb") as out:
        out.setnchannels(src_wav.getnchannels())
        out.setsampwidth(src_wav.getsampwidth())
        out.setframerate(src_wav.getframerate())
        out.writeframes(frames)


def _transcribe_single_chunk(
    model: Any,
    chunk_wav: Path,
    offset_sec: float,
    keep_from: float,
    keep_until: float,
    language: Optional[str] = None,
) -> tuple[List[Dict[str, Any]], Optional[str]]:
    segments, info = model.transcribe(
        str(chunk_wav),
        language=language,
        word_timestamps=True,
        vad_filter=True,
        vad_parameters={
            "threshold": 0.25,
            "min_speech_duration_ms": 120,
            "min_silence_duration_ms": 900,
            "speech_pad_ms": 400,
        },
        condition_on_previous_text=False,
        no_speech_threshold=0.75,
        log_prob_threshold=-1.2,
        compression_ratio_threshold=2.4,
        beam_size=5,
        temperature=(0.0, 0.2, 0.4),
    )
    detected_lang = getattr(info, "language", language)

    chunk_words: List[Dict[str, Any]] = []
    for seg in segments:
        if getattr(seg, "words", None):
            for w in seg.words:
                cleaned = _clean_word(w.word)
                if not cleaned:
                    continue
                w_start = offset_sec + float(w.start)
                w_end = offset_sec + float(w.end)
                midpoint = (w_start + w_end) / 2.0
                if midpoint < keep_from or midpoint >= keep_until:
                    continue
                chunk_words.append(
                    {
                        "word": cleaned,
                        "start": round(max(0.0, w_start), 3),
                        "end": round(max(w_start, w_end), 3),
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
                w_start = offset_sec + float(seg.start) + i * step
                w_end = offset_sec + float(seg.start) + (i + 1) * step
                midpoint = (w_start + w_end) / 2.0
                if midpoint < keep_from or midpoint >= keep_until:
                    continue
                chunk_words.append(
                    {
                        "word": tok,
                        "start": round(max(0.0, w_start), 3),
                        "end": round(max(w_start, w_end), 3),
                        "probability": 1.0,
                    }
                )
    return chunk_words, detected_lang


def transcribe_to_paragraphs(
    wav_path: Path,
    silence_threshold: float = 1.2,
    chunk_sec: float = 120.0,
    overlap_sec: float = 4.0,
    language: Optional[str] = None,
    progress_cb: Optional[Callable[[int, str], None]] = None,
) -> List[Dict[str, Any]]:
    active_lang = None if not language or language == "auto" else language
    model_label = os.getenv("WHISPER_MODEL", "small")
    if progress_cb:
        progress_cb(52, f"Whisper modeli ({model_label}) yükleniyor...")

    model = get_whisper_model()

    all_words: List[Dict[str, Any]] = []
    temp_chunks: List[Path] = []

    try:
        with wave.open(str(wav_path), "rb") as src_wav:
            sample_rate = src_wav.getframerate()
            total_frames = src_wav.getnframes()
            total_sec = total_frames / float(sample_rate) if sample_rate else 0.0

            if total_sec <= 0.0:
                return []

            if total_sec <= chunk_sec + overlap_sec:
                if progress_cb:
                    progress_cb(65, "Konuşma analiz ediliyor...")
                all_words, _ = _transcribe_single_chunk(
                    model,
                    wav_path,
                    offset_sec=0.0,
                    keep_from=-1.0,
                    keep_until=total_sec + 10.0,
                    language=active_lang,
                )
            else:
                num_chunks = max(1, math.ceil(total_sec / chunk_sec))
                for idx in range(num_chunks):
                    core_start = idx * chunk_sec
                    core_end = min(total_sec, (idx + 1) * chunk_sec)
                    win_start = max(0.0, core_start - (overlap_sec if idx > 0 else 0.0))
                    win_end = min(total_sec, core_end + (overlap_sec if idx < num_chunks - 1 else 0.0))

                    start_frame = int(round(win_start * sample_rate))
                    end_frame = min(total_frames, int(round(win_end * sample_rate)))
                    offset_sec = start_frame / float(sample_rate)

                    keep_from = -1.0 if idx == 0 else core_start
                    keep_until = (total_sec + 10.0) if idx == num_chunks - 1 else core_end

                    chunk_path = wav_path.with_name(f"{wav_path.stem}_chunk_{idx}.wav")
                    temp_chunks.append(chunk_path)
                    _slice_wav_chunk(src_wav, start_frame, end_frame, chunk_path)

                    pct = 55 + int(((idx) / num_chunks) * 37)
                    if progress_cb:
                        progress_cb(pct, f"Bölüm {idx + 1}/{num_chunks} analiz ediliyor...")

                    chunk_words, detected_lang = _transcribe_single_chunk(
                        model,
                        chunk_path,
                        offset_sec=offset_sec,
                        keep_from=keep_from,
                        keep_until=keep_until,
                        language=active_lang,
                    )
                    if active_lang is None and detected_lang:
                        active_lang = detected_lang
                    all_words.extend(chunk_words)
    finally:
        for p in temp_chunks:
            if p.exists():
                try:
                    p.unlink()
                except OSError:
                    pass

    if progress_cb:
        progress_cb(93, "Paragraflar ve zaman damgaları oluşturuluyor...")

    if not all_words:
        return []

    # Sort, enforce monotonic timestamps, and remove stutter/loop repetitions
    all_words.sort(key=lambda w: (w["start"], w["end"]))
    for i in range(1, len(all_words)):
        if all_words[i]["start"] < all_words[i - 1]["end"]:
            mid = round((all_words[i]["start"] + all_words[i - 1]["end"]) / 2.0, 3)
            all_words[i - 1]["end"] = max(all_words[i - 1]["start"], mid)
            all_words[i]["start"] = mid
            if all_words[i]["end"] < all_words[i]["start"]:
                all_words[i]["end"] = all_words[i]["start"]

    all_words = _deduplicate_words(all_words)

    min_sentence_sec = 6.5
    max_sentence_sec = 14.0
    hard_gap_sec = 3.5

    sentences: List[Dict[str, Any]] = []
    cur_words: List[Dict[str, Any]] = []
    gap_after_sentence: List[float] = []

    for i, w in enumerate(all_words):
        cur_words.append(w)
        cur_dur = max(0.0, cur_words[-1]["end"] - cur_words[0]["start"])
        is_last = i == len(all_words) - 1
        next_gap = 0.0
        if not is_last:
            next_gap = max(0.0, all_words[i + 1]["start"] - w["end"])

        natural_break = _ends_sentence(w["word"]) or next_gap > silence_threshold
        should_split = (
            is_last
            or next_gap >= hard_gap_sec
            or len(cur_words) >= 30
            or cur_dur >= max_sentence_sec
            or (natural_break and cur_dur >= min_sentence_sec)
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

    # Merge a tiny trailing sentence into the previous one if the pause is short
    if len(sentences) >= 2:
        last = sentences[-1]
        prev = sentences[-2]
        last_dur = max(0.0, last["end"] - last["start"])
        prev_gap = gap_after_sentence[-2]
        if (last_dur < 3.5 or len(last["words"]) <= 3) and prev_gap < hard_gap_sec:
            merged_words = prev["words"] + last["words"]
            sentences[-2] = {
                "id": prev["id"],
                "start": merged_words[0]["start"],
                "end": merged_words[-1]["end"],
                "text": " ".join(item["word"] for item in merged_words),
                "words": merged_words,
            }
            sentences.pop()
            gap_after_sentence[-2] = gap_after_sentence.pop()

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
