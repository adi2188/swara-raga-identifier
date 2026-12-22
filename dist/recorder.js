// All microphone data stays in memory until the user saves or analyzes it.
;(()=>{
 const dialog=$('recorder'),preview=$('micPreview')
 let session,clip,previewUrl
 function release(s){
  clearTimeout(s.timer)
  if(s.node){s.node.port.onmessage=null;s.node.disconnect()}
  s.stream?.getTracks().forEach(t=>t.stop())
  if(s.ctx)s.ctx.close().catch(()=>{})
 }
 function clear(){
  const old=session
  session=null
  if(old)release(old)
  preview.pause()
  preview.removeAttribute('src')
  preview.load()
  $('saveMic').removeAttribute('href')
  if(previewUrl)URL.revokeObjectURL(previewUrl)
  previewUrl=clip=null
 }
 function display(state,message){
  $('micMessage').textContent=message
  $('micTime').hidden=!['recording','review'].includes(state)
  $('micLevel').hidden=$('stopMic').hidden=state!=='recording'
  $('reviewMic').hidden=$('useMic').hidden=state!=='review'
  $('again').hidden=state!=='review'&&state!=='error'
  $('again').textContent=state==='review'?'Record again':'Try again'
  $('cancelMic').textContent=state==='review'?'Discard':'Cancel'
 }
 function elapsed(seconds){
  const n=Math.floor(seconds)
  $('micTime').textContent=Math.floor(n/60)+':'+String(n%60).padStart(2,'0')
 }
 function finish(s){
  if(!s||s!==session)return
  session=null
  release(s)
  if(!s.rate||s.length<s.rate){
   display('error','The recording was too short. Try recording a longer passage.')
   return
  }
  const pcm=new Float32Array(s.length)
  let i=0
  for(const chunk of s.chunks){pcm.set(chunk,i);i+=chunk.length}
  clip=wav(pcm,s.rate)
  previewUrl=URL.createObjectURL(clip)
  $('saveMic').href=preview.src=previewUrl
  elapsed(s.length/s.rate)
  display('review',s.peak<.001?'Almost no sound detected. Check your microphone or record again.':'Listen back or analyze this recording.')
  $('useMic').focus()
 }
 function fail(s,error){
  if(session!==s)return
  clear()
  const messages={
   NotAllowedError:'Microphone access was blocked. Allow it in your browser’s site settings or choose an audio file.',
   NotFoundError:'No microphone found. Connect a microphone or choose an audio file.',
   NotReadableError:'Microphone unavailable. Close other apps using it and try again.'
  }
  display('error',messages[error.name]||'Unable to record. Try another browser or choose an audio file.')
 }
 async function start(){
  clear()
  display('waiting','Allow microphone access to start recording.')
  const Context=window.AudioContext||window.webkitAudioContext
  if(!navigator.mediaDevices?.getUserMedia||!Context||!window.AudioWorkletNode){
   display('unsupported','Recording needs a microphone and a supported browser on HTTPS. You can still choose an audio file.')
   return
  }
  const s=session={chunks:[],length:0,peak:0}
  try{
   const ctx=s.ctx=new Context()
   s.rate=ctx.sampleRate
   await Promise.all([
    ctx.resume(),ctx.audioWorklet.addModule('capture.js'),
    navigator.mediaDevices.getUserMedia({audio:{channelCount:1,echoCancellation:false,noiseSuppression:false,autoGainControl:false}})
     .then(stream=>{
      if(session!==s)stream.getTracks().forEach(t=>t.stop())
      else s.stream=stream
     })
   ])
   if(session!==s)return
   const node=s.node=new AudioWorkletNode(ctx,'swara-capture',{channelCount:1,channelCountMode:'explicit'})
   node.onprocessorerror=()=>fail(s,Error())
   node.port.onmessage=({data})=>{
    if(session!==s)return
    s.chunks.push(data)
    s.length+=data.length
    let peak=0
    for(const v of data)peak=Math.max(peak,Math.abs(v))
    s.peak=Math.max(s.peak,peak)
    $('micFill').style.width=Math.min(100,Math.sqrt(peak)*120)+'%'
    elapsed(s.length/s.rate)
    if(s.length>=120*s.rate)finish(s)
   }
   for(const track of s.stream.getAudioTracks())track.onended=()=>finish(s)
   ctx.createMediaStreamSource(s.stream).connect(node)
   node.connect(ctx.destination)
   s.timer=setTimeout(()=>finish(s),120000)
   $('micFill').style.width='0%'
   elapsed(0)
   display('recording','Recording · Stop whenever you’re ready')
   $('stopMic').focus()
  }catch(error){fail(s,error)}
 }
 function dismiss(){clear();dialog.close()}
 $('record').onclick=()=>{
  if(busy)return
  audio.pause()
  dialog.showModal()
  start()
 }
 $('stopMic').onclick=()=>finish(session)
 $('cancelMic').onclick=dismiss
 $('again').onclick=start
 $('useMic').onclick=()=>{
  const file=clip
  dismiss()
  if(file)analyze(file,'Microphone recording')
 }
 dialog.oncancel=e=>{e.preventDefault();dismiss()}
 window.addEventListener('pagehide',()=>{if(dialog.open)dismiss()})
 document.addEventListener('visibilitychange',()=>{
  if(document.hidden&&session){
   if(session.node)finish(session)
   else dismiss()
  }
 })
})()
