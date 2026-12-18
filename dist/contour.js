// Pair-specific gestures in Swara notation. Keep octave direction for each edge.
const comparisons=[
 {names:['Des','Tilak Kamod'],tones:'SRGmPDnN',edges:['mR','GR','RP','nD','DP','SP','Dm','GS','SN','NS'],
  cues:['Des often rests on Re and descends through Ma toward Re.','Tilak Kamod often returns through Ga and Sa to lower Ni.']},
 {names:['Bhupali','Deshkar'],tones:'SRGPD',edges:['DS','SR','RG','GR','GP','GD','PD','DP','DG','PG'],
  cues:['Bhupali often rests on Ga and Re.','Deshkar often emphasizes Dha and settles on Pa from above.']}
]
function contour(notes,sa,pair){
 const seq=notes.map(n=>keys[(n.p-sa+120)%12])
 const events=[],curves=[]
 let prev=null
 for(let i=1;i<notes.length;i++){
  const n=notes[i],p=notes[i-1],step=n.p-p.p
  if(n.gap>.35||Math.abs(step)>9||!step){prev=null;continue}
  const edge={from:seq[i-1],to:seq[i],step,hold:Math.min(20,n.len),slide:n.slide}
  events.push(edge)
  if(prev)curves.push({center:edge.from,turn:Math.sign(prev.step)!==Math.sign(step),span:step+prev.step})
  prev=edge
 }
 const vec=[]
 // Square-root pooling dampens the influence of repeated fast passages.
 function pool(set,weight){
  vec.push(Math.sqrt(set.reduce((v,e,i)=>v+weight(e,i),0)/(set.length+4)))
 }
 for(const k of pair.tones){
  pool(notes,(n,i)=>seq[i]===k?Math.min(n.len,20):0)
  for(const dir of [-1,1]){
   pool(events,e=>e.to===k&&dir*e.step>0?e.hold:0)
   pool(events,e=>e.from===k&&dir*e.step>0?1:0)
  }
  pool(curves,e=>e.center===k&&e.turn?1:0)
  pool(events,e=>e.to===k&&e.slide?1:0)
 }
 for(const code of pair.edges){
  for(const dir of [-1,1])pool(events,e=>e.from+e.to===code&&dir*e.step>0?1:0)
 }
 for(let step=-7;step<=7;step++)if(step)pool(events,e=>e.step===step?1:0)
 return vec
}
function comparePair(notes,ranked,index){
 const pair=comparisons[index],m=model.pairs[index]
 const choices=pair.names.map(name=>ranked.find(r=>r.name===name))
 const base=choices[1].logit-choices[0].logit
 const sa=choices[Number(base>0)].sa
 const vector=contour(notes,sa,pair)
 const delta=vector.reduce((v,x,i)=>v+x*m.weights[i],m.bias)
 const decision=base+m.strength*delta
 return {choices,sa,delta,decision,winner:choices[Number(decision>0)]}
}
