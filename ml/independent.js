// Supply 16 kHz signed little-endian mono 16-bit PCM, with a sibling .tonic in Hz.
const fs=require('node:fs')
const evaluate=Function(['engine','features','model','lead-model','octave','predominant','melody','phrases','trajectory']
 .map(n=>fs.readFileSync('dist/'+n+'.js','utf8')).join('\n')+`
return async(x,ref,rows)=>{
 const {hz}=separateMelody(x,undefined,false)
 const notes=leadNotes(x,hz),mix=await extract(x,16000,()=>{})
 let voiced=0,agree=0,swara=0
 for(let i=0;i<hz.length;i++){
  const target=rows[Math.round(i*2.25)]
  if(!(target>0))continue
  voiced++
  if(hz[i]>0){
   const error=1200*Math.log2(hz[i]/target)
   if(Math.abs(error)<50)agree++
   if((Math.round(12*Math.log2(hz[i]/ref))-Math.round(12*Math.log2(target/ref)))%12===0)swara++
  }
 }
 const path=trajectory(hz,mix.spectrum)
 const reference=(Math.round(69+12*Math.log2(ref/440)-path.offset)+120)%12
 const evidence=pathEvidence(path,leadModel)
 const windows=phraseWindows(notes)
 const rankAt=pc=>blendCandidates(recognize(notes,pc,leadModel),recognize(mix,pc),evidence,windows)
 const ranked=rankAt(-1)
 const best=ranked[0]
 return [western[reference],western[evidence.estimate],western[best.sa],
  ...new Set(ranked.map(r=>r.name))].slice(0,6).concat(rankAt(reference)[0].name,voiced,agree,swara)
}`)()
;(async()=>{
 console.log('label,reference_pc,tonic_only_pc,joint_pc,first,second,third,with_reference,voiced_ref,pitch_match,swara_match')
 for(const file of process.argv.slice(2)){
  const raw=fs.readFileSync(file)
  const x=Float32Array.from(new Int16Array(raw.buffer,raw.byteOffset,raw.length/2),v=>v/32768)
  const ref=Number(fs.readFileSync(file.replace(/\.pcm$/,'.tonic'),'utf8'))
  if(!(ref>0)||x.length>120*16000)throw Error(file)
  const lines=fs.readFileSync(file.replace(/\.pcm$/,'.pitch'),'utf8').split('\n',27001)
  const rows=lines.map(l=>+l.split('\t')[1])
  console.log([require('path').basename(file,'.pcm'),...await evaluate(x,ref,rows)].join(','))
 }
})()
