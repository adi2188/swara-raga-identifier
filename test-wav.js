const fs=require('node:fs'),assert=require('node:assert/strict')
const source=fs.readFileSync('dist/app.js','utf8')
const wav=eval('('+source.slice(source.indexOf('function wav('),source.indexOf('let active'))+')')
const sample=eval('('+fs.readFileSync('dist/engine.js','utf8').split('function sample(').map((s,i)=>i?'function sample('+s:'').join('')+')')
const examples=eval(source.slice(source.indexOf(";[['Yaman'")+1,source.indexOf('.forEach(([name,s]')))
;(async()=>{
for(const [name,seq] of examples){
 const x=sample(seq,261.63),bytes=Buffer.from(await wav(x).arrayBuffer())
 if(process.argv[2])fs.writeFileSync(process.argv[2]+'/'+name+'.wav',bytes)
 assert.equal(bytes.toString('ascii',36,40),'data')
 assert.equal(bytes.readUInt32LE(40),x.length*2)
 assert.equal(bytes.readUInt32LE(24),16000)
 assert.equal(bytes.length,x.length*2+44)
 console.log(name,'OK')
}
})()
