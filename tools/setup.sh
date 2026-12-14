#!/usr/bin/env bash
# Set up a fresh session (idempotent, ~2-4 min): system libraries, Python venv in .venv, Piper voices.
# Afterwards:  source tools/env.sh
set -euo pipefail
ROOT=$(cd "$(dirname "$0")/.." && pwd)
need=""
for p in libegl1 libgl1 fonts-dejavu-core ffmpeg; do dpkg -s "$p" >/dev/null 2>&1 || need="$need $p"; done
if [ -n "$need" ]; then
  echo "apt:$need"
  SUDO=""; [ "$(id -u)" = 0 ] || SUDO=sudo
  $SUDO apt-get update -qq || true
  $SUDO apt-get install -y -qq $need >/dev/null
fi
[ -x "$ROOT/.venv/bin/python" ] || python3 -m venv "$ROOT/.venv"
"$ROOT/.venv/bin/pip" install -q --disable-pip-version-check -r "$ROOT/tools/requirements.txt"
# Free CC0 voices only (https://huggingface.co/rhasspy/piper-voices): Thorsten (narrator),
# Thorsten-Emotional (8 moods, for characters), Kerstin (female). No other voices: see CLAUDE.md.
mkdir -p "$ROOT/voices"
HF=https://huggingface.co/rhasspy/piper-voices/resolve/main/de/de_DE
for v in thorsten/high/de_DE-thorsten-high thorsten_emotional/medium/de_DE-thorsten_emotional-medium \
         kerstin/low/de_DE-kerstin-low; do
  f=$(basename "$v")
  for ext in onnx onnx.json; do
    [ -s "$ROOT/voices/$f.$ext" ] || curl -fsSL --retry 3 -o "$ROOT/voices/$f.$ext" "$HF/$v.$ext"
  done
done
"$ROOT/.venv/bin/python" -c "import skia, piper, faster_whisper; print('setup ok: skia', skia.__version__)"
