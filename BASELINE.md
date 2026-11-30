# HAMMER Phase 1 baseline and audit

## Latest verification: 2026-11-30

The earlier narrative below describes the original Phase 1 work. This follow-up started on `feature/flagship-upgrade`, HEAD `5eeb31a`, with six tracked modifications and an existing untracked React/Vite migration (source, dependencies, reference HTML, browser harness and Phase 2 evidence). Those changes were preserved. The working tree is **not** the Phase 1 application. No migration implementation was performed in this follow-up.

Independent raw-byte hashing matches the original commit, Phase 1 commit and working-tree model: `059f1cf6c56a0dd81d75bab90ff8b6c90e554756008e60e1c19f1dd5335da8ce`. The inference threshold remains `probability >= 0.5`. All 14 Phase 1 tests passed with Python parity enabled; all nine existing React tests also passed. Build/typecheck, editor diagnostics and whitespace checks passed.

Fresh standalone Chrome/HTTP comparison of original `d7ef449` against stabilized `5eeb31a`: **103 checks passed, zero failures/errors**, 20 screenshots at 1440/1024/768/390/360px; all ten pairs match exactly. New evidence is retained in [verification-followup](docs/verification-followup/results.json), without replacing earlier captures. The separately rebuilt working tree returned **102 passed, one failed, zero page errors**: 390px result PNG equality failed. Its [evidence](docs/phase2-regression/results.json) is retained; visual similarity does not establish exact parity. Phase 1 verification passes for its committed snapshot, not blanket approval of the dirty migrated tree. See [the latest verification addendum](docs/PHASE1_VERIFICATION.md#latest-verification-addendum-2026-11-30).

Captured 2026-11-30 from `main` commit `d7ef449` (Fixed alignment).
Remote: https://github.com/AKIB2005/email-spam-detector.git. Initial working tree was clean; no user edits existed. Work proceeds on `feature/flagship-upgrade`; no commit, push or deployment authorized.

## Architecture and preservation

[index.html](index.html) contains all styling, markup, interaction and animation. It loads [model.js](model.js) followed by [spam.js](spam.js). There is no build system, runtime package dependency, backend, database, authentication or API. The exported classifier runs locally, including through a file URL. [vercel.json](vercel.json) publishes the repository root without an install/build command. [README.md](README.md) describes local operation, training and claimed evaluation.

Production model SHA-256 (raw bytes): `059f1cf6c56a0dd81d75bab90ff8b6c90e554756008e60e1c19f1dd5335da8ce`. It is unchanged. [tests/baseline-spam.cjs](tests/baseline-spam.cjs) preserves the original inference implementation as a regression oracle, including its defects. It is never loaded by the website.

The UI retains HAMMER branding, orange/ember smoked-glass panels, dark background, nameplate, side navigation, scanner, three examples, counter, keyboard shortcut, verdict meter, borderline warning, feature chips, highlighted plaintext, explanation steps and model report. “Block” is branding: this site does not block mail.

## Animation and interaction inventory

All existing CSS keyframes remain unchanged:

| Area | Effects and interaction |
| --- | --- |
| Background and brand | `glowDrift`, 18 randomized `emberRise` particles, `logoShine` |
| Navigation and intro | `navIn` / `navInM`, `introUp`, `fadeIn`, `breathe`, `ctaGlow`; hover expansion, icon rotation, active section observer and scroll progress |
| Hammer | Click replay; 2.4-second `swing`, `plate`, `lit`; impact `ring` and `spark` at .96 seconds. Phase 1 adds Enter/Space replay and button semantics |
| Scanner | 2-second cosmetic loading; “Cleaning”, “Extracting”, “Scoring”; textarea read-only and scan disabled; `sweepLine`, `sweepBeam`, `spinSlow`, `idle`, `wave` |
| Result | `rise`, staggered `introUp`, verdict `stamp` and `ping`, tweened percentage and meter, `barShine`, chips `pop`, text `markIn` |
| Explanations/report | `numPulse`, contribution `grow`, border `spinAng`, report `edge`, count-up statistics and SVG gauge transition |
| Hover/focus | Card pointer spotlight, illuminated borders, lifted stats/chips/tiles/buttons, primary-button shine, step number rotation and step lift, input focus ring |
| Responsive | Navigation moves to bottom below 721px; scanner/steps switch to two columns at 880px; report columns at 760px; full-width primary button below 601px |
| Reduced motion | Global CSS disables transitions/animations; JS skips embers, tweens and cosmetic scan delay based on preference at page load. Preference changes require reload for JS behavior |

Reliable original/current screenshots are in [docs/verification/](docs/verification/), captured through a loopback HTTP server using standalone Playwright and installed Chrome with fresh contexts at 1440, 1024, 768, 390 and 360 CSS pixels (900px height, scale factor 1). Both versions use the same system-font fallback with external requests blocked. Full-page idle and scanner-result captures are provided for each version/width. Original pages and scripts are served directly from commit `d7ef449`, not a mixed baseline/current preview. All ten original/current screenshot pairs match byte-for-byte in the final verification. The three unreliable integrated-browser attempts were removed only after valid replacements existed. See [docs/PHASE1_VERIFICATION.md](docs/PHASE1_VERIFICATION.md) for actual checks and scope limitations. No redesign or animation removal was performed.

## Training and inference contract

[training/preprocess.py](training/preprocess.py): extract a Subject line found within the first 1,000 characters and double its text; strip script/style blocks and regex HTML tags; HTML-unescape; lowercase; replace URLs, addresses and digits with `urltoken`, `emailtoken`, `numtoken`; retain ASCII letters/whitespace and collapse spaces.

[training/train_export.py](training/train_export.py): read sorted CSVs from `data/`, falling back to `emails.csv`, using Latin-1; detect text/label columns; discard missing/unmapped labels; drop exact raw-text duplicates before splitting. Cleaned empty rows are discarded. Stratified 80/20 split uses seed 42. Vectorizer is fit only on training data: English stop words, word unigrams/bigrams, `min_df=2`, `max_df=.95`, sublinear TF, at most 20,000 features, default smoothed IDF and L2 normalization. Candidates: MultinomialNB(alpha=.1), LogisticRegression(max_iter=2000, class_weight='balanced'). Highest rounded spam F1 selects the export.

Naive Bayes export uses class log-probability differences as weights and log prior difference as bias. Logistic Regression uses coefficient/intercept. IDF and weights are rounded to six decimals. JS drops stop words before constructing adjacent bigrams, applies `(1 + log(count))*idf`, L2 normalization, dot product plus bias and sigmoid. Threshold remains **probability >= .5**. Signed feature contributions explain this linear model, not actual maliciousness or causal evidence.

Training dependencies: unpinned pandas and scikit-learn==1.8.0; transitive dependencies and Python environment are not locked. README says Python 3.11+. This phase uses Node v26.12.1 and configured Python 3.15.0 for stdlib checks only; training compatibility was not certified or changed.

## ML evidence and limitations

The export identifies Naive Bayes, 20,000 features, 5,695 emails, date 2026-10-11, source `emails.csv`. Bias is -1.1520057527542287. Dataset files, split identities, fitted sklearn objects, dataset URL, license, checksums and provenance are absent. README calls the dataset Enron-based Kaggle; that is a documented claim, not independently verified provenance. No repository LICENSE file exists. Dataset reuse licensing is unresolved.

These are **stored/documented metrics, not independently reproduced evaluation**:

| Model | Accuracy | Precision | Recall | F1 | TN / FP / FN / TP |
| --- | --- | --- | --- | --- | --- |
| Naive Bayes | .9921 | .9926 | .9745 | .9834 | 863 / 2 / 7 / 267 |
| Logistic Regression | .9895 | .9645 | .9927 | .9784 | 855 / 10 / 2 / 272 |

Both confusion matrices total 1,139: 865 ham and 274 spam in the reported test partition. Total dataset class distribution cannot be verified. README gives 4,556 training / 1,139 test samples and reports 300+ parity cases within 1e-7; no original parity harness/data are included. README describes selection based on fewer false positives, while code selects highest F1; both favor NB in the stored results, but the selection policy differs.

Exact raw duplicate removal is present. Duplicate counts, contradictory labels, normalized duplicates and near duplicates cannot be measured without the data. Cleaning-equivalent emails and near duplicates may span the split. Candidate selection on the test set introduces selection bias; no separate validation set exists. Split seed alone is insufficient for exact reproducibility without datasets/order/environment. No calibration/reliability evaluation, out-of-distribution study, multilingual benchmark or modern phishing benchmark exists. Naive Bayes probabilities can be overconfident; rounded near-boundary exports may differ slightly from sklearn. Model parameters are public and adversarial evasion is possible.

Independent synthetic parity tests reproduce Python cleaning and exported-weight scoring for seven supported fixtures to 1e-12. This is not a sklearn training rerun. Verified preprocessing differences remain: `&copy; meeting` becomes `meeting` in Python but `copy meeting` in JS; `meeting १२` becomes `meeting numtoken` in Python but `meeting` in JS. Python HTML5 entity handling also covers semicolonless entities, control mappings and invalid scalars differently. JS whitespace and Unicode case behavior can differ. Broadening preprocessing would change trained feature inputs, so it is deferred pending versioned contract and model evaluation. Neither regex cleaner is an HTML parser; malformed/unclosed markup can leave text features, but is never executed.

## Reproducible baseline bugs and changes

| Input/condition | Before | Phase 1 |
| --- | --- | --- |
| `&#999999999;` | RangeError from fromCodePoint | Safely replaced with U+FFFD before existing ASCII filtering |
| Empty/whitespace | null; UI asks for input | Preserved, with regression coverage |
| `qzxv blorf` | ham, .2401229148375767 from bias alone, zero features | Inconclusive, null probability |
| `the and or` / `你好世界` / script-only text | Bias-only verdict or misleading enter-text message | Inconclusive, no matched evidence |
| More than 100,000 combined input UTF-16 units | Unbounded processing/highlighting | Explicit inconclusive before trimming/regex processing; never silently truncated |
| Missing/invalid model | Partial initialization or invalid arithmetic possible | Structural/numeric validation and existing UI load-error path; defensive scan error message |
| Clear/unsupported scan after valid result | Old explanation and hidden email text remained | Old explanation, highlight and chips cleared |
| Clear immediately after a completed scan | Pending explanation timers could restore all four live animation states after clearing | Pending explanation timers cancelled on clearing or replacement; verified at desktop and mobile widths |
| Hammer replay by keyboard | Not focusable | Button semantics, focus and Enter/Space |

No production numerical instability reproduced: sigmoid saturates to finite 0/1 even at ±1000. Existing arithmetic is retained. Validated finite model arrays and magnitude bounds prevent corrupt arrays entering scoring. Zero vocabulary is the explicit evidence floor; a single matching feature can still be unreliable and no unvalidated minimum threshold was added.

Actual synthetic baseline examples, blank subject:

| Email body | Label | Spam probability |
| --- | --- | --- |
| Hi team please review the meeting agenda tomorrow | ham | .0016077780569115848 |
| Congratulations claim your free cash prize now | spam | .9705269194885785 |
| qzxv blorf | ham (zero-evidence defect) | .2401229148375767 |

## Security and privacy audit

User email is rendered through textContent/createTextNode, including highlight marks and cleaned previews. No user text enters innerHTML, URL navigation, eval or dynamic script insertion. Regex removal is feature cleaning, not an XSS sanitizer; it must never be relied upon to render HTML. Existing innerHTML builds static templates and numeric model metadata. The model is executable same-origin JS; structural validation cannot stop malicious code in a compromised model script. Checksum regression protects accidental replacement, not supply-chain compromise.

No fetch/XHR/beacon, email upload, telemetry, cookies, localStorage, sessionStorage or IndexedDB use was found. Text exists in form/DOM/JS memory during scanning; no forensic memory-erasure guarantee is made. Clear now removes hidden email result text too; browser form restoration/extensions remain outside the app's control. Source GitHub link opens only on user action with noopener. Google Fonts stylesheet/font requests are external and reveal ordinary connection metadata; email text is not included. README badge images contact shields.io when viewing documentation. Offline operation uses system-font fallback.

No runtime third-party JavaScript dependencies. Training dependencies have no lock/hash manifest; no vulnerability scan was run. Vercel config has no explicit CSP or security headers; live response headers were not inspected. Inline styles/scripts, inline event property assignment and dynamic styles prevent dropping in a strict CSP without compatibility work (hash/nonce policy design is future work). Root publishing may expose source, tests and docs; none should contain sensitive data. No real emails, extracted URLs or suspicious content were opened or uploaded. All fixtures are synthetic.

## Running regression checks

`node --test tests/phase1.test.cjs` runs with Node built-ins and no install. To require Python parity too, set `HAMMER_PYTHON` to a configured interpreter before running. If unset, parity is explicitly skipped, not passed. See [docs/PHASE1_VERIFICATION.md](docs/PHASE1_VERIFICATION.md) for actual execution results. No training command was run and the production model was not retrained or edited.

The focused follow-up reviewed all 14 tests and strengthened exact length boundaries (99,999 / 100,000 / 100,001 combined UTF-16 units), independently hand-computed TF-IDF scoring, explicit sigmoid endpoints, expected script count and parity row counts. The suite still has 14 tests; all pass with Python parity enabled. An optional [standalone browser harness](tests/browser-verification.cjs) verifies both applications over local HTTP, checks layout/overflow and motion states, and writes [machine-readable evidence](docs/verification/results.json). It requires separately supplied Playwright tooling; no project/runtime dependency was added.
