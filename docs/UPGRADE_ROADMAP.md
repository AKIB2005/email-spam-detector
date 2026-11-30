# HAMMER upgrade roadmap

Phases 1 and 2 are implemented; see [Phase 2 verification](PHASE2_VERIFICATION.md). Phases 3 onward require separate approval. Preserve the frozen baseline, regression fixtures, model identity and privacy guarantees across migrations.

| Phase | Scope and acceptance gates |
| --- | --- |
| 2 — React, TypeScript, Vite | Migrate with visual/functional parity: scanner, explanations, hammer/scan/result animations, keyboard controls, responsive and reduced-motion behavior. Require screenshot comparison and model/preprocessing regression parity before switching entrypoints. |
| 3 — ML advancement | Resolve dataset provenance/licenses, quantify class balance and duplicates, group split against leakage, lock environments and record artifacts. Add datasets, advanced models, calibration and multilingual evaluation using separate validation/test sets. Version preprocessing and benchmark accuracy, precision, recall, F1, confusion matrices, calibration, latency and export parity before any production replacement. |
| 4 — Multi-engine cybersecurity | Analyze URLs, sender identity, HTML, headers, attachments, QR phishing and social engineering with explicit evidence and uncertainty. Treat parsing as hostile input; isolate analysis, disable active content and external URL fetching by default. |
| 5 — Forensic workspace | EML parsing, Threat DNA evidence summaries, email comparison and downloadable reports. Separate model signals from verified facts; bound MIME/attachment parsing, sanitize previews and keep files local by default. |
| 6 — Flagship interface | Evolve the approved visual identity with premium animations, GSAP, Motion and optional Three.js only after performance/accessibility assessment. Preserve reduced motion, keyboard access and lightweight fallbacks. |
| 7 — Learning and analytics | ML laboratory, model analytics, synthetic phishing simulator and HAMMER Academy. Label experiments clearly, use synthetic/redacted examples and prevent simulation output being confused with verified security findings. |
| 8 — Hardening | Security/privacy review, accessibility audit, offline support and performance optimization. Design/test CSP, integrity controls, local retention controls, parser limits, worker isolation and offline caching with model version management. |
| 9 — Optional integrations | Gmail integration, browser extension, authentication and cloud synchronization only by explicit opt-in. Establish minimum permissions, consent, token isolation, retention/deletion policy and local-only mode before implementation. |

Outstanding Phase 1 audit limitations are documented in [BASELINE.md](../BASELINE.md). Future release gates must not convert documented metrics into reproduced claims without evaluation artifacts.
