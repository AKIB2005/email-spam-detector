"""Audit a user-provided dataset; output aggregates, never message text."""
import argparse
import json
from pathlib import Path
import pipeline

parser=argparse.ArgumentParser()
parser.add_argument('config', help='experiment JSON')
parser.add_argument('--output', required=True, help='new report path')
args=parser.parse_args()
config_path=Path(args.config).resolve()
config=json.loads(config_path.read_text(encoding='utf-8'))
if set(config)-{'manifest','seed','ratios','near_threshold'} or 'manifest' not in config: raise ValueError('invalid configuration')
manifest_path=(config_path.parent/config['manifest']).resolve()
manifest=pipeline.load_manifest(manifest_path)
rows=pipeline.import_data(manifest,manifest_path.parent)
threshold=config.get('near_threshold',.85); seed=config.get('seed',42)
audit=pipeline.audit(rows,threshold)
parts=pipeline.split(rows,seed,tuple(config.get('ratios',[.7,.15,.15])),threshold)
result={'config':config,'source':{'id':manifest['id'],'sha256':manifest['sha256'],'label_provenance':manifest['label_provenance']},'rows':len(rows),'distribution':audit['distribution'],'raw_exact_duplicate_groups':len(audit['raw_exact_duplicates']),'normalized_duplicate_groups':len(audit['exact_duplicates']),'conflicting_exact_groups':len(audit['conflicting_exact']),'near_duplicate_pairs':len(audit['near_duplicates']),'split_sizes':{k:len(v) for k,v in parts.items()},'split_distribution':{k:dict(__import__('collections').Counter(str(rows[i]['label']) for i in v)) for k,v in parts.items()},'leakage':pipeline.leakage(rows,parts,threshold)}
with Path(args.output).open('x',encoding='utf-8') as f: json.dump(result,f,indent=2)
