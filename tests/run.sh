#!/bin/bash
# Rule tests without a browser. Every line with FAIL is an error.
cd "$(dirname "$0")/../src"
[ -f cards.txt ] || gzip -dc cards.gz > cards.txt
rc=0
for t in ../tests/sc*.js; do
  if ! o=$(node "$t" 2>&1); then echo "$o" | tail -15; echo "ABORTED $t"; rc=1
  elif echo "$o" | grep FAIL; then echo "FAILED $t"; rc=1
  else echo "ok $t"; fi
done
exit $rc
