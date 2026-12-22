# Third-party files

The project license applies to original work only. Preserve upstream notices with any redistribution. scripts/assets.sh downloads the following [Xenova conversion](https://huggingface.co/Xenova/bert-base-NER/tree/8e892123e8b7c2c0c2bd1dcb598b7d244c4e53aa) of [dslim/bert-base-NER](https://huggingface.co/dslim/bert-base-NER). Both model cards identify MIT. The English CoNLL-2003 task covers persons, locations, organizations and miscellaneous entities. No training dataset is redistributed. Credit dslim and Xenova. Use the MIT permission and disclaimer in LICENSE.

Tesseract.js 6.0.1 and tesseract.js-core use Apache-2.0. The English integer language file is sourced through @tesseract.js-data/eng 1.0.0 (MIT package), from the [Tesseract trained data project](https://github.com/tesseract-ocr/tessdata_fast) under Apache-2.0. Transformers.js 3.8.1 uses Apache-2.0. ONNX Runtime Web 1.22.0-dev.20250409-89f8206ba4 is MIT, copyright Microsoft Corporation. React and React DOM are MIT. Lucide carries ISC and MIT terms. JSZip is dual licensed, used here under MIT. jsonc-parser is MIT.

Public inference assets in bytes before HTTP compression follow. Digests are in scripts/assets.sha256. Local copies are unmodified.

| Asset | Bytes |
| --- | ---: |
| ner/onnx/model_quantized.onnx | 108952255 |
| ner/config.json | 999 |
| ner/tokenizer.json | 668923 |
| ner/tokenizer_config.json | 385 |
| ort-wasm-simd-threaded.jsep.mjs | 44484 |
| ort-wasm-simd-threaded.jsep.wasm | 21596019 |
| tesseract-core-lstm.wasm.js | 3954181 |
| worker.min.js | 111162 |
| eng.traineddata.gz | 2952873 |

The lockfile fixes transitive versions. Build-time browser and video tooling, including FFmpeg binaries, is not included in dist. scripts/notices.mjs copies available package license texts into the distribution. Preserve the notices directory and LICENSE when hosting. Review upstream terms again if replacing a model.
