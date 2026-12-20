// Generate labeled harmonic candidates using the browser's own front end.
const fs=require('node:fs')
const analyze=Function(fs.readFileSync('dist/melody.js','utf8')+';return separateMelody')()
const test=process.argv[2]==='--evaluate'
const tracker=neural=>Function([...(neural?['predominant']:[]),'octave','melody']
 .map(n=>fs.readFileSync('dist/'+n+'.js','utf8')).join('\n')+';return separateMelody')()
const models=test?[tracker(false),tracker(true)]:[]
const stats=models.map(()=>({correct:0,voiced:0,falseVoices:0,pauses:0}))
let seed=test?314159:1977
const rand=()=>((seed=seed*16807%2147483647)/2147483647)
const rows=[]
for(let sample=0;sample<(test?60:240);sample++){
 const base=105+rand()*175,delay=.08+rand()*.34
 const notes=Array.from({length:22},()=>Math.round(rand()*15)-3)
 const speed=.18+rand()*.24,depth=rand()*.6,rate=3+rand()*4
 function melody(t){
  const pos=Math.max(0,t)/speed,j=Math.floor(pos)
  const p=notes[j]+(notes[j+1]-notes[j])*Math.max(0,(pos-j-.65)/.35)
  return base*2**((p+depth*Math.sin(2*Math.PI*rate*t))/12)
 }
 const partials=Array.from({length:7},(_,i)=>i===0?1:rand()**1.3/Math.sqrt(i+1))
 const competing=rand()*.95,drone=rand()*.95,noise=rand()*.36
 let phase=0,other=0
 const x=Float32Array.from({length:48000},(_,i)=>{
  const t=i/16000
  phase+=Math.PI*melody(t)/8000
  other+=Math.PI*melody(t-delay)/8000
  let v=0
  if(t<2.65)for(let j=0;j<partials.length;j++)v+=partials[j]*Math.sin((j+1)*phase)
  v+=competing*(Math.sin(other)+.46*Math.sin(2*other))
  v+=drone*(Math.sin(Math.PI*base*t)+.65*Math.sin(1.5*Math.PI*base*t))
  return .2*(v+noise*(rand()-.5)*(1+5*Math.exp(-28*(t%.5))))
 })
 if(test){
  models.forEach((model,k)=>{
   const {hz}=model(x,undefined,false),s=stats[k]
   for(let i=0;i<hz.length;i++){
    if(i<265){
     s.voiced++
     if(Math.abs(1200*Math.log2(hz[i]/melody(i/100)))<50)s.correct++
    }else{
     s.pauses++
     if(hz[i]>0)s.falseVoices++
    }
   }
  })
  continue
 }
 analyze(x,undefined,false,(i,hz,features)=>{
  if(i%2===0)rows.push([...features,+(i<265&&Math.abs(1200*Math.log2(hz/melody(i/100)))<50)])
 })
}
if(test)console.log('Baseline and neural',stats)
else fs.writeFileSync(process.argv[2],Buffer.from(Float32Array.from(rows.flat()).buffer))
