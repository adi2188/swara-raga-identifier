const fs=require('fs')
eval(['features','engine'].map(n=>fs.readFileSync('dist/'+n+'.js','utf8')).join('\n')+`
;(async()=>{
 for(const file of process.argv.slice(2)){
 const raw=fs.readFileSync(file)
 const x=Float32Array.from(new Int16Array(raw.buffer,raw.byteOffset,raw.length/2),v=>v/32768)
 const notes=await extract(x,16000,()=>{})
 if(notes.length<6||new Set(notes.map(n=>n.p%12)).size<4)continue
 fs.writeFileSync(file+'.notes',JSON.stringify(notes))
 fs.writeFileSync(file+'.spec',JSON.stringify(notes.spectrum))
 const rows=rank(notes).map(r=>[r.name,r.sa,features(notes,r)])
 fs.writeFileSync(file+'.fit',JSON.stringify(rows))
 }
})()`)
