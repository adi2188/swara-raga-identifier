// Cache pitch observations separately so changes to raga profiles are cheap to test.
const fs=require('node:fs')
const track=Function(['features','octave','predominant','melody'].map(n=>fs.readFileSync('dist/'+n+'.js','utf8')).join('\n')+`
return x=>{const {hz}=separateMelody(x,undefined,false);return {hz,notes:leadNotes(x,hz)}}`)()
for(const file of process.argv.slice(2)){
 const raw=fs.readFileSync(file)
 const pcm=new Int16Array(raw.buffer,raw.byteOffset,raw.length/2)
 const x=new Float32Array(pcm.length)
 for(let i=0;i<x.length;i++)x[i]=pcm[i]/32768
 const {notes,hz}=track(x)
 fs.writeFileSync(file+".hz",Buffer.from(hz.buffer))
 fs.writeFileSync(file+'.tracked',JSON.stringify({notes,spectrum:notes.spectrum}))
}
