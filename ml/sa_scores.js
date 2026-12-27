// Supply 16 kHz signed little-endian mono 16-bit PCM, with a sibling .tonic in Hz.
const fs=require('node:fs')
const evaluate=Function(['engine','features','model','lead-model','octave','predominant','melody','phrases','trajectory']
 .map(n=>fs.readFileSync('dist/'+n+'.js','utf8')).join('\n')+`
return async(x,ref)=>{
 const {hz}=separateMelody(x,undefined,false)
 const notes=leadNotes(x,hz),mix=await extract(x,16000,()=>{})
 const path=trajectory(hz,mix.spectrum)
 const reference=(Math.round(69+12*Math.log2(ref/440)-path.offset)+120)%12
 const evidence=pathEvidence(path,leadModel)
 const rank=blendCandidates(recognize(notes,-1,leadModel),recognize(mix,-1),evidence,phraseWindows(notes))
 const marginal=Array.from({length:12},(_,pc)=>Math.log(rank.filter(r=>r.sa===pc).reduce((s,r)=>s+Math.exp(r.logit),0)))
 return {reference,marginal,scores:Array.from({length:12},(_,pc)=>rank.find(r=>r.sa===pc).logit)}
}`)()
;(async()=>{
 for(const file of process.argv.slice(2)){
  const raw=fs.readFileSync(file)
  const x=Float32Array.from(new Int16Array(raw.buffer,raw.byteOffset,raw.length/2),v=>v/32768)
  const ref=Number(fs.readFileSync(file.replace(/\.pcm$/,'.tonic'),'utf8'))
  if(!(ref>0))throw Error(file)
  console.log(JSON.stringify({file,...await evaluate(x,ref)}))
 }
})()
