#!/bin/bash
# Supervisor Anivexa: menjalankan server + auto-restart saat wedges.
# Server scraper ini kadang macet (event loop blocked) — watchdog cek tiap 30s.
# Dipakai di Mac/Docker Desktop. VPS Linux: bisa pakai compose service anivexa.

DIR="$(cd "$(dirname "$0")/.." && pwd)/services/anivexa"
cd "$DIR" || exit 1

[ -d node_modules ] || npm install --omit=dev

start_server() {
  lsof -ti :4000 | xargs kill -9 2>/dev/null
  sleep 1
  nohup node server.js > /tmp/anivexa.log 2>&1 &
  sleep 3
}

start_server

while true; do
  sleep 30
  # root endpoint harus respons instan; kalau hang = event loop wedged
  if ! curl -s --max-time 10 -o /dev/null http://localhost:4000/; then
    echo "[$(date '+%H:%M:%S')] wedge detected — restarting anivexa" >> /tmp/anivexa-watchdog.log
    start_server
  fi
done
