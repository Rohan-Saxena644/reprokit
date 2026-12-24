# ReproKit handoff

- [x] Browser-local q8 English NER and OCR. Pinned asset downloads with checksums.
- [x] File ingestion, hybrid detection, exact relationships, review, opaque PNG generation and manual masks.
- [x] Review-gated report, verification, offline production workflow and local ZIP export.
- [x] 25 unit/property cases, online request observation, offline Chromium tests, actual ZIP inspection and measurements. See BENCHMARKS.md and results.json.
- [x] MIT license, third-party notices, screenshots, submission draft and updated silent 185-second 1080p H.264 recording. The production capture verifies the typed steps, linked IDs and ZIP file hashes after an offline reload. FFprobe checks 5,550 decoded frames and one video stream. Static ZIP integrity check passed.
- [x] Verified GitHub main through 2d00574 in the private repository. Added a manual GitHub Pages workflow. Tested the production build at both / and /reprokit/ in Chromium.
- [x] Direct synthetic example launch, text-only examples, cross-file counts, JSON authorization regression tests and a cover image. Use docs/STORY.md for the public description and docs/DEVPOST.md as the submission guide.
- [ ] Approval to change repository visibility and publish is pending. No Pages deployment has been verified. Run the hosted check from README.md after deployment.
- [ ] YouTube upload, signed-in Devpost eligibility and submission require owner access and authorization.

The local outputs release/ReproKit.mp4, release/ReproKit-static.zip and release/example.zip are intentionally ignored. Follow README.md to rebuild. Run bash scripts/release.sh after the production tests to archive dist. The .gitignore also excludes downloaded weights. Run bash scripts/submission.sh to assemble release/ReproKit-submission.zip. Use an HTTPS directory ending in a slash or localhost. The project is static and has no server-side inference.

Limitations include English-only NLP, imperfect OCR and token alignment, exact grouping, conservative export blocking, single tested browser and small development fixtures. No WebGPU, desktop client or generative model. Verification cannot prove anonymity. Test additional browsers and noisy captures next. Recheck current Devpost eligibility and deadline before publication.
