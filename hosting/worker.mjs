// assets and labels are generated at build time. There is no public read API.
export default {
 async fetch(request,env){
  const url=new URL(request.url)
  if(url.pathname!=='/api/feedback'){
   const key=url.pathname==='/'?'/index.html':url.pathname
   if(!Object.hasOwn(assets,key))return new Response('Not found',{status:404})
   const headers={'content-type':key.endsWith('.html')?'text/html; charset=utf-8':'text/javascript; charset=utf-8','cache-control':'no-cache'}
   return new Response(request.method==='HEAD'?null:assets[key],{headers})
  }
  const reply=status=>new Response(null,{status,headers:{'cache-control':'no-store'}})
  if(request.method!=='POST')return reply(405)
  if(request.headers.get('origin')!==url.origin)return reply(403)
  if(request.headers.get('content-type')!=='application/json')return reply(415)
  if(!request.body||Number(request.headers.get('content-length'))>1024)return reply(413)
  let data
  try{
   let body=''
   const reader=request.body.getReader()
   while(true){
    const {value,done}=await reader.read()
    if(done)break
    if(body.length+value.length>1024){reader.cancel();return reply(413)}
    body+=new TextDecoder().decode(value)
   }
   data=JSON.parse(body)
  }catch{return reply(400)}
  if(!data||Object.keys(data).sort().join()!=='actual,confidence,id,mode,predicted,tonic')return reply(400)
  const {id,predicted,actual,mode,tonic,confidence}=data
  if(typeof id!=='string'||!/^[a-f0-9]{32}$/.test(id)||!labels.includes(predicted)||
    !(labels.includes(actual)||actual==='Outside library')||
    !['both','melody','mix'].includes(mode)||!['auto','manual'].includes(tonic)||
    !(confidence===null||Number.isInteger(confidence)&&confidence>=0&&confidence<=100))return reply(400)
  try{
   const result=await env.DB.prepare('INSERT INTO feedback (id,predicted,actual,mode,tonic,confidence,model) VALUES (?,?,?,?,?,?,?) ON CONFLICT(id) DO NOTHING')
    .bind(id,predicted,actual,mode,tonic,confidence,'v11').run()
   return reply(result.success?204:503)
  }catch{return reply(503)}
 }
}
