# Experimental ML infrastructure

Everything in `training/phase3` is offline and separate from the production model. It does not download corpora, export, or alter the app. Training is restricted to explicitly synthetic examples while real datasets await approval. Audit helpers use the Python standard library; the experimental trainer requires the pinned packages in `training/phase3/requirements-experiment.txt`. The verified isolated environment is `.venv`, Python 3.15. Run:

```powershell
C:/Users/BEAST/Desktop/email-spam-detector/.venv/Scripts/python.exe -m pip install -r training/phase3/requirements-experiment.txt
C:/Users/BEAST/Desktop/email-spam-detector/.venv/Scripts/python.exe -m unittest discover -s tests -p 'phase3*_test.py' -v
C:/Users/BEAST/Desktop/email-spam-detector/.venv/Scripts/python.exe training/phase3/benchmark_synthetic.py
C:/Users/BEAST/Desktop/email-spam-detector/.venv/Scripts/python.exe training/phase3/synthetic_experiment.py
node tests/phase3-challenge.cjs
$env:HAMMER_PYTHON='C:/Python315/python.exe'; npm.cmd test
npm.cmd run typecheck
npm.cmd run build
```

For a locally authorized CSV, TSV or JSONL file, create a JSON manifest beside it containing `id`, relative `path`, 64-digit `sha256`, `adapter` (`csv`, `tsv`, `jsonl`), `license`, `source`, `label_provenance` (`verified`, `inferred`, `synthetic`) and explicit `label_map` (source strings to integer 0/1). Optional `columns` maps `text`, `subject`, `label`, `group` to input field names; `encoding` defaults to UTF-8. Unknown labels and empty text fail closed. The checksum identifies bytes, not rights or label correctness. Do not mark inferred labels verified. A config JSON contains `manifest`, optional `seed` (default 42), `ratios` (default 0.7/0.15/0.15) and `near_threshold` (default 0.85). Run `C:/Python315/python.exe training/phase3/audit_data.py config.json --output new-report.json`; output must not already exist. Reports include configuration, counts and leakage findings, not message text. Never commit private data or reports containing sensitive information.

Example manifest structure (replace the placeholder hash with the actual SHA-256 before running):

```json
{"id":"example", "path":"messages.csv", "sha256":"REPLACE_WITH_SHA256", "adapter":"csv", "license":"document verified terms", "source":"document original source", "label_provenance":"inferred", "label_map":{"ham":0,"spam":1}, "columns":{"text":"body", "label":"class", "group":"thread"}}
```

Example configuration: `{"manifest":"manifest.json","seed":42,"ratios":[0.7,0.15,0.15],"near_threshold":0.85}`. The test suite constructs explicitly synthetic temporary fixtures for all three adapters and never uses real mail.

Exact detection uses case-folded, whitespace-normalized subject/body text. The near-duplicate join indexes globally frequency-ordered token prefixes and then verifies exact Jaccard similarity; randomized regression tests compare it with exhaustive matching. It has no probabilistic false negatives for its defined token-set threshold, but dense or repetitive token buckets still have quadratic worst-case cost and memory usage. Similarity can miss paraphrases and link unrelated short messages. Splitting joins declared source groups and detected duplicate components, attempts seeded class-balanced allocations and refuses to proceed unless both classes occur in every partition. It is a heuristic with 24 deterministic attempts: failure is not a mathematical proof that no valid allocation exists, and exact target proportions are not guaranteed. Review class distributions, groups, conflicts and imbalance before any experiment. Detected groups cannot cross partitions; no method guarantees identification of every related email.

`pipeline.evaluate` accepts externally produced binary labels and scores and reports confusion matrix, accuracy, precision, recall, class/macro F1, FPR, FNR, Brier score, ten reliability bins, ROC AUC, trapezoidal PR AUC and stepwise average precision; undefined values are null. These are tools, not calibrated probabilities. `benchmark_candidates` compares caller-supplied scoring functions, calculating metrics and first-pass/repeated Python timings. Timing excludes model loading and does not measure model size, memory or browser performance. It does not itself train or select models.

`train_experiment.py` tests NB, complement NB, logistic regression and linear SVM against word, character and combined TF-IDF; `strengths` config controls NB alpha or linear C. Features fit on training only. Sigmoid or, with at least 100 validation rows and 20 per class, isotonic calibration, threshold selection and candidate selection use validation. This reuse makes validation metrics optimistic: independent calibration/selection partitions or group-aware cross-validation must be designed before real experiments. Only the selected candidate is evaluated on test. Reported pickle size is an in-memory Python artifact estimate, not browser export size. Unknown vocabulary and an illustrative ±0.1 uncertainty margin are counted; metrics include those rows and the margin is not validated. Real-data use is disabled pending approval; synthetic provenance is a guard against accidents, not an authentication boundary. The runner writes no model artifact. Immutable split identity, independent external evaluation and browser benchmarking remain open.

For an explicitly synthetic manifest, configure for example `{"seed":42,"models":["logistic_regression","linear_svm"],"features":["word","combined"],"strengths":[0.1,1.0],"calibration":"sigmoid","max_fpr":0.05}`. Run `.venv/Scripts/python.exe training/phase3/train_experiment.py synthetic-manifest.json config.json --output new-report.json`. The report path must not exist; the manifest checksum is verified. The generated smoke command above needs no file or manifest.

V2 normalizes NFKC, decodes six specified named entities and numeric entities, removes zero-width characters and complete script/style blocks, strips tags, folds ASCII case, conservatively joins sequences of spaced/dotted ASCII letters, and preserves other characters. Removing joiners can change Indic shaping and emoji sequences; this tradeoff needs language-specific evaluation before use. It takes subject and body separately and provides word/Unicode-code-point character n-grams. Python and JS are tested on synthetic cases; their Unicode database and whitespace differences mean universal parity is not proven. It is not an HTML parser, a security sanitizer, a complete HTML5 entity decoder, or a general confusable/misspelling detector. It is experimental and is not used in inference. V1, its threshold and production assets are unchanged.

Browser harnesses default to a newly created temporary directory. Set `HAMMER_VERIFY_OUTPUT` to a **new nonexistent** directory for retained output; existing destinations are rejected. For example, after build, use distinct new directories for `npm.cmd run test:browser` and `npm.cmd run test:phase1-browser`. Never point them at historical evidence.
