"""Synthetic-only tests; no corpus or training involved."""
import hashlib
import json
import random
import subprocess
import sys
import tempfile
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / 'training' / 'phase3'))
import pipeline
import preprocess_v2 as p


class PipelineTests(unittest.TestCase):
    def test_prefix_index_matches_exhaustive_jaccard(self):
        rng=random.Random(71)
        rows=[{'subject':'','text':' '.join(sorted(rng.sample([f'token{k}' for k in range(16)],rng.randint(2,10)))), 'label':i%2,'group':'','source':'synthetic'} for i in range(120)]
        for threshold in (.5,.7,.85,1.):
            found={(a,b) for a,b,_ in pipeline.audit(rows,threshold)['near_duplicates']}
            expected=set()
            for i in range(len(rows)):
                for j in range(i):
                    a=set(rows[i]['text'].split()); b=set(rows[j]['text'].split())
                    if rows[i]['text'] != rows[j]['text'] and len(a & b)/len(a | b)>=threshold: expected.add((j,i))
            self.assertEqual(found,expected)

    def test_split_rejects_insufficient_groups(self):
        rows=[{'subject':'','text':f'unique{i}','label':i%2,'group':'same','source':'synthetic'} for i in range(12)]
        with self.assertRaises(ValueError): pipeline.split(rows)

    def test_manifest_import_checksum_and_validation(self):
        with tempfile.TemporaryDirectory() as d:
            root = Path(d); data = b'text,label,group\nhello,ham,a\nclaim prize,spam,b\n'
            (root/'fixture.csv').write_bytes(data)
            m = {'id':'synthetic','path':'fixture.csv','sha256':hashlib.sha256(data).hexdigest(),'adapter':'csv','license':'synthetic','source':'synthetic','label_map':{'ham':0,'spam':1},'label_provenance':'synthetic'}
            (root/'manifest.json').write_text(json.dumps(m), encoding='utf-8')
            rows = pipeline.import_data(pipeline.load_manifest(root/'manifest.json'),root)
            self.assertEqual([r['label'] for r in rows],[0,1])
            m['sha256'] = '0'*64
            with self.assertRaises(ValueError): pipeline.import_data(m,root)
            m['label_map']['spam'] = 2
            (root/'manifest.json').write_text(json.dumps(m),encoding='utf-8')
            with self.assertRaises(ValueError): pipeline.load_manifest(root/'manifest.json')

    def test_duplicates_group_split_leakage(self):
        texts = ['alpha beta gamma delta','alpha beta gamma delta','alpha beta gamma delta extra','meeting tomorrow','normal note','free prize','please read','other notice','different body','hello friend','other legitimate']
        rows=[{'subject':'','text':t,'label':int(5<=i<10),'group': 'thread' if i in (3,4) else '', 'source':'synthetic'} for i,t in enumerate(texts)]
        a=pipeline.audit(rows,.8)
        self.assertEqual(a['exact_duplicates'],[[0,1]])
        self.assertTrue(a['near_duplicates'])
        parts=pipeline.split(rows,42,near_threshold=.8)
        self.assertEqual(parts,pipeline.split(rows,42,near_threshold=.8))
        self.assertEqual(pipeline.leakage(rows,parts,.8),[])
        self.assertTrue(all({rows[i]['label'] for i in part} == {0,1} for part in parts.values()))
        self.assertTrue(pipeline.leakage(rows,{'train':[0,3,5,6,7,8,9,10], 'validation':[1,4], 'test':[2]},.8))
        rows[1]['label']=1
        with self.assertRaises(ValueError): pipeline.split(rows)

    def test_metrics_and_benchmark(self):
        m=pipeline.evaluate([0,0,1,1],[.1,.8,.2,.9])
        self.assertEqual(m['confusion'],{'tn':1,'fp':1,'fn':1,'tp':1})
        self.assertEqual(m['f1'],.5); self.assertEqual(m['fpr'],.5)
        self.assertEqual(m['roc_auc'],.75)
        self.assertAlmostEqual(m['average_precision'],5/6)
        self.assertAlmostEqual(m['pr_auc'],19/24)
        self.assertIsNone(pipeline.evaluate([1],[.9])['roc_auc'])
        self.assertEqual(pipeline.benchmark(lambda x:x,[1,2],2)['items'],2)
        result=pipeline.benchmark_candidates({'fixture':lambda x:x},[.1,.9],[0,1],repeats=1)
        self.assertEqual(result['fixture']['metrics']['accuracy'],1)

    def test_configured_adapters_and_audit_cli(self):
        with tempfile.TemporaryDirectory() as d:
            root=Path(d)
            for adapter, content in [('tsv','text\tlabel\nhello1\tham\nhello2\tham\nhello3\tham\nprize1\tspam\nprize2\tspam\nprize3\tspam\n'),('jsonl',''.join(json.dumps({'text':f'message{i}','label':'ham' if i<3 else 'spam'})+'\n' for i in range(6)))]:
                data=content.encode(); (root/'input').write_bytes(data)
                manifest={'id':'fixture','path':'input','sha256':hashlib.sha256(data).hexdigest(),'adapter':adapter,'license':'synthetic','source':'synthetic','label_map':{'ham':0,'spam':1},'label_provenance':'synthetic'}
                (root/'manifest.json').write_text(json.dumps(manifest),encoding='utf-8')
                self.assertEqual(len(pipeline.import_data(pipeline.load_manifest(root/'manifest.json'),root)),6)
            (root/'config.json').write_text(json.dumps({'manifest':'manifest.json','seed':7}),encoding='utf-8')
            report=root/'report.json'
            subprocess.run([sys.executable,str(ROOT/'training/phase3/audit_data.py'),str(root/'config.json'),'--output',str(report)],check=True)
            self.assertEqual(json.loads(report.read_text(encoding='utf-8'))['rows'],6)
            self.assertEqual(subprocess.run([sys.executable,str(ROOT/'training/phase3/audit_data.py'),str(root/'config.json'),'--output',str(report)],capture_output=True).returncode,1)

    def test_preprocessing_python_javascript_parity(self):
        cases=[['Subject','ＦＲＥＥ &amp; prize'],['नमस्ते','तुमचा संदेश'],['हिंदी','आपका खाता सुरक्षित है'],['मराठी','कृपया तुमचे खाते तपासा'],['emoji','👩🏽‍💻 😀 🚀'],['cafe\u0301','é हिन्दी mixed Αа English'],['s.p.a.m','f\u200br\u200be\u200be'],['','frее free'],['','<b>hi</b> &#x1f600; &#99999999;'],['',''],['a','x'*100001],['','hello   world!!!']]
        js="const p=require('./training/phase3/preprocess_v2.cjs');let s='';process.stdin.on('data',x=>s+=x).on('end',()=>console.log(JSON.stringify(JSON.parse(s).map(x=>{let r=p.prepare(...x);return [r,p.ngrams(r.body,2,'word'),p.ngrams(r.body,2,'char')]}))));"
        output=subprocess.run(['node','-e',js],cwd=ROOT,input=json.dumps(cases),text=True,capture_output=True,check=True)
        expected=[]
        for subject,body in cases:
            r=p.prepare(subject,body); expected.append([r,p.ngrams(r['body'],2,'word'),p.ngrams(r['body'],2,'char')])
        self.assertEqual(json.loads(output.stdout),expected)


if __name__ == '__main__': unittest.main()
