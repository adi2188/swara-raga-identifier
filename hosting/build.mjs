import fs from 'node:fs'
import path from 'node:path'
const dir=process.argv[2]
if(!dir)throw Error('Pass an output directory outside dist')
const assets={}
for(const file of fs.readdirSync('dist')){
 if(file==='index.html'||file.endsWith('.js'))assets['/'+file]=fs.readFileSync('dist/'+file,'utf8')
}
const labels=Function(assets['/engine.js']+';return library.map(x=>x[0])')()
const bundle='const assets='+JSON.stringify(assets)+';\nconst labels='+JSON.stringify(labels)+';\n'+fs.readFileSync('hosting/worker.mjs','utf8')
fs.mkdirSync(path.join(dir,'server'),{recursive:true})
fs.writeFileSync(path.join(dir,'server/index.js'),bundle)
fs.cpSync('hosting/drizzle',path.join(dir,'drizzle'),{recursive:true})
