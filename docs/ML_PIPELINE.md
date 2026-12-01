# Experimental ML infrastructure

Everything in `training/phase3` is offline and separate from the production model. It does not download, train, export, or alter the app. Python standard library and Node are sufficient. Run:

```powershell
C:/Python315/python.exe -m unittest discover -s tests -p phase3_test.py -v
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

Exact detection uses case-folded, whitespace-normalized subject/body text. Near duplicates use exhaustive token-set Jaccard, quadratic in row count: use only on bounded datasets until a scalable, validated candidate-indexing implementation exists. Similarity can miss paraphrases and link unrelated short messages. Splitting joins declared source groups and detected duplicate components, then greedily assigns whole components using a deterministic seed. It does **not** stratify or promise exact proportions; review class distributions, empty partitions, conflicting labels and group sizes before any experiment. The checker independently flags cross-partition exact, near and declared-group overlap. No detection method guarantees no leakage.

`pipeline.evaluate` accepts externally produced binary labels and scores and reports confusion matrix, accuracy, precision, recall, class/macro F1, FPR, FNR, Brier score, ten reliability bins, ROC AUC, trapezoidal PR AUC and stepwise average precision; undefined values are null. These are tools, not calibrated probabilities. `benchmark_candidates` compares caller-supplied scoring functions, calculating metrics and first-pass/repeated Python timings. Timing excludes model loading and does not measure model size, memory or browser performance. It does not train or select models. An actual training harness, immutable split storage, independent holdout, threshold selection, calibration and browser benchmarking remain Phase 3C work.

V2 normalizes NFKC, decodes six specified named entities and numeric entities, removes zero-width characters and complete script/style blocks, strips tags, folds ASCII case, conservatively joins sequences of spaced/dotted ASCII letters, and preserves other characters. It takes subject and body separately and provides word/Unicode-code-point character n-grams. Python and JS are tested on synthetic cases; their Unicode database and whitespace differences mean universal parity is not proven. It is not an HTML parser, a security sanitizer, a complete HTML5 entity decoder, or a general confusable/misspelling detector. It is experimental and is not used in inference. V1, its threshold and production assets are unchanged.

Browser harnesses default to a newly created temporary directory. Set `HAMMER_VERIFY_OUTPUT` to a **new nonexistent** directory for retained output; existing destinations are rejected. For example, after build, use distinct new directories for `npm.cmd run test:browser` and `npm.cmd run test:phase1-browser`. Never point them at historical evidence.
