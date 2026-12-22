#!/bin/bash
set -eu
ffmpeg=$(node -p "require('@ffmpeg-installer/ffmpeg').path")
probe=$(node -p "require('@ffprobe-installer/ffprobe').path")
"$ffmpeg" -loglevel error -y -ss "$(cat release/offset)" -i release/footage.webm -t 185 -an -vf "pad=1440:910:0:0:color=0x071018,subtitles=scripts/demo.srt:force_style='FontName=DejaVu Sans,Fontsize=13,PrimaryColour=&H00D6FFAA,Outline=0,Shadow=0,MarginV=12'" -c:v libx264 -preset veryfast -threads 4 -crf 17 -pix_fmt yuv420p -movflags +faststart release/ReproKit.mp4
"$probe" -v error -show_entries stream=codec_type,duration,codec_name -of json release/ReproKit.mp4 | tee docs/video-probe.json
