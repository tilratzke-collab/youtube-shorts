#!/usr/bin/env bash
# Put the finished video at a public URL for Metricool: a GitHub release asset of this (public) repo.
# Release assets do not bloat the git history. Prints the URL as the last line.
#   bash tools/publish.sh episodes/<folder>
set -euo pipefail
ROOT=$(cd "$(dirname "$0")/.." && pwd)
EP=$(cd "$1" && pwd); NAME=$(basename "$EP"); FILE="$EP/out/$NAME.mp4"
[ -s "$FILE" ] || { echo "fehlt: $FILE (erst tools/build.sh)"; exit 1; }
REPO=$(git -C "$ROOT" remote get-url origin | sed -E 's#\.git$##; s#.*[/:]([^/]+/[^/]+)$#\1#')
gh release view "$NAME" -R "$REPO" >/dev/null 2>&1 || \
  gh release create "$NAME" -R "$REPO" --title "Short $NAME" \
    --notes "Videodatei für den Metricool-Entwurf. Veröffentlicht wird nur nach Freigabe in Metricool."
gh release upload "$NAME" "$FILE" -R "$REPO" --clobber
URL="https://github.com/$REPO/releases/download/$NAME/$NAME.mp4"
code=$(curl -s -o /dev/null -L -r 0-1023 -w "%{http_code}" "$URL" || true)
echo "HTTP $code"
echo "$URL"
