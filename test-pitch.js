const fs=require('fs')
eval(['engine','features','octave','predominant','melody'].map(n=>fs.readFileSync('dist/'+n+'.js','utf8')).join('\n')+`
for(const mode of ['clean','ornament','drone','weak fundamental','second melody']){
 let total=0,ok=0,held=0,heldOK=0,oct=0,voiced=0
 const seq=[0,2,4,6,9,11,12,11,9,7,6,4,2,0,4,2,6,4,2,0]
 for(const base of [130.81,196,261.63]){
 const freq=t=>{
 const i=Math.min(19,Math.floor(t/.4)),d=t/.4-i
 let p=seq[i]
 if(mode!='clean')p+=.42*Math.sin(2*Math.PI*5*t)+(seq[Math.min(i+1,19)]-seq[i])*Math.max(0,(d-.72)/.28)
 return base*2**(p/12)
 }
 let phase=0,phi=0
 const x=Float32Array.from({length:128000},(_,i)=>{
 const t=i/16000
 phase+=2*Math.PI*freq(t)/16000
 phi+=2*Math.PI*freq(Math.max(0,t-.27))/16000
 return (mode==='weak fundamental'?.008:.19)*Math.sin(phase)+.12*Math.sin(2*phase)+.06*Math.sin(3*phase)+
 (['clean','ornament'].includes(mode)?0:.19*Math.sin(Math.PI*base*t)+.09*Math.sin(1.5*Math.PI*base*t))+
 (mode==='second melody'?.18*Math.sin(phi)+.12*Math.sin(2*phi):0)
 })
 const {hz}=separateMelody(x,undefined,false)
 const notes=leadNotes(x,hz)
 for(let i=0;i<hz.length;i++){
 const f=hz[i],e=Math.abs(1200*Math.log2(f/freq(i/100)))
 total++;if(f)voiced++;if(e<50)ok++;if(Math.abs(e-1200)<50)oct++
 const n=notes.find(n=>n.t<=i/100&&i/100<n.t+.03*n.len-1e-8)
 if(n){held++;if(Math.abs(n.p-(69+12*Math.log2(freq(i/100)/440)))<.5)heldOK++}
 }
 }
 if(ok/total<(mode==="second melody"?.7:.9))throw Error(mode)
 console.log(mode,{total,voiced,ok,oct,held,heldOK})
}
`)
// Fixed tonic stays fixed and moving all channels together transposes the prior.
const check=require('node:assert/strict')
eval(['lead-model','trajectory'].map(n=>fs.readFileSync('dist/'+n+'.js','utf8')).join('\n')+`
const h=[.4,.1,0,0,.05,0,0,.35,0,0,0,.1]
const rotate=h=>[h.at(-1),...h.slice(0,-1)]
const tones=Array.from({length:140},(_,i)=>i<20?0:220*2**((i%60)/110))
const trace=trajectory(tones,[h,h,h])
const shift=trajectory(tones.map(v=>v*2**(1/12)),[rotate(h),rotate(h),rotate(h)])
const a=pathEvidence(trace,leadModel),b=pathEvidence(shift,leadModel)
check.equal(trace.voiced,120)
check(trace.counts[1]>0)
for(let i=0;i<12;i++){
 check(Math.abs(a.prior[i]-b.prior[(i+1)%12])<1e-7)
 check(Math.abs(a.score('Yaman',i)-b.score('Yaman',(i+1)%12))<1e-7)
}
check(trajectory([0,0,0],[h,h,h]).counts.every(x=>x===0))
`)
