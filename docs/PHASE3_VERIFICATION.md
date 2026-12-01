# Phase 3 verification

## Phase 3C continuation

No email corpus is approved or downloaded: Nazario's original maintainer describes privacy and label limits; MeAJOR contains withdrawn TREC corpora and underlying rights remain unresolved. See [dataset decisions](ML_DATASETS.md). Production selection remains blocked; no real-data training or real-world metrics are claimed.

Prefix-indexed exact Jaccard replaced exhaustive comparison, with a dense-data quadratic worst case. The group-aware splitter now seeks class balance, validates both labels in every partition, and fails closed if its heuristic cannot do so. A seeded 500/2,000/5,000-row synthetic benchmark produced audit times 0.0226/0.0810/0.2085 seconds, and split times including audit 0.7524/2.2752/6.4319 seconds, respectively. Python traced peak memory was 0.50/2.03/5.06 MB. This sparse synthetic fixture generated zero candidate comparisons; it is not representative of dense real corpora. Measurements depend on the local machine.

The pinned isolated Python 3.15 environment ran ten Python tests, including indexed-vs-exhaustive comparisons, grouped split checks, expanded Hindi/Marathi/emoji/combining/mixed-script Python/JS fixtures, all 12 model/feature combinations, sigmoid and isotonic paths, and unknown-vocabulary and insufficient-data guards. Node regression 14/14 and React 11/11 passed; TypeScript and production build passed. Universal Unicode parity is not established.

Fresh isolated browser runs returned **414 passed, 0 failed, 0 page errors** for Phase 2 and **103 passed, 0 failed, 0 page errors** for Phase 1 compatibility. Their local ignored output directories are `training/phase3/artifacts/phase3c-browser` and `training/phase3/artifacts/phase3c-phase1`; earlier evidence was not overwritten. `pip check` found no broken requirements. Production `model.js` SHA-256 remains `059f1cf6c56a0dd81d75bab90ff8b6c90e554756008e60e1c19f1dd5335da8ce`, and `spam.js` remains `428679573bde002cc163e02eedae1e4087c1b2e44d0195429a309b15d499def1`.

One **synthetic-only** 120-row smoke experiment exercised 24 model/feature/hyperparameter combinations with 84/18/18 train/validation/test rows. It selected word Multinomial NB, alpha 0.1, threshold 0.99687. Its constructed held-out examples gave TN/FP/FN/TP 9/0/0/9, Brier 0.00000979 and ECE 0.00313; nine test rows were counted inconclusive by the illustrative margin. These artificially easy examples verify execution only, not model performance or a production candidate. Validation was reused for calibration, threshold and selection. The resulting optimism and small sample invalidate model-quality conclusions. The full ignored local report is `training/phase3/artifacts/phase3c-synthetic.json`; commands and limitations are in [ML_PIPELINE.md](ML_PIPELINE.md).

## Continuation: dataset-independent infrastructure

The investigation below is the earlier snapshot. The continuation is documented in [ML_DATASETS.md](ML_DATASETS.md) and [ML_PIPELINE.md](ML_PIPELINE.md). No corpus was downloaded, no candidate trained and no real-world model metrics produced. The model selection gate remains closed and Phase 3C has not started.

Python 3.15 at `C:/Python315/python.exe` was configured and used. Both `.venv` and `venv` contain executables; `.venv` reports base Python 3.15 and its pip executes. The system interpreter was chosen for the dependency-free checks. With `HAMMER_PYTHON` set to that interpreter, all 14 Node regression tests including both legacy parity tests and all 11 React tests passed. TypeScript and production build passed. Five synthetic infrastructure and V2 parity tests passed. The V2 implementation is experimental and never loaded by the UI.

The full isolated Phase 2 browser run returned **412 passed, 2 failed, 0 page errors**: 360px normal scanning and result screenshot comparisons failed. A later focused run of those two scenarios returned **40 passed, 0 failed, 0 page errors**. The separate Phase 1 compatibility run returned **103 passed, 0 failed, 0 page errors**. These are separate runs, not a claim of a clean full Phase 2 run. Results remain in ignored `training/phase3/artifacts/browser-phase2`, `browser-phase2-focused`, and `browser-phase1`; earlier committed evidence was not overwritten. Both scripts were also tested with existing output directories and rejected them before writing.

The synthetic challenge runner produced spam labels for the six obfuscation, lookalike, zero-width, mixed-language, HTML-entity and punctuation cases, ham for the two legitimate financial/security examples, null for empty and inconclusive for 100,001 characters. Other words in the messages could drive these outputs; this is not evidence the classifier recognized the perturbation, nor a real-world accuracy estimate. Scores are reproducible with `node tests/phase3-challenge.cjs` and are not calibrated maliciousness probabilities.

Browser scripts now default to unique temporary output directories and reject an existing explicit output directory, preserving historical evidence. The user-existing `.gitignore` and evidence modifications were not changed. Model SHA-256 remains `059f1cf6c56a0dd81d75bab90ff8b6c90e554756008e60e1c19f1dd5335da8ce`; threshold remains 0.5. No production classification changes were made.

## Earlier investigation

This report records an investigation, not a completed Phase 3 or an approval to replace the model. No candidate was trained or selected. No real-world evaluation results, calibration measurements, dataset checksums, or latency numbers are available. The existing binary classifier remains in service.

## Dataset availability and licensing

The repository's `training/data` contains no corpus. The original `emails.csv`, provenance, license, split assignments and fitted training artifacts are absent. The production model identifies 5,695 examples; its stored scores cannot be independently reproduced from the repository. They must not be treated as a fresh baseline evaluation.

* [SpamAssassin public corpus](https://spamassassin.apache.org/old/publiccorpus/readme.html): the maintainer describes 6,047 historical messages, roughly 31% spam, and reports earlier duplicate and label corrections. The message copyright remains with the original senders; the page offers the corpus for spam-filter testing but does not establish a blanket license for training and redistribution. It is insufficient evidence of modern phishing coverage. Versions are dated archive names in the [index](https://spamassassin.apache.org/old/publiccorpus/); none was downloaded or checksummed for this investigation. Do not send these messages into a live mail system, as the maintainer warns.
* [CMU Enron corpus](https://www.cs.cmu.edu/~enron/): the current page offers the May 7, 2015 archive, describes approximately half a million messages and cautions about personal privacy and corpus integrity. It does not provide verified spam labels or a clear general-purpose training license on that page. Treating all messages as ham would be an inference, not a verified label. No archive was downloaded or checksummed.
* Modern phishing, financial scams, credential theft, promotional spam, social engineering, Hindi and Marathi: no suitable corpus with verified labels, provenance and usable terms was established during this investigation. No 50,000-sample target is claimed.

The public documentation was accessible in a browser and through an approved network request. No corpus was downloaded or checksummed during this investigation. Public availability alone is not proof of an appropriate license. Further source and rights review is required.

## Existing pipeline and model selection

`training/preprocess.py` extracts and doubles a subject, removes HTML, replaces URLs, addresses and digits, then removes non-ASCII letters. `training/train_export.py` removes exact raw duplicates and uses a stratified 80/20 split, word unigram/bigram TF-IDF and Multinomial Naive Bayes or logistic regression. It chooses by test-set F1, with no separate validation partition or group-aware split. It does not check normalized or near duplicates, label conflicts or leakage. These limitations prevent using that procedure as the requested model selection gate.

`spam.js` implements local linear TF-IDF scoring, feature contributions and a 0.5 threshold. The React integration loads the existing browser classifier. Known Python/browser preprocessing differences and the zero-vocabulary inconclusive result are documented in [BASELINE.md](../BASELINE.md). Unicode normalization, multilingual preservation, calibration, thresholds and category classification require a versioned model contract and validation on suitable data; changing the existing cleaner would alter baseline predictions. No claim is made that its score is a calibrated probability of maliciousness. The original model remains recoverable as the unchanged `model.js` (SHA-256 `059f1cf6c56a0dd81d75bab90ff8b6c90e554756008e60e1c19f1dd5335da8ce`).

No candidate comparison, calibration, validation-based threshold, adversarial suite, independent external evaluation, browser performance benchmark, or candidate Python/browser parity test has been completed. XGBoost, transformers, ONNX and workers have not been justified by evidence. Threat-category labels cannot be trained or presented as model outputs without suitable annotated data. The production model is retained because the selection gate has not been met, not because superiority has been established.

## Checks and reproduction

The existing `npm.cmd test`, `npm.cmd run typecheck`, and `npm.cmd run build` passed on this investigation. The test run had 12 passing Node tests, two Python-dependent tests skipped because `HAMMER_PYTHON` was not configured, and 11 passing React tests. The existing build includes the TypeScript check. Both browser verification scripts were interrupted before completion after they began overwriting existing evidence; the tracked files they changed were restored to their initially clean state. No new browser verification result is claimed. These checks do not evaluate model quality. Previous Phase 1 and Phase 2 evidence is documented in [PHASE1_VERIFICATION.md](PHASE1_VERIFICATION.md) and [PHASE2_VERIFICATION.md](PHASE2_VERIFICATION.md).

There is currently no reproducible Phase 3 training command: a command would require a verified dataset, immutable source checksums, explicit label provenance, group-aware split definitions, pinned environment and an evaluation implementation. The legacy trainer can be run as documented in [README.md](../README.md), but would overwrite `model.js` and does not satisfy the Phase 3 gate; do not use it as a Phase 3 evaluation.

## Remaining work

Obtain suitable licensed datasets and record source versions, checksums, labels and permitted uses; audit exact, normalized and near duplicates and group related messages before splitting; evaluate candidates and the unchanged baseline on the same untouched test data; calibrate and select thresholds on validation data; build a separate synthetic challenge suite; verify export parity, browser latency and memory; then apply the selection gate. Hindi/Marathi support and threat categories remain unverified. No email content should leave the browser during inference.
