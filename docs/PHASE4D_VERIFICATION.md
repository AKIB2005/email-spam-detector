# Phase 4D - Unified threat assessment

Status: implemented and verified for visual approval. Phase 5 has not begun. No design skills, dependencies, external APIs, dataset research, retraining, commits, pushes, merges or deployment.

## Initial-state discrepancy and recovery

HEAD ae1112f contained the realistic hammer, but approved landing/UI-4 sources, browser harnesses and their reports were absent from the current checkout. The shared browser and remaining production dist still showed UI-4. Before modification, the entire source tree, modified roadmap/test and original approved production build were preserved under [recovery evidence](phase4d-evidence/recovery/) and [before build](phase4d-evidence/before-build/). Landing CSS was recovered from its saved checkpoint; exact UI-4 overrides were recovered from the surviving compiled CSS. Landing/scanner behavior and functional assertions were reconstructed from the session record. This is recovery of approved work, not a new visual direction. Previous evidence was preserved. Missing original landing/UI-4 reports are not claimed to have been read.

## Deterministic policy - hammer-local-v1

[Pure assessment engine](../src/scanner/threatAssessment.ts), independent of React. Inputs are existing ML, URL, header, social, HTML, attachment metadata and QR outputs. No new detector or network request. The original ML prediction/probability remains separately rendered and unchanged.

| Family | Cap | Rule groups and strongest weights |
| --- | ---: | --- |
| Model | 20 | Production spam label: 20; legitimate/unavailable: no points. Probability is not rescaled. |
| Links | 25 | Brand/lookalike/userinfo: 12; encoding/obfuscation in the same identity group: 6. IP destination: 10. Display/destination mismatch: 12. Invalid/unsupported protocol: 5 each. Shortener: 5. HTTP/port: one transport group, 3. IDN/depth: one structure group, 3. |
| Sender | 15 | Reply-address/domain/return routing share one group, max 10 (return-only: 3). Display-name mismatch: 10. Duplicate/malformed header group: max 5. Reported authentication failure/error: 3, unverified. Claimed pass: 0; never subtracts points. |
| Requests | 20 | Credential/sensitive request and HTML form share one group, max 18 (form-only: 12). Urgency/threat/authority group: max 5. Secrecy: 12. Payment/reward group: 6. |
| Markup | 20 | Active script/event handler/active scheme share one group: 18. Broad meta/base navigation markup: 3. Hidden content: 5. Remote image: 2. |
| Files | 20 | Active extension/double extension/bidi/MIME disguise share one group: max 18 (active-only 16, MIME-only 8). Archive: 3. Empty/large size: 2. Metadata only; no malware scan. |

Equivalent group IDs use their **maximum**, not sum. Repeated observations, multiple similar URLs/files, and repeated URL evidence in HTML/QR add source attribution but no duplicate points. Up to three sorted distinct evidence snippets are retained per group. This intentionally suppresses repetition across distinct entities too, so message volume cannot inflate risk; it can underrepresent campaign breadth.

Signals are sorted by descending configured weight, then ASCII group ID. Awarded points respect each family cap and remaining global 100-point budget in that order. Contribution totals exactly equal the displayed index, including 0-point capped evidence. Unknown rule codes add no weight and are explicitly disclosed. Weights are hand-set policy choices with no calibration or empirical accuracy claim.

Labels: below 15 = Low observed risk; 15-39 = Moderate risk; 40-69 = High risk; 70+ = Critical risk when at least three non-model families contribute (otherwise High). If no usable ML prediction exists and index <15, label **Insufficient evidence** instead. No label establishes safety or maliciousness.

Coverage states are complete / partial / unavailable / not provided. Truncation or failure in any supplied URL source propagates to combined URL coverage. Absent headers, attachments and QR are not claimed analyzed. Missing evidence never reduces points. Legitimate ML versus contextual risk produces an explicit conflict warning; it does not cancel findings. Only contradictory pass/fail claims for the same authentication method are flagged as conflicting header claims. Different SPF/DKIM outcomes are not treated as contradictions. All pasted authentication remains unverified.

## Lifecycle and safety

Assessment is computed with the actual scan snapshot and retained with completed or inconclusive evidence. Scanning and Clear remove old assessments. React keys use distinct assessment/result prefixes; repeated-scan/Clear regression prevents orphaned prior content. Restored UI-4 retains honest Preparing local results presentation with its original 2-second motion delay and immediate reduced-motion path. No fake stages/progress. All evidence renders as React text; URLs are not links, visited or resolved. Existing inert HTML parsing and bounded QR decoder remain unchanged.

## Verification

Completed against the local production build with standalone Chromium 158.0.8127.108. Unit policy tests cover duplication, overlap, conflict, missing/truncated/failed evidence, authentication semantics, deterministic ordering, caps, insufficient evidence, invalid model probability and unknown codes. A React lifecycle test verifies single assessment replacement and complete Clear cleanup.

| Validation | Actual result |
| --- | --- |
| npm test | 14 Node + 53 Vitest = 67 passed, 0 failed; Python/JavaScript parity included using local .venv |
| Landing browser checks | 156 passed, 0 failed |
| Scanner UI browser checks | 253 passed, 0 failed |
| Hammer geometry checks | 71 passed, 0 failed; 3,005 sampled poses |
| Phase 4A / 4B browser regressions | Both completed successfully at all five widths |
| Phase 4C browser regressions | 205 passed, 0 failed |
| New Phase 4D/UI-5 browser checks | 252 passed, 0 failed |
| TypeScript / production build | Both passed; existing classic-script Vite notices remain |
| git diff --check | Passed |

All five widths (360, 390, 768, 1024, 1440px) and normal/reduced motion were exercised. The new review used 20 fresh contexts across preserved before-build and current build, producing 160 screenshots. Checks cover result discovery, no horizontal overflow, focus/disclosures, native nested keyboard scrolling, attachment/QR workflows, clear/rescan, inert content, neutral conflict-panel tint and no external analysis requests. Existing functional assertions were retained. No visual goldens were replaced.

Raw results: [review](phase4d-evidence/review/results.json), [landing](phase4d-evidence/landing-final/results.json), [scanner](phase4d-evidence/scanner-final/results.json), [hammer](phase4d-evidence/hammer-final/results.json), [Phase 4C](phase4d-evidence/phase4c-results.json). Screenshot examples: [desktop before](phase4d-evidence/review/before-1440-no-preference-suspicious.png), [desktop after](phase4d-evidence/review/after-1440-no-preference-suspicious.png), [mobile after](phase4d-evidence/review/after-390-reduce-breakdown.png). Capture framing follows actual focus/scroll state; these are review evidence rather than pixel-identical golden comparisons.

[Integrity evidence](phase4d-evidence/integrity.json) verifies unchanged model, inference script, six intelligence/evidence modules, original base styles, shell, hammer CSS and dependency manifests. Production model SHA-256: `059f1cf6c56a0dd81d75bab90ff8b6c90e554756008e60e1c19f1dd5335da8ce`. Original 0.5 classification threshold and baseline probabilities pass regression tests.

Main additions: pure assessment engine/tests, ThreatSummary, consistency styles, browser review harness and these three reports. Integration modifies scanner state/results, accessible explanation previews and imports. Recovered approved landing/scanner sources and test harnesses are documented above; unrelated archives remain intact. Branch remains feature/flagship-upgrade at ae1112f with uncommitted changes.

Limitations: Firefox runtime is blocked because its Playwright executable is absent; standard scrollbar fallback is authored but not runtime-verified. Physical touch devices, OS high contrast and GPU performance were not independently certified. Headless timing observations are not a performance guarantee. Existing Phase 4A-4C detector limitations remain; statistical correlation between ML and heuristics is bounded but not eliminated by these policy caps. Authentication claims are untrusted and not independently verified. No threat-detection accuracy or calibration is claimed. Await visual approval before Phase 5.
