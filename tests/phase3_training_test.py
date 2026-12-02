"""Synthetic-only training runner tests, never production evaluation."""
import sys
import unittest
from unittest.mock import patch
from pathlib import Path

sys.path.insert(0,str(Path(__file__).resolve().parents[1]/'training'/'phase3'))
import train_experiment as runner


def fixture(n=120):
    return [{'subject':'', 'text':f'unique{i} '+('prize urgent winner' if i%2 else 'meeting agenda team'),
             'label':i%2,'group':'','source':'synthetic','label_provenance':'synthetic'} for i in range(n)]


class TrainingTests(unittest.TestCase):
    def test_all_candidates_synthetic(self):
        report=runner.run(fixture(), {'seed':42,'strengths':[1.]})
        self.assertTrue(report['synthetic_only']); self.assertEqual(len(report['validation_candidates']),12)
        self.assertIn('brier',report['selected']['test']); self.assertIn('ece',report['selected']['test'])
        self.assertEqual(sum(report['split_sizes'].values()),120)

    def test_guards_and_unknown_vocabulary(self):
        rows=fixture(); rows[0]['label_provenance']='verified'
        with self.assertRaises(ValueError): runner.run(rows,{})
        with self.assertRaises(ValueError): runner.run(fixture(),{'calibration':'isotonic'})
        vec=runner.features('word'); vec.fit(['known vocabulary'])
        self.assertEqual(vec.transform(['unseen tokens']).getnnz(),0)
        with self.assertRaises(ValueError): runner.run(fixture(),{'max_fpr':-1})

    def test_isotonic_on_sufficient_synthetic_validation(self):
        report=runner.run(fixture(1200),{'calibration':'isotonic','features':['word'],'models':['logistic_regression'],'strengths':[1.]})
        self.assertEqual(report['calibration'],'isotonic')
        self.assertGreaterEqual(report['split_sizes']['calibration'],100)

    def test_five_partitions_are_group_disjoint_and_deterministic(self):
        rows=fixture(120)
        rows[0]['group']=rows[2]['group']='same-thread'
        names=('train','selection','calibration','threshold','test')
        args={'seed':42,'ratios':(.6,.1,.1,.1,.1),'names':names}
        parts=runner.pipeline.split(rows,**args)
        self.assertEqual(parts,runner.pipeline.split(rows,**args))
        self.assertEqual(runner.pipeline.leakage(rows,parts),[])
        self.assertEqual(sum(0 in p and 2 in p for p in parts.values()),1)
        self.assertTrue(all({rows[i]['label'] for i in p}=={0,1} for p in parts.values()))
        with patch.object(runner.pipeline,'split',return_value=parts):
            report=runner.run(rows,{'features':['word'],'models':['logistic_regression'],'strengths':[1.]})
        self.assertEqual(set(report['split_sizes']),set(names))

    def test_insufficient_class_groups_fail_closed(self):
        rows=fixture(20)
        for row in rows:
            if row['label']==1: row['group']='one-positive-group'
        with self.assertRaises(ValueError): runner.run(rows,{})

    def test_calibration_threshold_and_evaluation_follow_selection(self):
        events=[]
        ap=runner.average_precision_score
        calibrator_fit=runner.LogisticRegression.fit
        choose=runner.threshold_for
        evaluate=runner.metrics
        def ap_record(*args,**kwargs):
            events.append('selection'); return ap(*args,**kwargs)
        def fit_record(instance,*args,**kwargs):
            events.append('calibration'); return calibrator_fit(instance,*args,**kwargs)
        def threshold_record(*args,**kwargs):
            events.append('threshold'); return choose(*args,**kwargs)
        def eval_record(*args,**kwargs):
            events.append('test'); return evaluate(*args,**kwargs)
        with patch.object(runner,'average_precision_score',side_effect=ap_record), patch.object(runner.LogisticRegression,'fit',new=fit_record), patch.object(runner,'threshold_for',side_effect=threshold_record), patch.object(runner,'metrics',side_effect=eval_record):
            runner.run(fixture(),{'features':['word'],'models':['multinomial_nb'],'strengths':[.1,1.]})
        self.assertEqual(events,['selection','selection','calibration','threshold','test'])

if __name__=='__main__': unittest.main()
