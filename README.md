# Cadence — Practice C2 & IELTS Studio

Interactive video transcription (`faster-whisper` + `yt-dlp` + `ffmpeg`), strict blind typing practice (`_` masking + Web Audio API feedback + Hint mechanics), and **IELTS C2 Studio** (Days 25–40 archive, vocabulary cards with `en-GB` pronunciation, grammar formulas, quiz, speaking timer, and writing workshop).

Supports **English (`en`)**, **German (`de`)**, and **Auto-detect (`auto`)**.

## Microservice Architecture

| Service | Path | Role | Hosting |
| --- | --- | --- | --- |
| `cadence-web` | `frontend/` | React + TypeScript + Tailwind SPA | Vercel (Static) |
| `cadence-api` | `services/api/` | Lightweight FastAPI Core API + SQLite | Render (Docker) |
| `cadence-worker` | `services/worker/` | `ffmpeg` + `yt-dlp` + `faster-whisper` worker | Render (Docker) |

## Local Development

```bash
./start.sh
```

Or with Docker Compose:

```bash
docker compose up --build
```
