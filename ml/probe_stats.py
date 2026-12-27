"""Paired exploratory intervals by resampling whole evaluation groups."""
import csv, sys
import numpy as np

rows = list(csv.DictReader(open('ml/evaluation.csv')))
pred = list(csv.DictReader(open(sys.argv[1])))
assert len(rows)==len(pred)
assert all(all(r[k]==p[k] for k in ('hash','fold','label')) for r,p in zip(rows,pred))
groups,idx = np.unique([r['group'] for r in rows],return_inverse=True)
draws = np.random.default_rng(2026).integers(len(groups),size=(10000,len(groups)))
sizes = np.bincount(idx)[draws].sum(1)
print(len(groups),'groups')
for k in (1,3):
    def hits(model):
        return np.array([p['label'] in p[model].split(' | ')[:k] for p in pred],int)
    for model in list(pred[0])[3:]:
        h = hits(model)
        change = h-hits('Swara')
        dist = np.bincount(idx,weights=change)[draws].sum(1)/sizes
        lo,hi = np.percentile(100*dist,[2.5,97.5])
        print(k,model,h.sum(),round(100*h.mean(),1),round(100*change.mean(),1),
              (round(float(lo),1),round(float(hi),1)))
for pair in [('Des','Tilak Kamod'),('Bhupali','Deshkar')]:
    subset = [p for p in pred if p['label'] in pair]
    print(pair,len(subset))
    for model in list(pred[0])[3:]:
        guesses = [p[model].split(' | ')[0] for p in subset]
        correct = sum(p['label']==g for p,g in zip(subset,guesses))
        print(model,correct,sum(g in pair for g in guesses)-correct)
