# Original HAMMER UI restoration ? 2026-12-02

## Status and recovery

Phase 6B is stopped and Phase 6C suspended. Branch `feature/flagship-upgrade`, HEAD `03adf5f4b914141144d437d288ac14d0124a3b36`. Live read-only remote verification found both main and feature branch at this commit. The rejected redesign was entirely uncommitted; no redesign commit was pushed. No reset, history rewrite, commit, push or deployment was performed.

Before restoration, all 87 modified/untracked files were copied and SHA-256 verified in [the recovery snapshot](archive/rejected-phase6b-2026-12-02/README.md). Its manifest, binary tracked patch and exact files preserve the rejected design and prior documentation/screenshots. Identified inactive redesign CSS, fonts, browser harness and Impeccable metadata were moved into the archive; no unrelated untracked files were deleted.

## Restored appearance and source integrity

Restored original navigation, hero, typography, palette, branding, backgrounds, signature hammer and replay, decorative effects, layout and footer from `03adf5f`. All 35 tracked application/model/dependency files match that reference after normalizing Git working-tree line endings; see [integrity evidence](ui-restoration/source-integrity.json). All existing intelligence engines, scanner lifecycle, highlighting, privacy safeguards and threshold therefore remain intact. No incremental enhancements were implemented.

Model SHA-256: `059f1cf6c56a0dd81d75bab90ff8b6c90e554756008e60e1c19f1dd5335da8ce`. Classification remains `probability >= 0.5`. Python preprocessing/exported-model scoring parity passes. No model training or replacement.

[Desktop restoration](ui-restoration/restored-1440-no-preference.png), [mobile restoration](ui-restoration/restored-390-no-preference.png), [all ten captures and measurements](ui-restoration/captures.json). Five widths: 360, 390, 768, 1024, 1440; fresh contexts for normal/reduced motion. These are restoration evidence, not replacement approved golden images. Standalone captures block external font requests for deterministic privacy-controlled testing; original Google Fonts startup links are restored, so captures use fallback typography where unavailable. Counters/ambient effects can be sampled mid-animation.

## Verification

- Unit/regression: 14 Node tests + 35 Vitest tests = **49 passed, 0 failed**.
- TypeScript strict check: passed.
- Production build: passed. Existing Vite notices about classic model/spam script tags remain expected.
- Phase 4A browser suite: passed at all five widths, including hammer replay.
- Phase 4B browser suite: passed at all five widths.
- Phase 4C browser suite: **205 passed**, ten fresh contexts, five widths and both motion modes. Covers local HTML/metadata/QR, keyboard interaction, network isolation and scanner lifecycle. Evidence output: local Temp `hammer-phase4c-YlOzjz`.
- Original visual/functional regression suite: **414 passed, 0 failed, 0 errors**. All 25 screenshot comparisons pass (50 captures), covering five widths, normal/reduced motion, scanner states and original-region visual parity against the preserved Phase 1 reference. Phase 4 additions are tested separately by the intelligence suites. [Full result JSON](ui-restoration/phase2-results.json); original PNG pairs remain in local Temp `hammer-phase2-FXppWe`.
- Git whitespace check: passed.

The only retained browser-harness change sends Phase 4C evidence to a fresh temporary directory, or refuses an existing explicit output directory. Assertions are unchanged; committed screenshots cannot be overwritten accidentally.

## Limitations and proposals ? approval required

The original appearance is mandatory. Frontend Design and Impeccable may enhance it, never replace its palette, typography, branding or overall layout without explicit approval. Historical Cobalt & Steel briefs/reports are marked rejected; the roadmap and active design/product context now reflect this decision.

1. Fix the original 1024px offscreen reveal overflow: the unrevealed right scanner card extends document width to 1055px before entering view. Body overflow is hidden, but measurement flags this in both motion modes. Preserve the original entrance and layout while containing its paint bounds.
2. Improve mobile scan completion: bring the real verdict into view and provide an accessible completion announcement without moving the original layout or inventing security stages.
3. Refine mobile bottom navigation/CTA/Clear spacing and touch targets within the existing composition.
4. Refine hammer replay/scan/result transitions and verify preference changes, repeated scans and Clear cancellation; preserve the signature artwork, timing intent and reduced-motion behavior.
5. Improve spacing and expandable evidence readability within existing result panels for basic-to-expert progression.

None of these proposed changes has been implemented. Phase 4D remains unauthorized.
