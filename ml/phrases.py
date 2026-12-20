"""Back-off Markov sequence models for swaras relative to latent Sa."""
import numpy as np
from scipy.special import softmax

def counts(notes):
    # Each row is a Sa hypothesis. The first index of the flattened
    # trigram is the oldest note. Ignore repeats within one continuous run.
    a=np.zeros((12,1728),np.float32)
    history=[]
    last=None
    for note in notes:
        p=note['p']
        if last is None or note['gap']>.24 or abs(p-last)>9:
            history=[]
        elif last==p:
            continue
        history.append(p)
        last=p
        if len(history)>=3:
            i,j,k=(x%12 for x in history[-3:])
            a[0,i*144+j*12+k]+=1
    for sa in range(1,12):
        a[sa]=np.roll(a[0].reshape(12,12,12),-sa,(0,1,2)).ravel()
    return a

def learn_phrases(count,y,logits):
    # A recording with hundreds of notes should not dominate its class.
    a=count/(count.sum(2,keepdims=True)+30)
    p=softmax(logits[np.arange(len(y)),y],axis=1)
    aligned=(a*p[:,:,None]).sum(1)
    freq=(np.eye(logits.shape[1])[y].T@aligned).reshape(-1,12,12,12)*80
    pooled=freq.sum(axis=0,keepdims=True)
    def conditional(v):
        return v/v.sum(-1,keepdims=True)
    def train(v,global_counts):
        one=conditional(v.sum((1,2),keepdims=True)+3)
        two=conditional(v.sum(1,keepdims=True)+12*one+15*conditional(global_counts.sum(1,keepdims=True)+1))
        three=conditional(v+8*two+5*conditional(global_counts+1))
        return three
    # A common transition such as Pa-Ma receives little evidence by itself.
    ratios=np.log(train(freq,pooled)/train(pooled,pooled))
    return np.rint(1000*ratios).astype(int).reshape(len(freq),-1)

def phrase_scores(count,model):
    return (.008*(count@model.T)/(count.sum(2,keepdims=True)+20)).transpose(0,2,1)
