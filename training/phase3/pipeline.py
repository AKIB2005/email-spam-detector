"""Offline, dataset-independent audit helpers. No training or downloads."""
import csv
import hashlib
import json
import math
import random
import re
import time
from collections import Counter, defaultdict
from pathlib import Path


def load_manifest(path):
    manifest = json.loads(Path(path).read_text(encoding='utf-8'))
    required = {'id', 'path', 'sha256', 'adapter', 'license', 'source', 'label_map', 'label_provenance'}
    if not isinstance(manifest, dict) or not required <= manifest.keys():
        raise ValueError('manifest missing required fields')
    if any(not isinstance(manifest[k], str) or not manifest[k].strip() for k in required - {'label_map'}):
        raise ValueError('manifest string field is empty or invalid')
    if not re.fullmatch('[0-9a-fA-F]{64}', manifest['sha256']):
        raise ValueError('invalid SHA-256')
    if manifest['adapter'] not in ('csv', 'tsv', 'jsonl') or manifest['label_provenance'] not in ('verified', 'inferred', 'synthetic'):
        raise ValueError('invalid adapter or label provenance')
    if not isinstance(manifest['label_map'], dict) or not manifest['label_map'] or any(type(v) is not int or v not in (0, 1) for v in manifest['label_map'].values()):
        raise ValueError('label_map must map strings to binary integers')
    return manifest


def import_data(manifest, root):
    path = Path(root) / manifest['path']
    digest = hashlib.sha256(path.read_bytes()).hexdigest()
    if digest.lower() != manifest['sha256'].lower():
        raise ValueError('source checksum mismatch')
    columns = {'text': 'text', 'label': 'label', 'group': 'group', 'subject': 'subject'} | manifest.get('columns', {})
    with path.open(encoding=manifest.get('encoding', 'utf-8'), newline='') as f:
        rows = (json.loads(line) for line in f if line.strip()) if manifest['adapter'] == 'jsonl' else csv.DictReader(f, delimiter='\t' if manifest['adapter'] == 'tsv' else ',')
        result = []
        for line, row in enumerate(rows, 1):
            text, label = row.get(columns['text']), row.get(columns['label'])
            if not isinstance(text, str) or not text.strip() or label not in manifest['label_map']:
                raise ValueError(f'invalid text or unmapped label at row {line}')
            result.append({'text': text, 'subject': row.get(columns['subject'], '') or '', 'label': manifest['label_map'][label], 'group': row.get(columns['group'], '') or '', 'source': manifest['id'], 'label_provenance': manifest['label_provenance']})
    return result


def canonical(row):
    return re.sub(r'\s+', ' ', (row['subject'] + ' ' + row['text']).casefold()).strip()


def audit(rows, threshold=.85):
    if not 0 < threshold <= 1: raise ValueError('invalid similarity threshold')
    exact = defaultdict(list)
    raw = defaultdict(list)
    for i, row in enumerate(rows):
        exact[canonical(row)].append(i)
        raw[(row['subject'], row['text'])].append(i)
    # Exact prefix-filtered Jaccard join. Global token order ensures that any
    # qualifying pair shares a prefix token; dense buckets can still be quadratic.
    texts = [canonical(r) for r in rows]
    tokens = [set(re.findall(r'\w+', text)) for text in texts]
    frequencies = Counter(token for item in tokens for token in item)
    index = defaultdict(list); near = []; comparisons = 0
    for i, item in enumerate(tokens):
        ordered = sorted(item, key=lambda token: (frequencies[token], token))
        prefix = ordered[:len(item) - math.ceil(threshold * len(item)) + 1] if item else []
        candidates = set(j for token in prefix for j in index[token])
        for j in sorted(candidates):
            if texts[i] == texts[j]: continue
            other = tokens[j]
            if min(len(item), len(other)) < threshold * max(len(item), len(other)): continue
            comparisons += 1
            score = len(item & other) / len(item | other)
            if score >= threshold: near.append((j, i, round(score, 4)))
        for token in prefix: index[token].append(i)
    groups = [v for v in exact.values() if len(v) > 1]
    return {'distribution': dict(Counter(str(r['label']) for r in rows)), 'raw_exact_duplicates': [v for v in raw.values() if len(v)>1], 'exact_duplicates': groups,
            'conflicting_exact': [g for g in groups if len({rows[i]['label'] for i in g}) > 1], 'near_duplicates': near, 'candidate_comparisons': comparisons}


def split(rows, seed=42, ratios=(.7, .15, .15), near_threshold=.85, names=None):
    if names is None:
        names = ('train', 'validation', 'test')
    if len(ratios) != len(names) or len(ratios) < 2 or len(set(names)) != len(names) or any(x <= 0 for x in ratios) or not math.isclose(sum(ratios), 1): raise ValueError('invalid split ratios or names')
    # Connected components join source groups and duplicate/near-duplicate links.
    parent = list(range(len(rows)))
    def find(x):
        while parent[x] != x:
            parent[x] = parent[parent[x]]; x = parent[x]
        return x
    def union(a, b): parent[find(a)] = find(b)
    first = {}
    for i, row in enumerate(rows):
        key = (row['source'], row['group']) if row['group'] else None
        if key is not None:
            if key in first: union(i, first[key])
            else: first[key] = i
    report = audit(rows, near_threshold)
    if report['conflicting_exact']: raise ValueError('conflicting exact labels require review')
    for group in report['exact_duplicates']:
        for i in group[1:]: union(group[0], i)
    for a, b, _ in report['near_duplicates']: union(a, b)
    components = defaultdict(list)
    for i in range(len(rows)): components[find(i)].append(i)
    groups = list(components.values())
    totals = Counter(r['label'] for r in rows)
    if set(totals) != {0, 1} or min(totals.values()) < len(ratios):
        raise ValueError('both classes need at least one example per partition')
    best = None
    for attempt in range(24):
        ordered = groups.copy(); random.Random(seed + attempt).shuffle(ordered)
        ordered.sort(key=len, reverse=True)
        partitions = [[] for _ in ratios]; counts = [Counter() for _ in ratios]
        remaining = Counter(c for group in ordered for c in {rows[i]['label'] for i in group})
        for group in ordered:
            gc = Counter(rows[i]['label'] for i in group)
            eligible = set(range(len(ratios)))
            for c in gc:
                missing = {k for k in range(len(ratios)) if not counts[k][c]}
                if remaining[c] <= len(missing) and missing:
                    eligible &= missing
            if not eligible: break
            def cost(k):
                return sum(((counts[k][c]+gc[c]-ratios[k]*totals[c]) / totals[c])**2 - ((counts[k][c]-ratios[k]*totals[c]) / totals[c])**2 for c in (0, 1))
            idx = min(sorted(eligible), key=cost)
            partitions[idx].extend(group); counts[idx].update(gc)
            remaining.subtract(gc.keys())
        if sum(map(len, partitions)) == len(rows) and all(all(c[k] for k in (0, 1)) for c in counts):
            error = sum(((counts[k][c]-ratios[k]*totals[c])/totals[c])**2 for k in range(len(ratios)) for c in (0,1))
            if best is None or error < best[0]: best = (error, partitions)
    if best is None: raise ValueError('cannot establish both classes in every partition with detected groups; review group sizes or seed')
    return dict(zip(names, best[1]))


def leakage(rows, partitions, threshold=.85):
    owner = {}
    for name, indices in partitions.items():
        for i in indices:
            if not isinstance(i, int) or i < 0 or i >= len(rows) or i in owner: raise ValueError('invalid or repeated split index')
            owner[i] = name
    if len(owner) != len(rows): raise ValueError('split does not cover all rows')
    report = audit(rows, threshold); leaks = []
    for group in report['exact_duplicates']:
        if len({owner[i] for i in group}) > 1: leaks.append({'kind': 'exact', 'indices': group})
    for a, b, score in report['near_duplicates']:
        if owner[a] != owner[b]: leaks.append({'kind': 'near', 'indices': [a, b], 'similarity': score})
    group_owners = defaultdict(set)
    for i, r in enumerate(rows):
        if r['group']: group_owners[(r['source'], r['group'])].add(owner[i])
    if any(len(v) > 1 for v in group_owners.values()): leaks.append({'kind': 'group'})
    return leaks


def evaluate(labels, scores, threshold=.5):
    if not 0 <= threshold <= 1 or not labels or len(labels) != len(scores) or any(type(y) is not int or y not in (0, 1) for y in labels) or any(not math.isfinite(p) or not 0 <= p <= 1 for p in scores): raise ValueError('invalid labels or scores')
    tp=sum(y==1 and p>=threshold for y,p in zip(labels,scores)); fp=sum(y==0 and p>=threshold for y,p in zip(labels,scores))
    fn=sum(y==1 and p<threshold for y,p in zip(labels,scores)); tn=len(labels)-tp-fp-fn
    div=lambda a,b: a/b if b else None
    precision=div(tp,tp+fp); recall=div(tp,tp+fn)
    f1=div(2*tp,2*tp+fp+fn); ham_f1=div(2*tn,2*tn+fp+fn)
    positives=sum(labels); negatives=len(labels)-positives
    # Ties share one threshold; AP is stepwise average precision, not trapezoidal PR AUC.
    ordered=sorted(zip(scores,labels),reverse=True); roc=ap=pr_auc=None
    if positives and negatives:
        t=f=0; last_t=last_f=0; last_precision=1.; roc=ap=pr_auc=0.; k=0
        while k<len(ordered):
            score=ordered[k][0]
            while k<len(ordered) and ordered[k][0]==score:
                if ordered[k][1]: t+=1
                else: f+=1
                k+=1
            roc+=(f-last_f)/negatives*(t+last_t)/(2*positives)
            ap+=(t-last_t)/positives*t/(t+f)
            precision_at_threshold=t/(t+f)
            pr_auc+=(t-last_t)/positives*(precision_at_threshold+last_precision)/2
            last_precision=precision_at_threshold
            last_t,last_f=t,f
    bins=[]
    for i in range(10):
        values=[(y,p) for y,p in zip(labels,scores) if min(int(p*10),9)==i]
        if values: bins.append({'bin':i,'count':len(values),'mean_score':sum(p for _,p in values)/len(values),'observed_rate':sum(y for y,_ in values)/len(values)})
    return {'confusion': {'tn':tn,'fp':fp,'fn':fn,'tp':tp}, 'accuracy':div(tp+tn,len(labels)), 'precision':precision, 'recall':recall, 'f1':f1, 'macro_f1':(f1+ham_f1)/2 if f1 is not None and ham_f1 is not None else None, 'fpr':div(fp,fp+tn), 'fnr':div(fn,fn+tp), 'brier':sum((p-y)**2 for y,p in zip(labels,scores))/len(labels), 'roc_auc':roc,'pr_auc':pr_auc,'average_precision':ap,'calibration_bins':bins}


def benchmark(predict, inputs, repeats=3):
    if not inputs or repeats < 1: raise ValueError('empty benchmark')
    timings=[]
    for _ in range(repeats):
        start=time.perf_counter()
        for item in inputs: predict(item)
        timings.append((time.perf_counter()-start)/len(inputs))
    return {'seconds_per_item': timings, 'repeats': repeats, 'items': len(inputs)}


def benchmark_candidates(candidates, inputs, labels, threshold=.5, repeats=3):
    """Benchmark caller-supplied score functions, with no implicit model fitting."""
    if not candidates or not inputs or len(inputs) != len(labels): raise ValueError('invalid benchmark inputs')
    results = {}
    for name, candidate in candidates.items():
        start=time.perf_counter(); scores=[candidate(item) for item in inputs]
        first=(time.perf_counter()-start)/len(inputs)
        results[name]={'metrics':evaluate(labels,scores,threshold),'first_pass_seconds_per_item':first,
                       'repeated':benchmark(candidate,inputs,repeats)}
    return results
