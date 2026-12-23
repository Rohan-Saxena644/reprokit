#!/bin/bash
set -eu
cd "$(dirname "$0")/.."
test -s release/ReproKit.mp4
test -s release/example.zip
# Include only reviewed project material. Do not archive the entire workspace.
zip -q -FS release/ReproKit-submission.zip \
  release/ReproKit.mp4 release/example.zip docs/DEVPOST.md docs/BENCHMARKS.md \
  docs/screenshots/{home,workspace,relationships,screenshot,package}.png
unzip -tq release/ReproKit-submission.zip
