#!/bin/bash
# Regeltests ohne Browser. Jede Zeile mit FEHLT ist ein Fehler.
cd "$(dirname "$0")/../src"
[ -f cards.txt ] || gzip -dc cards.gz > cards.txt
rc=0
for t in ../tests/sc*.js; do
  if ! o=$(node "$t" 2>&1); then echo "$o" | tail -15; echo "ABBRUCH $t"; rc=1
  elif echo "$o" | grep FEHLT; then echo "FEHLER $t"; rc=1
  else echo "ok $t"; fi
done
exit $rc
