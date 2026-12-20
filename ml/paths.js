const fs=require('node:fs')
const trace=Function(fs.readFileSync('dist/trajectory.js','utf8')+';return trajectory')()
for(const file of process.argv.slice(2)){
 const bytes=fs.readFileSync(file+'.hz')
 const hz=new Float32Array(bytes.buffer,bytes.byteOffset,bytes.length/4)
 const s=JSON.parse(fs.readFileSync(file+'.spec'))
 fs.writeFileSync(file+'.path',JSON.stringify(trace(hz,s)))
}
