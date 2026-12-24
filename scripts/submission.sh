#!/bin/bash
set -eu
cd "$(dirname "$0")/.."
test -s release/ReproKit.mp4
test -s release/example.zip
test -s release/ReproKit-thumbnail.jpg
test -s release/ReproKit.srt
sha256sum -c release/ReproKit.mp4.sha256
# Include only reviewed project material. Do not archive the entire workspace.
zip -q -FS release/ReproKit-submission.zip \
  release/ReproKit.mp4 release/ReproKit-thumbnail.jpg release/ReproKit.srt release/example.zip docs/DEVPOST.md docs/STORY.md docs/BENCHMARKS.md docs/results.json docs/pages-check.json \
  docs/screenshots/{cover,home,workspace,local-ai,relationships,linked-json,screenshot,package}.png
unzip -tq release/ReproKit-submission.zip
