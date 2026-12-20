// Mono 16 kHz. One centered Hann frame per 10 ms, including padded edges.
function separateMelody(x,progress=()=>{},render=true,observe=null){
 const N=1024,H=160,B=N/2,bin=16000/N,count=Math.ceil(x.length/H)
 const win=Float64Array.from({length:N},(_,i)=>.5-.5*Math.cos(2*Math.PI*i/N))
 const re=new Float64Array(N),im=re.slice(),cos=win.map((_,i)=>Math.cos(2*Math.PI*i/N)),sin=win.map((_,i)=>Math.sin(2*Math.PI*i/N))
 function fft(sign){
  for(let i=0,j=0;i<N;i++){
   if(i<j){
    const a=re[i],b=im[i];re[i]=re[j];im[i]=im[j];re[j]=a;im[j]=b
   }
   let bit=B
   while(j&bit){j^=bit;bit>>=1}
   j|=bit
  }
  for(let h=1;h<N;h*=2){
   const step=B/h
   for(let start=0;start<N;start+=2*h){
    for(let i=start,k=0;i<start+h;i++,k+=step){
     const j=i+h,a=cos[k],b=sign*sin[k]
     const u=a*re[j]-b*im[j],v=a*im[j]+b*re[j]
     re[j]=re[i]-u;im[j]=im[i]-v;re[i]+=u;im[i]+=v
    }
   }
  }
 }
 function forward(t){
  const start=t*H-B
  for(let i=0;i<N;i++)re[i]=(x[start+i]||0)*win[i]
  im.fill(0);fft(-1)
 }
 // Estimate persistent spectral energy from a subsample of the recording.
 const mean=new Float64Array(B),mag=mean.slice(),sal=mean.slice()
 const stride=Math.max(1,Math.floor(count/400)),samples=Math.ceil(count/stride)
 for(let t=0;t<count;t+=stride){
  forward(t)
  for(let k=1;k<B;k++)mean[k]+=Math.hypot(re[k],im[k])/samples
 }
 // Look for passages containing only the persistent background. Require
 // moving energy elsewhere so a sustained solo note remains trackable.
 const quiet=new Uint8Array(count)
 let active=0,checked=0
 for(let t=0;t<count;t+=8){
  forward(t)
  let total=0,excess=0
  for(let k=4;k<B;k++){
   const m=Math.sqrt(re[k]**2+im[k]**2)
   total+=m*m
   excess+=Math.max(0,m-1.15*mean[k])**2
  }
  if(total<.001)continue
  checked++
  if(excess>.06*total)active++
  if(excess<.012*total)quiet.fill(1,Math.max(0,t-4),t+4)
 }
 if(active<.08*checked)quiet.fill(0)
 const path=[]
 for(let t=0;t<count;t++){
  if(t%200===0)progress(Math.round(5+50*t/count))
  forward(t)
  let peak=0,total=0
  for(let k=1;k<B;k++){
   const a=mag[k]=Math.sqrt(re[k]**2+im[k]**2)
   sal[k]=Math.max(.09*a,a-1.15*mean[k])
   total+=sal[k]*sal[k]
   if(k>=5&&k<78)peak=Math.max(peak,sal[k])
  }
  const row=[]
  if(!quiet[t]&&peak>.015&&peak*peak>.018*total){
   for(let k=5;k<78;k++){
    const a=mag[k-1],b=mag[k],c=mag[k+1]
    if(sal[k]<peak*.16||b<=a||b<c)continue
    const left=Math.log(a+1e-9),mid=Math.log(b+1e-9),right=Math.log(c+1e-9)
    const f=k+.5*(left-right)/(left+right-2*mid)
    let score=sal[k],weighted=f*score,weight=score
    for(let h=2;h<=8&&f*h<B-3;h++){
     let j=Math.round(f*h)
     if(mag[j-1]>mag[j])j--
     else if(mag[j+1]>mag[j])j++
     if(mag[j]<mag[j-1]||mag[j]<mag[j+1])continue
     const frac=.5*(mag[j-1]-mag[j+1])/(mag[j-1]+mag[j+1]-2*mag[j]||1)
     if(Math.abs(j+frac-f*h)>1.35)continue
     const w=sal[j]/Math.sqrt(h)
     score+=w;weighted+=w*(j+frac)/h;weight+=w
    }
    row.push({hz:bin*weighted/weight,value:score/Math.sqrt(total)})
   }
  }
  row.sort((a,b)=>b.value-a.value);row.length=Math.min(row.length,7)
  if(observe||typeof melodyNet!=='undefined'){
   const high=row[0]?.value||1
   for(const candidate of row){
    const f=candidate.hz/bin
    const inputs=[candidate.value,candidate.value/high,Math.log2(f/16)]
    for(const h of [.5,1,1.5,2,3,4,5,6]){
     const k=Math.round(h*f)
     inputs.push(Math.min(2,mag[k]/peak),sal[k]/peak)
    }
    if(observe)observe(t,candidate.hz,inputs)
    else{
     const probability=leadProbability(inputs,melodyNet)
     // Preserve the octave detector’s candidate when a strong 3:2 partial is present.
     const missing=inputs[7]>.3*inputs[5]&&inputs[3]<.23*inputs[5]
     candidate.value=missing?candidate.value:.75*candidate.value+.35*probability
    }
   }
  }
  row.push({hz:0,value:.28})
  // Dynamic programming discourages octave errors while retaining portamento.
  const prev=path[t-1]
  for(const p of row){
   p.cost=p.value
   if(!prev)continue
   let best=-Infinity
   for(let i=0;i<prev.length;i++){
    const q=prev[i]
    const jump=p.hz&&q.hz?Math.min(1.5,3*Math.abs(Math.log2(p.hz/q.hz))):p.hz===q.hz?0:.48
    if(q.cost-jump>best){best=q.cost-jump;p.back=i}
   }
   p.cost+=best
  }
  path.push(row)
 }
 const hz=new Float32Array(count)
 let at=0
 if(count)path.at(-1).forEach((p,i,r)=>{if(p.cost>r[at].cost)at=i})
 for(let t=count-1;t>=0;t--){const p=path[t][at];hz[t]=p.hz;at=p.back}
 // Infer an omitted fundamental only with persistent 3:2 support.
 if(typeof octaveNet!=='undefined'){
  const [w,b,v,bias]=octaveNet,features=new Float64Array(8)
  let run=0
  for(let t=0;t<=count;t++){
   let repair=false
   if(hz[t]>=175&&hz[t]<900){
    forward(t)
    const f=hz[t]/bin
    for(let j=0;j<8;j++){
     const k=Math.round(f*(j+1)/2)
     features[j]=Math.hypot(re[k],im[k])
    }
    const ref=features[1]
    if(ref>0&&features[2]>.3*ref&&features[0]<.23*ref){
     let logit=bias[0]
     for(let j=0;j<8;j++){
      let h=b[j]
      for(let k=0;k<8;k++)h+=w[8*j+k]*features[k]/ref
      logit+=v[j]*Math.max(0,h)
     }
     repair=logit>3
    }
   }
   if(repair)run++
   else{
    if(run>=10)for(let j=t-run;j<t;j++)hz[j]*=.5
    run=0
   }
  }
 }
 if(!render)return {hz}
 // Soft harmonic masks preserve measured phase. Complement is the residual.
 const lead=new Float32Array(x.length),norm=lead.slice()
 for(let t=0;t<count;t++){
  if(t%200===0)progress(Math.round(55+40*t/count))
  const start=t*H-B
  for(let i=Math.max(0,-start);i<Math.min(N,x.length-start);i++)norm[start+i]+=win[i]**2
  if(!hz[t])continue
  forward(t)
  const f=hz[t]/bin
  re[0]=re[B]=im[0]=im[B]=0
  for(let k=1;k<B;k++){
   const h=Math.round(k/f),distance=Math.abs(k-h*f)
   let gain=0
   if(h>0&&h<=28&&distance<4){
    const a=Math.sqrt(re[k]**2+im[k]**2)
    const width=Math.min(f*.35,1.55+k*.003)
    gain=Math.exp(-((distance/width)**4))*Math.max(.15,1-.75*mean[k]/(a+1e-8))
   }
   re[k]*=gain;im[k]*=gain;re[N-k]=re[k];im[N-k]=-im[k]
  }
  fft(1)
  for(let i=Math.max(0,-start);i<Math.min(N,x.length-start);i++)lead[start+i]+=win[i]*re[i]/N
 }
 for(let i=0;i<x.length;i++)lead[i]/=norm[i]
 return {hz,lead}
}

// Keep full fractional MIDI for display. Stable swaras use the original model's
// 30 ms duration units. Retain spectral evidence from the mix for tonic selection.
function leadNotes(x,hz){
 const frames=Array.from(hz,f=>f?69+12*Math.log2(f/440):NaN)
 let a=0,b=0
 for(const p of frames)if(Number.isFinite(p)){a+=Math.cos(2*Math.PI*p);b+=Math.sin(2*Math.PI*p)}
 const offset=Math.atan2(b,a)/(2*Math.PI),out=[]
 let end=0
 for(let i=0,j;i<frames.length;i=j){
  const p=Math.round(frames[i]-offset)
  for(j=i+1;j<frames.length&&Math.round(frames[j]-offset)===p;j++);
  if(j-i<8)continue
  const prev=out.at(-1),gap=prev?(i-end)*.01:1
  const slide=!!prev&&gap<.24&&Math.abs(p-prev.p)>=2&&frames.slice(end,i).some(v=>v>Math.min(prev.p,p)+offset+.45&&v<Math.max(prev.p,p)+offset-.45)
  out.push({p,gap,slide,t:i*.01,len:(j-i)/3,hz:hz.subarray(i,j).reduce((s,v)=>s+v,0)/(j-i)})
  end=j
 }
 out.seconds=x.length/16000
 out.spectrum=spectrum(x,16000,offset)
 return out
}

// Small feed-forward network evaluated per competing harmonic candidate.
function leadProbability(input,net){
 for(const [weights,bias] of net){
  const output=bias.slice()
  for(let i=0;i<output.length;i++){
   let x=output[i]
   for(let j=0;j<input.length;j++)x+=weights[i][j]*input[j]
   output[i]=output.length===1?1/(1+Math.exp(-x)):Math.max(0,x)
  }
  input=output
 }
 return input[0]
}
