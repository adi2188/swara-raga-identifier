const fs=require('fs')
eval(['engine','contour'].map(n=>fs.readFileSync('dist/'+n+'.js','utf8')).join('\n')+`
for(const file of process.argv.slice(2)){
 const notes=JSON.parse(fs.readFileSync(file))
 const data=comparisons.map(pair=>Array.from({length:12},(_,sa)=>contour(notes,sa,pair)))
 fs.writeFileSync(file+'.curves',JSON.stringify(data))
}
`)
