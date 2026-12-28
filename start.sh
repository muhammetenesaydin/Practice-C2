#!/usr/bin/env bash
set -e

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"

# Load local .env if present (so localhost connects to the same Supabase DB as Vercel/Render)
if [ -f "$ROOT_DIR/.env" ]; then
  set -a
  source "$ROOT_DIR/.env"
  set +a
fi

if [ -d "$ROOT_DIR/backend/.venv" ]; then
  source "$ROOT_DIR/backend/.venv/bin/activate"
fi

echo "Starting cadence-worker (ffmpeg + faster-whisper + yt-dlp) on http://127.0.0.1:8001 ..."
cd "$ROOT_DIR/services/worker"
uvicorn main:app --reload --port 8001 &
WORKER_PID=$!

echo "Starting cadence-api (Core API) on http://127.0.0.1:8000 ..."
cd "$ROOT_DIR/services/api"
WORKER_URL=http://127.0.0.1:8001 uvicorn main:app --reload --port 8000 &
API_PID=$!

echo "Starting cadence-web (Vite React) on http://localhost:5173 ..."
cd "$ROOT_DIR/frontend"
npm run dev &
FRONTEND_PID=$!

trap "echo 'Stopping Cadence microservices...'; kill $WORKER_PID $API_PID $FRONTEND_PID 2>/dev/null" EXIT INT TERM
wait
