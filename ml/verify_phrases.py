"""Compare browser sequence scoring against the reference across all 12 tonics."""
import hashlib,json,csv,sys,subprocess
from pathlib import Path
import numpy as np
from phrases import counts,phrase_scores

root=Path(sys.argv[1])
rows=list(csv.DictReader(open('ml/evaluation.csv')))
files=[root/(hashlib.sha256(r['url'].encode()).hexdigest()[:14]+'.pcm.tracked') for r in rows]
table=json.loads(Path('dist/phrases.js').read_text().split('const phraseModel=')[1])
assert sorted(table)==sorted(set(r['label'] for r in rows))
program="""
const fs=require('fs')
const check=Function(['trajectory','phrases'].map(f=>fs.readFileSync('dist/'+f+'.js','utf8')).join('\\n')+
 ';return (notes,name)=>phraseWindows(notes).map(w=>sequenceScore(w,phraseModel[name]))')()
for(const [file,name] of JSON.parse(fs.readFileSync(0,'utf8'))){
 console.log(JSON.stringify(check(JSON.parse(fs.readFileSync(file,'utf8')).notes,name)))
}
"""
inputs=json.dumps([[str(f),r['label']] for f,r in zip(files,rows)])
out=subprocess.check_output(['node','-e',program],input=inputs,text=True).splitlines()
assert len(out)==len(rows)
for f,r,line in zip(files,rows,out):
    x=counts(json.loads(f.read_text())['notes'])
    weights=np.array(table[r['label']])[None]
    np.testing.assert_allclose(phrase_scores(x[None],weights)[0,0],json.loads(line),atol=1e-9)
print('Verified',len(rows)*12,'browser phrase scores')
