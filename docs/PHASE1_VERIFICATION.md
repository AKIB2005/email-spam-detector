# Phase 1 verification — focused follow-up, 2026-11-30

## Repository and complete change review

Branch: `feature/flagship-upgrade`; HEAD: `d7ef449` (Fixed alignment). Remote: https://github.com/AKIB2005/email-spam-detector.git. This follow-up began with the previously reported two modified application files and nine untracked Phase 1 files. All were reviewed, including the frozen classifier, parity helper, roadmap, audit and unreliable PNGs. The mentioned `.baseline-preview.html` did not exist on disk; the shared tab was stale. No user changes were discarded.

The [frozen classifier](../tests/baseline-spam.cjs) matches `HEAD:spam.js` after BOM/line-ending/final-whitespace normalization. Committed and current [model.js](../model.js) were independently hashed from raw bytes and compared byte-for-byte. Both SHA-256 digests are:

`059f1cf6c56a0dd81d75bab90ff8b6c90e554756008e60e1c19f1dd5335da8ce`

Both inference versions use `probability >= 0.5`. Model bytes, training code, dependencies, deployment config, CSS, keyframes and classification threshold are unchanged.

## Review of all 14 regression tests

| Test | Evidence / review outcome |
| --- | --- |
| Production bytes | SHA-256 equals the independently verified committed model digest |
| Legitimate email | Actual production inference on synthetic meeting text returns ham |
| Spam email | Actual production inference on synthetic prize text returns spam |
| Supported baseline predictions | Seven fixtures compare complete outputs against frozen original inference |
| Empty/whitespace | Empty and whitespace-only subject/body return null |
| Unknown/multilingual | Unknown, stopwords, Chinese, Arabic, emoji and stripped-script inputs give inconclusive with null probability |
| Numeric entities | Reproduces original RangeError; decimal, hex and numeric overflow handled safely |
| Malformed HTML | Deterministic cleaning and finite inference; renamed to avoid implying this alone proves DOM safety |
| Length limit | Strengthened: 99,999/100,000 units equal original accepted predictions; over-limit and combined subject/body rejection check null probability and reason |
| Probability/TF-IDF | Strengthened: explicit 0/.5/1 endpoints, independently hand-computed two-feature sublinear-TF/L2 score, contribution sum and threshold equality |
| Model validation | Missing data, invalid bias, mismatched weights, infinite IDF, duplicate vocabulary and missing stopwords must throw |
| Script syntax | Requires all three inline scripts before parsing, preventing an empty-loop pass |
| Python parity | Independent exported-weight scoring/cleaning agrees within 1e-12; now requires exactly seven result rows |
| Known differences | Retains two documented entity/Unicode mismatches; now requires both result rows |

Actual final result: **14 passed, 0 failed, 0 skipped**, with Node v26.12.1 and configured Python 3.15.0. Python parity was enabled. The helper uses stdlib and existing preprocessing, never the trainer or sklearn. These fixtures are regression checks, not held-out ML evaluation. Editor diagnostics and `git diff --check` pass; Git emits only its configured LF-to-CRLF warning.

## Standalone HTTP/browser verification

[browser-verification.cjs](../tests/browser-verification.cjs) starts a loopback-only HTTP server on an ephemeral port, serving only the three application files. `/baseline/` serves all three directly from commit `d7ef449`; `/current/` serves working-tree files. No production files are swapped. Server and browser close after verification.

Playwright is installed only in a temporary tools directory. It launches standalone headless Google Chrome **158.0.8127.89**, outside the integrated browser. Each version/viewport uses a fresh context: widths 1440, 1024, 768, 390 and 360; height 900; device scale factor 1. Motion-enabled desktop/mobile checks also use fresh contexts. External requests are blocked for both versions: identical system-font fallback, no dependence on Google Fonts and no email uploads.

Final result: **103 browser checks passed, 0 failed, 0 page errors**. [results.json](verification/results.json) records individual assertions, browser version, PNG dimensions and hashes. These are browser check groups, separate from the 14 Node tests.

Verified on original and stabilized versions:

- Correct responsive columns (two at 1440/1024, one at 768/390/360) and horizontal mobile navigation.
- No document horizontal overflow; cards and input fields stay inside the viewport in idle/result states. Stabilized 100,000-unit result layouts also pass at every width.
- Reduced motion produces no running result animations or artificial scan lock; spam verdicts and nonempty marks appear, with highlighted text exactly matching the input.
- Normal motion at 1440/390: hammer replay exposes the existing 2.4-second swing; loading disables the button, locks the body and runs the sweep; result rise transitions appear and controls unlock.
- Current keyboard replay works with Enter. Space remains implemented by the same handler but was not independently exercised in this browser pass.
- Current unknown vocabulary, Chinese text, invalid entities and over-limit input display Inconclusive, hide stale results, clear email previews and keep controls usable. Normal-motion unknown/over-limit handling bypasses loading consistently.
- Exactly 100,000 units is accepted; longer input is rejected before cleaning without truncation. Units are combined subject/body UTF-16 string units, not bytes, graphemes or doubled-subject features. Empty input keeps the existing enter-text message; a subsequent legitimate example still works.

A confirmed follow-up bug was fixed: clearing immediately after a scan removed live classes, but four pending explanation timers restored them. Browser checks reproduced this at desktop/mobile. [index.html](../index.html) now cancels pending explanation timers on clearing or replacement; both checks pass. No animation was removed or redesigned.

## Reliable screenshots and comparison

Full-page idle screenshots use reduced motion. Result screenshots capture the scanner section after the synthetic Spam example:

| Width | Original idle | Current idle | Original result | Current result |
| --- | --- | --- | --- | --- |
| 1440 | [PNG](verification/baseline-1440-idle.png) | [PNG](verification/current-1440-idle.png) | [PNG](verification/baseline-1440-result.png) | [PNG](verification/current-1440-result.png) |
| 1024 | [PNG](verification/baseline-1024-idle.png) | [PNG](verification/current-1024-idle.png) | [PNG](verification/baseline-1024-result.png) | [PNG](verification/current-1024-result.png) |
| 768 | [PNG](verification/baseline-768-idle.png) | [PNG](verification/current-768-idle.png) | [PNG](verification/baseline-768-result.png) | [PNG](verification/current-768-result.png) |
| 390 | [PNG](verification/baseline-390-idle.png) | [PNG](verification/current-390-idle.png) | [PNG](verification/baseline-390-result.png) | [PNG](verification/current-390-result.png) |
| 360 | [PNG](verification/baseline-360-idle.png) | [PNG](verification/current-360-idle.png) | [PNG](verification/baseline-360-result.png) | [PNG](verification/current-360-result.png) |

All **10 original/current pairs match byte-for-byte** in the final run. Full-page widths are independently read from PNG headers, rather than relying only on JavaScript viewport values. Images were visually inspected at desktop, tablet and narrow mobile widths, showing complete layouts without the previous clipping/blank-tail defect. Scanner-section captures intentionally have smaller widths than the full viewport.

The first standalone run had a transient 360px idle mismatch; repeats matched all ten pairs. Its exact cause was not established and it was not presented as a product defect. Two subsequent timer checks failed before the confirmed fix. The final run passes all checks. The three unreliable integrated-browser screenshots were removed only after all 20 valid replacements and a successful comparison existed.

## Reproduction

From the repository root in PowerShell, after configuring the interpreter and supplying separately installed Playwright tooling:

```powershell
$env:HAMMER_PYTHON = 'C:/Python315/python.exe'
node --test tests/phase1.test.cjs
$env:HAMMER_PLAYWRIGHT = '<temporary-tools-folder>/node_modules/playwright'
# Optional HAMMER_BROWSER overrides the installed Chrome executable path.
node tests/browser-verification.cjs
git diff --check
```

## Remaining scope and approval boundary

No standalone browser blocker remains. This is one desktop Chrome engine with simulated widths, not physical iOS/Android, cross-browser or comprehensive accessibility certification. External webfont appearance, live hosting headers and dependency vulnerabilities remain unverified. Dataset quality/licensing, leakage, calibration, broad sklearn parity and metric reproduction remain documented Phase 3 work.

Phase 1 verification is complete and ready for approval. No retraining, model replacement, design change, new feature, React migration, commit, push, merge or deployment occurred.
