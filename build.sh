#!/bin/bash
# Builds the game: docs/index.html (website) and src/out/ (file with version number, test build)
set -e
cd "$(dirname "$0")/src"
mkdir -p out
node merge.js
bash sync-ai.sh
python3 build.py
cp out/Commander-Playtester.html ../docs/index.html
