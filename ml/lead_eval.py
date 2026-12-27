"""Train a second ranker and compare both note sources on identical splits."""
import csv,hashlib,json,sys
from pathlib import Path
import numpy as np
from train import learn,score
from phrases import counts,learn_phrases,phrase_scores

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
from trajectory import vectors,train_path
def path_data(row):
    key=hashlib.sha256(row['url'].encode()).hexdigest()[:14]
    return json.loads((root/(key+'.pcm.path')).read_text())
z,v=vectors([path_data(r) for r in records])
def sequence(row):
    key=hashlib.sha256(row['url'].encode()).hexdigest()[:14]
    return counts(json.loads((root/(key+'.pcm.tracked')).read_text())['notes'])
tokens=np.stack([sequence(r) for r in records])
valid=lead.any(axis=(1,2,3))
print('Lead tracks with enough notes',valid.sum(),flush=True)
results=np.zeros((len(records),3,len(names)))
ablation=np.zeros((len(records),4,len(names)))
auto=np.zeros(len(records),int)
joint=auto.copy()
export_scores = len(sys.argv)==4 and sys.argv[2]=='--probe-scores'
probe_scores = []
for fold in range(5):
    test=folds==fold
    train=~test
    original=score(mix,*learn(mix[train],labels[train]))
    use=train&valid
    melody=score(lead,*learn(lead[use],labels[use],True))
    base=(original+melody)*.5
    w,c=train_path(z[use],v[use],labels[use],base[use])
    prior=z[test]@w
    motion=(v[test]@c.T).transpose(0,2,1)
    aligned=base+(z@w)[:,None]+(v@c.T).transpose(0,2,1)
    table=learn_phrases(tokens[use],labels[use],aligned[use])
    if export_scores:
        full=aligned+phrase_scores(tokens,table)
        full[~valid]=original[~valid]
        probe_scores.append(full)
        continue
    final=aligned[test]+phrase_scores(tokens[test],table)
    auto[test]=prior.argmax(1)
    joint[test]=final.max(1).argmax(1)
    for i,stage in enumerate([base[test],base[test]+prior[:,None],base[test]+motion,aligned[test]]):
        ablation[test,i]=stage.max(2)
    results[test,0]=original[test].max(axis=2)
    results[test,1]=melody[test].max(axis=2)
    results[test,2]=final.max(axis=2)
if export_scores:
    np.save(sys.argv[3],probe_scores)
    sys.exit(0)
for i in range(4):
    hits=np.argsort(-ablation[:,i])==labels[:,None]
    print('Ablation',i,hits[:,0].sum(),hits[:,:3].sum(),flush=True)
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
    writer.writerow(['url','label','fold','lead_available','mix','lead','blend','tonic_only_pc','joint_pc','without_phrases'])
    for row,ok,pred,a,j,no in zip(records,valid,orders[:,:,0],auto,joint,ablation[:,3].argmax(1)):
        writer.writerow([row['url'],row['label'],row['fold'],ok,*[names[i] for i in pred],a,j,names[no]])
weights,centers=learn(lead[valid],labels[valid],True)
base=.5*(score(mix,*learn(mix,labels))+score(lead,weights,centers))
w,c=train_path(z[valid],v[valid],labels[valid],base[valid])
aligned=base+(z@w)[:,None]+(v@c.T).transpose(0,2,1)
table=learn_phrases(tokens[valid],labels[valid],aligned[valid])
Path('dist/phrases.js').write_text('// Scaled log likelihood ratios from ml/phrases.py\nconst phraseModel='+json.dumps(dict(zip(names,table.tolist())),separators=(',',':'))+'\n')
report['saWeights']=w.tolist()
report['motion']=dict(zip(names,c.tolist()))
report['weights']=weights.tolist()
report['centers']=dict(zip(names,centers.tolist()))
Path('dist/lead-model.js').write_text('const leadModel='+json.dumps(report,indent=2)+'\n')

from confidence import calibrate
calibrate(list(csv.DictReader(open('ml/lead-evaluation.csv'))),results)
