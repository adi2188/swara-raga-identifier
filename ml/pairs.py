"""Fit regularized pair classifiers, with tonic estimated without test labels."""
import numpy as np
from sklearn.linear_model import LogisticRegression

import json,hashlib,csv

PAIRS=[('Des','Tilak Kamod'),('Bhupali','Deshkar')]

def train_pair(z,target):
    # Fixed regularization and equal class weights for small and uneven classes.
    avg=z.mean(axis=0)
    scale=z.std(axis=0).clip(.08)
    clf=LogisticRegression(C=.08,class_weight='balanced').fit((z-avg)/scale,target)
    w=clf.coef_[0]/scale
    return dict(weights=w.tolist(),bias=float(clf.intercept_[0]-avg@w))

def infer(Z,scores,y,labels,tr,te,strength):
    # Order axes by pair member then tonic. Search both ragas for one common Sa.
    selected=scores[:,labels,:]
    sa=selected.max(axis=1).argmax(axis=1)
    z=Z[np.arange(len(y)),sa]
    ids=tr[np.isin(y[tr],labels)]
    params=train_pair(z[ids],y[ids]==labels[1])
    # Des vs Tilak Kamod lost accuracy when the contour vote overrode the general score.
    params["strength"]=strength
    delta=z[te]@params['weights']+params['bias']
    base=np.diff(selected[te].max(axis=2),axis=1).ravel()
    return params,base,delta,base+params['strength']*delta

def evaluate_pairs(root,records,names,X,y,folds,scores):
    ids=np.arange(len(y))
    curves=np.array([json.loads((root/(hashlib.sha256(r[2].encode()).hexdigest()[:14]+'.pcm.notes.curves')).read_text()) for r in records],dtype=object)
    output=[]
    audit=[]
    for k,pair in enumerate(PAIRS):
        strength=0. if pair[0]=="Des" else .5
        labels=np.array([names.index(r) for r in pair])
        Z=np.array(curves[:,k].tolist(),dtype=float)
        params,*_=infer(Z,scores,y,labels,ids,ids,strength)
        correct=np.zeros(3,int)
        total=0
        for tr,te,s in folds:
            _,base,delta,decision=infer(Z,s,y,labels,tr,te,strength)
            for i,a,b,c in zip(te,base,delta,decision):
                if y[i] not in labels:continue
                choices=labels[(np.array([a,b,c])>0).astype(int)]
                correct+=choices==y[i]
                total+=1
                audit.append([records[i][-1],records[i][4],records[i][2],names[y[i]],*[names[j] for j in choices]])
        params.update(names=pair,total=total,base=int(correct[0]),contour=int(correct[1]),combined=int(correct[2]))
        print(pair,total,correct)
        output.append(params)
    with open('ml/pair-evaluation.csv','w') as f:
        writer=csv.writer(f,lineterminator='\n')
        writer.writerow('fold group url label general contour combined'.split())
        writer.writerows(audit)
    return output
