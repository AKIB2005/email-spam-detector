> HISTORICAL ? Cobalt & Steel was rejected on 2026-12-02. Implementation has been restored to the original Phase 4C frontend. This document does not authorize further work or establish visual baselines.

# HAMMER 2.0 — Phase 6A audit and proposed direction

Status: direction approved with the dark graphite refinement below; Phase 6B authorized. Candidate visuals are not approved regression baselines. Phase 6C–6E and Phase 4D remain deferred.

## Approved refinement and completed independent critique

Audience confirmed: everyday users **and** analysts, with a clear basic-to-expert progression. Cobalt & Steel now uses premium dark graphite, cobalt and steel, with a recognizable refined hammer. The initial light proposal below is historical, superseded by this refinement. A light reading surface may be useful later, but adding a theme toggle/state doubles visual QA without helping this 6B milestone; ship one intentional dark system.

Method: dual-agent, A `/root/design_review`, B `/root/evidence_review`, both read-only and isolated, authorized by the user. A reviewed source and eight before captures without detector or previous brief; B independently ran detector and reviewed six captures plus a standalone browser injection. Critique completed **before application implementation**. The design assessment is 24/40: status 3, real-world match 2, control 2, consistency 3, prevention 2, recognition 2, efficiency 3, minimalism 2, recovery 2, help 3. Moderate landing/high dense-result cognitive load; hammer creates the opening peak, mobile result discovery creates the main emotional valley. These are interface judgments, not security scores.

| ID | P / heuristic | Independent finding | Decision |
| --- | --- | --- | --- |
| F1 | P1 / H2,5 | Prevention/blocking implied by landing copy | Correct in 6B: checking/understanding email only. |
| F2 | P2 / H6 | Icon-only destination recognition | Visible text links in 6B. |
| F3 | P2 / H3,8 | Fixed mobile nav overlaps Clear and 360px landing CTA | In-flow responsive nav in 6B. |
| F4 | P2 / H8 | Too many competing hero treatments | One large typographic composition and signature strike in 6B. |
| F5 | P2 / H8 | Continuous ambient effects compete | Quiet surrounding rest state in 6B; preserve hammer. |
| F6 | P2 / H8 | Orange/brown palette does not match approved foundation | Shared graphite/cobalt/steel tokens in 6B. |
| F7 | P3 / H8 | Weak typographic identity | Locally hosted display/body roles in 6B. |
| F8 | P2 / H4 | Start Scanning versus Check email | Landing action uses Check email; scanner action unchanged. |
| F9 | P2 / H7 | Delayed CTA, artificial scanner timeline | Promptly usable CTA in 6B; scanner timing deferred 6C. |
| F10 | P1 / H1 | Mobile verdict below input | Required 6C result landing; do not silently implement scanner redesign in 6B. |
| F11 | P2 / H3,5 | Example/Clear can replace input without undo | Review in 6C; no new undo/persistence feature in 6B. |
| F12 | P2 / H2 | Dense technical wording/repeated evidence | Progressive disclosure in 6D; engines unchanged. |
| F13 | P2 / H3 | Reload loses memory-only draft | Persistence suggestion declined: privacy-sensitive retention is not authorized. Memory-only behavior is intentional. |
| F14 | P2 / H9 | Developer-oriented failure copy | Defer scanner recovery presentation 6C. |
| F15 | P2 / H10 | Local reassurance lacks capability boundaries; technical footer | Clear privacy/limitation text and useful footer in 6B. |

Next score points: H1 F10→4; H2 F1/F12→3; H3 F11/F13→3 (persistence is intentionally declined, not automatically a defect); H4 F8→4; H5 F1/F11→3; H6 F2→3; H7 F9→4; H8 F4/F5→3; H9 F14→3; H10 F15→4. Strengths to keep: keyboard replay, labeled inputs/shortcuts, real local evidence and reduced motion. Persona risks: first-time users expect blocking; low-vision/touch users struggle with hidden labels/overlap; analysts must traverse repeated evidence and artificial delay. The user has resolved the reviewers' creative questions: the hammer should read as precise tooling and the opening promise should describe assessment.

B's source detector returned 3 findings (2 warnings: gradient-text CSS:31, side-tab CSS:50; 1 advisory: bounce-easing CSS:253), exit 1 with valid JSON rather than documented exit 2. The navigation marker is a contextual false positive; its active-state function stays. Verdict bounce is deferred to 6D, not removed mechanically. Mutable title/script preflight and live detect.js injection succeeded; console reported 5 anti-patterns without individual details, so those five are not five verified defects. No visible Human tab existed in headless Chrome. Browser and temporary HTTP/live server were closed (`--keep-inject`); no source was altered. No ignore list existed. Target slug: `src-app-tsx`. No prior formal snapshot/trend exists. Reports stay local rather than using account sync. A long blank region in one dense full-page capture is inconclusive, not a confirmed missing-result bug. Questions skipped: approval and scope were already provided by the user.

## Verified starting point

- Branch `feature/flagship-upgrade`, HEAD `03adf5f` (`feat: implement Phase 4 email threat intelligence engines`), origin `https://github.com/AKIB2005/email-spam-detector.git`. Working tree was clean on entry. No existing work was overwritten.
- Phases 1/2 and 4A–4C exist in source and their verification reports. Phase 3 contains experimental infrastructure; real-data training/production replacement remain deferred. No Phase 4D aggregation exists. The roadmap has not yet recorded the newly requested Phase 6-before-4D order; update that documentation after direction approval.
- React 19, strict TypeScript, Vite. [App](../src/App.tsx) owns the classifier/scanner and motion preference; [Shell](../src/ui/Shell.tsx) composes landing, hammer, scanner, explanations, model report and footer. [useScanner](../src/scanner/useScanner.ts) owns idle/scanning/result state, snapshots, busy gating and scoped timer cleanup. [useLocalEvidence](../src/scanner/useLocalEvidence.ts) discards stale QR completions. Independent intelligence modules remain separate from the classifier.
- Model/classifier Git blobs are unchanged: `42a84e4c479e2d611a877571f394b857c6d542c9` / `fac1ccc3e28b8924123ae5fa79d22126f7ac0280`. Threshold remains 0.5. No training or preprocessing change is proposed.
- Prior Phase 4C evidence reports 14 Node + 35 Vitest passes, 205 Phase 4C browser assertions and 414 legacy browser passes. Those are historical results, not fresh reruns in this audit. Fresh TypeScript checking and production build passed for this inspection.

## Skills and review provenance

Read the globally installed `C:/Users/BEAST/.agents/skills/frontend-design/SKILL.md` and `C:/Users/BEAST/.agents/skills/impeccable/SKILL.md`. No project-local copies or other skills were installed or used. The installed creative skill identifies itself as `frontend-design`; its metadata does not independently establish Anthropic authorship.

Frontend Design informs the subject-grounded creative proposal, compact tokens, layout sketches and self-critique. Impeccable informs the technical audit, modes, accessible interactions and refinement gates. Relevant references read include audit, critique/rubric, operate, shape, init and new-work guidance. Its context launcher and source detector were actually run.

This document is a single-author creative proposal and technical audit, **not a completed independent Impeccable critique**. Its critique reference requires permission for two isolated reviewers; that question is pending. Audience confirmation is also pending. No PRODUCT.md, DESIGN.md or finalized visual-world contract was invented before that confirmation. Those documents and the subsequent Impeccable direction workshop remain approval-stage work; this proposal does not silently select or implement a workshop outcome.

## Fresh rendered evidence

[Before captures](phase6a-before/) and [measured observations](phase6a-before/audit.json): 32 screenshots, ten fresh standalone Chrome contexts, viewport height 900px, widths 360/390/768/1024/1440, normal and reduced motion. A freshly built production application was served over loopback HTTP. Browser 158.0.8127.108. The temporary server and browser were closed.

Captured landing, empty scanner and spam result at every width/motion combination, plus populated HTML/header/social/attachment/QR evidence at 1440 and 390. Actual synthetic examples and a local synthetic PNG were used. No email-bearing requests, remote-image loading or navigation to extracted destinations occurred. Ordinary scans added zero requests. Each of the two QR scenarios loaded its same-origin lazy decoder chunk. Existing startup Google Fonts requests were blocked; screenshots therefore use fallback fonts. After screenshots are intentionally absent: there is no redesign implementation yet.

| Width | Spam-result scanner height | Dense-evidence scanner height | Horizontal overflow | Reduced-motion running animations |
| --- | ---: | ---: | --- | ---: |
| 1440 | 1940px | 4441px | None | 0 |
| 1024 | 1960px | Not separately captured | None | 0 |
| 768 | 2516px | Not separately captured | None | 0 |
| 390 | 2886px | 5747px | None | 0 |
| 360 | 2940px | Not separately captured | None | 0 |

Normal-motion samples had 41–52 running animations, including particles and transitions. This is an inventory, not proof of dropped frames or a performance benchmark. Physical touch, other engines, screen readers, zoom and exact text contrast were not independently certified in this pass.

## Impeccable technical audit

Implementation integrity verdict: the local classifier and independent analyses are coherent, but the presentation understates that architecture and makes some overly broad claims. The frontend needs a coordinated hierarchy and interaction system.

| Dimension | Review score / 4 | Evidence and limits |
| --- | ---: | --- |
| Accessibility | 2 | Labels, keyboard hammer and native disclosures exist; result discovery, navigation overlap and compact controls need work. No WCAG certification claimed. |
| Performance | 2 | QR is lazy and static regions are memoized; many concurrent effects, blur/shadows and pointer-driven decoration remain. No measured frame-rate failure claimed. |
| Theming | 2 | Root variables exist; typography, hard-coded colors and appended panel styles lack a complete semantic system. |
| Responsive design | 2 | All sampled widths avoid overflow; narrow screens put the verdict below a tall input area and fixed navigation overlaps scanner controls in captures. |
| Implementation integrity | 2 | Working features are separate modules, but the UI repeats evidence containers and uses insufficiently qualified proof/status wording. |
| Total | 10 / 20 | Audit rubric: acceptable, significant work needed. Scores are review judgments, not security scores. |

Prioritized issues: 0 P0, 4 P1, 4 P2. Recommendations are proposed, not applied.

| Priority | Verified problem and impact | Location | Proposed correction / Impeccable follow-up |
| --- | --- | --- | --- |
| P1 | At 390px, a completed scan still presents the input in the first scanner viewport; the verdict is below it. Fixed bottom navigation partly overlaps Clear. Users can miss the outcome. | [Scanner](../src/scanner/Scanner.tsx), [Shell](../src/ui/Shell.tsx), [CSS](../src/styles.css) | Result landing/focus, explicit return-to-input action, navigation in document flow on mobile; `adapt`. |
| P1 | “SCAN. SCORE. BLOCK.” promises blocking, which is not implemented. Hero accuracy is an unqualified documented metric, not independently reproduced deployment performance. | [Landing](../src/ui/Shell.tsx), [Proof](../src/ui/ModelReport.tsx), [baseline limitations](../BASELINE.md) | Explain actual analysis; relocate historical metrics into qualified model information; `clarify`. |
| P1 | The green “Looks legitimate” verdict visually dominates contextual indicators. Users can confuse a spam-model outcome with broad email safety. | [Results](../src/scanner/Results.tsx), [ContentPanels](../src/scanner/ContentPanels.tsx) | Explicit model scope, separately visible local indicators and uncertainty; preserve the underlying label/score; `clarify`. |
| P1 | Cleaning/extraction/scoring status messages run on a cosmetic two-second timeline after synchronous computation. A precise-looking progress sequence overstates measured processing progress. | [useScanner](../src/scanner/useScanner.ts) | Truthful indeterminate presentation feedback; real QR decoding gets its own actual busy state. Preserve phase contract and guards; `animate`. |
| P2 | Repeated URL sections, always-present empty sections and individually boxed findings produce 4.4–5.7k-pixel dense scanner sections. Desktop grid stretching leaves a tall unused input column. | [URL findings](../src/scanner/UrlFindings.tsx), [generic findings](../src/scanner/IntelligenceSection.tsx), [content panels](../src/scanner/ContentPanels.tsx) | One evidence area with six named groups, per-engine counts/status, source context and expandable rows; `distill` / `layout`. |
| P2 | Large generic centered hero, decorative highlighted phrase, three proof pills, emoji and faux window chrome compete with the actual task. The same wordmark is repeated at two scales. | [Shell](../src/ui/Shell.tsx), [ModelReport](../src/ui/ModelReport.tsx) | Strong brand composition and immediate scanner entry; reserve the distinctive moment for the hammer; `typeset` / `layout`. |
| P2 | Embers, background movement, logo shimmer, CTA breathing, rotating borders, pulses and repeated entrances compete continuously. | [CSS](../src/styles.css), [decorations](../src/ui/useDecorations.ts) | One entrance sequence, one action-linked strike, brief result/evidence feedback, quiet rest state; `optimize` / `animate`. |
| P2 | Example controls are about 32px tall; evidence summary about 20px; native upload controls differ from surrounding styling. This is below the proposed 44px product target, not automatically a WCAG failure. The primary brand face is externally hosted while much UI uses system fonts. | [Scanner](../src/scanner/Scanner.tsx), [upload CSS](../src/scanner/phase4c.css), [entry](../index.html) | Consistent controls and focus treatment, larger target padding, licensed self-hosted font assets after approval; `harden` / `typeset`. |

Source detector returned three findings: gradient logo text, elastic verdict easing and the active-navigation side stripe. Context review: gradient shimmer is decorative; verdict bounce adds noise, while hammer impact may legitimately have physical follow-through. The navigation stripe conveys active state, so it is **not** an automatic usability defect; preserve a clear active indication in the new navigation. No detector finding is treated as a security vulnerability.

Keep: live plaintext highlighting, contribution data, keyboard shortcuts, keyboard hammer replay, reduced-motion fallback, native disclosures, genuine model-error/inconclusive states, local-only processing, snapshot isolation and QR stale-result cleanup.

## Proposed creative direction: Cobalt & Steel

**An evidence workbench with one memorable physical gesture: the hammer brings the message into focus.** Landing is Persuade; scanner is Operate; evidence/model information is Read. Expression peaks at the entrance and strike; working surfaces prioritize reading and decisions.

Provisional audience: an everyday email user who can progressively open expert evidence. Confirm whether analysts should instead be primary before fixing information density. The intended scene is a user inspecting a questionable email alongside their inbox, often on a phone, needing calm legibility and an obvious next action.

### Visual system proposal

| Core token | Value | Role |
| --- | --- | --- |
| Paper | `#F7F9FC` | Main reading/work surface, cool rather than cream |
| Ink | `#17243A` | Primary text, wordmark and structural emphasis |
| Cobalt | `#2949B8` | A substantial landing field, primary actions and selection |
| Steel | `#53647C` | Supporting copy and secondary labels |
| Edge | `#D8E0EB` | Quiet functional separation |
| Copper | `#A45028` | Hammer material/impact detail; retain a recognizable warm HAMMER cue |

Separate semantic roles: danger `#B42332`, legitimate-model outcome `#216347`, caution `#865800`. Pair every color with text/iconography. These are candidate values; contrast and every state combination must be measured before implementation approval. Do not use copper for warnings or green to declare the whole message safe.

Type proposal: **Barlow Condensed Semibold** for the HAMMER wordmark and large display headings, **Public Sans** for controls, reading and evidence. Use tabular numerals for scores; reserve monospace for literal URL/header/code evidence. Verify licenses and obtain local WOFF2 assets in 6B; no font download was made in 6A. Candidate scale: display 48–80px, page titles 32px, section titles 24px, body 16px, secondary 14px, metadata 12px minimum. Reading measure 60–75ch. No uppercase eyebrow labels or single-word gradient emphasis.

Spacing: 4/8/12/16/24/32/48/72/96px. Three intentional shapes: 6px compact controls, 12px work surfaces, pill only for concise status. Desktop max-width around 1280px; 24–40px outer gutters, 16px on mobile. Use filled regions, typography and whitespace rather than an outline around every item.

The distinctive brand asset is a refined version of the existing SVG hammer: clearer metal geometry, controlled copper handle, recognizable impact silhouette and a subtle impact-notch detail carried into the wordmark/selection mark. No shield, radar, padlock wallpaper, fake terminal telemetry or decorative security seal. No image-generation/external API is required.

### Composition

Left-aligned landing typography on a broad cobalt field, with the hammer as the sole expressive object. Bring the real scanner into the opening flow rather than making users pass a full-screen trophy hero. Proposed headline: “Read the email. See the evidence.” Supporting copy explains local processing and model/rule limits without implying blocking.

```text
Desktop
HAMMER                    Scanner   How it works   Model & privacy
┌────────────────────────────────────────────────────────────────┐
│ Read the email.                         Signature hammer       │
│ See the evidence.                       one entrance/strike    │
│ Plain explanation + Open scanner                              │
└────────────────────────────────────────────────────────────────┘
 Email input / local files     Model verdict + scoped probability
                              Message | Evidence | Explanation
                              Selected evidence / readable rows

Mobile
HAMMER                           Menu
Headline + compact hammer
Open scanner
Subject / email / local files
Check email       Clear
After scan: verdict is brought into view
Message / Evidence / Explanation
Evidence groups -> details -> back to input
```

Proposed topology uses one input surface and one evidence area, with independent heights and one obvious action path. At 1024/1440, use roughly 40:60 input/results columns; at 768 use a single comfortable reading column rather than two narrow panels. At 360/390, keep compact navigation in flow, avoid fixed overlays, and provide an explicit result landing and “Edit email” return. Exact breakpoints are decided from content fit, then verified at the five required widths.

Landing feature presentation should follow the real workflow: inspect message, understand model signals, review contextual evidence. Use a few asymmetric text/visual demonstrations clearly labeled synthetic where relevant, not a repeating icon-card grid. Model limitations and privacy details remain findable from navigation and footer. Footer identifies the product, privacy behavior and source; implementation technology is secondary.

### Scanner and evidence behavior

- Keep subject/body, examples, Check/Clear, Ctrl/Cmd+Enter, file limits, local PNG QR decoding and model error recovery. Expose file selections, decoding status and errors next to the relevant control. Standard file-picker keyboard support remains; drag-and-drop is not required.
- Keep the existing idle/scanning/result contract, busy gating and snapshot semantics. Make ignored/busy actions visibly unavailable rather than suggesting an action was accepted. No scan cancellation feature is introduced in this phase.
- Show “Model assessment” above the existing spam/legitimate outcome. Preserve exact score and threshold; use a restrained labeled probability bar with a marked decision point and a calibration caveat. Avoid a radial “threat score”.
- Put highlighted message, word contributions and detailed explanation close to the verdict. Retain every contribution and live preprocessing figure; progressive disclosure changes presentation, not inference.
- Use six evidence groups: URLs, headers, social engineering, HTML, attachments and QR. A count means findings from that engine, never confirmed threats. Distinguish “No listed indicators”, “Not supplied”, “Limited input” and “Unavailable”. Do not combine severities into an overall risk level.
- Retain original URLs and source context for body/HTML/QR findings; never make them navigable. Show claims of authentication as unverified. Attachment controls explicitly say metadata-only; QR controls state PNG and resource limits.
- Place verbose limitations with evidence details while keeping a short visible interpretation boundary. Inconclusive/model failure has its own honest state; contextual evidence remains available without inventing an ML verdict.

### Motion grammar proposal

One coordinated landing entrance, approximately 600–900ms, without hiding essential controls behind a delay. The hammer keeps one purposeful strike and keyboard/click replay. Use the existing motion owner/cleanup pattern; no GSAP, Motion or Three.js dependency is needed for this direction.

Short transitions: control feedback 120–160ms, disclosures 180–220ms, verdict/evidence transition 240–320ms. Prefer opacity and small transforms; animate layout only in a bounded disclosure when necessary. No infinite CTA pulse, ambient particle field or decorative border scan in the proposed rest state. The final choice to retire those decorative effects is part of direction approval.

Progress is indeterminate and truthful. Do not imply URL visiting, malware execution, cloud analysis or asynchronous engines that do not exist. Existing classification already completes before the cosmetic scan timeline; avoid fabricating percent-complete milestones. Actual QR decoding receives actual status feedback.

Reduced motion: immediate stable content and results, no hammer rotation/shockwave, no auto-scrolling animation, no count-up. Keep explicit status and focus cues. Replaying the hammer must not duplicate callbacks/listeners; Clear/rescan/unmount must dispose pending presentation work. Live preference changes are a proposed accessibility requirement for 6E, not a current certified capability.

### Creative self-review

The old near-black/orange glow and centered statistics hero would preserve too much of the incumbent look. A generic white/blue card dashboard would also fail. This proposal concentrates cobalt in one large brand region, uses condensed HAMMER lettering and a product-specific hammer gesture, then gives genuine message evidence the largest working area. The instrument-like precision comes from reading order and explanation, not invented technical decorations. Avoid turning “evidence workbench” into faux case numbers, stamps or courtroom scenery.

## Implementation plan after approval

| Stage | Concrete changes | Acceptance gate |
| --- | --- | --- |
| 6A | Approve audience/direction; finish authorized independent critique and Impeccable direction workflow; record confirmed product facts and proposed tokens without inventing features. | Explicit direction approval. No application implementation in this stage. |
| 6B | Update [Shell](../src/ui/Shell.tsx), [ModelReport presentation](../src/ui/ModelReport.tsx), [global CSS](../src/styles.css) and font assets: navigation, brand, landing, truthful feature/model copy and footer. Scope selectors to avoid the current broad `section`/heading cascade. | Desktop/mobile composition review; font license/size/contrast checked; scanner still works. |
| 6C | Update [Scanner](../src/scanner/Scanner.tsx), upload presentation, existing hammer and [decorations](../src/ui/useDecorations.ts). Preserve [useScanner](../src/scanner/useScanner.ts) state contract and [motionScope](../src/ui/motion.ts) cleanup. Add result landing/focus and visible busy states. | Empty, QR decode/error, scanning, repeated check, Clear, shortcuts, replay, rescan, unmount and reduced motion. |
| 6D | Recompose [Results](../src/scanner/Results.tsx), [Explainability](../src/scanner/Explainability.tsx), [URL findings](../src/scanner/UrlFindings.tsx), [generic findings](../src/scanner/IntelligenceSection.tsx) and [ContentPanels](../src/scanner/ContentPanels.tsx) with shared evidence presentation. | Exact production probabilities/contributions and all six engine outputs retained. Accessible disclosure/tabs; no aggregation or new analysis. |
| 6E | Refine all five widths, mobile input/focus and keyboard paths, contrast, long Unicode/URL content, zoom, normal/reduced motion, event cleanup and rendering cost. Complete Impeccable audit/polish. | Unit tests, typecheck/build and functional browser regressions pass; candidate before/after captures reviewed; no new visual baseline until separate approval. |

Keep the current React architecture and pure classifier/intelligence modules. Introduce only small shared presentation primitives when repetition justifies them. No state library, backend, dataset work or additional intelligence engine. Audit existing external fonts; proposed self-hosting removes a startup dependency, without claiming current startup requests do not exist.

## Verification and baseline policy

Preserve the existing historical screenshots, original CSS/reference and inference fixtures. Inventory assertions before changing UI: classification, preprocessing, limits, safe rendering, network isolation, state cleanup, keyboard and QR decoding remain binding. Existing original-pixel/keyframe equality checks encode the intentionally superseded look; keep them runnable against the frozen original implementation and document each affected visual assertion. Add candidate UI assertions without deleting functional coverage, relaxing pixel tolerance or hiding the redesign merely to pass.

For the redesign, capture landing, empty input, scanning, spam, legitimate, inconclusive, model error, QR error and populated evidence as applicable at the five widths, with normal/reduced motion. Use fresh standalone contexts, deterministic synthetic data and a proper local server. Separate font-loaded tests from offline fallback tests. Verify no content-bearing network calls and no URL/HTML execution. Record actual model SHA/threshold, unit/browser counts, build sizes and representative frame observations. Physical-device/cross-engine gaps remain explicit.

Candidate images are review artifacts. Only after visual approval may they become regression goldens; document the approval and retain old goldens. Application source and functional behavior remain untouched until direction approval.

Recommended Impeccable follow-up order after approval: `clarify`, `adapt`, `layout`/`typeset`, `distill`, `animate`, `optimize`/`harden`, re-run `audit`, finish with `polish`. These can be applied individually or in the approved stage order. No refinements were run during this audit.

## Approval received

The user approved Cobalt & Steel with the graphite refinement, confirmed both audiences and authorized the two read-only reviewers and Phase 6B. The formal critique above is complete. Its justified 6B recommendations are incorporated; scanner/results recommendations remain 6C/6D. No approval of new screenshot baselines or later implementation phases is implied.
