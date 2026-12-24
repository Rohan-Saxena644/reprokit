#!/bin/bash
set -euo pipefail
cd "$(dirname "$0")/.."
ffmpeg=$(node -p "require('@ffmpeg-installer/ffmpeg').path")
probe=$(node -p "require('@ffprobe-installer/ffprobe').path")
node scripts/render-film.mjs
# Keep the previous cut until the candidate has passed full decode and stream checks.
"$ffmpeg" -v error -xerror -i release/candidate.mp4 -f null -
"$probe" -v error -count_frames -show_entries stream=codec_type,duration,codec_name,width,height,r_frame_rate,nb_read_frames -of json release/candidate.mp4 > release/probe.json
node --input-type=module <<'JS'
import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
const {streams}=JSON.parse(readFileSync('release/probe.json'))
assert.equal(streams.length,1)
const [v]=streams
assert.equal(v.codec_type,'video')
assert.equal(v.codec_name,'h264')
assert.equal(v.width,1920)
assert.equal(v.height,1080)
assert.equal(v.r_frame_rate,'30/1')
assert.equal(Number(v.nb_read_frames),5550)
assert.equal(Number(v.duration),185)
console.log(v)
JS
mv release/candidate.mp4 release/ReproKit.mp4
cp release/probe.json docs/video-probe.json
sha256sum release/ReproKit.mp4 > release/ReproKit.mp4.sha256
bash scripts/film-assets.sh
