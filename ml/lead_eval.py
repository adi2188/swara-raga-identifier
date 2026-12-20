"""Train a second ranker and compare both note sources on identical splits."""
import csv,hashlib,json,sys
from pathlib import Path
import numpy as np
from train import learn,score

root=Path(sys.argv[1])
records=list(csv.DictReader(open('ml/evaluation.csv')))
names=sorted({r['label'] for r in records})
labels=np.array([names.index(r['label']) for r in records])
folds=np.array([int(r['fold']) for r in records])
def load(row,kind):
    key=hashlib.sha256(row['url'].encode()).hexdigest()[:14]
    rows=sorted(json.loads((root/(key+'.pcm.'+kind)).read_text()))
    if not rows:return np.zeros((len(names),12,46))
    assert [r[0] for r in rows[::12]]==names
    return np.asarray([r[2] for r in rows]).reshape(len(names),12,46)
mix=np.stack([load(r,'fit') for r in records])
lead=np.stack([load(r,'lead') for r in records])
valid=lead.any(axis=(1,2,3))
print('Lead tracks with enough notes',valid.sum(),flush=True)
results=np.zeros((len(records),3,len(names)))
for fold in range(5):
    test=folds==fold
    train=~test
    original=score(mix[test],*learn(mix[train],labels[train]))
    use=train&valid
    melody=score(lead[test],*learn(lead[use],labels[use],True))
    results[test,0]=original.max(axis=2)
    results[test,1]=melody.max(axis=2)
    results[test,2]=((original+melody)*.5).max(axis=2)
results[~valid,1:]=results[~valid,:1]
orders=np.argsort(-results,axis=2,kind="stable")
assert all(names[p]==r['predicted'] for p,r in zip(orders[:,0,0],records))
report=dict(count=len(labels),usable=int(valid.sum()))
for k in (1,3):
    report['top'+str(k)]=np.any(orders[:,:,:k]==labels[:,None,None],axis=2).sum(axis=0).tolist()
report['sources']={}
for site in ('parrikar.org','ragajunglism.org'):
    subset=np.array([site in r['source'] for r in records])
    stats={'count':int(subset.sum())}
    for k in (1,3):
        stats['top'+str(k)]=np.any(orders[subset,:,:k]==labels[subset,None,None],axis=2).sum(axis=0).tolist()
    report['sources'][site]=stats
print('Mix, lead, combined',report,flush=True)
with open('ml/lead-evaluation.csv','w') as f:
    writer=csv.writer(f,lineterminator='\n')
    writer.writerow(['url','label','fold','lead_available','mix','lead','blend'])
    for row,ok,pred in zip(records,valid,orders[:,:,0]):
        writer.writerow([row['url'],row['label'],row['fold'],ok,*[names[i] for i in pred]])
weights,centers=learn(lead[valid],labels[valid],True)
report['weights']=weights.tolist()
report['centers']=dict(zip(names,centers.tolist()))
Path('dist/lead-model.js').write_text('const leadModel='+json.dumps(report,indent=2)+'\n')
