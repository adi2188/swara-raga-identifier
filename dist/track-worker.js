importScripts('engine.js','features.js','octave.js','predominant.js','melody.js')
onmessage=async({data:x})=>{
 try{
  const {lead,hz}=separateMelody(x,p=>postMessage({progress:Math.round(.6*p)}))
  const melody=leadNotes(x,hz)
  const mix=await extract(x,16000,p=>postMessage({progress:60+Math.round(.4*p)}))
  postMessage({lead,hz,melody,mix},[lead.buffer,hz.buffer])
 }catch(error){postMessage({failure:error.message})}
}
