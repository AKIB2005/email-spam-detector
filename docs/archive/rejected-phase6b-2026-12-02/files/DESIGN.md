---
name: HAMMER — Cobalt & Steel
description: Local email intelligence with a clear path from verdict to evidence
colors:
  graphite: "#11151b"
  panel: "#191f28"
  edge: "#364150"
  text: "#edf2f8"
  muted: "#a9b6c9"
  steel: "#c5d0df"
  cobalt: "#2345ae"
  action: "#355fd6"
  accent: "#95b1ff"
  copper: "#d89463"
  spam: "#ff8c94"
  legitimate: "#7ed6ac"
  caution: "#e8c77d"
typography:
  display:
    fontFamily: "Barlow Condensed, Arial Narrow, sans-serif"
    fontSize: "clamp(64px, 6.7vw, 96px)"
    fontWeight: 600
    lineHeight: 0.98
    letterSpacing: "-0.025em"
  body:
    fontFamily: "Public Sans, system-ui, sans-serif"
    fontSize: "16px"
    fontWeight: 400
    lineHeight: 1.55
rounded:
  control: "6px"
  surface: "12px"
spacing:
  small: "8px"
  medium: "16px"
  group: "24px"
  large: "32px"
  section: "72px"
components:
  landing-action:
    backgroundColor: "{colors.action}"
    textColor: "#ffffff"
    rounded: "{rounded.control}"
    padding: "15px 24px"
  landing-action-hover:
    backgroundColor: "#416fe9"
---

# HAMMER design system

## Overview
“Cobalt & Steel” pairs a graphite reading environment with a substantial cobalt brand plane and the recognizable hammer strike. The landing surface has expressive typography; task and evidence surfaces prioritize legibility. This records the actual Phase 6B implementation, not approval of new screenshot goldens. Scanner and result presentation are still the legacy structure awaiting 6C/6D.

## Colors
Graphite is the main ground; steel and muted blue-grey distinguish explanatory copy. The cobalt plane owns the hammer area; pale cobalt marks links/focus, and deeper action cobalt supports white button text. Copper belongs to the hammer detail. Red/green/caution remain semantic model/indicator colors, always accompanied by language; green never certifies whole-email safety.

## Typography
Self-hosted Barlow Condensed SemiBold carries display/brand; Public Sans Regular and SemiBold carry UI/reading. Static SemiBold files are reused for bold roles. Hero: desktop up to 96px, 76px at tablet desktop, 80px stacked, 60px narrow mobile. Body 16px; hero copy 17px desktop/15px mobile. Brand 28–30px. Supporting metadata 11–14px; do not apply metadata sizes to reading passages. Evidence retains literal code formatting. Legacy scanner typography is not yet a new reusable component contract.

## Layout
1280px maximum wrapper with 40px desktop gutters, 32px tablet gutters and 20–24px mobile gutters. Hero uses 1.15:1 columns; below 880px it stacks. Header uses in-flow text navigation, wrapping to a separate row below 880px. Features/footer use asymmetric two-column reading layouts, stacking at the same breakpoint. Scope includes narrow adjustments at 520px and tablet adjustments at 1100px. The scanner's existing grid is preserved; `min-width:0` and horizontal clipping contain its legacy reveal translation.

## Elevation & Depth
Most landing surfaces are flat. The hammer plate alone uses a material gradient, inset highlight and offset shadow. Ambient embers/background glows and perpetual logo/CTA animation are suppressed. Remaining scanner effects are explicitly deferred rather than adopted as new-system defaults.

## Shapes
6px interactive corners; 12px major landing surfaces. The solid cobalt square beside the wordmark is a small brand detail, not a status indicator. No decorative risk badges, radar or security seals.

## Components
Navigation: visible sentence-case labels, at least 44px height, filled active indication, explicit focus ring. Primary landing action: flat cobalt, white text, 52px minimum height, 2px hover lift. Global primary action color uses the same action token without changing scanner handlers. Links have 5px underline offset; focus uses a 2px pale-cobalt outline with 5px offset. Skip link becomes visible on focus.

The existing hammer swing, plate, lit, ring and spark keyframes remain in the preserved stylesheet with the original 2.4-second strike/replay choreography. Surrounding entrance uses 700ms small-translation type and 900ms bounded clipping. Reduced motion disables both and preserves stable content. All font files are served from the application; no runtime font-provider requests.

## Do's and Don'ts
- Do preserve distinction between model prediction and independent contextual indicators.
- Do keep primary actions visible without waiting for the entrance.
- Do treat new screenshots as candidates until explicit approval.
- Don't imply blocking, verified sender identity or safety certification.
- Don't add persistent drafts, themes, motion libraries or analysis features without scope approval.
- Don't reproduce legacy scanner glow/bounce as a new landing convention. Scanner/result redesign belongs to 6C/6D.
