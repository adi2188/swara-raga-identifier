// Out-of-fold reliability for automatic Sa, using the next distinct raga.
function predictionConfidence(ranked,mode,seconds,sa){
 if(seconds<10||sa>=0)return null
 const best=ranked[0],second=ranked.find(r=>r.name!==best.name)
 if(!second||!confidenceBands[mode])return null
 const gap=best.logit-second.logit
 const band=confidenceBands[mode].filter(([min])=>gap>=min).at(-1)
 if(!band)return null
 const [,count,hits]=band
 return {percent:Math.round(100*hits/count),count,hits}
}
function confidenceView(confidence,seconds){
 if(!confidence)return '<small>Confidence unavailable · '+(seconds<10?'Use a clip of at least 10 seconds':'Choose Auto for Sa')+'</small>'
 const {percent,hits,count}=confidence
 return '<details class="confidence"><summary>Estimated confidence · '+percent+'%</summary><p>Swara was right on '+hits+' of '+count+' validation clips with a similar lead over the next raga in this mode. Your recording may differ. Note overlap measures scale fit separately.</p></details>'
}
function feedbackView(name){
 const options=library.map(r=>r[0]).sort().filter(n=>n!==name).map(n=>'<option>'+n+'</option>').join('')
 return '<form id="feedback"><label for="known">Do you know the raga?</label>'+
  '<div><select id="known" required><option value="">Choose a response</option>'+
  '<option value="'+name+'">Yes, '+name+' is correct</option><option>Outside library</option>'+
  '<optgroup label="Correct the prediction">'+options+'</optgroup></select><button class="primary" id="sendVote">Send feedback</button></div>'+
  '<small>Optional. Share the prediction, your answer, confidence, analysis mode and Sa setting for review. Your audio and filename stay on this device.</small>'+
  '<p id="voteStatus" role="status"></p></form>'
}
function wireFeedback(take,predicted,mode,sa,confidence){
 const form=$('feedback'),choice=$('known'),button=$('sendVote'),status=$('voteStatus')
 if(!form)return
 function update(){
  button.disabled=choice.disabled=!!(take.sending||take.sent)
  status.textContent=take.sent?'Thank you. Your feedback was saved.':take.sending?'Sending…':take.error||''
 }
 take.refreshFeedback=update
 update()
 form.onsubmit=async event=>{
  event.preventDefault()
  if(!choice.value||take.sending||take.sent)return
  take.sending=true
  update()
  try{
   take.voteId??=Array.from(crypto.getRandomValues(new Uint8Array(16)),x=>x.toString(16).padStart(2,'0')).join('')
   const data={id:take.voteId,predicted,actual:choice.value,mode,tonic:sa<0?'auto':'manual',confidence:confidence?.percent??null}
   const result=await fetch('/api/feedback',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(data),signal:AbortSignal.timeout(12000)})
   if(result.status!==204)throw Error()
   take.sent=true
  }catch{
   take.error='Could not confirm delivery. Please try again.'
  }finally{
   take.sending=false
   take.refreshFeedback()
  }
 }
}
