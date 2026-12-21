#!/usr/bin/env bash
# Rebuilds the app bookshelf (www/rak/) from the babymo.id picture books.
# Needs a babymo-web checkout next to this repo (../babymo-web) with node_modules.
#   bash tools/rak/build-rak.sh
set -euo pipefail
cd "$(dirname "$0")/../.."
APP="$PWD"; WEB="${WEB:-$APP/../babymo-web}"; STAGE="$(mktemp -d)"
(cd "$WEB" && npx tsx --tsconfig scripts/tsconfig.export.json scripts/export-app-books.tsx "$STAGE")
python3 tools/rak/finish-rak.py "$STAGE" "$WEB/public" "$APP/www/rak"
python3 tools/rak/pose-box.py
rm -rf "$STAGE"
echo "Now bump babymo-games-vNNN in www/sw.js."
