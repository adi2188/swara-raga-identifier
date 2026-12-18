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
function guide(lib){
 const m=model.metrics
 $('content').innerHTML=lib?
  `<h2>Raga library</h2><p>${library.length} ragas. Lowercase notes are komal. Ma♯ is tivra. Counts show the number of training excerpts for each raga.</p>
   <input id="search" type="search" placeholder="Find a raga" aria-label="Find a raga">
   <p id="matches" role="status"></p>`+
  [...library].sort(([a],[b])=>a.localeCompare(b)).map(([n,u,d,phrases,,article])=>`<details data-name="${n} ${variants[n]||''}"><summary>${n} <small>· ${m.labels[n]}</small></summary>
   ${variants[n]?'<p>'+variants[n]+'</p>':''}
   <p>Ascent · ${spell(u)}<br>Descent · ${spell(d)}</p>
   <p>Phrase cues<br>${phrases.split(' ').map(spell).join(' · ')}</p>
   <p>${m.labels[n]} training excerpts${m.labels[n]<5?' · Limited data':''} ${article?'<br><a target="_blank" rel="noopener" href="https://www.parrikar.org/hindustani/'+article+'/">Read the Parrikar essay</a>':''}</p></details>`).join(''):
  `<h2>How it works</h2>
   <p>Choose a clear passage, ideally 30–90 seconds. The first two minutes are analyzed on your device. Swara measures pitch every 30 ms and checks sustained spectral peaks for a possible drone.</p>
   <p>A model trained on ${m.count} excerpts across ${Object.keys(m.labels).length} ragas ranks ${library.length} patterns at twelve possible tonics. It weighs note movements, approximate slides, resting notes and characteristic phrases. Clips under ten seconds use phrase and scale rules alone. Set Sa manually if you know it.</p>
   <p>For closely related ragas, the separate comparison combines the general ranking with a classifier trained on the direction and size of pitch changes, turns, slides and the length of notes after a leap. It always chooses within the selected pair.</p>
   <p>The training set includes ${m.catalogue} excerpts from the <a target="_blank" rel="noopener" href="https://www.parrikar.org/vpl/catalogue/">Vijaya Parrikar Library</a>. Additional audio and hand-coded phrase cues come from the <a target="_blank" rel="noopener" href="https://www.parrikar.org/vault/">Rajan Parrikar Music Archive essays</a>.</p>
   <p>In five-fold testing grouped by performer tags, the correct raga ranked first for ${m.top1} of ${m.count} excerpts and in the top three for ${m.top3}. These results may differ on new performances. Shared scales, accompaniment and ragas outside the library can lead to incorrect matches.</p>`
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
 <p>Within this pair, the combined model favors ${winner.name}. The contour alone favors ${contourChoice} with Sa at ${western[sa]}.</p>
 <details><summary>What to listen for</summary><p>${pair.cues.join(' ')}</p></details>
 <small>Forced choice between these two ragas. In held-out tests, the combined model got ${stats.combined} of ${stats.total} right. The contour alone got ${stats.contour} right. The general model chose correctly ${stats.base} times when restricted to this pair.</small>`
}
function show(){
 const previous=$('pair')?.value
 const ranked=recognize(notes,+$('sa').value),best=ranked[0]
 const others=[...new Set(ranked.map(r=>r.name))].slice(1,3)
 $('sa').options[0].text='Auto'+($('sa').value==-1?' · '+western[best.sa]:'')
 $('report').innerHTML='<small>'+(best.fit<.8||best.logit-ranked[1].logit<1?'Uncertain match':'Closest match')+'</small><h2>Raga '+best.name+'</h2><p>'+Math.round(best.fit*100)+'% of weighted notes fit this scale. The percentage measures note overlap. '+(best.hits.length?'Matched phrases include '+best.hits.map(spell).join(', ')+'.':'No signature phrase detected.')+'<br>Other possible ragas include '+others.join(' and ')+'.</p><div id="compare"><label for="pair"><b>Compare melodic contours</b></label><select id="pair"><option value="-1">Choose a raga pair</option><option value="0">Des / Tilak Kamod</option><option value="1">Bhupali / Deshkar</option></select><div id="comparison" aria-live="polite"></div></div><b>Detected swaras</b><p>'+spell(best.seq.slice(0,42))+(notes.length>42?' …':'')+'</p><details><summary>All '+notes.length+' notes and frequencies</summary><table><tr><th>Time</th><th>Swara</th><th>Pitch</th><th>Hz</th></tr>'+notes.map((n,i)=>'<tr><td>'+n.t.toFixed(2)+'s</td><td>'+spell(best.seq[i])+'</td><td>'+western[n.p%12]+(Math.floor(n.p/12)-1)+'</td><td>'+n.hz.toFixed(1)+'</td></tr>').join('')+'</table></details><small>'+(notes.seconds<10?'Short clip · Using phrase and scale rules':'Learned ranking · First 2 minutes maximum')+'</small>'
 if(notes.seconds<10){
  $('compare').textContent='For contour comparisons, choose at least 10 seconds of audio.'
 }else{
  $('pair').value=previous??String(comparisons.findIndex(p=>p.names.includes(best.name)))
  $('pair').onchange=()=>showPair(ranked)
  showPair(ranked)
 }
}
$('sa').onchange=show
function wav(x){
 const b=new ArrayBuffer(44+2*x.length),v=new DataView(b)
 for(const [offset,tag] of [[0,'RIFF'],[8,'WAVE'],[12,'fmt '],[36,'data']]){
  for(let i=0;i<4;i++)v.setUint8(offset+i,tag.charCodeAt(i))
 }
 for(const [i,n] of [[4,b.byteLength-8],[16,16],[20,65537],[24,16000],[28,32000],[32,1048578],[40,b.byteLength-44]])v.setUint32(i,n,true)
 x.forEach((a,i)=>v.setInt16(44+i*2,a*32767,true))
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
 busy=true;audio.pause();$('results').hidden=true;$('start').hidden=false
 const status=$('status')
 status.textContent='Reading audio…'
 try{
 if(file.size>50e6)throw Error('Please select a file under 50 MB.')
 if(url)URL.revokeObjectURL(url)
 audio.src=url=URL.createObjectURL(file)
 active=button;syncButtons();$('notice').textContent=''
 if(button)playSample()
 const ctx=new OfflineAudioContext(1,1,16000)
 const data=await ctx.decodeAudioData(await file.arrayBuffer())
 const x=data.getChannelData(0).subarray(0,16000*120)
 notes=await extract(x,16000,p=>status.textContent='Analyzing '+p+'%')
 if(notes.length<6||new Set(notes.map(n=>n.p%12)).size<4)throw Error('Too few stable notes. Try a longer, clearer solo melody.')
 $('title').textContent=label||file.name;$('sa').value=-1;$('report').replaceChildren();show()
 $('start').hidden=true;$('results').hidden=false;status.textContent=''
 }catch(e){audio.pause();active=null;syncButtons();status.textContent=e.constructor===Error?e.message:'Unable to decode audio. Try a WAV or MP3 file.'}
 finally{busy=false}
}
$('reset').onclick=()=>{audio.pause();$('results').hidden=true;$('start').hidden=false}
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
