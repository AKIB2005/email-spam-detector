"""Synthetic-only experimental runner; no production export or real-data authorization."""
import argparse
import itertools
import json
import pickle
import platform
import time
from pathlib import Path

import numpy as np
import sklearn
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.isotonic import IsotonicRegression
from sklearn.linear_model import LogisticRegression
from sklearn.metrics import average_precision_score
from sklearn.naive_bayes import ComplementNB, MultinomialNB
from sklearn.pipeline import FeatureUnion
from sklearn.svm import LinearSVC
import pipeline
from preprocess_v2 import prepare


def features(mode):
    if mode not in ('word', 'char', 'combined'): raise ValueError('invalid feature mode')
    word = TfidfVectorizer(ngram_range=(1,2), token_pattern=r'(?u)\b\w+\b', lowercase=False)
    char = TfidfVectorizer(analyzer='char', ngram_range=(2,4), lowercase=False)
    return FeatureUnion([('word',word),('char',char)]) if mode == 'combined' else word if mode == 'word' else char


def model(name, seed, strength):
    if strength <= 0: raise ValueError('hyperparameter must be positive')
    return {'multinomial_nb':lambda:MultinomialNB(alpha=strength), 'complement_nb':lambda:ComplementNB(alpha=strength),
            'logistic_regression':lambda:LogisticRegression(C=strength, random_state=seed, max_iter=1000),
            'linear_svm':lambda:LinearSVC(C=strength, random_state=seed)}[name]()


def threshold_for(labels, probs, max_fpr):
    # Include 1.000001 as the always-negative option.
    options=sorted(set([0.,1.000001]+[float(x) for x in probs]))
    best=None
    for t in options:
        pred=probs>=t; fp=sum(pred & (labels==0)); neg=sum(labels==0)
        if fp/neg > max_fpr: continue
        tp=sum(pred & (labels==1)); fpr=fp/neg
        key=(tp,-fpr,t)
        if best is None or key>best[0]: best=(key,t)
    return best[1]


def metrics(labels, probs, threshold):
    # An above-one threshold is a valid always-negative classifier.
    m=pipeline.evaluate([int(y) for y in labels], [float(p) for p in probs], min(threshold,1.))
    if threshold>1:
        m=pipeline.evaluate([int(y) for y in labels], [0. for _ in probs], .5) | {k:v for k,v in m.items() if k in ('brier','roc_auc','pr_auc','average_precision','calibration_bins')}
    m['ece']=sum(b['count']*abs(b['mean_score']-b['observed_rate']) for b in m['calibration_bins'])/len(labels)
    return m


def run(rows, config):
    if any(r.get('label_provenance') != 'synthetic' for r in rows):
        raise ValueError('real-data training is disabled pending dataset approval')
    seed=config.get('seed',42); max_fpr=config.get('max_fpr',.05)
    if not 0 <= max_fpr <= 1: raise ValueError('invalid max_fpr')
    modes=config.get('features',['word','char','combined'])
    names=config.get('models',['multinomial_nb','complement_nb','logistic_regression','linear_svm'])
    strengths=config.get('strengths',[.1, 1.])
    calibration=config.get('calibration','sigmoid')
    if calibration not in ('sigmoid','isotonic'): raise ValueError('invalid calibration')
    ratios=tuple(config.get('ratios', [.6,.1,.1,.1,.1]))
    parts=pipeline.split(rows,seed,ratios=ratios,names=('train','selection','calibration','threshold','test'))
    if pipeline.leakage(rows,parts): raise ValueError('detected data leakage')
    texts=[(lambda r: r['subject']+' '+r['body'])(prepare(row['subject'],row['text'])) for row in rows]
    y=np.array([row['label'] for row in rows]); train=parts['train']; val=parts['selection']; cal_indices=parts['calibration']; threshold_indices=parts['threshold']; test=parts['test']
    if calibration=='isotonic' and (len(cal_indices)<100 or min(np.bincount(y[cal_indices], minlength=2))<20):
        raise ValueError('isotonic requires at least 100 calibration samples and 20 per class')
    results=[]; fitted=[]
    for mode in modes:
        vec=features(mode); xtrain=vec.fit_transform([texts[i] for i in train]); xval=vec.transform([texts[i] for i in val])
        for name,strength in itertools.product(names,strengths):
            clf=model(name,seed,strength); started=time.perf_counter(); clf.fit(xtrain,y[train]); elapsed=time.perf_counter()-started
            raw=clf.decision_function(xval) if hasattr(clf,'decision_function') else clf.predict_log_proba(xval)[:,1]-clf.predict_log_proba(xval)[:,0]
            item={'model':name,'features':mode,'strength':strength,'selection_average_precision':float(average_precision_score(y[val],raw)),'training_seconds':elapsed,'selection_unknown_rows':int(sum(xval.getnnz(axis=1)==0))}
            results.append(item); fitted.append((vec,clf,item))
    if not fitted: raise ValueError('no candidates')
    # Candidate selection uses only threshold-independent average precision.
    vec,clf,winner=max(fitted,key=lambda x:x[2]['selection_average_precision'])
    def score(x):
        return clf.decision_function(x) if hasattr(clf,'decision_function') else clf.predict_log_proba(x)[:,1]-clf.predict_log_proba(x)[:,0]
    xcal=vec.transform([texts[i] for i in cal_indices]); raw_cal=score(xcal)
    if calibration=='sigmoid':
        cal=LogisticRegression(random_state=seed).fit(np.asarray(raw_cal).reshape(-1,1),y[cal_indices])
        predict=lambda raw:cal.predict_proba(np.asarray(raw).reshape(-1,1))[:,1]
    else:
        cal=IsotonicRegression(out_of_bounds='clip').fit(raw_cal,y[cal_indices])
        predict=cal.predict
    xthreshold=vec.transform([texts[i] for i in threshold_indices]); threshold_probs=predict(score(xthreshold))
    threshold=threshold_for(y[threshold_indices],threshold_probs,max_fpr)
    xtest=vec.transform([texts[i] for i in test]); started=time.perf_counter()
    raw=clf.decision_function(xtest) if hasattr(clf,'decision_function') else clf.predict_log_proba(xtest)[:,1]-clf.predict_log_proba(xtest)[:,0]
    probs=predict(raw)
    latency=(time.perf_counter()-started)/len(test)
    unknown=xtest.getnnz(axis=1)==0
    return {'synthetic_only':True,'seed':seed,'config':{'models':names,'features':modes,'strengths':strengths,'calibration':calibration,'max_fpr':max_fpr,'ratios':ratios},'runtime':{'python':platform.python_version(),'scikit_learn':sklearn.__version__,'numpy':np.__version__},'split_sizes':{k:len(v) for k,v in parts.items()},'calibration':calibration,'validation_candidates':results,
            'selected':{'model':winner['model'],'features':winner['features'],'strength':winner['strength'],'threshold':threshold,'model_bytes':len(pickle.dumps((vec,clf,cal))),'test':metrics(y[test],probs,threshold),
                        'test_seconds_per_item':latency,'unknown_test_rows':int(sum(unknown)),
                        'inconclusive_test_rows':int(sum(unknown | (abs(probs-threshold)<.1)))},
            'caveat':'Synthetic verification only. Selection, calibration, threshold and test are group-disjoint; inconclusive margin is illustrative and unvalidated.'}


def main():
    parser=argparse.ArgumentParser(); parser.add_argument('manifest'); parser.add_argument('config'); parser.add_argument('--output',required=True); args=parser.parse_args()
    manifest_path=Path(args.manifest).resolve(); manifest=pipeline.load_manifest(manifest_path)
    if manifest['label_provenance'] != 'synthetic': raise ValueError('real-data training is disabled pending dataset approval')
    rows=pipeline.import_data(manifest,manifest_path.parent); config=json.loads(Path(args.config).read_text(encoding='utf-8'))
    report=run(rows,config)
    report['source']={'id':manifest['id'],'sha256':manifest['sha256'],'label_provenance':manifest['label_provenance']}
    with Path(args.output).open('x',encoding='utf-8') as f: json.dump(report,f,indent=2,allow_nan=False)


if __name__ == '__main__': main()
