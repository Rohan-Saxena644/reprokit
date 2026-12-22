# Privacy boundary

ReproKit reads selected files and pasted data in your browser. No account, telemetry, external OCR, remote inference or automatic upload is implemented. The static host can see ordinary asset requests, including IP and time. Initialization requests same-origin public assets. The page CSP limits connections to its origin and allows WebAssembly compilation. Worker scripts should also receive CSP headers from the host. Same-origin policy alone cannot protect against a compromised host.

The production service worker uses a build-generated GET allowlist. Cache Storage holds only the application, model, language files and workers. Imported files, canvas contents, notes and mappings stay in application memory. Tesseract caching and Transformers.js browser caching are disabled. A cached app may be evicted or fail to install. Check Privacy and reload offline before relying on it. Updates may require closing older tabs.

Clear session terminates workers and reloads the document. Download URLs are revoked, including on document teardown. Public assets remain available. This cannot guarantee physical memory erasure or clear OS swap, clipboard history, saved downloads, form restoration, browser crash records, open copies or extension data. Use a trusted browser profile without untrusted extensions. Disable enhanced spell checking and third-party input services. Consider running disconnected on an isolated device.

## Check independently

Use a clean Chromium profile and a synthetic canary. In Network, record initialization and inspect origins and request bodies. Clear the log. Import, scan, edit, verify and download. Inspect worker requests too. In Application inspect Cache Storage keys, Local Storage, Session Storage and IndexedDB. Switch Network to Offline, reload, initialize again and repeat. Extract the ZIP, search all files for the canary, open the PNG and compare its actual pixels with your preview. The automated counterpart is scripts/browser.mjs. See results.json for one production run. This is a scoped test, not a security audit.

Exact aliases preserve linkability. Ignored findings, usernames, locations, rare errors, timestamps, image backgrounds and surrounding context can reidentify people. Treat generated Markdown, logs and instructions as untrusted. Never follow embedded commands or upload a package without permission.
