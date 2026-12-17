const assert=require('node:assert')
eval(require('fs').readFileSync('dist/engine.js','utf8')+`
;(async()=>{
for(const [name,s] of [['Yaman',[-1,2,4,6,7,9,11,12,11,9,7,6,4,2,0]],['Bhupali',[0,2,4,7,9,12,9,7,4,2,0]],['Malkauns',[0,3,5,8,10,12,10,8,5,3,0]]]){
for(const base of [196,261.63,313]){
let n=await extract(sample(s,base),16000,()=>{})
assert.deepEqual(n.map(v=>v.p-n.at(-1).p),s)
let top=rank(n)[0];console.log(base,top.name,top.seq);assert.equal(top.name,name)
}}
assert.equal((await extract(new Float32Array(16000),16000,()=>{})).length,0)
})()`)
