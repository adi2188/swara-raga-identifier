const fs=require('fs')
eval(['features','model','engine'].map(n=>fs.readFileSync('dist/'+n+'.js','utf8')).join('\n')+`
;(async()=>{
for(const file of process.argv.slice(2)){
 const raw=fs.readFileSync(file),skip=file.endsWith('.wav')?44:0
 const x=Float32Array.from(new Int16Array(raw.buffer,raw.byteOffset+skip,(raw.length-skip)/2),v=>v/32768)
 const n=await extract(x,16000,()=>{})
 const r=recognize(n)
 console.log(file,n.length,r.slice(0,3).map(a=>[a.name,western[a.sa],a.logit.toFixed(2)]),rank(n)[0].name)
}
})()`)
