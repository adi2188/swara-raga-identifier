"""Grouped CNN ablations. Run from the repository root."""
import csv
import sys
from pathlib import Path
import numpy as np
import torch
from torch import nn
from torch.nn import functional as F
from spectral import key, drone

ENRICH = False
PAIRS = [('Des','Tilak Kamod'),('Bhupali','Deshkar')]


def aligned(x,sa):
    # Keep register in separate channels. Never wrap the top octave into bass.
    offsets = 2*torch.as_tensor(sa)[:,None]+torch.arange(168)
    return x.gather(2,offsets[:,None,:].expand(-1,x.size(1),-1)).reshape(
        len(x),-1,7,24).permute(0,2,1,3).contiguous()


class PitchChannels(nn.Module):
    def forward(self,x):
        # Summarize local peaks across octaves while retaining the original channels.
        peaks = F.relu(x-.5*(x.roll(2,3)+x.roll(-2,3)))
        summed = peaks.sum(1,keepdim=True)
        return torch.cat([x,summed,summed/(summed.mean(3,keepdim=True)+.1)],1)


class Encoder(nn.Module):
    def __init__(self):
        super().__init__()
        self.layers = nn.Sequential(
            PitchChannels() if ENRICH else nn.Identity(),
            nn.Conv2d(9 if ENRICH else 7,12,(5,3),stride=(3,2),padding=(2,1)),
            nn.BatchNorm2d(12),nn.GELU(),
            nn.Conv2d(12,20,3,stride=(2,1),padding=1),
            nn.BatchNorm2d(20),nn.GELU(),
            nn.Conv2d(20,24,(5,3),stride=(2,1),padding=(2,1)),
            nn.BatchNorm2d(24),nn.GELU())
        self.out = nn.Sequential(nn.Dropout(.25),nn.Linear(576,64))

    def forward(self,x):
        h = self.layers(x)
        pooled = torch.cat([h.mean(2),h.amax(2)],1).flatten(1)
        return F.normalize(self.out(pooled))


def contrast(z,labels,group,paired,hard):
    same = labels[:,None]==labels
    pos = same & (group[:,None]!=group)
    valid = pos.any(1)
    sim = z@z.T/.12
    if hard:
        # Extra denominator weight for named rivals and nearest impostors.
        nearest = sim.detach().masked_fill(same,-torch.inf).topk(5,1).indices
        mined = torch.zeros_like(same).scatter_(1,nearest,True) & ~same
        sim = sim + torch.log1p(2.*mined+4.*paired)
    logp = sim.masked_fill(same & ~pos,-1e5).log_softmax(1)
    return -((logp*pos).sum(1)[valid]/pos.sum(1)[valid]).mean()


def fit(x,sa,y,groups,train,names,seed,hard):
    torch.manual_seed(seed)
    idx = torch.tensor(np.flatnonzero(train))
    labels = torch.tensor(y[train])
    group = torch.tensor(groups[train])
    paired = torch.zeros(len(idx),len(idx),dtype=torch.bool)
    for a,b in PAIRS:
        m = (labels[:,None]==names.index(a)) & (labels==names.index(b))
        paired |= m | m.T
    net = Encoder()
    head = nn.Linear(64,len(names),bias=False)
    opt = torch.optim.AdamW([*net.parameters(),*head.parameters()],lr=.003)
    for _ in range(40):
        window = x[idx,torch.randint(x.size(1),(len(idx),))]
        z = net(aligned(window,sa[train]))
        ce = F.cross_entropy(16*z@F.normalize(head.weight).T,labels,label_smoothing=.05)
        loss = ce+.5*contrast(z,labels,group,paired,hard)
        opt.zero_grad()
        loss.backward()
        opt.step()
    return net.eval(),head.eval()


@torch.no_grad()
def classify(net,head,x,pc):
    emb = torch.stack([net(aligned(w,pc)) for w in x.unbind(1)]).mean(0)
    return (F.normalize(emb)@F.normalize(head.weight).T).numpy()


def norm(s):
    return (s-s.mean(1,keepdims=True))/s.std(1,keepdims=True).clip(1e-8)


def run(root,scores,out,hard):
    rows = list(csv.DictReader(open('ml/evaluation.csv')))
    names = sorted({r['label'] for r in rows})
    y = np.array([names.index(r['label']) for r in rows])
    groups = np.unique([r['group'] for r in rows],return_inverse=True)[1]
    folds = np.array([int(r['fold']) for r in rows])
    assert scores.shape==(5,len(rows),len(names),12)
    windows,prior = [],[]
    for row in rows:
        spec = np.load(root/(key(row)+'.npy'))
        prior.append(drone(spec))
        windows.append(np.stack([spec[i:i+96] for i in np.linspace(0,len(spec)-96,8).astype(int)]))
    x = torch.tensor(np.stack(windows))
    prior = np.stack(prior)
    base = scores[folds,np.arange(len(rows))]
    old = base.max(1).argmax(1)
    for i,r in enumerate(csv.DictReader(open('ml/lead-evaluation.csv'))):
        assert r['url']==rows[i]['url'] and int(r['joint_pc'])==old[i]
        assert names[base[i].max(1).argmax()]==r['blend']
    result = np.zeros((len(rows),3,len(names)))
    revised = base + .75*prior[:,None,:]
    top = np.argsort(-revised.max(1),axis=1)[:,:3]
    for f,s in enumerate(scores):
        train = folds!=f
        assert not set(groups[train]) & set(groups[~train])
        net,head = fit(x,s.max(1).argmax(1),y,groups,train,names,f,hard)
        test = x[~train]
        result[~train,0] = classify(net,head,test,old[~train])
        if hard:
            preds = np.stack([classify(net,head,test,t) for t in top[~train].T],1)
            result[~train,1] = preds[:,0]
            weights = torch.tensor(np.sort(revised[~train].max(1))[:,-3:][:,::-1].copy()).softmax(1)
            result[~train,2] = (preds*weights.numpy()[:,:,None]).sum(1)
        print('fold',f,flush=True)
    np.save(out/('hard.npy' if hard else 'cnn.npy'),result)
    if not hard:
        return
    simple = np.load(out/'cnn.npy')[:,0]
    b = base.max(2)
    d = revised.max(2)
    models = {'Swara':b,'CNN':simple,'Hard':result[:,0],'Drone':d,
              'RevisedCNN':result[:,1],'MultiCNN':result[:,2],
              'Swara+CNN':norm(b)+.25*norm(simple),
              'Swara+Hard':norm(b)+.25*norm(result[:,0]),
              'Revised+Hard':norm(d)+.25*norm(result[:,1]),
              'Multi':norm(d)+.25*norm(result[:,2])}
    with open(out/'predictions.csv','w') as fp:
        writer = csv.writer(fp,lineterminator='\n')
        writer.writerow(['hash','fold','label',*models])
        ranks = []
        for name,p in models.items():
            assert np.isfinite(p).all()
            rank = np.argsort(-p,kind='stable')[:,:3]
            ranks.append(rank)
            print(name,(rank[:,0]==y).sum(),(rank==y[:,None]).sum())
        for i,r in enumerate(rows):
            writer.writerow([r['hash'],folds[i],r['label'],*[' | '.join(names[j] for j in a[i]) for a in ranks]])
    print('tonic changes',sum(old!=top[:,0]))


if __name__=='__main__':
    ENRICH = "--peaks" in sys.argv
    root,scorefile,out = map(Path,sys.argv[1:4])
    out.mkdir(exist_ok=True)
    run(root,np.load(scorefile),out,sys.argv[4]=='hard')
