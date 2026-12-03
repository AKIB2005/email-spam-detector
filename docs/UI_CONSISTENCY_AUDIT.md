# HAMMER global UI consistency audit

Incumbent identity is mandatory. Audit covers the existing landing, scanner, original ML results, URL/header/social/HTML/file/QR panels, explanation steps, model report and footer. Styles derive from the original warm dark palette. No external design skills, dependency, new palette, font system or overall layout.

| Location / inconsistency | Correction | Verification status |
| --- | --- | --- |
| Main page native scrollbar | Shared warm dark track, steel-brown thumb, rounded 12px Chromium scrollbar, hover colour and minimum 28px thumb; standard Firefox scrollbar-color with auto width | Chromium review; Firefox binary absent, runtime blocked |
| Clean the email preview code.prev | Shared scrollbar rules plus tabindex=0 and descriptive label; original 76px scroll area retained | Chromium nested keyboard scrolling + computed style checks |
| Textarea and highlighted email scrollbars | Same track/thumb/hover treatment and standard native scrolling; highlighted content gets explicit keyboard focus/label | Chromium keyboard scrolling + style checks |
| Other overflow containers / evidence | Root-inherited standard colours and universal WebKit scrollbar rules; no scrollbar hidden or wheel/touch interception | Five-width review |
| Browser-blue text selection and inconsistent caret | Original warm selection surface with readable foreground; accent caret | Computed selection checks |
| Dim default placeholders | Existing muted text token shared consistently | Rendered scanner review |
| ML/global result status ambiguity | Header says ML: spam / ML: legitimate; separate heuristic section, neutral outer panel and visible conflict warnings | Conflict fixture and before/after review |
| Expandable evidence focus / inconsistent summary hit area | Shared visible accent outline, 32px minimum summary area, underline feedback and bounded content entrance | Keyboard Enter/Tab workflows |
| Nested preview not reliably keyboard reachable | Explicit tabindex and labels for cleaned/highlighted email | PageDown checks with native scroll completion wait |
| File controls looked browser-default in recovered source | Approved UI-4 file/drop styles recovered from surviving production CSS; native controls retained, no unsafe previews | Native and drag/drop attachment/QR suites |
| Buttons, disabled, hover and active states | Approved landing/scan/clear styles retained; no unnecessary replacement | Existing landing/scanner checks |
| Navigation and footer | Approved focus/press/underline interactions restored; aria-current tracks actual section | Landing checks and footer captures |
| Status badges and indicators | Existing detector severity colours retained; risk tone is separate from ML probability, missing coverage is explicit | Assessment fixtures |
| Icons and sizing | Existing SVG/icon sizes retained; no new icon system | Desktop/mobile capture review |
| Borders, radii, shadows and glow | Incumbent radii/shadows retained; new assessment uses one section divider, no extra glow/card grid. Small shared scroll/focus/control/motion tokens | Capture review |
| Typography and spacing | Existing fonts/hierarchy retained; readable risk heading and compact detail lists inside existing output | Landing geometry checks and all widths |
| Empty, busy, error and inconclusive | Approved UI-4 feedback recovered; honest busy message retained; insufficient assessment has no fabricated ML probability | Scanner and Phase 4D suites |
| 1024px scanner reveal overflow | Approved scoped reveal containment/minmax tracks recovered; no global overflow concealment added | Initial/result/section overflow checks |
| Dropdowns/select, checkboxes/radios, tooltip/popover widgets | No live instances found. Small native-control fallback styles only; no new widgets or behaviours introduced | Source/render audit; interactive testing not applicable |
| Touch / reduced motion | Native scrolling retained; pointer light gated to fine hover input; all new animation respects reduced motion | All five widths, both motion modes |

Implementation: [consistency.css](../src/ui/consistency.css), recovered [landing.css](../src/ui/landing.css), [scanner-ui.css](../src/scanner/scanner-ui.css), accessible preview attributes and [ThreatSummary](../src/scanner/ThreatSummary.tsx).

Chromium uses WebKit pseudo-element styling with standard scrollbar-color reset to auto under feature detection so thumb hover styling is not overridden. Firefox uses standard scrollbar-color and auto native width. Forced-colours restores native colours. Firefox runtime verification is blocked because C:/Users/BEAST/AppData/Local/ms-playwright/firefox-1572/firefox/firefox.exe is absent. No browser download/install was performed. Physical touch hardware/high-contrast OS testing remain unverified.

[Final test results](PHASE4D_VERIFICATION.md) and [raw captures/checks](phase4d-evidence/review/results.json). Rendering checks cover normal/reduced motion at all five widths. No approved visual baselines were overwritten. Stop for visual approval before Phase 5.
