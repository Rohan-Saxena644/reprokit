# ReproKit handoff

- [x] Browser-local q8 English NER and OCR. Pinned asset downloads with checksums.
- [x] File ingestion, hybrid detection, exact relationships, review, opaque PNG generation and manual masks.
- [x] Review-gated report, verification, offline production workflow and local ZIP export.
- [x] 22 unit/property cases, online request observation, offline Chromium tests, actual ZIP inspection and measurements. See BENCHMARKS.md and results.json.
- [x] MIT license, third-party notices, screenshots, submission draft and silent 185-second H.264 recording. FFprobe found a single video stream. Static ZIP integrity check passed.
- [ ] External publication, final hosted acceptance and actual submission require the owner's accounts and authorization.

The local outputs release/ReproKit.mp4, release/ReproKit-static.zip and release/example.zip are intentionally ignored. Follow README.md to rebuild. Run bash scripts/release.sh after the production tests to archive dist. The .gitignore also excludes downloaded weights. Use a dedicated HTTPS root or localhost. The project is static and has no server-side inference.

Limitations include English-only NLP, imperfect OCR and token alignment, exact grouping, conservative export blocking, single tested browser and small development fixtures. No WebGPU, desktop client or generative model. Verification cannot prove anonymity. Test additional browsers and noisy captures next. Recheck current Devpost eligibility and deadline before publication.
