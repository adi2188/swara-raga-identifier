const $=id=>document.getElementById(id),audio=document.querySelector('audio')
;['#f2b999','#dda3a1','#bb8da0','#957998','#715d86','#493e66'].forEach((color,k)=>{
 let path='M0 580'
 for(let i=0;i<=1440;i+=2){
 const y=242+k*40+135*Math.sin(i*Math.PI/1440)+32*Math.sin(i/77+4*k)+12*Math.sin(i/30+k)+3*Math.sin(i/6)+Math.random()*5
 path+='L'+i+' '+y.toFixed(1)
 }
 $('hills').innerHTML+='<path fill="'+color+'" d="'+path+'L1440 580Z"/>'
})
function bars(n,h,seed){
 let s='<svg aria-hidden="true" width="'+(n*5)+'" height="'+h+'" viewBox="0 0 '+n*5+' '+h+'">'
 for(let i=0;i<n;i++){
 let a=3+(h-4)*Math.sin(Math.PI*i/n)**1.4*(.15+.85*Math.abs(Math.sin(i*1.41+seed)*Math.cos(i*.32+seed)))
 s+='<rect rx="1.5" x="'+5*i+'" y="'+(h-a)/2+'" width="3" height="'+a+'" fill="'+(seed?['','#a28ac5','#d59a71','#77a59b'][seed]:i<n/2?'#7755aa':'#db906a')+'"/>'
 }
 return s+'</svg>'
}
$('wave').innerHTML=bars(35,60,0)
western.forEach((w,i)=>$('sa').add(new Option(w,i)))
const spell=s=>[...s].map(c=>names[keys.indexOf(c)]).join(' ')
const variants={'Bibhas':'Marwa variant','Bilawal':'Shuddha Bilawal','Bhupali':'Bhoopali · Bhoop','Bageshri':'Bageshree','Puriya':'Pooriya','Brindavani Sarang':'Vrindavani Sarang','Des':'Desh','Rageshri':'Rageshree','Hansadhwani':'Hamsadhwani','Pilu':'Piloo','Miyan Malhar':'Miyan ki Malhar','Bhinnashadja':'Bhinn Shadja','Darbari Kanada':'Darbari','Jaunpuri':'Jonpuri','Yaman':'Kalyan'}
function spellPath(path){
 return path.match(/[.^]?[a-zA-Z]/g).map(token=>spell(token.slice(-1))+
  (token.startsWith('.')?'↓':token.startsWith('^')?'↑':'')).join(' ')
}
const pathNotes={
 Bibhas:'This profile follows Marwa Bibhas with Dha. The linked Bhairav form uses komal dha.',
 Bageshri:'Pa is a passing touch here. A simpler descent goes directly from Ma to ga.',
 Bihag:'Ma♯ colours the descending turn. Some outlines show only Ma.',
 Deshkar:'The descent expands the simpler upper Sa–Dha–Pa–Ga–Re–Sa with a return to Dha.',
 'Tilak Kamod':'The opening pickup is optional. Sharda also gives Ma Pa Dha Ma Pa Sa↑ at the top.',
 Yaman:'This ascent starts on lower Ni and skips Pa. Fuller forms include Pa.',
 Bilawal:'This is the full Shuddha Bilawal scale. See Alhaiya Bilawal for the ni turn.'
}
function movementNotes(name){
 const [pakad,chalan]=movements[name]||[]
 const group=(title,notes)=>notes?'<p>'+title+'<br>'+notes.split(' ').map(spell).join(' · ')+'</p>':''
 return group('Pakad · Raga Junglism',pakad)+group('Chalan fragments · Raga Junglism',chalan)+
  group('<a target="_blank" rel="noopener" href="https://www.scribd.com/doc/232967240/Rag">Rag table</a> · Phrase cues',tableCues[name])
}
function guide(lib){
 const m=model.metrics
 $('content').innerHTML=lib?
  `<h2>Raga library</h2><p>${library.length} ragas. These are examples of movement. Traditions vary. ↓ marks the lower octave and ↑ the upper octave. Lowercase notes are komal. Ma♯ is tivra. Counts show the number of training excerpts for each raga.</p>
   <p><a href="https://github.com/adi2188/swara-raga-identifier/blob/main/docs/sources.md#raga-outlines" target="_blank" rel="noopener">Sources and notation</a></p>
   <input id="search" type="search" placeholder="Find a raga" aria-label="Find a raga">
   <p id="matches" role="status"></p>`+
  [...profiles].sort(([a],[b])=>a.localeCompare(b)).map(([n,u,d,phrases,,article,slug])=>`<details data-name="${n} ${variants[n]||''}"><summary>${n} <small>· ${m.labels[n]}</small></summary>
   ${variants[n]?'<p>'+variants[n]+'</p>':''}
   <p>Aroh · Ascent · ${spellPath(u)}<br>Avroh · Descent · ${spellPath(d)}</p>
   ${pathNotes[n]?'<p>'+pathNotes[n]+'</p>':''}
   <a href="https://ragajunglism.org/ragas/${slug}/" target="_blank" rel="noopener">Compare with Raga Junglism</a>
   ${movementNotes(n)}
   <p>Phrase cues<br>${phrases.split(' ').map(spell).join(' · ')}</p>
   <p>${m.labels[n]} training excerpts${m.labels[n]<5?' · Limited data':''} ${article?'<br><a target="_blank" rel="noopener" href="https://www.parrikar.org/hindustani/'+article+'/">Read the Parrikar essay</a>':''}</p></details>`).join(''):
  `<h2>How it works</h2>
   <p>Choose a file or use Record audio to capture up to two minutes. Aim for 30–90 seconds of clear melody. The first two minutes are analyzed on your device. Every 10 ms a neural network and a harmonic tracker score possible lead pitches. Swara follows a continuous path through those pitches and separates nearby harmonics. The accompaniment is the remaining signal. Combined mode scores each possible Sa using spectral and melodic evidence, then adds continuous movement and learned three-note sequences to the average of the lead and original scores. Its swaras and phrase matches describe the lead. Choose Original mix for the earlier 30 ms pitch detector. Listening and raga analysis have separate controls.</p>
   <p>A model trained on ${m.count} excerpts across ${Object.keys(m.labels).length} ragas ranks ${library.length} patterns at twelve possible tonics. It compares each passage with learned pitch distributions for each raga and weighs note movements, approximate slides, resting notes and characteristic phrases. Clips under ten seconds use phrase and scale rules alone. Set Sa manually if you know it.</p>
   <p>For closely related ragas, the separate comparison shows the general ranking alongside a classifier trained on the direction and size of pitch changes, turns, slides and the length of notes after a leap. The contour also contributes to the final choice for Bhupali and Deshkar.</p>
   <p>The training set includes ${m.catalogue} excerpts from the <a target="_blank" rel="noopener" href="https://www.parrikar.org/vpl/catalogue/">Vijaya Parrikar Library</a>. Additional audio and hand-coded phrase cues come from the <a target="_blank" rel="noopener" href="https://www.parrikar.org/vault/">Rajan Parrikar Music Archive essays</a>. George Howlett’s <a target="_blank" rel="noopener" href="https://ragajunglism.org/ragas/masterlist/">Raga Junglism</a> contributes ${leadModel.sources['ragajunglism.org'].count} excerpts and additional pakad and chalan patterns. The <a href="https://www.scribd.com/doc/232967240/Rag" target="_blank" rel="noopener">Rag table</a> contributes selected phrase cues.</p>
   <p>In five-fold testing of the original mix detector grouped by performer tags, the correct raga ranked first for ${m.top1} of ${m.count} excerpts and in the top three for ${m.top3}. The lead model ranked the right raga first on ${leadModel.top1[1]} excerpts and the combined model on ${leadModel.top1[2]}. These results may differ on new performances. Shared scales, accompaniment and ragas outside the library can lead to incorrect matches.</p>`
 if(lib){
  const input=$('search'),entries=[...$('content').querySelectorAll('details')]
  const clean=s=>s.toLowerCase().replace(/[^a-z]/g,'')
  input.oninput=()=>{
   const query=clean(input.value)
   for(const el of entries)el.hidden=!clean(el.dataset.name).includes(query)
   const count=entries.filter(el=>!el.hidden).length
   $('matches').textContent=count?count+' of '+entries.length+' ragas':'No matches. Try a shorter spelling.'
  }
  input.oninput()
 }
 $('info').showModal()
 $('info').scrollTop=0
}
let notes,busy=false,url
function showPair(ranked){
 const index=Number($('pair').value)
 if(index<0){
  $('comparison').textContent='Select a pair only if you suspect one of these ragas.'
  return
 }
 const pair=comparisons[index], stats=model.pairs[index]
 const {winner,sa,delta,decision}=comparePair(notes,ranked,index)
 const contourChoice=pair.names[Number(delta>0)]
 $('comparison').innerHTML=`
 <h2>${Math.abs(decision)<1?'Close call · ':''}${winner.name}</h2>
 <p>Within this pair, the ${stats.strength?'combined model':'general ranking'} favors ${winner.name}. The contour alone favors ${contourChoice} with Sa at ${western[sa]}.</p>
 <details><summary>What to listen for</summary><p>${pair.cues.join(' ')}</p></details>
 <small>Forced choice between these two ragas. In held-out tests using original mix notes, the pair model got ${stats.combined} of ${stats.total} right. The contour alone got ${stats.contour} right. The general model chose correctly ${stats.base} times when restricted to this pair.</small>`
}
function currentRanking(tonic){
 const mode=$('analysis').value
 if(mode!=='both'&&mode!=='melody')return recognize(notes,tonic)
 const lead=recognize(notes,tonic,leadModel)
 if(mode==='melody')return lead
 // Combine evidence for the same raga AND the same tonic.
 if(!recording.path){
  recording.windows=phraseWindows(recording.melody)
  recording.path=trajectory(recording.hz,recording.mix.spectrum)
  recording.evidence=pathEvidence(recording.path,leadModel)
 }
 return blendCandidates(lead,recognize(recording.mix,tonic),recording.evidence,recording.windows)
}
function show(){
 const previous=$('pair')?.value
 const ranked=currentRanking(+$('sa').value),best=ranked[0]
 const mode=$('analysis').value,sa=+$('sa').value
 const confidence=predictionConfidence(ranked,mode,notes.seconds,sa)
 const others=[...new Set(ranked.map(r=>r.name))].slice(1,3)
 $('sa').options[0].text='Auto'+($('sa').value==-1?' · '+western[best.sa]:'')
 $('report').innerHTML='<small>Closest match</small><h2>Raga '+best.name+'</h2>'+confidenceView(confidence,notes.seconds)+'<p>'+Math.round(best.fit*100)+'% of weighted '+($('analysis').value==='mix'?'mix':'lead')+' notes fit this scale. '+(best.hits.length?'Matched phrases include '+best.hits.map(spell).join(', ')+'.':'No signature phrase detected.')+'<br>Other possible ragas include '+others.join(' and ')+'.</p>'+(active?'':feedbackView(best.name))+'<div id="compare"><label for="pair"><b>Compare melodic contours</b></label><select id="pair"><option value="-1">Choose a raga pair</option><option value="0">Des / Tilak Kamod</option><option value="1">Bhupali / Deshkar</option></select><div id="comparison" aria-live="polite"></div></div><b>Detected swaras</b><p>'+spell(best.seq.slice(0,42))+(notes.length>42?' …':'')+'</p><details><summary>All '+notes.length+' notes and frequencies</summary><table><tr><th>Time</th><th>Swara</th><th>Pitch</th><th>Hz</th></tr>'+notes.map((n,i)=>'<tr><td>'+n.t.toFixed(2)+'s</td><td>'+spell(best.seq[i])+'</td><td>'+western[n.p%12]+(Math.floor(n.p/12)-1)+'</td><td>'+n.hz.toFixed(1)+'</td></tr>').join('')+'</table></details><small>'+(notes.seconds<10?'Short clip · Using phrase and scale rules':'Learned ranking · First 2 minutes maximum')+'</small>'
 if(!active)wireFeedback(recording,best.name,mode,sa,confidence)
 if(mode==='both'&&recording.path){
  const {counts,voiced}=recording.path
  const pc=recording.evidence.estimate
  const desc=+$('sa').value<0?'Joint estimate':'Manual selection'
  const duration=counts.map(n=>(n/100).toFixed(1))
  const windows=recording.windows[best.sa]
  const phrases=phraseExamples(windows,phraseModel[best.name])
  const examples=phrases.map(({count,steps})=>steps.map(k=>names[k]).join(' → ')+(count>1?' × '+count:'')).join('<br>')
  const summary=examples?'<p><b>Sequences supporting '+best.name+'</b><br>'+examples+'</p><small>These three-note patterns contributed to the ranking. They can occur in other ragas.</small>':''
  const explanation=summary+'<details><summary>Sa and melodic movement</summary><p>Audio-only Sa estimate · '+western[pc]+'<br>'+desc+' · '+western[best.sa]+'</p><p>Tracked melody · '+(voiced/100).toFixed(1)+' s<br>Steady pitch · '+duration[0]+' s<br>Glides · '+duration[1]+' s<br>Small reversals · '+duration[2]+' s</p><small>Durations count overlapping 200 ms windows at 10 ms steps. Glides and reversals are clues to meend and andolan. If you know Sa, select it above.</small></details>'
  $('report').insertAdjacentHTML('beforeend',explanation)
 }
 if(notes.seconds<10){
  $('compare').textContent='For contour comparisons, choose at least 10 seconds of audio.'
 }else{
  $('pair').value=previous??String(comparisons.findIndex(p=>p.names.includes(best.name)))
  $('pair').onchange=()=>showPair(ranked)
  showPair(ranked)
 }
}
$('sa').onchange=show
function wav(x,rate=16000){
 const b=new ArrayBuffer(44+2*x.length),v=new DataView(b)
 for(const [offset,tag] of [[0,'RIFF'],[8,'WAVE'],[12,'fmt '],[36,'data']]){
  for(let i=0;i<4;i++)v.setUint8(offset+i,tag.charCodeAt(i))
 }
 for(const [i,n] of [[4,b.byteLength-8],[16,16],[20,65537],[24,rate],[28,2*rate],[32,1048578],[40,b.byteLength-44]])v.setUint32(i,n,true)
 x.forEach((a,i)=>v.setInt16(44+i*2,Math.max(-1,Math.min(1,a))*32767,true))
 return new Blob([b],{type:'audio/wav'})
}
let active
function syncButtons(){
 for(const b of $('samples').children){
  const playing=b===active&&!audio.paused
  b.querySelector('i').textContent=playing?'Ⅱ':'▶'
  b.setAttribute('aria-label',(playing?'Pause ':'Play ')+b.querySelector('span').textContent)
 }
}
audio.onplay=audio.onpause=audio.onended=syncButtons
function playSample(){
 const current=active
 $('notice').textContent=''
 audio.play().catch(error=>{
  if(current===active&&error.name!=='AbortError')$('notice').textContent='Playback failed. Try the audio player above or check your browser’s sound permissions.'
 })
}
async function analyze(file,label,button){
 if(busy||!file)return
 busy=true;$('record').disabled=true;audio.pause();$('results').hidden=true;$('start').hidden=false
 const status=$('status')
 status.textContent='Reading audio…'
 try{
 if(file.size>50e6)throw Error('Please select a file under 50 MB.')
 releaseStems()
 if(url)URL.revokeObjectURL(url)
 audio.src=url=URL.createObjectURL(file)
 active=button;syncButtons();$('notice').textContent=''
 if(button)playSample()
 const ctx=new OfflineAudioContext(1,1,16000)
 const data=await ctx.decodeAudioData(await file.arrayBuffer())
 const x=data.getChannelData(0).slice(0,16000*120)
 if(!x.length)throw Error('Empty audio file.')
 for(let c=1;c<data.numberOfChannels;c++){
  const channel=data.getChannelData(c)
  for(let i=0;i<x.length;i++)x[i]+=channel[i]
 }
 if(data.numberOfChannels>1)for(let i=0;i<x.length;i++)x[i]/=data.numberOfChannels
 const tracks=await trackRecording(x,p=>status.textContent='Tracking lead melody · '+p+'%')
 $('title').textContent=label||file.name;$('sa').value=-1
 $('start').hidden=true;$('results').hidden=false;status.textContent=''
 installTracks(x,tracks)
 }catch(e){$('results').hidden=true;$('start').hidden=false;audio.pause();active=null;syncButtons();status.textContent=e.constructor===Error?e.message:'Unable to decode audio. Try a WAV or MP3 file.'}
 finally{busy=false;$('record').disabled=false}
}
$('reset').onclick=()=>{audio.pause();releaseStems();audio.removeAttribute('src');audio.load();URL.revokeObjectURL(url);url=null;active=null;syncButtons();$('results').hidden=true;$('start').hidden=false}
$('browse').onclick=()=>$('file').click()
$('file').onchange=e=>{analyze(e.target.files[0]);e.target.value=''}
const zone=$('drop')
zone.ondragover=e=>{e.preventDefault();zone.classList.add('over')}
zone.ondragleave=()=>zone.classList.remove('over')
zone.ondrop=e=>{e.preventDefault();zone.ondragleave();analyze(e.dataTransfer.files[0])}
;[['Yaman',[-1,2,4,6,7,9,11,12,11,9,7,6,4,2,0]],['Bhupali',[0,2,4,7,9,12,9,7,4,2,0]],['Malkauns',[0,3,5,8,10,12,10,8,5,3,0]]].forEach(([name,s],i)=>{
 let b=document.createElement('button');b.className='row'
 b.innerHTML='<i class="play">▶</i><span>Raga '+name+'</span>'+bars(38,32,i+1)+'<small>0:0'+Math.round(s.length*.45)+'</small>'
 b.onclick=()=>{
  if(active===b) return audio.paused?playSample():audio.pause()
  analyze(wav(sample(s,261.63)),name+' sample',b)
 }
 $('samples').append(b)
})
const demo=document.createElement('button')
demo.className='row'
demo.innerHTML='<i class="play">▶</i><span>Tilak Kamod with drone and percussion</span>'+bars(38,32,1)+'<small>0:14</small>'
demo.onclick=()=>{
 if(active===demo)return audio.paused?playSample():audio.pause()
 analyze(wav(accompaniedExample()),'Accompanied Tilak Kamod',demo)
}
$('samples').append(demo)

// A repeatable accompanied example so listeners can audition the separation.
function accompaniedExample(){
 const phrase=[-1,0,2,4,0,-1,0,2,5,7,11,12,7,9,5,4,0,2,4,0,-1,0,2,4,0,-1,0]
 const size=8000,x=new Float32Array(size*phrase.length)
 let phase=0,seed=1
 for(let i=0;i<x.length;i++){
  const t=i/16000,index=Math.floor(i/size),local=(i%size)/16000
  const note=phrase[index],last=phrase[Math.max(0,index-1)]
  const pitch=note+(last-note)*Math.max(0,1-local/.085)**2+.07*Math.sin(t*31)
  phase+=2*Math.PI*261.626*2**(pitch/12)/16000
  const envelope=Math.min(1,local*32,(.5-local)*22)*Math.exp(-local)
  const voice=envelope*(.32*Math.sin(phase)+.14*Math.sin(2*phase)+.05*Math.sin(3*phase))
  const drone=.19*Math.sin(2*Math.PI*130.813*t)+.12*Math.sin(2*Math.PI*196*t)
  seed=seed*16807%2147483647
  const rhythm=(.11*Math.sin(2*Math.PI*88*t)+.13*(seed/2147483647-.5))*Math.exp(-local*22)
  x[i]=(voice+drone+rhythm)*Math.min(1,t*10,(x.length-i)/2400)
 }
 return x
}
