"""Compare frozen MERT and trained contour embeddings on grouped folds."""
import csv, hashlib, sys
from pathlib import Path
import numpy as np
import torch
from torch import nn
from scipy.signal import resample_poly

root, model, output = map(Path, sys.argv[2:5])
output.mkdir(exist_ok=True)
rows = list(csv.DictReader(open('ml/evaluation.csv')))
names = sorted({r['label'] for r in rows})
y = np.array([names.index(r['label']) for r in rows])
fold = np.array([int(r['fold']) for r in rows])
paths = [root/(hashlib.sha256(r['url'].encode()).hexdigest()[:14]+'.pcm') for r in rows]
assert all(len(set(fold[i] for i,r in enumerate(rows) if r['group']==g))==1
           for g in {r['group'] for r in rows})

@torch.inference_mode()
def audio():
    from transformers import HubertConfig, HubertModel
    # This MERT checkpoint disables CQT, deepnorm and attention relaxation.
    cfg = HubertConfig.from_json_file(str(model/'config.json'))
    assert not cfg.feature_extractor_cqt and not cfg.deepnorm and cfg.attention_relax < 0
    net = HubertModel(cfg).eval()
    net.load_state_dict(torch.load(model/'pytorch_model.bin',map_location='cpu',weights_only=True))
    for i,path in enumerate(paths[::-1] if "--reverse" in sys.argv else paths):
        dest = output/(path.stem+'.npy')
        if dest.exists():
            continue
        pcm = np.fromfile(path,'<i2').astype('f')/32768
        assert len(pcm)>=32000
        clips = np.stack([pcm[j:j+32000] for j in
                          ((len(pcm)-32000)*np.array([.15,.5,.85])).astype(int)])
        x = torch.from_numpy(resample_poly(clips,3,2,axis=1))
        x = (x-x.mean(1,keepdim=True))/(x.var(1,keepdim=True,correction=0)+1e-7).sqrt()
        states = net(x,output_hidden_states=True).hidden_states
        h = torch.stack([states[k] for k in (3,6,9,12)]).flatten(1,2)
        np.save(dest,torch.cat([h.mean(1),h.std(1)],1).numpy())
        if i%50==0:
            print(i,flush=True)

if sys.argv[1]=='audio':
    audio()
    sys.exit()

scores = np.load(sys.argv[5])
assert scores.shape==(5,len(rows),len(names),12)
base = scores[fold,np.arange(len(rows))].max(2)

def pitch(path,short):
    hz = np.fromfile(str(path)+'.hz','<f4')
    # Soft semitone membership retains fractional pitch and voiced duration.
    midi = 69+12*np.log2(np.maximum(hz,1)/440)
    delta = (midi[:,None]-np.arange(12)+6)%12-6
    soft = np.exp(-.5*(delta/.45)**2)*(hz[:,None]>0)
    if short:
        starts = ((len(hz)-200)*np.array([.15,.5,.85])).astype(int)
        return np.stack([soft[k:k+200].reshape(4,50,12).mean(1) for k in starts])
    # 32 half-second tokens in each of six evenly spaced windows.
    j = np.linspace(0,len(hz)-1600,6).astype(int)
    return np.stack([soft[k:k+1600].reshape(32,50,12).mean(1) for k in j])

class Contour(nn.Module):
    def __init__(self):
        super().__init__()
        self.local = nn.Conv1d(12,48,3,padding=1)
        self.pos = nn.Parameter(torch.randn(1,32,48)*.02)
        self.block = nn.TransformerEncoderLayer(48,3,96,.15,'gelu',batch_first=True)
        self.head = nn.Linear(48,len(names))

    def forward(self,x):
        z = self.local(x.transpose(1,2)).transpose(1,2)+self.pos[:,:x.shape[1]]
        return self.head(self.block(z).mean(1))

def contour(short):
    data = np.stack([pitch(p,short) for p in paths]).astype('f')
    result = np.zeros_like(base)
    for f,s in enumerate(scores):
        torch.manual_seed(123+f)
        sa = s.max(1).argmax(1)
        x = torch.tensor(np.stack([np.roll(a,-t,axis=-1) for a,t in zip(data,sa)]))
        train = torch.tensor(np.flatnonzero(fold!=f))
        net = Contour()
        opt = torch.optim.AdamW(net.parameters(),lr=.003)
        target = torch.tensor(y)
        for epoch in range(40):
            for idx in train[torch.randperm(len(train))].split(64):
                windows = x[idx,torch.randint(x.size(1),(len(idx),))]
                loss = nn.functional.cross_entropy(net(windows),target[idx],label_smoothing=.05)
                opt.zero_grad()
                loss.backward()
                opt.step()
        net.eval()
        with torch.no_grad():
            result[fold==f] = net(x[fold==f].flatten(0,1)).reshape(-1,x.size(1),len(names)).mean(1).numpy()
        print(f,flush=True)
    np.save(output/('short.npy' if short else 'contour.npy'),result)

if sys.argv[1] in ('contour','short'):
    contour(sys.argv[1]=='short')
    sys.exit()

def ridge(x):
    pred = np.empty_like(base)
    for f in range(5):
        train = fold!=f
        z = x-x[train].mean(0)
        z /= np.maximum(np.linalg.norm(z,axis=1,keepdims=True),1e-8)
        a = z[train]
        weights = np.linalg.solve(a@a.T+np.eye(len(a)),np.eye(len(names))[y[train]])
        pred[~train] = z[~train]@a.T@weights
    return pred

def norm(x):
    return (x-x.mean(1,keepdims=True))/np.maximum(x.std(1,keepdims=True),1e-8)

def hits(x,k):
    return (np.argsort(-x,kind='stable')[:,:k]==y[:,None]).any(1)

def report(title,x):
    assert np.isfinite(x).all()
    first = hits(x,1)
    old = hits(base,1)
    print(title,first.sum(),hits(x,3).sum(),'+',sum(first&~old),'-',sum(old&~first),
          'per fold',[int(sum(first[fold==i])) for i in range(5)])

c = np.load(output/'contour.npy')
results = {'Swara':base,'Contour':c,'Swara+Contour':norm(base)+.25*norm(c)}
for name,x in results.items():
    report(name,x)
if sys.argv[1]=='evaluate':
    emb = np.stack([np.load(output/(p.stem+'.npy')) for p in paths])
    m = ridge(emb.reshape(len(rows),-1))
    results.update({'ShortContour':np.load(output/'short.npy'),'MERT':m,'Swara+MERT':norm(base)+.25*norm(m),
                    'All':norm(base)+.25*(norm(m)+norm(c))})
    for name in ['ShortContour','MERT','Swara+MERT','All']:
        report(name,results[name])
    with open(output/'predictions.csv','w') as file:
        writer = csv.writer(file,lineterminator='\n')
        writer.writerow(['hash','fold','label',*results])
        orders = [np.argsort(-x,kind='stable')[:,:3] for x in results.values()]
        for i,row in enumerate(rows):
            writer.writerow([row['hash'],fold[i],row['label'],
                             *[' | '.join(names[j] for j in a[i]) for a in orders]])
