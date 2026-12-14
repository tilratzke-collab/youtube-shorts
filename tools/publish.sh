#!/usr/bin/env bash
# Put the finished video at a public URL for Metricool. Prints the URL as the last line.
#   bash tools/publish.sh episodes/<folder>
#
# Releases are not allowed from Claude's cloud sessions, so videos live on the separate branch `videos`
# of this public repo (never on main). Each commit there holds only the newest video, so fetching the
# branch stays small; older videos stay reachable through their commit, and the URL points at the
# commit SHA, so it keeps working after the next video replaces this one.
# Videos over 45 MB are re-encoded slightly smaller first (GitHub warns above 50 MB).
set -euo pipefail
ROOT=$(cd "$(dirname "$0")/.." && pwd)
EP=$(cd "$1" && pwd); NAME=$(basename "$EP"); FILE="$EP/out/$NAME.mp4"
[ -s "$FILE" ] || { echo "fehlt: $FILE (erst tools/build.sh)"; exit 1; }
REMOTE=$(git -C "$ROOT" remote get-url origin)
REPO=$(echo "$REMOTE" | sed -E 's#\.git$##; s#.*[/:]([^/]+/[^/]+)$#\1#')

WEB="$FILE"
LIMIT=$((45 * 1024 * 1024))
for crf in 20 22 24 26; do
  [ "$(stat -c %s "$WEB")" -le "$LIMIT" ] && break
  WEB="$EP/out/$NAME-web.mp4"
  echo "Video zu groß, neu kodieren mit crf $crf"
  ffmpeg -y -loglevel error -i "$FILE" -c:v libx264 -preset slow -crf "$crf" -pix_fmt yuv420p -c:a copy -movflags +faststart "$WEB"
done
[ "$(stat -c %s "$WEB")" -le $((95 * 1024 * 1024)) ] || { echo "Video bleibt über 95 MB"; exit 1; }
echo "Upload: $(du -h "$WEB" | cut -f1)"

W=$(mktemp -d)
trap 'rm -rf "$W"' EXIT
git -C "$W" init -q -b videos
git -C "$W" remote add origin "$REMOTE"
git -C "$W" config remote.origin.promisor true
git -C "$W" config remote.origin.partialclonefilter blob:none
if git -C "$W" fetch -q --depth=1 --filter=blob:none origin videos 2>/dev/null; then
  git -C "$W" reset -q --soft FETCH_HEAD      # parent = previous video commit, tree = only the new files
fi
cp "$WEB" "$W/$NAME.mp4"
cat > "$W/README.md" <<EOF
# Videos

Nur Videodateien für Metricool-Entwürfe. Jeder Commit enthält das jeweils neueste Video;
ältere Videos sind über ihren Commit weiter erreichbar. Der Code liegt auf \`main\`.
EOF
git -C "$W" add "$NAME.mp4" README.md
git -C "$W" commit -q -m "Video $NAME" ${COMMIT_TRAILER:+-m "$COMMIT_TRAILER"}   # optional trailer lines
for i in 1 2 3; do git -C "$W" push -q origin HEAD:videos && break; echo "Push fehlgeschlagen, neuer Versuch"; sleep $((i * 5)); done
SHA=$(git -C "$W" rev-parse HEAD)
URL="https://raw.githubusercontent.com/$REPO/$SHA/$NAME.mp4"
code=$(curl -s -o /dev/null -r 0-1023 -w "%{http_code} %{content_type}" "$URL" || true)
echo "Abruf-Test: HTTP $code"
echo "$URL"
