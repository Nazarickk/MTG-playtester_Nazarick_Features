#!/bin/bash
# Baut das Spiel: docs/index.html (Webseite) und src/out/ (Datei mit Versionsnummer, Testfassung)
set -e
cd "$(dirname "$0")/src"
mkdir -p out
node merge.js
bash kib.sh
python3 build.py
cp out/Commander-Testtisch.html ../docs/index.html
