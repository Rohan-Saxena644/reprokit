#!/bin/bash
set -eu
cd "$(dirname "$0")/.."
mkdir -p release
test -f dist/sw.js
test -f dist/notices/licenses.txt
test ! -d dist/measure
(cd dist && zip -q -r -FS ../release/ReproKit-static.zip .)
unzip -tq release/ReproKit-static.zip
sha256sum release/ReproKit-static.zip > release/ReproKit-static.sha256
