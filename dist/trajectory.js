// Keep 10 ms pitch information even when no stable note survives segmentation.
function trajectory(hz,spectrum){
 const bins=()=>Array(12).fill(0)
 const pitch=Array.from(hz,f=>f>0?69+12*Math.log2(f/440):NaN)
 let a=0,b=0
 for(const p of pitch)if(isFinite(p)){a+=Math.cos(2*Math.PI*p);b+=Math.sin(2*Math.PI*p)}
 const offset=Math.atan2(b,a)/(2*Math.PI)
 const channels=Array.from({length:9},bins),counts=[0,0,0]
 let run=0,voiced=0
 for(let i=0;i<pitch.length;i++){
  const v=pitch[i]
  if(!isFinite(v)){run=0;continue}
  voiced++;run++
  const j=Math.floor(v-offset),q=v-offset-j
  function put(c,w=1){
   channels[c][j%12]+=w*(1-q)
   channels[c][(j+1)%12]+=w*q
  }
  put(0)
  if(run>=21){
   const u=pitch[i-20],m=pitch[i-10],x=m-u,y=v-m
   if(Math.max(Math.abs(x),Math.abs(y))<.23){put(1);counts[0]++}
   if(x*y>0&&Math.abs(v-u)>.8&&Math.abs(v-u)<5){put(2);counts[1]++}
   if(x*y<0&&Math.min(Math.abs(x),Math.abs(y))>.33&&Math.max(Math.abs(x),Math.abs(y))<2){put(3);counts[2]++}
  }
  if(run>30){
   const step=v-pitch[i-30]
   if(Math.abs(step)>.65&&Math.abs(step)<6)put(4+(step>0?0:2)+(Math.abs(step)>2.5?1:0))
  }
  if(run>=8&&!(pitch[i+1]>0))put(8)
 }
 // Separate, raga-independent evidence for each possible tonic.
 const [energy,persistence,bass]=spectrum
 const relative=h=>h.map(x=>x/(h.reduce((s,v)=>s+v,0)||1))
 const mass=relative(channels[0]),rest=relative(channels[1])
 const tonic=bins().map((_,k)=>[energy,persistence,bass,mass,rest].map(h=>h[k]))
 return {channels,tonic,offset,counts,voiced}
}

function pathEvidence(path,model){
 const normalize=v=>{
  const n=Math.hypot(...v)||1
  return v.map(x=>x/n)
 }
 const center=v=>{
  const mean=v.reduce((a,b)=>a+b,0)/12
  return v.map(x=>x-mean)
 }
 const rotate=(rows,k)=>rows.flatMap(row=>row.slice(k).concat(row.slice(0,k)))
 const dot=(a,b)=>a.reduce((s,x,i)=>s+x*b[i],0)
 const z=path.tonic[0].map((_,j)=>center(path.tonic.map(row=>Math.log(row[j]+.012))))
 const v=path.channels.map(row=>center(normalize(row.map(Math.sqrt))))
 const prior=z[0].map((_,k)=>dot(rotate(z,k),model.saWeights))
 const vectors=prior.map((_,k)=>normalize(rotate(v,k)))
 const estimate=prior.indexOf(Math.max(...prior))
 return {prior,estimate,score:(name,sa)=>prior[sa]+dot(vectors[sa],model.motion[name])}
}
// A second-order Markov model. Encode three consecutive swaras in base 12.
// The same note repeated across a long pause begins a new sequence.
function phraseWindows(notes){
 const triples=[]
 let previous=null,older=null
 for(const n of notes){
  if(previous===null||n.gap>.24||Math.abs(n.p-previous)>9){
   previous=n.p;older=null;continue
  }
  if(previous===n.p)continue
  if(older!==null)triples.push([older,previous,n.p])
  older=previous;previous=n.p
 }
 return Array.from({length:12},(_,sa)=>triples.map(([a,b,c])=>
  ((a+120-sa)%12)*144+((b+120-sa)%12)*12+(c+120-sa)%12))
}
function sequenceScore(windows,weights){
 return .008*windows.reduce((sum,t)=>sum+weights[t],0)/(windows.length+20)
}
function blendCandidates(lead,mix,evidence,windows){
 const lookup=new Map(mix.map(r=>[r.name+'|'+r.sa,r.logit]))
 for(const r of lead){
  r.logit=(r.logit+lookup.get(r.name+'|'+r.sa))/2+evidence.score(r.name,r.sa)
  if(windows)r.logit+=sequenceScore(windows[r.sa],phraseModel[r.name])
 }
 return lead.sort((a,b)=>b.logit-a.logit)
}

// Explain only observed transitions that carry positive model evidence.
function phraseExamples(windows,weights){
 const seen=new Map()
 for(const id of windows)if(weights[id]>0)seen.set(id,(seen.get(id)||0)+1)
 return [...seen].sort(([a,n],[b,m])=>weights[b]*m-weights[a]*n).slice(0,3)
  .map(([id,count])=>({count,steps:[Math.floor(id/144),Math.floor(id/12)%12,id%12]}))
}
