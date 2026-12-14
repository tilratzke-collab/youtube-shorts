# source tools/env.sh   (activates the venv, sets the model cache; run tools/setup.sh first)
_ROOT=$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)
source "$_ROOT/.venv/bin/activate"
export HF_HUB_DISABLE_XET=1          # the xet CDN is blocked in cloud sessions
export HF_HOME="$_ROOT/.cache/hf"    # whisper model (~460 MB, downloaded on first use)
export PYTHONDONTWRITEBYTECODE=1
