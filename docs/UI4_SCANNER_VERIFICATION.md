# UI-4 ? Scanner UI and interaction verification

Completed for visual approval. Branch feature/flagship-upgrade, HEAD ae1112f. Approved landing enhancements, realistic hammer, original identity and all pre-existing uncommitted work were preserved. No design skills, new dependencies, commits, pushes, deployment or Phase 4D work.

## Changes

- [Scanner component](../src/scanner/Scanner.tsx): keyed character feedback, combined subject/body raw-character count, near-limit warning at 95,000 and over-limit feedback above the existing 100,000 UTF-16-unit limit. No input truncation or model-threshold change. Inputs are associated with the limit/error text; model failures do not mark otherwise valid text invalid.
- Native attachment/QR controls now have clear drop targets, file-selection feedback and keyboard-accessible controls. Dropped attachments pass **metadata only** into the existing first-20-files analysis (21st entry retained as the existing truncation sentinel). QR drops use the existing bounded local decoder and generation guard. Non-file drops preserve selected evidence; busy/decoding drops cannot replace active evidence. Nothing is executed or opened.
- [Additive scanner stylesheet](../src/scanner/scanner-ui.css): focus corner accents and borders, animated counters, controlled button press/shine, idle/clear transitions, readable error/inconclusive treatment, upload/drop feedback and explicit results focus. Original base CSS and result/hammer animations are retained. New animations honor the existing reduced-motion rule.
- Completed results and inconclusive evidence receive focus; stacked layouts scroll directly to the output using smooth motion or instant movement for reduced motion. A mobile Back to email control returns focus to the subject. Clear removes retained text/evidence immediately and keeps original busy-Clear behavior. No delayed privacy cleanup was added.
- [Scanner lifecycle](../src/scanner/useScanner.ts): replaced the old timed Cleaning/Extracting/Scoring messages with the honest **Preparing local results...** presentation state. Analysis remains synchronous and local; the existing 2-second normal-motion presentation delay and immediate reduced-motion completion remain. No progress percentages or fictional processing stages were introduced.
- Fixed the 1024px offscreen reveal overflow locally: zero-minimum grid tracks plus clipping only while original card reveals are unfinished. Normal shadows return when reveals finish; no global overflow suppression was added.

The landing browser harness only gained an optional fresh output directory to preserve approved evidence. Existing functional assertions are unchanged.

## Actual verification

| Suite | Result |
| --- | --- |
| Existing Node/Vitest unit tests | **49 passed, 0 failed** (14 + 35) |
| New scanner UI browser suite | **253 passed, 0 failed**, Chrome 158.0.8127.108 |
| Existing landing browser checks | **156 passed, 0 failed** |
| Existing hammer geometry suite | **71 passed, 0 failed**; 3,005 sampled poses |
| Phase 4A browser regressions | Passed at five widths; includes keyboard hammer replay/network isolation |
| Phase 4B browser regressions | Passed at five widths |
| Phase 4C browser regressions | **205 checks passed**, five widths and both motion modes |
| Typecheck and production build | Passed; existing Vite classic model/spam script notices only |
| Editor diagnostics and Git whitespace | No errors / passed |

Widths: **360, 390, 768, 1024, 1440px**, normal and reduced motion. New scanner coverage includes focus, raw count, empty input, unknown-vocabulary inconclusive output, 100,001-character validation, native keyboard upload expansion, drag feedback, metadata drop, non-file drop retention, local PNG QR drop/decode, truthful busy message, spam/legitimate predictions, completed-result focus, mobile result discovery/back navigation, clear/rescan, retained-content cleanup, reduced motion and network isolation. Existing Phase 4C tests also exercise native file selection and untrusted HTML safeguards.

**Overflow measured before/after at 1024px: 1055px ? 1024px**, in both motion modes. Initial document and completed-result overflow assertions pass at all five widths. No blanket html/body clipping was introduced.

**80 screenshots**: before/after idle, scanning and completed states, plus enhanced error, inconclusive and upload/drop states. Normal/reduced cases use fresh HTTP browser contexts. External startup fonts are blocked consistently; QR may load its own local JavaScript chunk, but no email/evidence analysis is sent externally. No new approved screenshot goldens were established.

[Scanner results](scanner-enhancement/results.json) ? [Landing results](scanner-enhancement/landing-check/results.json) ? [Hammer results](scanner-enhancement/hammer-check/results.json) ? [Phase 4C results](scanner-enhancement/phase4c-results.json)

## Before / after review

[Desktop before](scanner-enhancement/before-1440-reduce-idle.png) ? [Desktop after](scanner-enhancement/after-1440-reduce-idle.png)

[Mobile before](scanner-enhancement/before-390-reduce-result.png) ? [Mobile completed result](scanner-enhancement/after-390-reduce-result.png) ? [Upload/drop feedback](scanner-enhancement/after-390-reduce-upload.png) ? [Inconclusive](scanner-enhancement/after-390-reduce-inconclusive.png)

Desktop idle/result, mobile upload and mobile completed-result captures were visually inspected. Original two-column desktop / stacked mobile composition, palette, typography and branding remain. Before-source/build snapshots are kept in the evidence directory. Previous landing and hammer screenshots were preserved; reruns used separate directories.

## Integrity and limits

[Integrity evidence](scanner-enhancement/integrity.json): original base CSS, Shell/hammer geometry and hammer stylesheet, model and classifier match HEAD. Landing stylesheet matches the approved checkpoint. Intelligence engines and dependencies are untouched. Production model SHA256 remains **059f1cf6c56a0dd81d75bab90ff8b6c90e554756008e60e1c19f1dd5335da8ce**; decision threshold remains probability >= 0.5. Existing Python/JavaScript parity tests pass.

No new animation timers/listeners were added to the scanner; focus follows actual sequence changes, and file-drop highlight resets on leave, drop and Clear. Character/state animations use bounded transforms and opacity; existing scan beam/result animations are preserved. Headless browser delivery is observational, not a physical-device performance guarantee. Other browser engines/physical mobile GPUs remain unverified. The legacy full-page Phase 2 original pixel/timed-message expectations were not updated or weakened; targeted current scanner, landing, hammer and intelligence suites verify this intentionally changed UI.

Stop for visual approval. No further feature or Phase 4D implementation is authorized.
