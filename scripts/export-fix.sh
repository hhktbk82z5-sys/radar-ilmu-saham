#!/usr/bin/env bash
# Make a Next static export hostable under any sub-path on the artifact host:
# relative URLs everywhere, and no top-level "_" path (reserved by the host).
set -euo pipefail
cd "$1"
rm -f index.txt 404.txt
sed -i 's#"/_next/#"./_next/#g' index.html 404.html
sed -i 's#r\.p="/_next/"#r.p="./_next/"#' _next/static/chunks/webpack-*.js
find _next/static/css -name '*.css' -exec sed -i 's#/_next/static/media/#../media/#g' {} +
mv _next assets
grep -rl '_next' --include='*.html' --include='*.css' --include='*.js' . | xargs -r sed -i 's#_next#assets#g'
echo "publicPath: $(grep -o 'r\.p="[^"]*"' assets/static/chunks/webpack-*.js)"
echo "abs refs left in html: $(grep -c '"/assets/' index.html || true)"
