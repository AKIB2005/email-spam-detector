"""Synthetic-only training runner tests, never production evaluation."""
import sys
import unittest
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
        report=runner.run(fixture(700),{'calibration':'isotonic','features':['word'],'models':['logistic_regression'],'strengths':[1.]})
        self.assertEqual(report['calibration'],'isotonic')
        self.assertGreaterEqual(report['split_sizes']['validation'],100)

if __name__=='__main__': unittest.main()
