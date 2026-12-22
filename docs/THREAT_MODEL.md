# Threat model

Protect identities, device paths, customer data and credentials from accidental disclosure to a report recipient or external inference service. Assume trusted browser, OS, build tools, model provider and static origin. Attackers may control text, filenames and image bytes.

| Failure | Control | Residual risk |
| --- | --- | --- |
| Malicious artifact | No HTML evaluation or URL following, bounded UTF-8 and image validation, JSON depth 40, duplicate keys rejected | Decoder bugs, pathological text, excessive memory, ambiguous formats |
| Secrets missed by one detector | Patterns, contextual fields, English NER, entropy candidates and manual terms | Encodings, split strings, unsupported keys, multilingual names, IPv6 and custom secrets |
| Mask misses pixels | Whole OCR words, opaque fill, flat canvas PNG, decode and pixel check, OCR rescan | OCR mistakes, EXIF orientation differences, tiny text, faces and graphics |
| Identity linkage | Session counters, exact grouping, no exported registry | Stable aliases reveal relationships. Context and identical names can link unrelated people |
| Package leakage | Fixed paths, known-value and credential rescans, JSON checks, SHA-256 of output | Short or embedded values can evade checks or block harmless text. Checksums do not authenticate the sender |
| Supply chain | Pinned versions and public asset digests, offline retest | A compromised bundle, browser extension, OS, service worker or dependency can read memory |

Avoid use for regulated data without appropriate review. Rotate exposed credentials through the issuing service. Automated checks have no authority to declare a document safe.
