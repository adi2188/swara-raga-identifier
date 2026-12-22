const fs=require('node:fs'),assert=require('node:assert/strict')
const {DatabaseSync}=require('node:sqlite')
const db=new DatabaseSync(':memory:')
db.exec(fs.readFileSync('hosting/drizzle/'+fs.readdirSync('hosting/drizzle').find(f=>f.endsWith('.sql')),'utf8'))
const env={DB:{prepare:sql=>({bind:(...args)=>({run(){db.prepare(sql).run(...args);return {success:true}}})})}}
const assets={'/index.html':'Swara'}
const engine=fs.readFileSync('dist/engine.js','utf8')
const library=Function(engine+';return library')()
const worker=Function('assets','labels',fs.readFileSync('hosting/worker.mjs','utf8').replace('export default','return'))(assets,library.map(r=>r[0]))
const root='https://swara.example'
const post=(data,origin=root)=>worker.fetch(new Request(root+'/api/feedback',{method:'POST',headers:{origin,'content-type':'application/json'},body:JSON.stringify(data)}),env)
const dom={feedback:{},known:{value:'Des'},sendVote:{},voteStatus:{}}
const {predictionConfidence,wireFeedback,feedbackView}=Function('$','library','fetch',
 ['confidence','feedback'].map(k=>fs.readFileSync('dist/'+k+'.js','utf8')).join('\n')+
 ';return {predictionConfidence,wireFeedback,feedbackView}')(k=>dom[k],library,async(path,options)=>{
 assert.equal(path,'/api/feedback')
 return post(JSON.parse(options.body))
})
;(async()=>{
 const ranked=[{name:'Yaman',logit:20},{name:'Yaman',logit:19.99},{name:'Des',logit:18}]
 const conf=predictionConfidence(ranked,'both',40,-1)
 assert.equal(conf.percent,68)
 assert.equal(predictionConfidence(ranked,'both',9,-1),null)
 assert.equal(predictionConfidence(ranked,'both',50,2),null)
 assert(feedbackView('Yaman').includes('Yes, Yaman is correct'))
 const take={}
 wireFeedback(take,'Yaman','both',-1,conf)
 await dom.feedback.onsubmit({preventDefault(){}})
 assert(take.sent)
 const row=db.prepare('SELECT * FROM feedback').get()
 assert.equal(row.actual,'Des')
 const data={id:row.id,predicted:'Yaman',actual:'Des',mode:'both',tonic:'auto',confidence:68}
 assert.equal((await post(data)).status,204)
 assert.equal(db.prepare('select count(*) n from feedback').get().n,1)
 assert.equal((await post({...data,filename:'x'})).status,400)
 assert.equal((await post({...data,audio:'xx'})).status,400)
 assert.equal((await post({...data,actual:'bad'})).status,400)
 assert.equal((await post(data,'https://another.example')).status,403)
 assert.equal((await worker.fetch(new Request(root+'/api/feedback'),env)).status,405)
 assert.equal((await post({...data,id:'a'.repeat(32),actual:'Yaman'})).status,204)
 console.log('Calibration, correction, confirmation, validation, privacy and replay tests passed')
})()
