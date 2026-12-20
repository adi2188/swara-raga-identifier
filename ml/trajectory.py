"""Learn tonic evidence and temporal templates with fold-local soft Sa labels."""
import numpy as np
from scipy.optimize import minimize
from scipy.special import softmax,logsumexp

def rotate(x):
    return np.stack([np.roll(x,-i,axis=-1).reshape(len(x),-1) for i in range(12)],1)

def norm(x):
    return x/np.maximum(np.linalg.norm(x,axis=-1,keepdims=True),1e-9)

def vectors(data):
    h=np.array([r['tonic'] for r in data])
    c=np.array([r['channels'] for r in data])
    z=rotate(np.log(h.transpose(0,2,1)+.012))
    v=rotate(norm(c**.5))
    return z-z.mean(1,keepdims=True),norm(v-v.mean(1,keepdims=True))

def train_path(z,v,y,logits):
    # Use the labelled raga to infer a distribution over tonics in training only.
    p=softmax(logits[np.arange(len(y)),y],axis=1)
    def loss(w):
        s=z@w
        grad=np.einsum('ij,ijk->k',softmax(s,axis=1)-p,z)
        return (logsumexp(s,axis=1)-(s*p).sum(1)).sum()+w@w*4,grad+8*w
    fit=minimize(loss,np.zeros(z.shape[-1]),jac=True,method='L-BFGS-B')
    assert fit.success,fit.message
    membership=np.eye(logits.shape[1])[y]
    centers=membership.T@(v*p[:,:,None]).sum(1)/(membership.sum(0)[:,None]+3)
    return fit.x,2*centers
