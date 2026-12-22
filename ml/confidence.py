"""Map the margin between different ragas to empirical validation frequencies."""
from pathlib import Path
import csv,json,sys
import numpy as np

def calibrate(records,scores):
    tables={}
    ordered=np.sort(scores,axis=2)
    margins=ordered[:,:,-1]-ordered[:,:,-2]
    with open('ml/confidence.csv','w') as f:
        out=csv.writer(f,lineterminator='\n')
        out.writerow(['mode','gap_from','count','correct','percent'])
        for i,mode in enumerate(['mix','melody','both']):
            ok=np.array([r[mode if i==0 else ('lead' if i==1 else 'blend')]==r['label'] for r in records])
            gap=margins[:,i]
            thresholds=np.r_[0,np.quantile(gap,[.2,.4,.6,.8])]
            rows=[]
            for lo,hi in zip(thresholds,np.r_[thresholds[1:],np.inf]):
                mask=(gap>=lo)&(gap<hi)
                n=int(mask.sum())
                if n:rows.append([float(lo),n,int(ok[mask].sum())])
            # Pool adjacent bins that violate monotonicity.
            j=1
            while j<len(rows):
                a,b=rows[j-1:j+1]
                if a[2]/a[1]>b[2]/b[1]:
                    rows[j-1:j+1]=[[a[0],a[1]+b[1],a[2]+b[2]]]
                    j=max(1,j-1)
                else:j+=1
            tables[mode]=rows
            for lo,n,k in rows:out.writerow([mode,lo,n,k,round(100*k/n)])
    Path('dist/confidence.js').write_text('// Generated from out-of-fold margins by ml/confidence.py\nconst confidenceBands='+json.dumps(tables)+'\n')
