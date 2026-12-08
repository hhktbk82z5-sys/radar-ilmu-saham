#!/usr/bin/env bash
# Bina versi app statik (PWA) ke ./out — data dari snapshot, tanpa pelayan API.
# Laluan relatif: boleh dihos di akar domain atau sub-laluan (cth. GitHub Pages).
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
TMP="$(mktemp -d)"
trap 'rm -rf "$TMP"' EXIT
cp -r "$ROOT/src" "$ROOT/public" "$ROOT/package.json" "$ROOT/next.config.ts" "$ROOT/tsconfig.json" "$ROOT/postcss.config.mjs" "$TMP/"
ln -s "$ROOT/node_modules" "$TMP/node_modules"
rm -rf "$TMP/src/app/api"
(cd "$TMP" && STATIC_EXPORT=1 NEXT_PUBLIC_STATIC_DEMO=1 npx next build)
rm -rf "$ROOT/out" && cp -r "$TMP/out" "$ROOT/out"
bash "$ROOT/scripts/export-fix.sh" "$ROOT/out"
touch "$ROOT/out/.nojekyll"
echo "Siap: $ROOT/out"
