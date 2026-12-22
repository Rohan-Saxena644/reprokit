#!/bin/bash
set -eu
cd "$(dirname "$0")/.."
dir=public/local
mkdir -p "$dir/ner/onnx"
for f in config.json tokenizer.json tokenizer_config.json onnx/model_quantized.onnx; do
  if ! test -s "$dir/ner/$f"; then
    curl --fail --location --retry 3 "https://huggingface.co/Xenova/bert-base-NER/resolve/8e892123e8b7c2c0c2bd1dcb598b7d244c4e53aa/$f" -o "$dir/ner/$f.part"
    mv "$dir/ner/$f.part" "$dir/ner/$f"
  fi
done
cp node_modules/tesseract.js/dist/worker.min.js node_modules/tesseract.js-core/tesseract-core-lstm.wasm.js node_modules/@tesseract.js-data/eng/4.0.0_best_int/eng.traineddata.gz "$dir/"
cp node_modules/onnxruntime-web/dist/ort-wasm-simd-threaded.jsep.{wasm,mjs} "$dir/"
if test -f scripts/assets.sha256; then sha256sum -c scripts/assets.sha256; fi
