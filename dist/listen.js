// Local processing only. Transfer the results back without duplicating the stems.
async function trackRecording(x,progress){
 if(typeof Worker!=='undefined'){
  let worker
  try{
   worker=new Worker('track-worker.js')
   return await new Promise((resolve,reject)=>{
    worker.onmessage=({data})=>{
     if(data.failure)reject(Error(data.failure))
     else if(data.progress!==undefined)progress(data.progress)
     else resolve(data)
    }
    worker.onerror=e=>{e.preventDefault();reject(Error('Worker unavailable'))}
    worker.postMessage(x)
   })
  }catch(error){
   console.warn('Running on the main thread',error)
  }finally{worker?.terminate()}
 }
 const {lead,hz}=separateMelody(x,p=>progress(Math.round(.6*p)))
 const melody=leadNotes(x,hz)
 const mix=await extract(x,16000,p=>progress(60+Math.round(.4*p)))
 return {lead,hz,melody,mix}
}
let recording=null
function releaseStems(){
 if(!recording)return
 for(const link of recording.sources.slice(1))URL.revokeObjectURL(link)
 URL.revokeObjectURL(recording.csv)
 recording=null
}
function installTracks(x,tracks){
 const {lead,hz,melody,mix}=tracks
 const valid=n=>n.length>=6&&new Set(n.map(v=>v.p%12)).size>=4
 const residual=x.map((v,i)=>v-lead[i])
 const csv=new Blob(['seconds,hz\n',Array.from(hz,(v,i)=>(i/100).toFixed(2)+','+(v?v.toFixed(3):'')+'\n').join('')],{type:'text/csv'})
 const sources=[url,...[lead,residual].map(y=>URL.createObjectURL(wav(y)))]
 recording={hz,melody,mix,sources,csv:URL.createObjectURL(csv),duration:x.length/16000}
 $('saveLead').href=sources[1];$('saveBacking').href=sources[2];$('savePitch').href=recording.csv
 $('listen').value='0'
 const selector=$('analysis')
 selector.options[0].disabled=!valid(melody)
 selector.options[1].disabled=!valid(mix)
 const both=valid(melody)&&valid(mix)&&melody.seconds>=10
 selector.options[2].disabled=!both
 selector.value=both?'both':valid(melody)?'melody':'mix'
 const available=valid(mix)||valid(melody)
 $('analysisRow').hidden=!available
 $('tonicRow').hidden=!available
 $('report').replaceChildren()
 if(available)updateAnalysis()
 else $('report').textContent='Too few stable notes for a raga estimate. You can still inspect the pitch track and listen to the separation.'
 drawPitch()
}
function updateAnalysis(){
 const mode=$('analysis').value
 notes=mode==='mix'?recording.mix:recording.melody
 show()
}
function switchStem(){
 if(!recording)return
 const src=recording.sources[Number($('listen').value)]
 const position=audio.currentTime>=recording.duration?0:audio.currentTime
 const playing=!audio.paused,rate=audio.playbackRate
 audio.src=src
 audio.currentTime=position
 audio.playbackRate=rate
 if(playing)playSample()
}
const pitchTheme=window.matchMedia?.('(prefers-color-scheme: dark)')
pitchTheme?.addEventListener?.('change',()=>drawPitch())
function drawPitch(){
 const dark=pitchTheme?.matches
 if(!recording)return
 const {hz,duration}=recording
 const t=audio.currentTime||0
 const width=Math.min(duration,10)
 const start=Math.max(0,Math.min(duration-width,t-width*.45))
 const first=Math.floor(start*100),last=Math.min(hz.length,Math.ceil((start+width)*100))
 const graph=$('pitchGraph'),ctx=graph.getContext('2d')
 const w=graph.clientWidth||540,h=155,dpr=window.devicePixelRatio||1
 graph.width=Math.round(dpr*w);graph.height=Math.round(dpr*h)
 ctx.scale(dpr,dpr)
 const freqs=hz.slice(first,last).filter(v=>v>0).sort()
 const bottom=Math.floor(12*Math.log2((freqs[0]||110)/110))-1
 const top=Math.max(bottom+12,Math.ceil(12*Math.log2((freqs.at(-1)||440)/110))+1)
 const xx=s=>43+(s-start)/width*(w-54),yy=m=>h-25-(m-bottom)/(top-bottom)*(h-36)
 ctx.font='12px system-ui'
 for(let m=bottom;m<=top;m+=Math.ceil((top-bottom)/4)){
  const y=yy(m)
  ctx.fillStyle=dark?'#d2c9dc':'#685c77';ctx.fillText(Math.round(110*2**(m/12)),3,y+4)
  ctx.fillStyle=dark?'#484055':'#e7e0ef';ctx.fillRect(43,y,w-54,1)
 }
 ctx.fillStyle=dark?'#d2c9dc':'#685c77';ctx.fillText(start.toFixed(1)+'s',43,h-4)
 ctx.textAlign='right';ctx.fillText((start+width).toFixed(1)+'s',w-10,h-4)
 ctx.strokeStyle=dark?'#d4baff':'#633b94';ctx.lineWidth=2;ctx.beginPath()
 let previous=0
 for(let i=first;i<last;i++){
  const f=hz[i]
  if(f){
   const x=xx(i/100),y=yy(12*Math.log2(f/110))
   if(previous&&Math.abs(Math.log2(f/previous))<.4)ctx.lineTo(x,y)
   else ctx.moveTo(x,y)
  }
  previous=f
 }
 ctx.stroke()
 if(t<=duration){ctx.fillStyle=dark?'#ffbb92':'#c06034';ctx.fillRect(xx(t),5,2,h-25)}
 const f=hz[Math.floor(t*100)]
 $('pitchValue').textContent=t>=duration?'End of analysis':f?f.toFixed(1)+' Hz':'No clear pitch'
 graph.onclick=e=>{
  const fraction=Math.max(0,Math.min(1,(e.offsetX-43)/(w-54)))
  audio.currentTime=start+fraction*width
 }
}
$('listen').onchange=switchStem
$('analysis').onchange=updateAnalysis
audio.ontimeupdate=audio.onseeked=drawPitch
window.addEventListener('resize',drawPitch)
