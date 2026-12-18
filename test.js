const assert=require('node:assert')
eval(['features','model','engine'].map(n=>require('fs').readFileSync('dist/'+n+'.js','utf8')).join('\n')+`
;(async()=>{
for(const [name,s] of [['Yaman',[-1,2,4,6,7,9,11,12,11,9,7,6,4,2,0]],['Bhupali',[0,2,4,7,9,12,9,7,4,2,0]],['Malkauns',[0,3,5,8,10,12,10,8,5,3,0]]]){
for(const base of [196,261.63,313]){
let n=await extract(sample(s,base),16000,()=>{})
assert.deepEqual(n.map(v=>v.p-n.at(-1).p),s)
let top=recognize(n)[0];console.log(base,top.name,top.seq);assert.equal(top.name,name)
}}
assert.equal((await extract(new Float32Array(16000),16000,()=>{})).length,0)
})()`)
eval(['features','model','engine'].map(n=>require('fs').readFileSync('dist/'+n+'.js','utf8')).join('\n')+`
;(async()=>{
 const x=sample([-1,0,2,4,0,-1,0,2,5,7,11,12,7,9,5,4,0,2,4,0,-1,0,2,4,0,-1,0],261.63)
 const notes=await extract(x,16000,()=>{})
 assert(notes.seconds>=10)
 const results=recognize(notes)
 assert(results.every(r=>Number.isFinite(r.logit)))
 assert.equal(results[0].name,'Tilak Kamod')
 assert.equal(results[0].sa,0)
 assert(recognize(notes,2).every(r=>r.sa===2))
 console.log('Learned ranking and manual tonic passed')
})()`)
