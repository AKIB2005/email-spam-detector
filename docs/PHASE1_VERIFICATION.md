# Phase 1 verification — focused follow-up, 2026-11-30

## Latest verification addendum: 2026-11-30

This section supersedes repository-state and completion claims in the historical report below. At entry, branch was `feature/flagship-upgrade`, HEAD `5eeb31a` (Phase 1 stabilization), with no staged changes. Six tracked files were already modified: ignore rules, README, HTML entrypoint, both JS test harnesses and deployment configuration. Untracked files already contained React/TypeScript source, Vite configuration, package manifest/lock, Phase 1 reference HTML, Phase 2 browser harness and screenshot/JSON evidence. Tracked changes and untracked source/config/test files were inspected; generated PNG/JSON evidence was inventoried. The existing Phase 2 report itself contains two failed checks and is not fresh evidence for this pass. No existing work was discarded or migration implementation added.

The reference HTML matches `5eeb31a:index.html` after CRLF normalization (raw bytes differ). Its inline-syntax test therefore verifies the Phase 1 reference, **not the migrated entrypoint**. All 14 regression tests were reviewed individually against the table below. Their assertions remain meaningful for the Phase 1 contract: production model bytes, synthetic labels, seven complete original-output comparisons, blank input, unsupported evidence, invalid entities, malformed text, exact 99,999/100,000/100,001-unit boundaries, independent TF-IDF arithmetic and threshold equality, invalid models, three inline scripts, seven Python parity rows and two documented preprocessing differences. No test edits were needed in this pass. These remain synthetic regression tests, not dataset evaluation or proof of DOM security.

Raw model bytes were independently read from `d7ef449`, `5eeb31a` and disk, compared for equality and hashed with Node crypto; PowerShell SHA-256 additionally confirmed disk/build equality. All model digests are `059f1cf6c56a0dd81d75bab90ff8b6c90e554756008e60e1c19f1dd5335da8ce`. Built inference bytes also equal disk inference bytes. Original and stabilized source both use `probability >= 0.5`; the explicit equality fixture passes. No training/model edits occurred.

### Fresh browser evidence

The harness now supports `HAMMER_VERIFY_PHASE1=5eeb31a`, serving the stabilized application's three files directly from Git, alongside original `d7ef449`, using a loopback HTTP server. This avoids silently testing the migrated working tree as Phase 1. Fresh contexts are created for each version/width, with 900px height, scale factor 1 and identical external-request blocking/system fonts. Standalone headless Chrome version: **158.0.8127.89**. The integrated/shared browser was not used and no sharing blocker remains.

The final reproducible Phase 1 run returned **103 passed, 0 failed, 0 page errors**. [Machine results](verification-followup/results.json) identify both commits and record all 20 screenshot dimensions/hashes. [Captures](verification-followup/) contain original/current idle and scanner-result images at **1440, 1024, 768, 390 and 360px**. All ten pairs match byte-for-byte. Desktop/tablet full-page and narrow-mobile scanner captures were visually inspected. The first temporary-runner pass also returned 103/0/0; the checked-in harness path reproduced it. Old captures were retained; no unreliable screenshot attempts were deleted in this pass.

Checks cover responsive columns/navigation, card/input bounds and document overflow in idle/result states at every width; reduced-motion result animations, immediate unlocked results and exact plaintext highlighting; normal-motion hammer replay, loading locks/sweep and result rise/unlock at 1440/390px. Both Space and Enter hammer replay were exercised. Current unsupported vocabulary, Chinese text, invalid numeric entities and over-limit inputs clear stale results/previews and leave controls unlocked; normal-motion unsupported scans bypass cosmetic loading. Exactly 100,000 units produces a result without horizontal overflow at every width, followed by clear/empty error and successful ham recovery. The limit counts combined raw subject/body UTF-16 code units before trim/preprocessing, with no silent truncation. JavaScript motion preference is sampled at load; live preference switching is not certified. Motion behavior at the other three widths is not independently certified by the normal-motion checks.

Separately, the **existing migrated working tree** was rebuilt without source changes and tested over HTTP using the existing default harness. It returned **102 passed, 1 failed, 0 page errors**. [Working-tree evidence](phase2-regression/results.json) and 20 captures are retained. The failure is exact original/current PNG equality for **390px/result**; the other nine pairs match. Visual inspection found similar composition, but the cause of the byte mismatch was not established. This is an observed verification failure, not a browser-access blocker or permission to begin Phase 2 fixes. The committed Phase 1 success must not be applied to this dirty tree.

### Final commands and scope

`npm.cmd test` with `HAMMER_PYTHON=C:/Python315/python.exe`: **14 Phase 1 tests + 9 existing React tests passed**, no skips. Node **26.12.1**, Python **3.15.0**. `npm.cmd run build` passed strict typecheck and build; Vite emitted notices about intentionally separate classic model/inference scripts. `npm` via PowerShell was blocked by script execution policy; `npm.cmd` succeeded without changing policy. Editor diagnostics: no errors. Final `git diff --check`: passed (only Git LF/CRLF notices).

Reproduce committed Phase 1 browser checks with `$env:HAMMER_VERIFY_PHASE1='5eeb31a'` then `node tests/browser-verification.cjs`. Remove that environment variable to verify an already built migrated tree; its output goes to a separate directory. Playwright was already installed locally; no dependency installation was performed.

Only documentation and the verification harness were intentionally edited in this follow-up; new browser evidence was retained. Existing React work was preserved. No retraining, design changes, new application features, commit, push, merge or deployment occurred. Dataset/provenance/calibration limitations remain Phase 3. Browser coverage remains one desktop Chrome engine with simulated widths and blocked webfonts; physical devices and other engines were not tested. **Committed Phase 1 passes; the dirty migrated tree has an unresolved screenshot comparison failure. Stop here before further Phase 2 work.**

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
