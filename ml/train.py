"""Shared log-linear ranker with latent tonic. Run from the Swara checkout."""
from pairs import evaluate_pairs
import json, sys, re, hashlib, csv
from pathlib import Path
from collections import Counter
import numpy as np
from scipy.optimize import minimize
from scipy.special import logsumexp


def read(root):
    groups={r["url"]:r["group"] for r in csv.DictReader(open("ml/junglism.csv"))}
    records, seen, examples = [],set(),[]
    for path in sorted(root.glob('*.pcm.fit')):
        key=path.name.split('.')[0]
        _,label,artist,url,source=json.loads((root/(key+'.json')).read_text())
        data=(root/(key+'.pcm')).read_bytes()
        digest=hashlib.sha256(data).hexdigest()
        # An essay and VPL can share an opening but use different durations.
        prefix=hashlib.sha256(data[:60*32000]).digest()
        if prefix in seen: continue
        seen.add(prefix)
        # Keep repeated artist tags across VPL and essay excerpts in one fold.
        tag=re.split('[_-]',url.split('/')[-1])[0].lower()
        tag={'mm':'mansur','kg':'kumar','dvp':'paluskar','dvpaluskar':'paluskar','nazsal':'salamat'}.get(tag,tag)
        tag=groups.get(url,tag)
        rows=sorted(json.loads(path.read_text()))
        names=sorted(set(r[0] for r in rows))
        assert len(rows)==len(names)*12 and label in names
        records.append([label,artist,url,source,tag,len(data)/32000,digest])
        examples.append(np.asarray([r[2] for r in rows],dtype=float))
    X=np.asarray(examples,float).reshape(len(records),len(names),12,-1)
    assert np.isfinite(X).all()
    return records,names,X,np.array([names.index(r[0]) for r in records])

def fit(x,y):
    # Optimize the marginal likelihood of the annotated raga, summing over Sa.
    scale=x.std(axis=(0,1,2)).clip(.025)
    z=x/scale
    idx=np.arange(len(y))
    prior=np.zeros(len(scale))
    prior[0]=12*scale[0]
    prior[4]=5*scale[4]
    def loss(w):
        logits=z@w
        total=logsumexp(logits,axis=(1,2))
        target=logsumexp(logits[idx,y],axis=1)
        delta=np.exp(logits-total[:,None,None])
        delta[idx,y]-=np.exp(logits[idx,y]-target[:,None])
        penalty=w-prior
        return (total-target).sum()+penalty@penalty, np.einsum('ijk,ijkl->l',delta,z)+2*penalty
    opt=minimize(loss,prior,jac=True,method='L-BFGS-B')
    assert opt.success,opt.message
    return opt.x/scale

def learn(x,y,lead=False):
    # Lead separation makes log contrasts more robust to accompaniment.
    w=fit(x,y)
    if not lead:w=.7*w+.3*np.pad(fit(x[...,:28],y),(0,x.shape[-1]-28))
    # Soft alignment to Sa using only the training partition.
    from scipy.special import softmax
    prob=softmax(x[np.arange(len(y)),y]@w,axis=1)
    aligned=(chroma(x)*prob[:,:,None]).sum(axis=1)
    membership=np.eye(x.shape[1])[y]
    centers=membership.T@aligned/(membership.sum(axis=0)[:,None]+3)
    return w,4*centers

def chroma(x):
    hist=np.log(x[:,0,:,[4,10,16]].transpose(1,0,2)+.003)
    hist-=hist.mean(axis=2,keepdims=True)
    hist/=np.linalg.norm(hist,axis=(1,2),keepdims=True).clip(1e-10)
    return np.stack([np.roll(hist,-j,axis=2).reshape(len(x),-1) for j in range(12)],1)

def score(x,w,centers):
    return x@w+(chroma(x)@centers.T).transpose(0,2,1)

def evaluate(records,names,X,y):
    predictions=np.empty(y.shape,int)
    orders=[]
    folds=[]
    for r in records:r.append(None)
    # Preserve the original performer splits for paired comparisons.
    frozen=json.loads(Path("ml/archive-folds.json").read_text())
    assignment=np.array([frozen.get(r[4],int(hashlib.sha256(r[4].encode()).hexdigest(),16)%5) for r in records])
    for fold in range(5):
        tr,te=np.flatnonzero(assignment!=fold),np.flatnonzero(assignment==fold)
        params=learn(X[tr],y[tr])
        scores=score(X,*params)
        folds.append((tr,te,scores))
        for i in te:
            records[i][-1]=fold
            predictions[i]=np.argmax(scores[i].max(axis=1))
            orders.append((i,np.argsort(-scores[i].max(axis=1))))
    baseline=X[:,:,:,0].max(axis=2).argmax(axis=1)
    metrics=dict(count=len(y),catalogue=sum('/vpl/' in r[3] for r in records),
                 hours=round(sum(r[5] for r in records)/3600,2),
                 labels=dict(Counter(r[0] for r in records)),
                 top1=int(sum(predictions==y)),top3=sum(int(y[i] in order[:3]) for i,order in orders),
                 rules=int(sum(baseline==y)))
    print(metrics)
    with open('ml/evaluation.csv','w') as out:
        writer=csv.writer(out,lineterminator='\n')
        writer.writerow('label artist url source group seconds hash fold predicted rules'.split())
        for r,p,b in zip(records,predictions,baseline):writer.writerow(r+[names[p],names[b]])
    with open('ml/coverage.csv','w') as f:
        out=csv.writer(f,lineterminator='\n')
        out.writerow(['raga','excerpts','performer_tags','top1','top3'])
        for j,name in enumerate(names):
            indices=np.where(y==j)[0]
            out.writerow([name,len(indices),len({records[i][4] for i in indices}),
                sum(predictions[indices]==j),sum(int(j in order[:3]) for i,order in orders if y[i]==j)])
    return metrics,folds

if __name__=='__main__':
    records,names,X,y=read(Path(sys.argv[1]))
    metrics,folds=evaluate(records,names,X,y)
    weights,centers=learn(X,y)
    model=dict(pairs=evaluate_pairs(Path(sys.argv[1]),records,names,X,y,folds,score(X,weights,centers)),
               centers=dict(zip(names,centers.tolist())),
               weights=weights.tolist(),metrics=metrics)
    Path('dist/model.js').write_text('const model='+json.dumps(model,indent=2)+'\n')
