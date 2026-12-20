// Compare browser functions to the offline training inputs on real audio.
const fs=require('fs'), assert=require('node:assert/strict')
eval(['features','model','engine','contour'].map(n=>fs.readFileSync('dist/'+n+'.js','utf8')).join('\n')+`
for(const file of process.argv.slice(2)){
 const notes=JSON.parse(fs.readFileSync(file+'.notes'))
 const vectors=JSON.parse(fs.readFileSync(file+'.notes.curves'))
 const chroma=alignedChroma(JSON.parse(fs.readFileSync(file+'.spec')))
 const rows=JSON.parse(fs.readFileSync(file+'.fit'))
 const ranked=rows.map(([name,sa,v])=>({name,sa,logit:model.centers[name].reduce((s,x,i)=>s+x*chroma[sa][i],0)+v.reduce((s,x,i)=>s+x*model.weights[i],0)})).sort((a,b)=>b.logit-a.logit)
 for(const [k,pair] of comparisons.entries()){
  const result=comparePair(notes,ranked,k)
  assert.deepEqual(contour(notes,result.sa,pair),vectors[k][result.sa])
  assert(Number.isFinite(result.decision))
 }
}
console.log('Compared',process.argv.length-2,'real excerpts')
`)
