// Copy mono PCM off the audio thread in small batches. Leave output silent.
class SwaraCapture extends AudioWorkletProcessor{
 constructor(){
  super()
  this.remaining=Math.round(sampleRate*120)
  this.block=new Float32Array(2048)
  this.used=0
 }
 process(inputs){
  const channel=inputs[0][0]
  if(!channel)return true
  for(const value of channel){
   this.block[this.used++]=value
   if(--this.remaining===0||this.used===this.block.length){
    const data=this.block.subarray(0,this.used)
    this.port.postMessage(data,[data.buffer])
    if(!this.remaining)return false
    this.block=new Float32Array(2048)
    this.used=0
   }
  }
  return true
 }
}
registerProcessor('swara-capture',SwaraCapture)
