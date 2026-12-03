> HISTORICAL ? Cobalt & Steel was rejected on 2026-12-02. Implementation has been restored to the original Phase 4C frontend. This document does not authorize further work or establish visual baselines.

# Phase 6B — Cobalt & Steel

Completed locally 2026-12-02 on `feature/flagship-upgrade`, starting HEAD `03adf5f`. No commit, push, deployment, Phase 6C or Phase 4D implementation. The working tree began with only the prior untracked Phase 6A brief/captures; those were preserved. The user approved both audiences, the graphite refinement and two independent read-only reviewers before implementation.

## Critique and scope

The independent critique completed before application edits; [the updated 6A brief](PHASE6A_DESIGN_BRIEF.md) records both agents, 15 individual findings, 24/40 Nielsen assessment, detector/browser evidence and disposition. Reviewer A: `/root/design_review`; B: `/root/evidence_review`. Both used the global skills/references, remained read-only and did not see one another's findings before synthesis.

6B incorporates truthful assessment copy, visible text navigation, removal of mobile fixed-navigation overlap, a readily available primary action, distinctive type and a quiet surrounding rest state. Scanner result discovery, artificial timeline, evidence grouping and error presentation remain 6C/6D. Suggested draft persistence was declined because retention was not authorized.

Implemented: graphite/cobalt/steel tokens, self-hosted Public Sans and Barlow Condensed, asymmetric landing, preserved signature hammer, responsive in-flow navigation, feature presentation, useful privacy/footer copy, qualified historical model metrics, bounded entrances and focus/skip navigation. The new [stylesheet](../src/ui/phase6b.css) follows the preserved original CSS in the entry point. One dark theme ships; light reading surfaces remain a future possibility, avoiding theme state/dependency complexity.

## Changes

- [Shell](../src/ui/Shell.tsx): landing, branding, navigation, capabilities and footer. Existing hammer DOM, event handlers and replay keyframes retained.
- [Phase 6B styles](../src/ui/phase6b.css): tokens, local faces, layout, focus, quiet ambient layers and responsive entrances. The global primary-action color is flat cobalt, preventing the old hard-coded orange gradient from blending into the new blue token. Scanner handlers/structure are untouched. `min-width:0` and clipped horizontal reveal overflow fix a tablet issue caused by the wider wrapper/font system.
- [Entry](../src/main.tsx), [HTML](../index.html): correct CSS order and removal of external font-service links. The existing classic model/inference asset contract stays intact.
- [Model presentation](../src/ui/ModelReport.tsx): qualify exported metrics, unverified provenance and probability limitations; no metric or model value changed.
- Three original WOFF2 assets, 127,756 bytes total, with complete upstream [licenses and provenance](../src/assets/fonts/README.md). No package/dependency changes.
- [PRODUCT.md](../PRODUCT.md), [DESIGN.md](../DESIGN.md), local Impeccable surface/extension metadata and [roadmap](UPGRADE_ROADMAP.md) record approved scope and actual system. Documentation was written by the parent so both reviewers stayed read-only. No account/cloud report synchronization was used.
- [New browser checks](../tests/phase6b-browser.cjs); existing Phase 4A/B/C harness servers accept local WOFF2 with the correct MIME type. B/C wait for startup fonts before monitoring analysis requests; zero-analysis-request assertions remain strict. Phase 4C uses a fresh temporary evidence directory instead of overwriting the committed report.

## Actual results

| Verification | Result |
| --- | --- |
| `npm.cmd test` with project `.venv` in `HAMMER_PYTHON` | 14 Node + 35 Vitest passed; zero failures/skips |
| `npm.cmd run build` | Strict TypeScript check and Vite build passed |
| `node tests/phase6b-browser.cjs` | **240 passed**, zero failures, ten fresh Chrome contexts |
| `node tests/phase4a-browser.cjs` | Passed five widths plus keyboard hammer replay |
| `node tests/phase4b-browser.cjs` | Passed five widths and normal/reduced panel motion |
| `node tests/phase4c-browser.cjs` | **205 passed**, five widths × both motion preferences |
| `git diff --check` | Passed |
| Production model SHA-256, source and build | `059f1cf6c56a0dd81d75bab90ff8b6c90e554756008e60e1c19f1dd5335da8ce` |

Final candidate run: [results](phase6b-candidate/run-1796226856379/results.json). Standalone Chrome 158.0.8127.108; proper loopback HTTP server, viewport height 900px; widths **1440, 1024, 768, 390, 360**, each normal/reduced motion. All 30 final PNG captures were produced by successful screenshot calls; landing, features and footer at each width/motion. Parent inspected representative desktop/mobile/feature/footer frames across the capture passes, and reviewers inspected desktop/tablet/mobile candidates. Earlier attempt/candidate directories were removed only after the final successful replacement run. All Phase 6A before captures remain intact.

The 240 checks verify loaded local fonts, title/headline/CTA, visible navigation, no overlay navigation, above-fold primary action, skip-link keyboard access, scanner focus, original 93% spam fixture, highlighting, Clear/rescan, legitimate classification, inconclusive handling, hammer Enter/Space replay, reduced motion, no horizontal overflow, zero page errors, zero missing assets and zero third-party requests including startup. No email-bearing requests occur. Each text-scan sequence observes zero network requests. Phase 4C additionally exercises real QR decoding, inert HTML, local evidence and existing engines. No extracted URLs were opened.

The old Phase 2 exact-image/style suite remains unchanged as historical parity evidence. It is not claimed to pass an intentionally redesigned interface. No assertion was deleted, tolerance relaxed, new look hidden or golden overwritten to manufacture parity. The original stylesheet/reference and all functional unit coverage are retained. Candidate screenshots require separate user approval before becoming visual baselines.

## Before / after

| View | Before | Final candidate |
| --- | --- | --- |
| Desktop | [1440 reduced](phase6a-before/1440-reduce-landing.png) | [1440 reduced](phase6b-candidate/run-1796226856379/1440-reduce-landing.png) |
| Mobile | [390 reduced](phase6a-before/390-reduce-landing.png) | [390 reduced](phase6b-candidate/run-1796226856379/390-reduce-landing.png) |
| Narrow mobile | [360 reduced](phase6a-before/360-reduce-landing.png) | [360 reduced](phase6b-candidate/run-1796226856379/360-reduce-landing.png) |

These are review candidates, not an approved new baseline. Before captures blocked the former external font provider and used fallbacks; final captures verify the actual locally hosted faces. This difference is intentional and disclosed.

## Finish review, accessibility and performance

Reviewer A's finish disposition: **ship at Phase 6B scope**, no material design blocker. Reviewer B's targeted source detector on `src/ui/` returned zero findings; rendered logo has no gradient/animation and the former navigation stripe is inactive. Historical base-CSS detector matches remain preserved; scanner verdict bounce belongs to 6D, not this scope.

Selected computed contrast ratios at 390/1440: primary CTA **5.59:1**, subtitle **11.74:1**, muted privacy **8.91:1**, active navigation **11.48:1**, cobalt-panel heading **6.51:1**. All exceed 4.5:1; this is not a complete WCAG audit. Normal navigation and CTA are keyboard accessible; motion preference is honored at load. Live preference changes remain uncertified.

CSS `zoom:2` stress at 1440 had no overflow. At 390 it produced a 569px document and header overflow at an effective width around 195px. This is not native browser zoom testing or evidence of a 320px reflow failure; extreme-width robustness, full native zoom, screen reader and physical-device verification remain 6E work. Mobile result landing remains the known 6C priority, even though navigation no longer obscures controls.

Ambient particles/background/logo/CTA loops are visually suppressed; the replayable 2.4-second strike remains. Existing memoization and scoped effects are unchanged. Final built main JS **267.44 kB / 84.71 kB gzip**, CSS **47.29 kB / 10.89 kB gzip**; lazy QR chunk **131.21 kB / 48.20 kB gzip**. Fonts are 127.76 kB uncompressed total, loaded locally. A short Phase 4A frame sample observed 132 intervals with a 6.7ms maximum in headless Chrome; it is not a device performance guarantee. No new runtime dependency or architectural rewrite.

## Verification corrections and limits

Initial local font downloads failed in the restricted shell; the approved elevated static-asset download succeeded. An initial CSS import-order problem prevented the intended tokens/font use; moving the new stylesheet after the original fixed it. A browser assertion sampled the percent tween before completion; it now waits for the existing completed 93% value. Tablet reveal overflow was reproduced and contained without changing its keyframes/state. B/C network harnesses initially counted startup font requests; they now settle fonts before analysis monitoring. All final counts above are actual passing reruns.

Impeccable's `first-viewport` capture command was attempted against the real localhost server but failed with browser protocol connection-closed errors (`10054` / `Target.createTarget`). Existing standalone Playwright/installed Chrome completed the captures and interactions instead; no success is claimed for the failed launcher and no Playwright MCP was used. Prior formal browser injection succeeded only in headless review; no visible Human overlay was claimed. Review/test browser servers were closed after use, including the parent's temporary audit server.

No model/training/threshold changes, no new intelligence, no risk aggregation, no authentication/database/API and no application data retention. Phase 6B is ready for user review. **Stop before Phase 6C.**
