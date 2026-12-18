const assert=require('node:assert/strict')
const fs=require('fs')
eval(['features','model','engine','contour'].map(n=>fs.readFileSync('dist/'+n+'.js','utf8')).join('\n')+`
;(async()=>{
 for(const [index,pair] of comparisons.entries()){
  assert.deepEqual(model.pairs[index].names,pair.names)
  const pitches=index?[0,2,4,7,9,7,4,2,0,9,7,4,2,0]:[0,2,5,7,11,12,10,9,7,5,4,2,0]
  const notes=await extract(sample([...pitches,...pitches],261.63),16000,()=>{})
  const v=contour(notes,0,pair)
  assert.equal(v.length,model.pairs[index].weights.length)
  const transpose=notes.map(n=>({...n,p:n.p+5}))
  assert.deepEqual(v,contour(transpose,5,pair))
  assert.notDeepEqual(v,contour([...notes].reverse(),0,pair))
  for(const tonic of [-1,0,5]){
   const r=comparePair(notes,recognize(notes,tonic),index)
   assert(Number.isFinite(r.decision))
   assert(pair.names.includes(r.winner.name))
   if(tonic>=0)assert.equal(r.sa,tonic)
  }
  console.log(pair.names.join(' / '),'passed')
 }
})()`)
