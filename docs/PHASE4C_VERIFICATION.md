# Phase 4C verification

Verified locally on 2026-12-02. Phase 4C only; Phase 4D has not begun.

## Resumed state

The working directory was `C:/Users/BEAST/Desktop/email-spam-detector`, branch `feature/flagship-upgrade`, remote `https://github.com/AKIB2005/email-spam-detector.git`. HEAD was `441b3a0` (Phase 4A), following `5b9a6bc`, `85c5c7e`, `71b977f` and `5eeb31a`. Phase 4B implementation and verification existed as uncommitted files. No partial Phase 4C implementation was found. Existing ML documentation/training changes, Phase 2 evidence changes, Phase 4A visual evidence and Phase 4B work were preserved. No commit, push, merge or deployment was performed.

## Implementation

- [contentIntelligence.ts](../src/scanner/contentIntelligence.ts): inert template parsing; displayed/destination host mismatch, active markup, event handlers, inline hidden content, forms/password fields and remote-image indicators. Decoded absolute HTTP(S) destinations reuse existing URL intelligence; protocol-relative destinations are interpreted as HTTPS and displayed as such. Input is bounded to 100,000 UTF-16 code units, 2,000 elements and 50 findings; limits are disclosed. Template content never enters the live DOM.
- Attachment analysis accepts selected filename/size/declared MIME metadata only, first 20 files. It flags selected active/macro extensions, multiple extensions, direction controls, archives, limited extension/MIME mismatches and empty/large files. Neither file bytes nor archive contents are read by this analysis. Files with no indicators are not declared safe.
- [localQr.ts](../src/scanner/localQr.ts): local PNG signature/dimension checks followed by native image decoding, bounded canvas pixels and jsQR. One PNG up to 2,000,000 bytes, 2048 pixels per side, 4,000,000 pixels, 8192 decoded characters; first decoded QR only. No camera, remote images, automatic navigation or attachment execution. Bitmap resources are closed after decoding.
- [useLocalEvidence.ts](../src/scanner/useLocalEvidence.ts): local selection state, progress/errors, generation checks that discard stale asynchronous results after replacement, Clear or unmount. Check is disabled while decoding. Existing busy-scan Clear behavior is preserved. Scan results snapshot evidence separately from ML inputs.
- [ContentPanels.tsx](../src/scanner/ContentPanels.tsx), [Scanner.tsx](../src/scanner/Scanner.tsx), [useScanner.ts](../src/scanner/useScanner.ts) and [phase4c.css](../src/scanner/phase4c.css) integrate dedicated HTML, attachment and QR panels, native disclosure controls, labels, keyboard focus and local selection. The existing generic Phase 4B panel accepts an optional description. Metadata/QR-only scans explicitly have no classifier verdict. Inconclusive/model-error paths still expose available local evidence.

Dependencies: one production dependency, jsQR 1.4.0, Apache-2.0, no runtime dependencies. Lockfile updated. Installation audit reported zero vulnerabilities; this is not a complete security audit. QR decoder is a separate lazy chunk: 131.21 kB / 48.20 kB gzip in this build. QR fixture was generated locally using a temporary qrcode CLI invocation with the synthetic literal `https://qr.example.invalid/login`; no encoder dependency was added to the application.

## Actual verification

| Check | Result |
| --- | --- |
| `npm.cmd test` with project `.venv` interpreter in `HAMMER_PYTHON` | 14 Node + 35 Vitest tests passed; 0 failed/skipped |
| `npm.cmd run build` | TypeScript strict checking and Vite production build passed |
| `node tests/phase4c-browser.cjs` | 205 assertions passed, 10 fresh standalone Chrome contexts |
| Phase 4A browser regression | Passed all five widths and normal-motion keyboard hammer replay |
| Phase 4B browser regression | Passed all five widths and normal/reduced panel motion checks |
| Full legacy `node tests/phase2-browser.cjs` | 414 passed, 0 failed, 0 errors; 25 screenshot pairs and original timing/geometry checks passed |
| Git whitespace | `git diff --check` passed; existing CRLF conversion notices are informational |

Phase 4C browser: Chrome 158.0.8127.108 over a loopback HTTP production server. Widths 1440, 1024, 768, 390 and 360, each with normal and reduced motion. Checks exercise actual synthetic PNG decoding, URL rule reuse, HTML mismatch/remote-image findings, metadata indicators, existing header/social results, inert evidence, no horizontal overflow, Tab/Enter disclosure access, Clear/file reset, invalid image recovery, unknown vocabulary and repeated legitimate scans. Normal scan sequencing and the existing `rise` entrance remain; reduced motion reports `animation-name: none`. Unit tests additionally cover bounded parsing, Unicode/malformed markup, real QR pixels and no-code image, invalid dimensions, oversized files before byte reads, stale completion after Clear/unmount, metadata snapshots and metadata-only inconclusive behavior.

Evidence: [machine-readable browser results](phase4c-verification/results.json), [screenshots](phase4c-verification/). Fifteen scanner captures: completed state at all ten width/motion combinations plus scanning at all five normal-motion widths. Desktop 1440 and mobile 360 completed captures were visually inspected. These are actual new-panel captures, not pixel-equivalence claims for added content. Legacy screenshot comparison hides the new evidence controls/panels only during its original baseline capture; dedicated Phase 4C checks use their real rendering.

The [final legacy report](phase4c-verification/legacy-results.json) records all 414 passing checks, browser identity, image comparisons, motion styles and geometry. Its 50 original-region screenshots remain in the fresh temporary run directory `C:/Users/BEAST/AppData/Local/Temp/vscode-agent-codex-sandbox-IcPVy2/hammer-phase2-4ewbJQ`; prior evidence directories were not overwritten. The final production build and Phase 4C-specific browser run passed before this legacy rerun; subsequent edits affected only the legacy capture harness and documentation.

The first full legacy run passed 389 checks and failed 25 comparisons, with zero runtime errors. Its exclusion applied only to completed results; the newly added collapsed evidence controls changed card height and therefore the computed transform origin of the decorative border in idle/scanning captures. The capture exclusion now consistently covers all states. Application animations and keyframes were not changed to satisfy the comparator. The final rerun is recorded in the table above. An earlier Phase 4C browser assertion also used the wrong expected legitimate-verdict wording; it was corrected to the existing “Looks legitimate” text before the passing runs.

The next legacy run passed 408/414 checks, with six mobile pixel comparisons failing despite matching geometry and animation styles. Diff images showed stale masked-border paint after the harness shrank the extended cards. The harness now rebuilds paint layers identically in both versions before freezing their canonical animation frame. A focused 390px reduced-motion capture then matched exactly; the full final rerun uses the same treatment. No screenshot tolerance was relaxed and no production styles were changed.

## Model and privacy preservation

Production and built model SHA-256 are both `059f1cf6c56a0dd81d75bab90ff8b6c90e554756008e60e1c19f1dd5335da8ce`. Git model/classifier blobs are `42a84e4c479e2d611a877571f394b857c6d542c9` / `fac1ccc3e28b8924123ae5fa79d22126f7ac0280`, matching the preceding baseline. Classification remains `probability >= 0.5`; preprocessing, model bytes, baseline probabilities and Python/JavaScript parity fixtures pass unchanged. No training or dataset research was performed.

All analysis uses browser memory. No storage, upload, external lookup or email-bearing request was introduced. Browser interception observed zero unexpected requests during all ten Phase 4C contexts; only a same-origin GET for the lazy decoder bundle is permitted. Existing Google Fonts requests at initial page load remain unchanged and are blocked in verification; this is not a claim that the whole page makes no third-party startup requests. Injected remote image/script/form markup was never loaded, submitted or executed. Decoded URLs remain React text, never links.

## Limits

HTML checks are bounded heuristics, not complete browser/MIME/CSS emulation or sanitization for rendering. Relative destinations, external styles, nested template contents and every obfuscation are not comprehensively analyzed. Attachment types are untrusted declarations; there is no antivirus, magic-byte validation, macro extraction, archive expansion or document preview. QR supports selected PNG images only, one decoded symbol; JPEG, PDF, embedded email image extraction, multiple-symbol detection and guaranteed decoding of degraded symbols are outside this implementation. Bounded PNG/QR work runs on the main thread and can pause interaction on slower devices; no universal latency claim is made. Existing font, ML dataset/calibration and multilingual limitations remain. No combined threat score or safety guarantee is added.

Changes add engine/state/panel modules, scoped CSS, unit/lifecycle tests, browser harness, synthetic PNG fixture and this evidence. Existing scanner integration, generic panel description, package manifest/lockfile, legacy capture exclusions and roadmap are updated. Unrelated pre-existing changes remain for separate review.

Phase 4C is ready for review. No Phase 4D work is included.
