# ReproKit submission guide

## Devpost fields

**Project name** — ReproKit

**Elevator pitch** — Share the bug. Not the secrets. ReproKit uses local AI to redact logs, JSON and screenshots while keeping related requests traceable across files.

**Project story** — Paste [STORY.md](STORY.md) into the project description. The rest of this guide is for the submitter.

**Built with** — TypeScript, React, Vite, Transformers.js, BERT, ONNX Runtime Web, Tesseract.js, WebAssembly, Web Workers, Canvas, Web Crypto, JSZip, Vitest, fast-check, Playwright.

**Try it out** — Open ReproKit in desktop Chromium and select Failed API request. The first run loads about 139 MB of public model and runtime assets. No account or API key is needed. Open Relationships, follow EMAIL_001, compare the 403 across files and inspect terminal.png. Review all previews, choose Review & verify, confirm review and download the ZIP. For a smaller demo select Text only first.

**Source** — https://github.com/Rohan-Saxena644/reprokit

**Team** — Enter the actual contributors and their roles. Confirm eligibility and organizer declarations in your account.

## Gallery

Use [cover.png](screenshots/cover.png) for the project thumbnail. Suggested screenshot order and captions follow.

1. [Workspace](screenshots/workspace.png) — The bearer token disappears while the 403 and stack trace remain.
2. [AI findings](screenshots/local-ai.png) — Local BERT suggests a name and a location alongside rule-based credential detection.
3. [Relationships](screenshots/relationships.png) — Follow one identity across the log, response and screenshot.
4. [JSON](screenshots/linked-json.png) — The same aliases connect a valid JSON response to its request.
5. [Screenshot](screenshots/screenshot.png) — Compare detected text with the opaque masks in the image preview.
6. [Verification](screenshots/package.png) — Review the generated report and download a checked ZIP.

## Submission checklist

- [Official schedule](https://slayy-hacks.devpost.com/details/dates) shows submissions closing Dec 25, 2026 at 5 pm EST, equivalent to Dec 26 at 3:30 am IST. The [overview](https://slayy-hacks.devpost.com/) also contains older December 7 dates. The [rules](https://slayy-hacks.devpost.com/rules) also mention December 7. Recheck the signed-in submission form, eligibility, team details and the displayed deadline immediately before submission.
- [Repository](https://github.com/Rohan-Saxena644/reprokit). Verify that judges can read it while signed out before submission.
- Live link pending deployment. Use the manual Pages workflow in README.md or serve the extracted release/ReproKit-static.zip on a static HTTPS origin supporting a 109 MB asset. Test a fresh browser, verify MIME types, repeat the offline procedure in PRIVACY.md and check that the host injects no scripts. The event overview permits a video if no live demo is available.
- Video link pending upload. Upload release/ReproKit.mp4 as a viewable YouTube video. Use release/ReproKit-thumbnail.jpg for the widescreen thumbnail. English subtitles are burned in. The optional matching release/ReproKit.srt is provided for accessibility. Check the URL signed out.
- Use the gallery above. Open every submitted URL while signed out. No hosted result has been verified.

## YouTube upload copy

**ReproKit | Share the bug. Not the secrets. | SLAY HACKS 2026**

A failing API request can expose credentials, customer identities and private infrastructure. This silent walkthrough shows how ReproKit uses local BERT inference, Tesseract OCR and structured secret scanning to turn synthetic evidence into a reviewed ZIP. Watch the same request survive across a log and JSON, then see the app reload offline and export. Review every result before sharing.

- 0:00 The debugging problem
- 0:20 Local AI and OCR
- 0:45 Detection and review
- 1:15 Cross-file relationships
- 1:50 Offline demonstration
- 2:15 Verify and export
- 2:40 Architecture and benchmark
- 2:55 ReproKit

## Silent demo storyboard

| Time | Evidence |
| --- | --- |
| 0:00–0:20 | Fictional checkout log |
| 0:20–0:45 | Local model initialization, privacy inspector and synthetic import |
| 0:45–1:15 | NER, credential removal, OCR and manual review |
| 1:15–1:50 | Shared aliases, preserved 403, permission and stack frame |
| 1:50–2:15 | Browser offline, reload, real inference and reproduction notes |
| 2:15–2:40 | Verification and extracted ZIP files |
| 2:40–2:55 | Architecture and measured benchmark scores |
| 2:55–3:05 | Closing |

The 1080p silent cut shows a synthetic checkout in the production app. It uses time-edited Playwright captures, close-ups, cursor highlights and explanatory graphics. The footage is edited for readability. Refer to [BENCHMARKS.md](BENCHMARKS.md) for measured timings.

The offline session starts fresh. The reproduction note entered after reloading is checked in the downloaded README. The JSON and PNG in the export sequence come from that same ZIP. The final chart uses [results.json](results.json). The video includes no user inputs other than synthetic fixtures.
