// Only reuse observations from the same audio and pitch extractor versions.
const fs=require('node:fs')
const score=Function(['engine','features'].map(n=>fs.readFileSync('dist/'+n+'.js','utf8')).join('\n')+`
return ({notes,spectrum})=>{
 if(notes.length<6||new Set(notes.map(n=>n.p%12)).size<4)return []
 notes.spectrum=spectrum
 return rank(notes).map(r=>[r.name,r.sa,features(notes,r)])
}`)()
for(const file of process.argv.slice(2)){
 const read=s=>JSON.parse(fs.readFileSync(file+s,'utf8'))
 fs.writeFileSync(file+'.fit',JSON.stringify(score({notes:read('.notes'),spectrum:read('.spec')})))
 fs.writeFileSync(file+'.lead',JSON.stringify(score(read('.tracked'))))
}
