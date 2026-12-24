#!/bin/bash
set -euo pipefail
cd "$(dirname "$0")/.."
ffmpeg=$(node -p "require('@ffmpeg-installer/ffmpeg').path")
# Keep the Devpost cover separate from the 16:9 YouTube thumbnail.
"$ffmpeg" -loglevel error -y -ss 180 -i release/ReproKit.mp4 -frames:v 1 -q:v 2 release/ReproKit-thumbnail.jpg
cp scripts/demo.srt release/ReproKit.srt
cp release/take/demo.zip release/example.zip
