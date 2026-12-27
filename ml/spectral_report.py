"""Merge matched ablations and check that the original split is intact."""
import csv
import sys
from pathlib import Path
import numpy as np
from spectral import key, drone, fifth
from spectral_cnn import norm

root,scorefile,out,peak = map(Path,sys.argv[1:])
rows = list(csv.DictReader(open('ml/evaluation.csv')))
pred = list(csv.DictReader(open(out/'predictions.csv')))
assert len(rows)==len(pred)
fold = np.array([int(r['fold']) for r in rows])
names = sorted({r['label'] for r in rows})
b = np.load(scorefile)[fold,np.arange(len(rows))]
v = np.load(out/'vgg.npy')
p = np.load(peak/'hard.npy')[:,0]
d = np.stack([drone(np.load(root/(key(r)+'.npy'))) for r in rows])
base = b.max(2)
extra = {'Fifth':(b+fifth(d)[:,None]).max(2),
         'PeakCNN':p,'Swara+Peak':norm(base)+.25*norm(p),
         'VGGish':v,'Swara+VGGish':norm(base)+.25*norm(v)}
for name,s in extra.items():
    assert s.shape==base.shape and np.isfinite(s).all()
    for r,row,rank in zip(pred,rows,np.argsort(-s,kind='stable')):
        assert r['hash']==row['hash']
        r[name]=' | '.join(names[j] for j in rank[:3])
with open(out/'combined.csv','w') as fp:
    writer = csv.DictWriter(fp,fieldnames=list(pred[0]),lineterminator='\n')
    writer.writeheader()
    writer.writerows(pred)
