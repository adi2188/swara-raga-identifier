// Reproduce the lead path used by the worker for held-out evaluation.
const fs=require('node:fs')
const analyze=Function(['engine','features','octave','predominant','melody'].map(n=>fs.readFileSync('dist/'+n+'.js','utf8')).join('\n')+`
return x=>{
 const {hz}=separateMelody(x,undefined,false)
 const notes=leadNotes(x,hz)
 if(notes.length<6||new Set(notes.map(n=>n.p%12)).size<4)return []
 return rank(notes).map(r=>[r.name,r.sa,features(notes,r)])
}`)()
for(const file of process.argv.slice(2)){
 // Reuse matching cached features across batches and interrupted runs.
 const hash=require('node:crypto').createHash('sha256')
 for(const source of [__filename,'dist/engine.js','dist/features.js','dist/octave.js','dist/predominant.js','dist/melody.js',file])hash.update(fs.readFileSync(source))
 const key=hash.digest('hex'),marker=file+'.lead.sha256'
 if(fs.existsSync(file+'.lead')&&fs.existsSync(marker)&&fs.readFileSync(marker,'utf8')===key)continue
 const raw=fs.readFileSync(file)
 const x=Float32Array.from(new Int16Array(raw.buffer,raw.byteOffset,raw.length/2),v=>v/32768)
 fs.writeFileSync(file+'.lead',JSON.stringify(analyze(x)))
 fs.writeFileSync(marker,key)
}
