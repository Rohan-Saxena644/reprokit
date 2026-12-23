## Inspiration

A checkout request fails with HTTP 403. The maintainer asks for the request headers, the response and a screenshot. The evidence that explains the bug also contains a bearer token, a customer email and an internal hostname.

If you delete every identifier, how does the maintainer know which response belongs to which request? And if you upload the original files to an AI service for cleanup, who has already seen them?

## What it does

ReproKit helps developers and QA teams prepare debugging evidence in their browser. It finds sensitive details across logs, JSON, configuration snippets and screenshots. You review the proposed changes, correct mistakes and export a ZIP with sanitized evidence, a Markdown report, an event timeline, a verification summary and file checksums.

Try **Failed API request** using the built-in synthetic data. Open **Relationships** and follow `EMAIL_001` from the log to the JSON and the screenshot. The text files share an alias. An opaque mask covers the address in the exported PNG. The authorization value is removed, while the request ID still links the files. The 403, missing permission and failing stack frame remain visible.

## How we built it

React and TypeScript coordinate two local workers. Transformers.js runs a quantized English BERT model through ONNX Runtime Web to suggest names, organizations and places. Tesseract.js locates words in screenshots. Pattern matching and a JSON parser handle credentials and structured identifiers.

A session registry assigns consistent aliases to exact matches. ReproKit merges overlapping edits, redraws approved image regions onto a fresh canvas and reopens the encoded PNG to check its pixels. It runs OCR again, rescans generated text and blocks export on known verification failures. The original mapping stays in the browser session.

The app downloads public model files during setup. It requires no account, API key or remote inference. Codex assisted with implementation, testing and documentation during development.

## Challenges we ran into

The token classifier returns token indices. We had to align them to characters in the original text before editing. In one database example, the model mistook parts of a configuration key for organizations. OCR also misread a character in a command. Those mistakes shaped the review interface, manual masking tools and verification tests.

## What we’re proud of

In a production Chromium test, the app reloaded with the browser offline, ran both AI workers and exported a package. The test opened the downloaded ZIP, checked its filenames and hashes, parsed the JSON and sampled a masked pixel. During a separate online processing test, Playwright observed zero network requests after initialization.

On eight synthetic text fixtures, rules found 11 of 18 labeled values, local NER found seven and the combined pipeline found all 18. Both repeated identities kept consistent aliases. The sample is small and was used during development. These numbers do not establish real-world accuracy.

## What we learned

An effective bug report needs a few connections to survive redaction. Repeated aliases help a maintainer follow a request, but those same links can reveal context about a person. We ask users to review the evidence and explain what the checks can miss. ReproKit never claims to have reproduced the bug or guaranteed anonymity.

## What’s next

Evaluate noisy screenshots and multilingual text on an independently labeled dataset, improve token alignment and expand browser coverage.
