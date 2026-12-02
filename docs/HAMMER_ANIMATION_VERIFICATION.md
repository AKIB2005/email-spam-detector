# Hammer motion verification

Only the hammer SVG, its replay guard and scoped animation stylesheet changed. Original base stylesheet, surrounding hero/layout, classifier and intelligence engines are unchanged. Existing uncommitted restoration/documentation work was preserved. No design skills, dependencies, commits, pushes or deployment.

## Geometry and movement

The original top-edge pivot and 95-degree downswing in 72ms caused abrupt motion. At the original impact keyframe the head and vibrating target were misaligned; effects used separate fixed origins.

The grip pivot is P=(40,12). The metal outline ends at SVG y=129 and has conservative half-width 39. With angle a in [0,78deg], translate the rotating SVG vertically by -39*sin(a). Relative to the pivot, the lowest conservative head corner becomes 117*cos(a); therefore its clearance above the target is 117*(1-cos(a)), never negative. The SVG top is the actual plate top minus 129px; the plate height is 84px. At zero degrees the flat striking face is exactly centered on the plate. Effects use that same plate-top expression. No arbitrary impact nudges or viewport-specific offsets.

Anticipation: 0?528ms, 55 to 78 degrees. Accelerating downswing: 528?960ms, 78 to 0 degrees. Immediate controlled rebound: 960?1128ms, 0 to 16 degrees; damped recovery returns to 55 degrees at 2400ms. Target vibration begins after contact and moves down only, avoiding penetration. Six short ballistic sparks, a flattened shockwave, bounded 0.6px blur and restrained warm flash accompany contact. Steel gradients, a bevel, wood grain and a small cast shadow add depth without changing the surrounding identity.

Rapid activation during a running strike is ignored; after recovery click, Enter or Space replays from the matching resting pose. No timers or listeners were added. CSS reduced-motion rules suppress all animation.

## Actual results

- 14 Node + 35 Vitest tests: **49 passed, 0 failed**. Existing test assertions untouched; base CSS preservation test still passes.
- Hammer browser suite: **71 passed, 0 failed**, Chrome 158.0.8127.108. Five widths: 360, 390, 768, 1024, 1440.
- 601 matrix-based geometry samples per width: **3,005 poses**, no penetration, handle never leads head, no angular discontinuity above the tested 4-degree/4ms bound, and metal head within viewport. Exact impact-center error below 0.1 CSS pixel at every width; minimum measured gap 0px.
- Increasing measured downswing velocities: 0.0258, 0.0795, 0.1810, 0.4217 deg/ms.
- Effect origins, keyboard replay, repeated activation, reduced motion, runtime errors and zero post-load network requests checked.
- Phase 4A and 4B browser suites: passed at all five widths. Phase 4C: **205 checks passed** across normal/reduced motion.
- Typecheck, production build and Git whitespace validation: passed. Existing Vite classic-script notices remain.
- Model SHA256 remains `059f1cf6c56a0dd81d75bab90ff8b6c90e554756008e60e1c19f1dd5335da8ce`; threshold remains `probability >= 0.5`. Python/JavaScript parity passes.

55 captures: before/after at anticipation, downswing, impact, rebound and recovery for every width, plus five reduced-motion after captures. [Machine-readable results](hammer-enhancement/results.json). [Before impact](hammer-enhancement/before-390-impact.png), [after impact](hammer-enhancement/after-390-impact.png), [after anticipation](hammer-enhancement/after-390-anticipation.png), [after rebound](hammer-enhancement/after-390-rebound.png). Captures use fresh local HTTP contexts with external fonts blocked. They are review evidence, not approved replacement goldens. Original builds/source are preserved beside the captures.

## Performance and limits

The SVG remains 80x130px, with CSS animation and bounded blur; no animation-loop JavaScript, timers, network requests or particle canvas was introduced. Observational headless maximum frame intervals by width: 360: 109.2ms, 390: 42.3ms, 768: 6.2ms, 1024: 6.6ms, 1440: 18.2ms. The 360/390px runs show scheduling spikes; this does not certify sustained physical-device frame rate. All viewports delivered animation frames throughout the observation. A follow-up sequential, warmed before/after profile at 390px and 1440px measured the same median ~6.1ms and p95 ~6.2ms in both versions. Enhanced maxima were 11.9ms (390px) and 24.2ms (1440px), versus original 72.8ms and 6.9ms respectively. Isolated spikes vary; there is no evidence of a sustained pacing regression in this short headless sample. See [raw performance observations](hammer-enhancement/performance.json). Geometry continuity is verified independently from wall-clock scheduling. Modern Chromium was tested; other browser engines and physical mobile GPUs remain unverified.

Earlier verification failures were corrected: the first origin assertion incorrectly used margin-adjusted offset positions; a replay assertion compared initially unresolved animation start times rather than animation identity. An initial full-CSS edit violated the existing exact-base-CSS test, so changes were isolated to an additive hammer stylesheet and the original stylesheet restored. One browser run was interrupted by rebuilding its served assets; final suites ran against the completed build. No regression assertions were removed or weakened.

The legacy Phase 2 suite embeds original hammer pixel/timing comparisons, so its unchanged old hammer visual expectations are intentionally superseded only for this enhancement by the geometry/frame suite; it was not rerun or altered. Scanner lifecycle tests and Phase 4 browser suites were run. No new approved visual baselines have been established.

Awaiting approval. No further UI enhancement or Phase 4D work performed.
