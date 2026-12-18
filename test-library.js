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
