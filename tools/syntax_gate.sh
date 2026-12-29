#!/usr/bin/env bash
# generated-content-danger-will-robinson
# node --check every .js file in rebuild/ (and any js inside index.html <script> blocks)
set -euo pipefail
cd "$(dirname "$0")/.."
rc=0
for f in rebuild/*.js; do node --check "$f" || rc=1; done
exit $rc