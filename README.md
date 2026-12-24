# ReproKit

**Share the bug. Not the secrets.**

Private debugging evidence, prepared entirely on your device. A static browser workspace for turning logs, JSON, configuration and screenshots into a reviewed reproduction ZIP. MIT licensed original code for SLAY HACKS 2026.

![A log with corresponding pseudonyms and a preserved HTTP 403](docs/screenshots/workspace.png)

## Run locally

Use Node 24+ and npm, Bash, curl and sha256sum. Tested on Linux with Node 26.13.1. From the repository root run

```sh
npm ci --ignore-scripts
npm run assets
npm run build
npm run preview -- --host 127.0.0.1
```

Open the printed localhost URL. Use production preview for offline tests. Development HMR needs network features restricted by the app CSP. No API key. Asset setup requires internet on first use and verifies pinned files. See [sizes and licenses](docs/THIRD_PARTY_NOTICES.md).

1. For a guided example, click **Failed API request** to load the models and scan synthetic data. To start with your own files, choose **Initialize models** on a trusted device. Allow about 140 MB for public runtime and model files. For a smaller text workflow choose **Text only**. This disables NER and screenshot input.
2. In the example, compare the application log and JSON, follow EMAIL_001 under Relationships and inspect the screenshot. The example is synthetic and runs the real scanner.
3. For private work, clear the session, initialize, disable networking and test a synthetic case first. Add up to 12 files totaling 24 MB. Text must be UTF-8 up to 24,000 bytes per file. PNG and JPEG limits are 8 MiB, 5,000 px per side and 8 MP.
4. Review every preview. Click a finding to highlight its occurrences. Ignore a false positive only if it should remain in every file. Use Scan settings for manual terms, fields and operational details. Drag on an original screenshot to mask, click a manual box to remove it and redraw.
5. Edit the bug report. Confirm review, verify and inspect the generated report. Copy or download explicitly. The report describes observations, never a confirmed reproduction. Inspect the extracted files before sharing.

**No guarantee of anonymity.** Keep real credentials out of demos. Read the [privacy boundary](docs/PRIVACY.md), [threat model](docs/THREAT_MODEL.md) and [measured limitations](docs/BENCHMARKS.md).

## Test and distribute

```sh
npm test
npx playwright install chromium
npm run build
npm run browser -- --bench
npm run browser -- --pages
bash scripts/release.sh
npm run browser -- --film
bash scripts/edit.sh
bash scripts/submission.sh
```

Run commands in order. Use a desktop with enough RAM for Chromium. Recording and editing need executable FFmpeg binaries, installed by npm on supported platforms. For the reference typography install Liberation Sans and Liberation Mono. Browser tests overwrite synthetic screenshots and release/example.zip. Benchmarks write docs/results.json. The film uses Playwright to record a synthetic session and high-resolution interaction frames in release/take. The renderer creates camera moves, focus outlines, cursor cues and open captions at 1080p30. To inspect selected frames before encoding, run `node scripts/render-film.mjs 54 79 114 147` after capture. The editor fully decodes the candidate and checks its stream count, duration and frame count before replacing the MP4. It also copies the ZIP from the recording to release/example.zip. See [submission guide](docs/DEVPOST.md).

## Hosting

Extract release/ReproKit-static.zip to an HTTPS directory or serve dist on loopback. A dedicated origin is preferable because other apps on the same origin share storage permissions. Use a directory URL ending with a slash. The same build supports both / and /reprokit/. Support WASM MIME types and single files of at least 109 MB. Serve .gz as raw bytes without automatic Content-Encoding decompression. Set Cache-Control for sw.js to no-cache. Avoid third-party scripts, host analytics and HTML fallback rewrites for missing assets. Run offline and network tests again on the final origin. File URLs are unsupported.

For GitHub Pages, use Settings → Pages → GitHub Actions, then Actions → Publish ReproKit → Run workflow on main. The manual workflow downloads and verifies the pinned assets on the runner, then deploys dist without committing model binaries. Check the published site with the following command, substituting the site URL shown on the deployment. Only synthetic inputs are used.

```sh
REPROKIT_URL=https://your-account.github.io/reprokit/ npm run browser
```

A passing run records release/hosted-check.json. The --pages flag tests the subdirectory locally and does not deploy.

[Architecture](docs/ARCHITECTURE.md) · [Learning guide](docs/LEARNING_GUIDE.md) · [Differentiation](docs/DIFFERENTIATION.md) · [Project status](docs/PROJECT_STATUS.md)
