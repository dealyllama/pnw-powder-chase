#!/usr/bin/env bash
# generated-content-danger-will-robinson
# usage: tools/serve.sh [port] [dir]   (defaults: 8765 mirror)
set -euo pipefail
PORT="${1:-8765}"
DIR="${2:-mirror}"
cd "$(dirname "$0")/.."
exec python3 -m http.server "$PORT" --directory "$DIR"