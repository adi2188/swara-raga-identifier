// Exercise the actual library rendering and filter with a minimal DOM fixture.
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict')
const elements=new Map()
function element(){
 return {innerHTML:'',value:'',append(){},add(){},showModal(){this.open=true},
 querySelectorAll(){
  this.items=Array.from(this.innerHTML.matchAll(/<details data-name="([^"]+)"/g),
   m=>({dataset:{name:m[1]}}))
  return this.items
 }}
}
const document={
 createElement:element, querySelector:element,
 getElementById(id){if(!elements.has(id))elements.set(id,element());return elements.get(id)}
}
const ctx=vm.createContext({document,Option:function(){}})
for(const f of ['features','model','lead-model','engine','contour','app']){
 vm.runInContext(fs.readFileSync('dist/'+f+'.js','utf8'),ctx)
}
const {library,keys,model}=vm.runInContext('({library,keys,model})',ctx)
assert(library.length>=50)
assert.deepEqual([...library.map(r=>r[0])].sort(),Object.keys(model.metrics.labels).sort())
for(const [name,up,down,cues,rests='S'] of library){
 assert(model.metrics.labels[name]>0,name)
 for(const k of up+down)assert(keys.includes(k),name)
 for(const k of (cues+rests).replaceAll(' ',''))assert((up+down).includes(k),name)
}
assert.equal(Object.values(model.metrics.labels).reduce((a,b)=>a+b),model.metrics.count)
ctx.guide(true)
const search=elements.get('search'),content=elements.get('content')
assert.equal(content.items.length,library.length)
for(const [query,n] of [['Bhoopali',1],['tilak kamod',1],['zzzz',0],['',library.length]]){
 search.value=query;search.oninput()
 assert.equal(content.items.filter(el=>!el.hidden).length,n,query)
}
console.log('Library and search passed for',library.length,'trained ragas')
const {profiles,rank}=vm.runInContext('({profiles,rank})',ctx)
for(const [n,u,d,,,,slug] of profiles){
 assert(u.endsWith('^S')&&d.startsWith('^S'),n)
 assert(content.innerHTML.includes('ragajunglism.org/ragas/'+slug+'/'),n)
}
assert(content.innerHTML.includes('ni↓ Sa ga Ma Pa ni Sa↑'))
assert(content.innerHTML.includes('Sa↑ ni Dha Pa Ma Ga Re Ga Sa'))
const phrase=gap=>rank([59,60,63].map((p,i)=>({p,len:6,gap:i===1?gap:0})),0)
 .find(r=>r.name==='Bhimpalasi').hits.includes('NSg')
const bhimpalasi=gap=>rank([58,60,63].map((p,i)=>({p,len:6,gap:i===1?gap:0})),0)
 .find(r=>r.name==='Bhimpalasi').hits.includes('nSg')
assert(!phrase(0))
assert(bhimpalasi(0))
assert(!bhimpalasi(1))
const {leadModel,alignedChroma}=vm.runInContext('({leadModel,alignedChroma})',ctx)
for(const trained of [model,leadModel]){
 assert.equal(trained.weights.length,46)
 for(const [name] of library)assert.equal(trained.centers[name].length,36)
}
const h=Array.from({length:12},(_,i)=>i===0?1:0)
const aligned=alignedChroma([h,h,h])
assert.equal(aligned[0][0],aligned[1][11])
assert(Math.abs(Math.hypot(...aligned[0])-1)<1e-9)
const {movements,tableCues}=vm.runInContext('({movements,tableCues})',ctx)
assert.equal(Object.keys(movements).length,65)
assert.equal(Object.keys(tableCues).length,18)
for(const [name,up,down] of library){
 for(const fragment of [...(movements[name]||[]),tableCues[name]||''].join(' ').split(' ').filter(Boolean)){
  assert(fragment.length>=3,name)
  assert([...fragment].every(k=>(up+down).includes(k)),name+' '+fragment)
 }
}
assert(content.innerHTML.includes('Chalan fragments'))
assert(content.innerHTML.includes('scribd.com/doc/232967240/Rag'))
const features=vm.runInContext('features',ctx)
function additional(gap){
 const notes=[69,65,62,60].map((p,i)=>({p,len:6,gap:i===1?gap:0}))
 notes.spectrum=[h,h,h]
 const durga=rank(notes,0).find(r=>r.name==='Durga')
 return features(notes,durga)[43]
}
assert(additional(0)>additional(1))
