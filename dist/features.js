// Hann-windowed spectral peaks. At 16 kHz the 4096-point FFT spans 256 ms.
function spectrum(x,rate,offset){
 const n=4096,win=new Float64Array(n),real=win.slice(),imag=win.slice(),power=win.slice()
 const hist=()=>Array(12).fill(0),energy=hist(),sustain=hist(),bass=hist()
 for(let i=0;i<n;i++)win[i]=.5-.5*Math.cos(2*Math.PI*i/n)

 for(let start=0;start+n<=x.length;start+=2048){
  imag.fill(0)
  for(let i=0,j=0;i<n;i++){
   real[j]=x[start+i]*win[i]
   let bit=n>>1
   while(j&bit){j^=bit;bit>>=1}
   j|=bit
  }
  for(let h=1;h<n;h*=2){
   const c=Math.cos(Math.PI/h),s=-Math.sin(Math.PI/h)
   for(let i=0;i<n;i+=2*h){
    let a=1,b=0
    for(let j=i;j<i+h;j++){
     let k=j+h,u=a*real[k]-b*imag[k],v=a*imag[k]+b*real[k]
     real[k]=real[j]-u;imag[k]=imag[j]-v;real[j]+=u;imag[j]+=v
     let next=a*c-b*s;b=a*s+b*c;a=next
    }
   }
  }
  const frame=hist(),low=hist()
  let peak=0
  for(let i=16;i<=390;i++){power[i]=Math.hypot(real[i],imag[i]);peak=Math.max(peak,power[i])}
  if(peak<.001)continue
  for(let i=17;i<390;i++){
   const a=power[i-1],b=power[i],c=power[i+1]
   if(b<=a||b<=c||b<.07*peak)continue
   const f=(i+.5*(a-c)/(a+c-2*b))*rate/n
   const p=(69+12*Math.log2(f/440)-offset+120)%12,j=Math.round(p)%12
   const w=(1-Math.abs(p-Math.round(p)))*b/peak
   frame[j]+=w
   if(f<275)low[j]+=w
  }

  frame.forEach((v,i)=>{energy[i]+=v;sustain[i]+=Math.min(1,v*3);bass[i]+=low[i]})
 }
 const norm=h=>h.map(v=>v/(h.reduce((a,b)=>a+b,0)||1))
 return [energy,sustain,bass].map(norm)
}
// Features shared by offline fitting and in-browser inference.
function features(notes,r){
 const {sa,seq,up,down,phrases,rests}=r,scale=new Set(up+down)
 const pc=k=> (keys.indexOf(k)+sa)%12
 const result=[r.score,r.fit-scale.size/12,r.steps,r.coverage]
 for(const h of notes.spectrum){
  const inside=[...scale].map(k=>h[pc(k)])
  const mass=inside.reduce((a,b)=>a+b,0)
  result.push(h[sa],h[pc('P')],h[pc('m')],mass-scale.size/12,
    Math.min(...inside),Math.max(...h.map((v,i)=>scale.has(keys[(i-sa+12)%12])?0:v)))
 }
 const [primary,chalan]=movements[r.name]||['','']
 const pakad=primary+' '+(tableCues[r.name]||'')
 let signature=0,motion=0,extended=0
 let long=0,rest=0,glides=0,turns=0,landing=0,paths=0,links=0,valid=0
 for(let i=0;i<notes.length;i++){
  const n=notes[i],k=seq[i]
  if(n.len>=6){long++;if(rests.includes(k))rest++}
  if(i===0||n.gap>.24||Math.abs(n.p-notes[i-1].p)>9)continue
  valid++
  const pair=seq.slice(i-1,i+1)
  if(phrases.includes(pair))links++
  if(n.slide){glides++;if(phrases.includes(pair))landing++}
  if(i>=2&&notes[i-1].gap<=.24){
   if(seq[i-2]===k&&seq[i-1]!==k&&scale.has(k))turns++
   const triplet=seq.slice(i-2,i+1)
   if(phrases.includes(triplet))paths++
   if(Math.abs(notes[i-1].p-notes[i-2].p)<=9){
    if(pakad.includes(triplet))signature++
    if(chalan.includes(triplet))motion++
    if(i>=3&&notes[i-2].gap<=.24&&Math.abs(notes[i-2].p-notes[i-3].p)<=9){
     const four=seq.slice(i-3,i+1)
     if(pakad.includes(four)||chalan.includes(four))extended++
    }
   }
  }
 }
 result.push(rest/(long+3)-rests.length/12,links/(valid+5),paths/(valid+5),
  landing/(glides+5),turns/(valid+5),Math.min(3,r.hits.length))
 // Measure contrast without letting a single loud drone dominate the fit.
 for(const h of notes.spectrum){
  const log=h.map(v=>Math.log(.003+v))
  const mean=log.reduce((a,b)=>a+b)/12
  const contrast=set=>[...set].reduce((a,k)=>a+log[pc(k)]-mean,0)/set.size
  const core=new Set([...scale].filter(k=>up.includes(k)&&down.includes(k)))
  result.push(contrast(scale),contrast(core),contrast(new Set(rests)),
   log[sa]-mean,Math.min(h[sa],h[pc(scale.has('P')?'P':'m')]))
 }
 result.push(signature/(valid+5),motion/(valid+5),extended/(valid+5))
 return result
}

// Same channel order, normalization and rotation as ml/train.py chroma().
function alignedChroma(spectrum){
 const channels=spectrum.map(h=>{
  const log=h.map(v=>Math.log(.003+v))
  const mean=log.reduce((a,b)=>a+b)/12
  return log.map(v=>v-mean)
 })
 const norm=Math.max(1e-10,Math.hypot(...channels.flat()))
 return Array.from({length:12},(_,sa)=>channels.flatMap(h=>
  h.slice(sa).concat(h.slice(0,sa)).map(v=>v/norm)))
}
function recognize(notes,tonic=-1,trained=model){
 const candidates=rank(notes,tonic)
 // Below the minimum training duration spectral persistence is unreliable.
 if(notes.seconds<10){for(const r of candidates)r.logit=25*r.score;return candidates}
 const chroma=alignedChroma(notes.spectrum)
 for(const r of candidates){
  const vector=features(notes,r)
  r.logit=vector.reduce((sum,x,i)=>sum+x*trained.weights[i],0)
  r.logit+=trained.centers[r.name].reduce((sum,x,i)=>sum+x*chroma[r.sa][i],0)
 }
 return candidates.sort((a,b)=>b.logit-a.logit)
}
