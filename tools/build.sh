#!/usr/bin/env bash
# Build one episode: voice-over (if missing) -> word timings (if missing) -> effects -> mix -> video.
#   bash tools/build.sh episodes/<folder> [--neue-stimme]
# Result: episodes/<folder>/out/<folder>.mp4 (not committed; published as a release asset by publish.sh)
set -euo pipefail
ROOT=$(cd "$(dirname "$0")/.." && pwd)
EP=$(cd "$1" && pwd); NAME=$(basename "$EP")
mkdir -p "$EP/out"
if [ ! -f "$EP/audio/voice.wav" ] || [ "${2:-}" = "--neue-stimme" ]; then
  echo "1/5 Voice-over"; bash "$ROOT/tools/tts.sh" "$EP/text/tts.txt" "$EP/audio/voice.wav"; rm -f "$EP/words.json"
else echo "1/5 Voice-over: vorhandenes audio/voice.wav"; fi
if [ ! -f "$EP/words.json" ]; then
  echo "2/5 Wort-Zeiten"; python "$ROOT/tools/align.py" "$EP/audio/voice.wav" "$EP/text/display.txt" "$EP/words.json"
else echo "2/5 Wort-Zeiten: vorhandenes words.json"; fi
D=$(ffprobe -v error -show_entries format=duration -of csv=p=0 "$EP/audio/voice.wav")
echo "3/5 Soundeffekte"; python "$EP/sfx.py" "$EP/words.json" "$D" "$EP/out/sfx.wav"
echo "4/5 Mix"
ffmpeg -y -loglevel error -i "$EP/audio/voice.wav" -i "$EP/out/sfx.wav" -filter_complex \
  "[0:a]aresample=44100[v];[v][1:a]amix=inputs=2:normalize=0:duration=first,alimiter=limit=0.95:level=disabled[o]" \
  -map "[o]" -ar 44100 "$EP/out/mix.wav"
echo "5/5 Video (ca. 5-10 min)"; python "$EP/render.py" "$EP/out/mix.wav" "$EP/out/$NAME.mp4"
ffprobe -v error -select_streams v:0 -show_entries stream=width,height,r_frame_rate:format=duration,size -of default=nw=1 "$EP/out/$NAME.mp4"
