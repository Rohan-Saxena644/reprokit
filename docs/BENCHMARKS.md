# Measurements

The [raw record](results.json) is from headless Chromium 161.0.8219.4 on Linux, localhost production preview, CPU, single-threaded WASM. Run npm run build then npm run browser -- --bench. Browser results vary with hardware, caches and load. These are individual observations.

## Text

scripts/measure.ts fixes eight English synthetic rows with 18 labeled occurrences, including people, organizations, locations, credentials, paths, email, IPv4, a host, repeated user IDs, valid JSON and negative controls. Scores count a unique exact text value per row once, independent of class. A missed label is a false negative and an extra predicted value a false positive. No partial credit. This checks value detection, without measuring categorization or every repeated offset. All modes face the same labels, including credentials outside the model's training task. NER includes the app's postprocessing.

| Mode | TP | FP | FN | Precision | Recall | F1 |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Patterns and structured fields | 11 | 0 | 7 | 1.000 | 0.611 | 0.759 |
| Local NER | 7 | 0 | 11 | 1.000 | 0.389 | 0.560 |
| Combined | 18 | 0 | 0 | 1.000 | 1.000 | 1.000 |

After transformation, 18/18 labeled values were absent from their respective outputs. Both repeated entities retained the same alias in text and JSON. Five of five simple utility checks survived, covering two occurrences of 403, HTTP 200, build 1178 and render. These are substring checks on a tiny development fixture, with no independent holdout. This result cannot predict real recall or privacy.

## Timing and image quality

- Fresh app setup including local public asset cache install and worker initialization took 6,404 ms. An offline reload and reinitialization measured from clicking Initialize took 2,857 ms. Neither measures public internet download speed. The model file alone is 108,952,255 bytes.
- Eight inference calls on a loaded model took 94, 44, 86, 155, 104, 83, 98 and 38 ms in fixture order. The first includes first-inference overhead.
- Three generated 1100 × 370 terminal PNGs took 787, 761 and 745 ms for OCR after initialization. A separate image check recovered the four target strings across the three screenshots using patterns on recognized text. The window controls became spurious letters and /v1/ became /vl/. During development OCR missed an email at another font size. Inspect screenshots manually.
- Four-artifact package verification and construction including OCR rescan took 836 ms from the Verify click to the result dialog, excluding file download.

## Acceptance run

scripts/browser.mjs initialized public assets online. Playwright observed zero requests during the subsequent online synthetic API import, review, verification and extra log import. Browser context offline mode then covered reload, model initialization, inference, review toggles, manual drawing and undo, notes, verification and ZIP download. The script extracted the API ZIP, checked exact paths and SHA-256 digests, parsed JSON, checked shared aliases and HTTP 403, searched for known originals, and sampled an opaque pixel inside the exported email mask. The database and open-source examples also verified offline. The text-only paste and clear workflow passed.

Storage inspection found 13 allowlisted cache URLs, empty local and session storage and no IndexedDB databases in this context. This checks app-visible APIs and observed requests in one browser. It does not establish universal network isolation, secure erasure, screenshot completeness or compatibility with other browsers.

A second local production run under /reprokit/ passed the same browser checks with 13 cache URLs scoped to that directory, zero requests during the observed processing window and a successful offline export. See [subdirectory check](pages-check.json). This does not test the public host.
