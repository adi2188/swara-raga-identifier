"""Verify pitch rotation, fold outputs and paired model changes."""
import csv
import sys
from pathlib import Path
import numpy as np
from contrast import describe

out = Path(sys.argv[1])
x = np.random.default_rng(1).random((160,36))
for shift in range(12):
    np.testing.assert_allclose(describe(np.roll(x,3*shift,axis=1),shift),describe(x,0))
rows = list(csv.DictReader(open('ml/evaluation.csv')))
pred = list(csv.DictReader(open(out/'predictions.csv')))
assert [r['hash'] for r in rows]==[r['hash'] for r in pred]
folds = np.array([int(r['fold']) for r in rows])
for f in range(5):
    for seed in range(3):
        data = np.load(out/f'embedding-{f}-{seed}.npz')
        np.testing.assert_array_equal(data['indices'],np.flatnonzero(folds==f))
        np.testing.assert_allclose(np.linalg.norm(data['z'],axis=1),1,atol=1e-5)
groups,idx = np.unique([r['group'] for r in rows],return_inverse=True)
draw = np.random.default_rng(2026).integers(len(groups),size=(10000,len(groups)))
size = np.bincount(idx)[draw].sum(1)
def hits(name):
    return np.array([p[name].split(' | ')[0]==r['label'] for p,r in zip(pred,rows)],int)
for a,b in [('Absolute','Relative'),('Relative','Contrast'),
            ('Swara+Relative','Swara+Contrast'),('Swara','Swara+Contrast')]:
    d = hits(b)-hits(a)
    pct = 100*np.bincount(idx,weights=d)[draw].sum(1)/size
    print(a,b,sum(d==1),sum(d==-1),np.percentile(pct,[2.5,97.5]).round(2),
          [int(d[folds==f].sum()) for f in range(5)])
