"""Offline Pythia-14m probe. Run from repo root with cache and HF snapshot paths."""
import csv, hashlib, json, sys
from functools import lru_cache
from pathlib import Path
import numpy as np
from scipy.special import softmax, ndtr
from safetensors.numpy import load_file

root, model, score_file = map(Path, sys.argv[1:])
weights = {k.removeprefix('gpt_neox.'): v.astype('f') for k,v in
           load_file(model/'model.safetensors').items() if k.startswith('gpt_neox.')}
vocab = json.loads((model/'tokenizer.json').read_text())['model']['vocab']
ids = np.array([vocab['Ġ'+s] for s in 'SrRgGmMPdDnN'])

def encode(seq):
    """Frozen GPT-NeoX forward for EleutherAI/pythia-14m only."""
    x = weights['embed_in.weight'][ids[seq]]
    n = len(x)
    phase = np.outer(np.arange(n), 10000.**(-np.arange(4)/4)).astype('f')
    cos, sin = np.tile(np.cos(phase),2), np.tile(np.sin(phase),2)
    mask = np.triu(np.full((n,n), -np.inf, dtype='f'),1)

    def rotate(t):
        a,b = t[:,:,:4],t[:,:,4:8]
        return np.concatenate([t[:,:,:8]*cos + np.concatenate([-b,a],2)*sin,t[:,:,8:]],2)

    def norm(t,key):
        y = (t-t.mean(1,keepdims=True))/np.sqrt(t.var(1,keepdims=True)+1e-5)
        return y*weights[key+'.weight']+weights[key+'.bias']

    def dense(t,key):
        return t@weights[key+'.weight'].T+weights[key+'.bias']

    for i in range(6):
        p = f'layers.{i}.'
        qkv = dense(norm(x,p+'input_layernorm'),p+'attention.query_key_value')
        q,k,v = qkv.reshape(n,4,3,32).transpose(2,1,0,3)
        att = softmax(rotate(q)@rotate(k).transpose(0,2,1)/np.sqrt(32.)+mask,axis=-1)
        context = (att.astype('f')@v).transpose(1,0,2).reshape(n,128)
        h = dense(norm(x,p+'post_attention_layernorm'),p+'mlp.dense_h_to_4h')
        x = x+dense(context,p+'attention.dense')+dense(h*ndtr(h),p+'mlp.dense_4h_to_h')
    return norm(x,'final_layer_norm')

rows = list(csv.DictReader(open('ml/evaluation.csv')))
names = sorted({r['label'] for r in rows})
labels = np.array([names.index(r['label']) for r in rows])
folds = np.array([int(r['fold']) for r in rows])
scores = np.load(score_file)
assert scores.shape == (5,len(rows),len(names),12)

@lru_cache(None)
def features(i,sa):
    key = hashlib.sha256(rows[i]['url'].encode()).hexdigest()[:14]
    notes = json.loads((root/(key+'.pcm.tracked')).read_text())['notes']
    seq = (np.array([n['p'] for n in notes],int)-sa)%12
    hidden = np.vstack([encode(seq[j:j+128]) for j in range(0,len(seq),128)])
    counts = np.bincount(seq,minlength=12)
    pairs = np.bincount(seq[:-1]*12+seq[1:],minlength=144)
    return np.sqrt(np.r_[counts,pairs]/len(seq)), np.r_[hidden.mean(0),hidden.std(0)]

def classify(x,train):
    # Same normalized linear kernel ridge readout for each representation.
    x = x-x[train].mean(0)
    x /= np.maximum(np.linalg.norm(x,axis=1,keepdims=True),1e-8)
    a = x[train]
    y = np.eye(len(names))[labels[train]]
    return (x[~train]@a.T)@np.linalg.solve(a@a.T+np.eye(len(a)),y)

out = np.zeros((5,len(rows),len(names)))
for f,s in enumerate(scores):
    test = folds==f
    tonic = s.max(1).argmax(1)
    direct,lm = map(np.stack,zip(*(features(i,int(t)) for i,t in enumerate(tonic))))
    base = s[test].max(2)
    out[0,test] = base
    def standard(x):
        return (x-x.mean(1,keepdims=True))/np.maximum(x.std(1,keepdims=True),1e-8)
    for k,x in enumerate([direct,lm],1):
        pred = classify(x,~test)
        out[k,test] = pred
        out[k+2,test] = standard(base)+.25*standard(pred)
    print('Finished fold',f,flush=True)
for name,p in zip(['Swara','counts','Pythia','Swara + counts','Swara + Pythia'],out):
    hits = np.argsort(-p,kind='stable')==labels[:,None]
    print(name,hits[:,0].sum(),hits[:,:3].sum())
    if name.startswith('Swara +'):
        before = np.argsort(-out[0],kind='stable')==labels[:,None]
        for k in (1,3):
            old,new = [h[:,:k].any(1) for h in (before,hits)]
            print('  top',k,'gains',sum(new & ~old),'losses',sum(old & ~new))
