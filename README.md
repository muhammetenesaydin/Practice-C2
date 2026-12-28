---
title: Practice C2 Studio
emoji: 🎧
colorFrom: indigo
colorTo: purple
sdk: docker
app_port: 7860
pinned: false
---

# Cadence — Practice C2 & IELTS Studio

Interactive video transcription (`faster-whisper` + `yt-dlp` + `ffmpeg`), strict blind typing practice (`_` masking + Web Audio API feedback + Hint mechanics), and **IELTS C2 Studio** (Days 25–40 archive, vocabulary cards with `en-GB` pronunciation, grammar formulas, quiz, speaking timer, and writing workshop).

## Environment Variables / Secrets

| Variable | Default | Description |
| --- | --- | --- |
| `WHISPER_MODEL` | `small` | Multilingual Whisper model (`tiny`, `base`, `small`, `medium`). Supports English (`en`), German (`de`), and Auto-detect (`auto`). |
| `HF_TOKEN` | *(empty)* | Hugging Face write token for **free persistent storage** via a private Dataset repo. |
| `HF_DATASET_REPO` | *(empty)* | Target private HF Dataset repo ID (e.g. `username/practice-c2-data`). Automatically stores `cadence.db` (projects, transcripts, vocab notes, IELTS progress) and uploaded/downloaded `media/`. |
| `PORT` | `7860` | Server port (`7860` for Hugging Face Spaces). |
