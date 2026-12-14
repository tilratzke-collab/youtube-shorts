"""Shared speech-recognition helpers for align.py and check.py (faster-whisper "small", CPU, int8).

Needs HF_HUB_DISABLE_XET=1 (source tools/env.sh): the xet download host is blocked in the cloud sessions.
Audio is decoded with ffmpeg because the PyAV decode inside faster-whisper breaks with the installed av version.
"""
import re, subprocess
import numpy as np

_M = None
def model():
    global _M
    if _M is None:
        from faster_whisper import WhisperModel
        _M = WhisperModel("small", device="cpu", compute_type="int8")
    return _M

def load16k(path):
    raw = subprocess.run(["ffmpeg", "-loglevel", "error", "-i", path, "-f", "f32le", "-ac", "1", "-ar", "16000", "-"],
                         capture_output=True, check=True).stdout
    return np.frombuffer(raw, np.float32)

def transcribe(path, words=False):
    segs, _ = model().transcribe(load16k(path), language="de", beam_size=5, word_timestamps=words)
    return list(segs)

def norm(w): return re.sub(r"[^a-z0-9äöü]", "", w.lower().replace("ß", "ss"))

def sentences(path):
    """Non-empty lines of a text file, one sentence per line."""
    return [l.strip() for l in open(path, encoding="utf-8") if l.strip()]
