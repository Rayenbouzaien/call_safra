#!/usr/bin/env bash
set -euo pipefail

cd "$(dirname "$0")/.."

echo "Repository root: $(pwd)"
ls -la

test -f wrangler.jsonc

rm -rf dist
mkdir -p dist

cp index.html dist/
cp -R src dist/
cp -R public/. dist/

find dist -type d -name node_modules \
  -prune -exec rm -rf {} +

test -f dist/index.html
test -f dist/assets/mascots/owl-library.png
test -f dist/assets/transitions/owl-flight.mp4

echo "Production directory verified."
ls -la dist/
