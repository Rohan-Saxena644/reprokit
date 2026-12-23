# ReproKit

**Share the bug. Not the secrets.**

## Inspiration and problem

A maintainer asks for the failing request, response and terminal screenshot. You have all three, but one contains an authorization header, another contains a customer ID and the terminal shows an email. Deleting every identifier makes it hard to tell whether the artifacts describe the same request. Sending them to a hosted model adds another recipient before review.

## What it does

ReproKit prepares a reviewed bug report and evidence ZIP in the browser. Import logs, JSON, configuration and screenshots. Review highlighted candidates or draw additional masks. Follow the same identity through multiple files. Include expected behavior, observations and your own steps. Inspect a report and download the package when ready. No account or API key is needed.

Try Failed API request. The application log and JSON response still agree on the request and user. The email disappears behind an opaque mask in a newly encoded PNG. The 403, missing scope and stack frames still explain where to investigate.

## How it works

React and TypeScript coordinate two local workers. Transformers.js runs quantized English BERT named entity recognition with ONNX Runtime Web on CPU. Tesseract.js locates text on screenshots. Contextual patterns and JSON parsing detect credentials and structured identifiers. A session registry resolves exact matches. Interval merging prevents overlapping edits from corrupting later offsets. Canvas re-encoding removes source layers. Verification reopens PNGs, checks mask pixels, repeats OCR, rescans text and constructs a ZIP with a timeline, review limitations and SHA-256 manifest.

## Challenges and impact

The token classifier lacks direct character offsets, so we align WordPieces to the source. A database fixture exposed misleading organization predictions inside configuration identifiers. Filtering fragments and keeping human review central helped protect debugging context. OCR also changed a command character, reinforcing the need to inspect the visual result.

The original contribution is integrating these established techniques around a shared review decision and an export that another developer can use. In eight synthetic text fixtures, rules found 11 of 18 labels and NER found seven. Together they found 18, with no extra values on that small set. Both repeated identities stayed consistent. A production Chromium run initialized from cached assets, scanned and exported with networking disabled. During a separate online processing window Playwright observed no network requests.

## Responsible AI and next steps

These are development fixtures, not a safety guarantee. Models miss names, OCR misses pixels and pseudonyms retain links. Review ignored findings, notes and the extracted output before sharing. The tool does not infer unobserved reproduction steps. Future work includes independently labeled evaluation data, multilingual OCR, better offset alignment and browser compatibility testing.

## Submission checklist

- [Official schedule](https://slayy-hacks.devpost.com/details/dates) shows submissions closing Dec 25, 2026 at 5 pm EST, equivalent to Dec 26 at 3:30 am IST. The [overview](https://slayy-hacks.devpost.com/) also contains older December 7 dates. The [rules](https://slayy-hacks.devpost.com/rules) also mention December 7. Recheck the signed-in submission form, eligibility, team details and the displayed deadline immediately before submission.
- [Repository](https://github.com/Rohan-Saxena644/reprokit). Verify that judges can read it while signed out before submission.
- Live link pending deployment. Use the manual Pages workflow in README.md or serve the extracted release/ReproKit-static.zip on a static HTTPS origin supporting a 109 MB asset. Test a fresh browser, verify MIME types, repeat the offline procedure in PRIVACY.md and check that the host injects no scripts. The event overview permits a video if no live demo is available.
- Video link pending upload. Upload release/ReproKit.mp4 as a viewable YouTube video. Confirm the URL works signed out.
- Upload screenshots from docs/screenshots in order of workspace, relationships, screenshot and package. Select the final URLs and submit before the deadline. No hosted result has been verified.

## YouTube upload copy

**ReproKit | Share the bug. Not the secrets. | SLAY HACKS 2026**

A failing API request can expose credentials, customer identities and private infrastructure. This silent walkthrough shows how ReproKit uses local BERT inference, Tesseract OCR and structured secret scanning to turn synthetic evidence into a reviewed ZIP. Watch the same request survive across a log and JSON, then see the app reload offline and export. Review every result before sharing.

- 0:00 The debugging problem
- 0:20 Local AI and OCR
- 0:45 Detection and review
- 1:15 Cross-file relationships
- 1:50 Offline demonstration
- 2:15 Verify and export
- 2:40 Benchmark and architecture
- 2:55 ReproKit

## Silent demo storyboard

| Time | Evidence |
| --- | --- |
| 0:00–0:20 | Fictional checkout log |
| 0:20–0:45 | Cached initialization, privacy inspector and import |
| 0:45–1:15 | NER, credential removal, OCR and manual review |
| 1:15–1:50 | Shared aliases, preserved 403 and user-entered steps |
| 1:50–2:15 | Browser offline, reload and real inference |
| 2:15–2:40 | Verification and extracted ZIP files |
| 2:40–2:55 | Architecture and measured benchmark scores |
| 2:55–3:05 | Closing |

scripts/film.mjs records Playwright footage and renders title cards using real fixtures, extracted ZIP entries and benchmark data. scripts/edit.sh burns scripts/demo.srt into the frame and removes audio. docs/video-probe.json records the stream inspection. The film predates final wording and verification hardening. Its demonstrated workflow and F1 scores were rechecked.
