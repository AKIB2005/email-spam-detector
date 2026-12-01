"""Deterministic synthetic scalability check; no private messages."""
import json
import time
import tracemalloc
import pipeline

results=[]
for count in (500, 2000, 5000):
    rows=[{'subject':'', 'text':f'token{i} group{i//2} common', 'label':i%2,
           'group':'','source':'synthetic','label_provenance':'synthetic'} for i in range(count)]
    tracemalloc.start(); start=time.perf_counter()
    audit=pipeline.audit(rows); audit_seconds=time.perf_counter()-start
    start=time.perf_counter(); split=pipeline.split(rows); split_seconds=time.perf_counter()-start
    _,peak=tracemalloc.get_traced_memory(); tracemalloc.stop()
    results.append({'synthetic_rows':count,'audit_seconds':round(audit_seconds,4),'split_seconds_including_audit':round(split_seconds,4),
                    'candidate_comparisons':audit['candidate_comparisons'],'all_pairs':count*(count-1)//2,
                    'peak_python_bytes':peak,'partition_sizes':{k:len(v) for k,v in split.items()}})
print(json.dumps(results,indent=2))
