const assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs')
const source=file=>fs.readFileSync('dist/'+file+'.js','utf8')
const app=source('app')
const wav=eval('('+app.slice(app.indexOf('function wav('),app.indexOf('let active'))+')')
const elements=new Map()
function $(name){
 if(!elements.has(name))elements.set(name,{
  style:{},showModal(){this.open=true},close(){this.open=false},
  pause(){},load(){},focus(){},removeAttribute(k){delete this[k]}
 })
 return elements.get(name)
}
let node,receive,mode='allow',stopped=0,analyzed,hidden,processor,rate=44100
const blobs=new Map()
const stream={getTracks:()=>[{stop(){stopped++}}],getAudioTracks:()=>[{}]}
const devices={async getUserMedia(){
 if(mode==='deny')throw {name:'NotAllowedError'}
 if(mode==='wait')return new Promise(resolve=>receive=resolve)
 return stream
}}
class Context{
 sampleRate=rate
 audioWorklet={async addModule(file){assert.equal(file,'capture.js')}}
 async resume(){}
 async close(){}
 createMediaStreamSource(){return {connect(){}}}
}
class Worklet{
 constructor(){node=this;this.port={}}
 connect(){}
 disconnect(){}
}
const ctx=vm.createContext({
 $,wav,audio:$('audio'),busy:false,navigator:{mediaDevices:devices},AudioWorkletNode:Worklet,
 window:{AudioContext:Context,AudioWorkletNode:Worklet,addEventListener(){}},
 document:{addEventListener(k,cb){hidden=cb}},
 setTimeout(cb,ms){assert.equal(ms,120000);return 1},clearTimeout(){},
 URL:{createObjectURL(b){blobs.set('take',b);return 'take'},revokeObjectURL(k){blobs.delete(k)}},
 analyze(b,label){analyzed=b;assert.equal(label,'Microphone recording')},
 AudioWorkletProcessor:class{},sampleRate:rate,
 registerProcessor(name,ctor){assert.equal(name,'swara-capture');processor=ctor}
})
vm.runInContext(source('capture'),ctx)
vm.runInContext(source('recorder'),ctx)
async function click(id){$(id).onclick();await new Promise(resolve=>setImmediate(resolve))}
;(async()=>{
 mode='deny';await click('record')
 assert.match($('micMessage').textContent,/blocked/)
 mode='wait';await click('again');await click('cancelMic');receive(stream)
 await new Promise(resolve=>setImmediate(resolve))
 assert.equal(stopped,1)
 mode='allow';await click('record')
 const capture=new processor()
 capture.port={postMessage(data){node.port.onmessage({data:structuredClone(data,{transfer:[data.buffer]})})}}
 const block=new Float32Array(128).fill(.3)
 let running=true
 for(let i=0;i<Math.ceil(120*rate/128);i++)running=capture.process([[block]])
 assert.equal(running,false)
 assert.equal(stopped,2)
 assert.equal($('micTime').textContent,'2:00')
 assert.equal(blobs.get('take').size,44+2*rate*120)
 assert.equal($('useMic').hidden,false)
 await click('again');assert.equal(blobs.size,0)
 node.port.onmessage({data:new Float32Array(rate*2).fill(.25)})
 await click('stopMic');assert.equal(stopped,3)
 await click('useMic')
 assert.equal(blobs.size,0)
 const data=new DataView(await analyzed.arrayBuffer())
 assert.equal(data.getUint32(24,true),rate)
 assert.equal(data.getUint32(28,true),rate*2)
 assert.equal(data.getUint32(40,true),rate*4)
 assert.equal(data.getInt16(44,true),8191)
 await click('record');ctx.document.hidden=true;hidden()
 assert.equal(stopped,4);assert.match($('micMessage').textContent,/too short/)
 await click('cancelMic')
 delete devices.getUserMedia
 await click('record')
 assert.match($('micMessage').textContent,/supported browser/)
 console.log('Microphone permission, late stream, exact two-minute cutoff, retry, WAV, analysis, background and unsupported paths passed')
})()
