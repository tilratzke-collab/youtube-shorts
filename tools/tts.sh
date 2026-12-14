#!/usr/bin/env bash
# Voice-over with Thorsten (Piper, local, free). Never ElevenLabs: that costs the owner credits.
#   bash tools/tts.sh text/tts.txt audio/voice.wav
# tts.txt: one sentence per line, same sentences as display.txt, respelled where Thorsten mispronounces.
# Piper is not deterministic: every run sounds slightly different, so keep the wav once it is approved.
set -euo pipefail
ROOT=$(cd "$(dirname "$0")/.." && pwd)
mkdir -p "$(dirname "$2")"
{ tr '\n' ' ' < "$1" | sed 's/  */ /g'; echo; } | \
  python -m piper -m "$ROOT/voices/de_DE-thorsten-high.onnx" --sentence-silence 0.35 --length-scale 1.05 -f "$2"
ffprobe -v error -show_entries format=duration -of csv=p=0 "$2" | xargs printf "Voice-over: %.1f s\n"
