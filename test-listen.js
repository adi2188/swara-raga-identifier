// Node integration fixture: run the browser worker scripts in their own scope
// and transfer results using structuredClone, including array metadata.
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict')
const script=name=>fs.readFileSync('dist/'+name,'utf8')
const urls=new Map(),states=new Map()
const context2d=Object.fromEntries(['scale','fillText','fillRect','beginPath','moveTo','lineTo','stroke'].map(k=>[k,()=>{}]))
function element(){
 return {
  options:[{},{},{}],children:[],paused:true,currentTime:0,playbackRate:1,value:'',insertAdjacentHTML(_,html){this.innerHTML+=html},innerHTML:'',
  add(){},append(v){this.children.push(v)},setAttribute(){},querySelector(){return {}},
  getContext(){return context2d},replaceChildren(){states.delete('pair')},
  pause(){this.paused=true},play(){this.paused=false;return Promise.resolve()},
  removeAttribute(){},load(){},classList:{}
 }
}
const audio=element()
const document={
 createElement:element,querySelector:()=>audio,
 getElementById(id){if(!states.has(id))states.set(id,element());return states.get(id)}
}
let processed=0
class Worker{
 constructor(name){
  this.scope=vm.createContext({
   setTimeout,
   importScripts:(...names)=>names.forEach(n=>vm.runInContext(script(n),this.scope)),
   postMessage:(data,transfer=[])=>{
    if(data.hz)processed++
    this.onmessage({data:structuredClone(data,{transfer})})
   }
  })
  vm.runInContext(script(name),this.scope)
 }
 postMessage(x){this.scope.onmessage({data:x})}
 terminate(){}
}
let input,serial=0
class OfflineAudioContext{
 async decodeAudioData(){
  return {numberOfChannels:2,getChannelData:c=>c?input:new Float32Array(input.length)}
 }
}
const ctx=vm.createContext({
 document,Option:function(){},window:{addEventListener(){}},Worker,OfflineAudioContext,Blob,
 setTimeout,console,URL:{createObjectURL(b){const id='blob:'+serial++;urls.set(id,b);return id},revokeObjectURL(id){urls.delete(id)}}
})
for(const file of ['features','model','engine','contour','lead-model','phrases','trajectory','octave','predominant','melody','confidence','feedback','app','listen'])vm.runInContext(script(file+'.js'),ctx)
const get=k=>states.get(k)
;(async()=>{
 input=ctx.sample([-1,2,4,6,7,9,11,12,11,9,7,6,4,2,0],261.63)
 await ctx.analyze(new Blob(['test']),'Test')
 assert.equal(processed,1)
 assert.equal(get('results').hidden,false,get('status').textContent)
 assert.match(get('report').innerHTML,/Raga Yaman/)
 const csv=await urls.get(get('savePitch').href).text()
 assert.equal(csv.trim().split('\n').length,1+Math.ceil(input.length/160))
 const stems=await Promise.all(['saveLead','saveBacking'].map(async k=>new Int16Array(await urls.get(get(k).href).arrayBuffer(),44)))
 assert.equal(stems[0].length,input.length)
 for(let i=0;i<input.length;i++)assert(Math.abs((stems[0][i]+stems[1][i])/32767-input[i]/2)<.0001)
 audio.currentTime=1.2
 for(const [i,k] of [[1,'saveLead'],[2,'saveBacking']]){
  get('listen').value=String(i);get('listen').onchange()
  assert.equal(audio.src,get(k).href);assert.equal(audio.currentTime,1.2)
 }
 for(const mode of ['mix','melody']){
  get('analysis').value=mode;get('analysis').onchange()
  assert.match(get('report').innerHTML,/Raga Yaman/)
 }
 get('reset').onclick()
 assert.equal(urls.size,0)
 input=ctx.accompaniedExample()
 await ctx.analyze(new Blob(['test']),'Accompanied demo')
 assert.equal(get('results').hidden,false,get('status').textContent)
 for(const mode of ['melody','both','mix']){
  get('analysis').value=mode;get('analysis').onchange()
  console.log(mode,get('report').innerHTML.match(/<h2>(.*?)<\/h2>/)[1])
  if(mode==='both'){
   assert.match(get('report').innerHTML,/Sa and melodic movement/)
   const manual=ctx.currentRanking(2)
   assert.equal(manual.length,70)
   assert(manual.every(r=>r.sa===2&&Number.isFinite(r.logit)))
  }
  if(mode==='melody')assert.match(get('report').innerHTML,/Raga Tilak Kamod/)
 }
 get('reset').onclick()
 input=new Float32Array(16000)
 await ctx.analyze(new Blob(['test']),'Silent')
 assert.match(get('report').textContent,/Too few/)
 console.log('Worker, stereo downmix, stem playback, CSV, WAV reconstruction, analysis switch, cleanup and silence passed')
})()
