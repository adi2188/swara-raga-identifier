"""Tonic-relative spectral embeddings on the grouped Swara benchmark."""
import csv
import hashlib
import sys
from pathlib import Path

import numpy as np
from scipy.fft import rfft
from scipy.ndimage import gaussian_filter1d


def chroma(path):
    audio = np.fromfile(path, '<i2').astype('f')
    frames = np.lib.stride_tricks.sliding_window_view(audio, 3200)[::1600]
    mag = abs(rfft(frames * np.hanning(3200).astype('f'), 4096))[:, :515]
    t, j = np.where((mag[:, 1:-1] > mag[:, :-2]) & (mag[:, 1:-1] >= mag[:, 2:]))
    j += 1
    keep = (j >= 21) & (mag[t, j] > .04 * mag[:, 21:].max(1)[t])
    t, j = t[keep], j[keep]
    a, b, c = np.log(1 + mag[t, j-1]), np.log(1 + mag[t, j]), np.log(1 + mag[t, j+1])
    freq = (j + .5*(a-c)/np.minimum(a-2*b+c, -1e-6))*16000/4096
    midi = 69 + 12*np.log2(freq/440)
    w = mag[t, j]**1.4
    w /= np.maximum(np.bincount(t, weights=w)[t], 1e-8)
    offset = np.angle(np.sum(w*np.exp(2j*np.pi*midi)))/(2*np.pi)
    bins = np.rint((midi-offset)*3).astype(int)%36
    x = np.bincount(36*t+bins, weights=w, minlength=len(frames)*36).reshape(-1,36)
    return gaussian_filter1d(x, .9, axis=1, mode='wrap').astype('f')


def extract(root, rows, out):
    for i, row in enumerate(rows):
        key = hashlib.sha256(row['url'].encode()).hexdigest()[:14]
        x = chroma(root/(key+'.pcm'))
        assert len(x)>=160 and np.isfinite(x).all() and x.sum()>0
        np.save(out/(key+'.npy'), x)
        if i%100==0:
            print(i, flush=True)


def describe(x, sa):
    x = np.roll(x, -3*sa, axis=1)
    # Preserve fractional pitch, plus short-lag directed pitch-class transitions.
    p = (x + np.roll(x,1,1) + np.roll(x,-1,1))[:,::3]
    transition = p[:-3].T @ p[3:] / (len(p)-3)
    return np.concatenate([x.mean(0), x.std(0), np.abs(x[3:]-x[:-3]).mean(0),
                           np.sqrt(transition.ravel())])


def fit(features, y, groups, train, seed, contrastive):
    import torch
    from torch import nn
    import torch.nn.functional as F
    torch.manual_seed(seed)
    mu = features[train].mean((0,1))
    sd = features[train].std((0,1)).clip(.0001)
    x = torch.tensor(((features-mu)/sd).clip(-5,5), dtype=torch.float32)
    idx = torch.tensor(np.flatnonzero(train))
    labels = torch.tensor(y[train])
    same = labels[:,None] == labels
    group = torch.tensor(groups[train])
    positive = same & (group[:,None]!=group)
    valid = positive.any(1)
    exclude = same & ~positive
    encoder = nn.Sequential(nn.Dropout(.2), nn.Linear(x.size(-1),128),
                            nn.BatchNorm1d(128), nn.GELU(), nn.Linear(128,64))
    head = nn.Linear(64,int(y.max())+1,bias=False)
    opt = torch.optim.AdamW([*encoder.parameters(), *head.parameters()],lr=.004)
    for _ in range(60):
        batch = x[idx,torch.randint(x.size(1),(len(idx),))]
        z = F.normalize(encoder(batch))
        logits = 16*z@F.normalize(head.weight).T
        loss = F.cross_entropy(logits,labels,label_smoothing=.05)
        if contrastive:
            sim = (z@z.T/.12).masked_fill(exclude,-1e5)
            logp = sim.log_softmax(1)
            loss -= .5*((positive*logp).sum(1)[valid]/positive.sum(1)[valid]).mean()
        opt.zero_grad()
        loss.backward()
        opt.step()
    encoder.eval()
    with torch.no_grad():
        z = F.normalize(encoder(x[~train].flatten(0,1)))
        z = F.normalize(z.reshape(-1,x.size(1),64).mean(1))
        return (z@F.normalize(head.weight).T).numpy(), z.numpy()


def normalize(x):
    return (x-x.mean(1,keepdims=True))/x.std(1,keepdims=True).clip(1e-8)


def run(rows, out, scores):
    names,y = np.unique([r['label'] for r in rows], return_inverse=True)
    groups = np.unique([r['group'] for r in rows],return_inverse=True)[1]
    folds = np.array([int(r['fold']) for r in rows])
    assert scores.shape==(5,len(rows),len(names),12)
    held = scores[folds,np.arange(len(rows))]
    base = held.max(2)
    for i,r in enumerate(csv.DictReader(open('ml/lead-evaluation.csv'))):
        assert r['url']==rows[i]['url'] and names[base[i].argmax()]==r['blend']
        assert held[i].max(0).argmax()==int(r['joint_pc'])
    audio = [np.load(out/(hashlib.sha256(r['url'].encode()).hexdigest()[:14]+'.npy'))
             for r in rows]
    arms = ['Absolute','Relative','Contrast']
    predictions = {k:np.zeros_like(base) for k in arms}
    for f,s in enumerate(scores):
        train = folds!=f
        assert not set(groups[train]) & set(groups[~train])
        for tonic in (False,True):
            sa = s.max(1).argmax(1) if tonic else np.zeros(len(rows),int)
            features = np.stack([[describe(x[j:j+160],t)
                                  for j in np.linspace(0,len(x)-160,8).astype(int)]
                                 for x,t in zip(audio,sa)])
            for arm in (arms[1:] if tonic else arms[:1]):
                for seed in range(3):
                    pred,z = fit(features,y,groups,train,100*f+seed,arm=='Contrast')
                    predictions[arm][~train] += pred/3
                    if arm=='Contrast':
                        np.savez(out/f'embedding-{f}-{seed}.npz',indices=np.flatnonzero(~train),z=z)
        print('fold',f,flush=True)
    results = {'Swara':base,**predictions}
    for arm,p in predictions.items():
        results['Swara+'+arm] = normalize(base)+.25*normalize(p)
    with open(out/'predictions.csv','w') as fp:
        writer = csv.writer(fp,lineterminator='\n')
        writer.writerow(['hash','fold','label',*results])
        ranks = []
        for arm,p in results.items():
            assert np.isfinite(p).all()
            rank = np.argsort(-p,kind='stable')[:,:3]
            ranks.append(rank)
            hits = rank==y[:,None]
            print(arm,hits[:,0].sum(),hits.sum())
        for i,r in enumerate(rows):
            writer.writerow([r['hash'],folds[i],r['label'],
                             *[' | '.join(names[a[i]]) for a in ranks]])


if __name__ == '__main__':
    root, out = map(Path, sys.argv[1:3])
    out.mkdir(exist_ok=True)
    rows = list(csv.DictReader(open('ml/evaluation.csv')))
    if len(sys.argv)==3:
        extract(root, rows, out)
        sys.exit()
    run(rows,out,np.load(sys.argv[3]))
