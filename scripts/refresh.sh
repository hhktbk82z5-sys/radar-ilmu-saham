#!/usr/bin/env bash
# Kemas kini harian: tarik data pasaran sebenar, bina semula versi statik.
#   bash scripts/refresh.sh            -> src/data/snapshot/*.json + out/ + out-files.json
# Selepas itu, terbitkan out/ (senarai fail dalam out-files.json).
set -euo pipefail
cd "$(dirname "$0")/.."
ROOT="$PWD"
PORT="${PORT:-3123}"

[ -d node_modules ] || npm ci --no-audit --no-fund

LOG="$(mktemp)"
npx next dev -p "$PORT" >"$LOG" 2>&1 &
DEV=$!
trap 'kill $DEV 2>/dev/null || true; pkill -f "next dev -p $PORT" 2>/dev/null || true' EXIT

for i in $(seq 1 90); do
  curl -fs "http://localhost:$PORT/api/stocks/live" >/dev/null 2>&1 && break
  sleep 2
done

node scripts/snapshot.mjs "http://localhost:$PORT"
kill $DEV 2>/dev/null || true
pkill -f "next dev -p $PORT" 2>/dev/null || true
sleep 2

npm run build:static || { echo "Binaan gagal, cuba semula..."; sleep 20; npm run build:static; }

cd out
find . -type f ! -name '.nojekyll' | sed 's|^\./||' | sort |
  node -e 'const l=require("fs").readFileSync(0,"utf8").trim().split("\n");console.log(JSON.stringify(l.map(f=>({as:f,path:process.argv[1]+"/"+f}))))' "$ROOT/out" \
  >"$ROOT/out-files.json"
echo "SIAP: $(node -e 'console.log(require(process.argv[1]).length)' "$ROOT/out-files.json") fail dalam out-files.json"
