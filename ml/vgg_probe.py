"""Frozen VGGish feature transfer with the public torchvggish weight conversion."""
import csv
import hashlib
from pathlib import Path
import sys
import numpy as np
from scipy.fft import rfft
import torch
from torch.nn import functional as F
from spectral import key

def mel(hz):
    return 1127*np.log1p(hz/700)

edges = np.linspace(mel(125),mel(7500),66)
bank = np.maximum(0,1-abs(mel(np.linspace(0,8000,257))[:,None]-edges[1:-1])/(edges[1]-edges[0]))
win = np.hanning(401)[:-1]


def inputs(path):
    pcm = np.fromfile(path,'<i2')/32768.
    n = 95*160+400
    segments = np.stack([pcm[j:j+n] for j in np.linspace(0,len(pcm)-n,6).astype(int)])
    frames = np.lib.stride_tricks.sliding_window_view(segments,400,axis=1)[:,::160]
    x = np.log(.01+abs(rfft(frames*win,512))@bank)
    return torch.tensor(x[:,None],dtype=torch.float32)


@torch.inference_mode()
def embed(x,w):
    for i in (0,3,6,8,11,13):
        layer = f'features.{i}.'
        x = F.relu(F.conv2d(x,w[layer+'weight'],w[layer+'bias'],padding=1))
        if i in (0,3,8,13):
            x = F.max_pool2d(x,2)
    x = x.permute(0,2,3,1).flatten(1)
    for i in (0,2,4):
        layer = f'embeddings.{i}.'
        x = F.linear(x,w[layer+'weight'],w[layer+'bias'])
        if i!=4:
            x = F.relu(x)
    return torch.cat((x.mean(0),x.std(0))).numpy()


def run(root,weights,out):
    assert hashlib.sha256(weights.read_bytes()).hexdigest()=='10086976245803799d9194e9a73d9b6c1549c71d1b80106f5cade5608a561f4b'
    w = torch.load(weights,map_location='cpu',weights_only=True)
    rows = list(csv.DictReader(open('ml/evaluation.csv')))
    vectors = []
    for i,row in enumerate(rows):
        vectors.append(embed(inputs(root/(key(row)+'.pcm')),w))
        if i%100==0:
            print(i,flush=True)
    x = np.stack(vectors)
    names,y = np.unique([r['label'] for r in rows],return_inverse=True)
    folds = np.array([int(r['fold']) for r in rows])
    p = np.zeros((len(x),len(names)))
    for f in range(5):
        train = folds!=f
        z = x-x[train].mean(0)
        z /= np.linalg.norm(z,axis=1,keepdims=True).clip(1e-8)
        a = z[train]
        p[~train] = z[~train]@a.T@np.linalg.solve(a@a.T+np.eye(len(a)),np.eye(len(names))[y[train]])
    np.save(out/'vgg.npy',p)
    hits = np.argsort(-p)[:,:3]==y[:,None]
    print(hits[:,0].sum(),hits.sum())


if __name__=='__main__':
    run(*map(Path,sys.argv[1:]))
