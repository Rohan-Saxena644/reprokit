#!/bin/bash
set -eu
cd "$(dirname "$0")/.."
test -s release/ReproKit.mp4
test -s release/example.zip
# Include only reviewed project material. Do not archive the entire workspace.
zip -q -FS release/ReproKit-submission.zip \
  release/ReproKit.mp4 release/example.zip docs/DEVPOST.md docs/STORY.md docs/BENCHMARKS.md docs/results.json docs/pages-check.json \
  docs/screenshots/{cover,home,workspace,local-ai,relationships,linked-json,screenshot,package}.png
unzip -tq release/ReproKit-submission.zip
