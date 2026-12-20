const assert=require('node:assert/strict')
const separate=Function(require('fs').readFileSync('dist/predominant.js','utf8')+'\n'+require('fs').readFileSync('dist/octave.js','utf8')+'\n'+require('fs').readFileSync('dist/melody.js','utf8')+';return separateMelody')()
const n=16000*6,x=new Float32Array(n),voice=x.slice()
const tone=t=>220*2**((5*Math.sin(t*2)+.6*Math.sin(2*Math.PI*5*t))/12)
let phi=0,seed=1
for(let i=0;i<n;i++){
 const t=i/16000
 phi+=2*Math.PI*tone(t)/16000
 voice[i]=.26*Math.sin(phi)+.12*Math.sin(phi*2)+.06*Math.sin(phi*3)
 seed=seed*16807%2147483647
 x[i]=voice[i]+.34*Math.sin(2*Math.PI*110*t)+.12*Math.sin(2*Math.PI*165*t)+.24*(seed/2147483647-.5)*Math.exp(-25*(t%.5))
}
const {hz,lead}=separate(x)
const errors=Array.from(hz,(f,i)=>Math.abs(1200*Math.log2(f/tone(i*.01)))).sort((a,b)=>a-b)
const mse=y=>y.reduce((s,v,i)=>s+(v-voice[i])**2,0)/n
const gain=10*Math.log10(mse(x)/mse(lead))
console.log('Pitch error cents median / p90',errors[300],errors[540],'separation SNR gain dB',gain)
assert.equal(hz.length,600);assert(errors[540]<50);assert(gain>5)
assert(separate(new Float32Array(16000)).hz.every(v=>v===0))
const pause=new Float32Array(64000)
for(let i=0;i<pause.length;i++){
 const t=i/16000,phase=2*Math.PI*(220*t+10*t*t)
 pause[i]=.3*Math.sin(2*Math.PI*130*t)+.14*Math.sin(4*Math.PI*130*t)+(t>1.5&&t<2.5?0:.25*Math.sin(phase)+.14*Math.sin(phase*2))
}
const separated=separate(pause)
assert(separated.hz.slice(165,235).every(v=>!v))
assert(separated.lead.slice(26400,37600).every(v=>!v))
const sustained=separate(Float32Array.from(pause,(_,i)=>.3*Math.sin(2*Math.PI*220*i/16000)))
assert(Math.abs(sustained.hz[200]-220)<2)
console.log('Drone-only gap and sustained tone passed')
const onlyPitch=separate(x,undefined,false)
assert.deepEqual(onlyPitch.hz,hz)
const silence=new Float32Array(48000)
for(let i=0;i<silence.length;i++)if(i<15000||i>32000)silence[i]=.3*Math.sin(2*Math.PI*311*i/16000)
const gap=separate(silence)
assert(gap.hz.slice(110,190).every(f=>f===0))
assert(gap.lead.every(Number.isFinite))
assert.equal(gap.lead.length,silence.length)
assert.equal(separate(new Float32Array(257)).hz.length,2)
console.log('Analysis parity, silence boundaries and partial frames passed')
