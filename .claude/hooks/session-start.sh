#!/bin/bash
# 릴스 제작 도구 설치 (yt-dlp, faster-whisper, HyperFrames). 클라우드 세션에서만 실행.
set -euo pipefail
[ "${CLAUDE_CODE_REMOTE:-}" = "true" ] || exit 0

if ! command -v ffmpeg >/dev/null; then apt-get update -qq && apt-get install -y -qq ffmpeg; fi
command -v yt-dlp >/dev/null || python3 -m pip install -q yt-dlp==2026.12.12
python3 -c 'import faster_whisper, av; assert av.__version__ == "18.1.1"' 2>/dev/null || python3 -m pip install -q faster-whisper==1.2.1 av==18.1.1
[ "$(hyperframes --version 2>/dev/null || true)" = "0.9.75" ] || npm install -g -q hyperframes@0.9.75
[ -n "${CLAUDE_ENV_FILE:-}" ] && echo "export HF_HUB_DISABLE_XET=1" >> "$CLAUDE_ENV_FILE" || true
