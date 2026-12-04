#!/usr/bin/env bash
set -euo pipefail

cd "$(dirname "$0")/.."

rm -rf dist
mkdir -p dist

cp index.html dist/
cp -R src dist/
cp -R public/. dist/

find dist -type d -name node_modules \
  -prune -exec rm -rf {} +
