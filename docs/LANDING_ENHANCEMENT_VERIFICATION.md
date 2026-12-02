# Landing enhancement ? visual approval checkpoint

Reference: current branch feature/flagship-upgrade, HEAD ae1112f (realistic hammer enhancement). Existing uncommitted roadmap, restoration documents, evidence and Phase 4C output-safety changes were preserved. No commits, pushes or deployment. No design skills or dependencies used.

## Scope

Landing only. Original hero composition, copy, brand, palette, typography, navigation placement and page layout remain. The scanner enhancement checkpoint has **not started**.

- Additive [landing stylesheet](../src/ui/landing.css): original warm background now drifts with transform/opacity rather than animated background-position; no new particles. Faint bounded pointer lighting applies only to fine hover pointers with normal motion.
- Existing hero/stat entrances retain their stagger/delays with shorter travel and a gentler easing curve. Original hammer motion, geometry and timings are untouched.
- CTA hover lift, controlled press and a restrained slower existing pulse; navigation feedback and explicit keyboard focus outlines; footer underline feedback.
- Informational how/model sections retain existing scroll reveals with a gentler 0.75s transition and less blur. Scanner reveals/styles were not modified.
- [Decorations effect](../src/ui/useDecorations.ts): frame-coalesced pointer writes, pointer-leave/media-preference reset and owned listener/frame cleanup. Existing section navigation now announces its actual active link using aria-current. No React render loop or added timers.

Original base CSS, Shell/hammer SVG, hammer stylesheet, scanner files, classifier and model match HEAD; [integrity evidence](landing-enhancement/integrity.json). Model SHA256 remains 059f1cf6c56a0dd81d75bab90ff8b6c90e554756008e60e1c19f1dd5335da8ce; classifier threshold remains probability >= 0.5. Existing regression checks include independent Python/exported-model parity.

## Actual verification

| Check | Result |
| --- | --- |
| Unit/regression | 14 Node + 35 Vitest = **49 passed, 0 failed** |
| Landing browser | **156 passed, 0 failed**, Chrome 158.0.8127.108 |
| Existing hammer browser | **71 passed, 0 failed**; 3,005 sampled poses retain precise contact |
| Phase 4A browser | Passed five widths; scan/clear, malicious URL handling, network isolation and hammer keyboard replay |
| Phase 4B browser | Passed five widths; existing header/social findings preserved |
| Phase 4C browser | **205 checks passed**; all five widths, normal/reduced motion, attachment/QR, scan/clear/rescan, keyboard and network isolation |
| Typecheck / production build | Passed; existing classic model/spam script notices only |
| Git diff whitespace | Passed |

All five widths: 360, 390, 768, 1024, 1440px, normal and reduced motion. Fresh local HTTP browser contexts for each before/after case. **21 landing screenshots** (20 paired cases plus desktop pointer/focus state). [Browser results](landing-enhancement/results.json), [hammer results](landing-enhancement/hammer-check/results.json), [Phase 4C results](landing-enhancement/phase4c-results.json). Existing regression assertions were not changed or weakened. The hammer harness only gained an optional fresh output directory to preserve previous uncommitted evidence.

The landing suite verifies identical settled hero/heading/proof/CTA geometry and typography/foreground/background base values; visible keyboard focus; real section navigation; pointer capability/reduced-motion behavior and cleanup; original Start-to-subject focus; reveal completion; no browser errors; zero post-load interaction requests. External startup fonts are blocked consistently for deterministic captures. No new golden baselines were approved. Original full-page Phase 2 hammer pixel/timing assertions remain unchanged, and were not rerun for this intentionally changed motion checkpoint.

## Visual review

[Desktop before](landing-enhancement/before-1440-no-preference-landing.png) ? [Desktop after](landing-enhancement/after-1440-no-preference-landing.png) ? [Pointer/focus feedback](landing-enhancement/after-1440-pointer.png)

[Mobile before](landing-enhancement/before-390-reduce-landing.png) ? [Mobile after](landing-enhancement/after-390-reduce-landing.png)

Screenshots were visually inspected at desktop and mobile. Differences are intentionally subtle at rest; motion and interaction carry the enhancement. No changes to text, composition, typography, branding or hammer pose.

## Known limitation / next checkpoint

Landing content fits each viewport, and no new document overflow was introduced. **The existing unrevealed scanner card still extends document scrollWidth to 1055px at 1024px in both modes, before and after.** This is not claimed as fixed; scanner styling is deferred until approval. The other four widths fit. Body horizontal overflow remains hidden as before.

CSS transform/opacity background drift avoids the prior animated background-position; pointer lighting is bounded and frame-coalesced, disabled for touch/reduced motion. Existing hammer rAF observations cover the changed ambient layer but are headless observations rather than physical-device FPS certification. Other browser engines/physical mobile performance remain unverified.

Stop here for landing visual approval. Scanner interaction, drag/drop, counter, result-discovery and lifecycle enhancements remain unimplemented. No Phase 4D work.
