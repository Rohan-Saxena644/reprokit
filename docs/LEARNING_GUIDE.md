# Read the implementation

- Start with src/artifacts.ts example and ingest. Load the same fictional checkout as the browser tests. Notice that examples create real File objects and rendered screenshots.
- Read src/ner.worker.ts infer. Named entity recognition assigns labels to text tokens. ONNX stores the trained computation graph and weights. Transformers.js supplies the tokenizer and model interface, and ONNX Runtime Web executes quantized operations using WebAssembly. A worker keeps this computation away from React. Examine what happens when a name crosses a window boundary.
- Read src/local.ts readImage. OCR estimates characters from pixels. The reconstructed character ranges point back to bounding boxes. A misread character can hide a match. A padded box can cover extra text.
- Read src/core.ts scan and detect. A rule can find a password assignment that a news-trained model has no reason to label. Structured parsing distinguishes values and keys. Try an escaped string and nested array.
- In merge, draw intervals [2,8) and [5,12) on paper. Protecting their union prevents a later replacement from revealing a tail. replace copies untouched gaps with a cursor over the original indices.
- In resolve, a Map groups exact values. Pseudonymization preserves links between occurrences. Anonymization would require much stronger evidence that a person cannot be identified.
- Compare src/main.tsx Photo with src/artifacts.ts render. Only the latter writes protected pixels into a new bitmap. src/package.ts build decodes and checks it. Web Crypto hashes the result for file comparison.
- Compare JS heap references to Cache Storage in scripts/sw.mjs. Workers are execution contexts, not security barriers. Run scripts/browser.mjs to see the real network and storage checks.
- Read scripts/measure.ts and BENCHMARKS.md. Precision asks how often predictions match labels. Recall asks how many labels were found. F1 is their harmonic mean. Add noisy images, lowercase names and misleading identifiers before drawing conclusions about your own workload.
