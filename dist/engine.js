const keys='SrRgGmMPdDnN', names='Sa re Re ga Ga Ma Ma♯ Pa dha Dha ni Ni'.split(' '), western='C C♯ D D♯ E F F♯ G G♯ A A♯ B'.split(' ')
const library=[
["Jaunpuri", "SRmPdnS", "SndPmgRS", "mPd Pdn ndP Pmg", "dg", "asavari"],
["Rageshri", "SGmDnS", "SnDmGRS", "DnS SGm GmD DnD mGR", "Gm", "bageshree"],
["Ramkali", "SrGmPdNS", "SNdPMndPmGrS", "GmP dPM Mnd dPm mGr", "PS", "bhairav"],
["Gunkali", "SrmPdS", "SdPmrS", "rmP PdS dPm mrS", "rd", "bhairav"],
["Dhani", "SgmPnS", "SnPmgS", "nSg gmP PnP mgS", "gP", "bhimpalasi"],
["Patdeep", "NSgmPNS", "SNDPmgRS", "NSg gmP PNS NDP PgR", "PS", "bhimpalasi"],
["Hemant", "SGmDNS", "SNDmGRS", "SGm mDN NDm GmG mGR", "Gm", "bhinnashadaj"],
["Bhinnashadja", "SGmDNS", "SNDmGS", "SGm GmD DNS NDm mGS", "Gm", "bhinnashadaj"],
["Shuddha Kalyan", "SRGPDS", "SNDPMGRS", "GRS PGR NDP PMG RGP", "GP", "bhoopali"],
["Jait Kalyan", "SGPDS", "SDPGRS", "SGP PDG DGP PSP DPG", "PS", "bhoopali"],
["Alhaiya Bilawal", "SRGPDNS", "SNDnDPmGRS", "GPD DnD nDP GmR RGP", "DG", "bilawal"],
["Charukeshi", "SRGmPdnS", "SndPmGRS", "RGm mPd Pdn ndP mGR", "GP", "charukeshi"],
["Jaijaivanti", "SRGmPNS", "SnDPmGRgRS", "RGm RgR RnD RPm mGR", "RP", "des"],
["Jog", "SGmPnS", "SnPmgS", "GmP PnP nPm mgS gSG", "mS", "jog"],
["Jogkauns", "SGmPdNS", "SNdPmGmgS", "SGm GmP mPd NdP mgS", "mS", "jog"],
["Pilu", "NSgmPnS", "SNdPmGgRS", "NSg gRS Snd Pmg gRN", "gN", "kafi"],
["Barwa", "SRmPDNS", "SnDPmgRS", "RnD mPD PDg mgR gRm", "RP", "kafi"],
["Shyam Kalyan", "SRMPDNS", "SNDPMPGmRS", "RMP DMP PGm GmR RNS", "RP", "kamod"],
["Kamod", "SmRPMPDS", "SNDPGmRS", "mRP MPD PDP GmP GmR", "RP", "kamod"],
["Darbari Kanada", "SRgmPdnS", "SdnPmgmRS", "Rgm gmP dnP Pmg gmR", "RP", "kanada"],
["Adana", "SRmPnS", "SdnPmgmRS", "mPn nSn Sdn dnP gmR", "SP", "kanada"],
["Jhinjhoti", "SRmPDnS", "SnDPmGRGS", "DSR RmG mGR RGS RnD", "GD", "khamaj"],
["Tilang", "SGmPNS", "SnPmGS", "SGm mPN SnP PmG mGS", "GN", "khamaj"],
["Lalit", "NrGmMmdNS", "SNdMmGrS", "NrG GmM mMm MdN MGr", "mG", "lalitagouri"],
["Miyan Malhar", "SRmRPnDNS", "SnDPmgmRS", "RmR mRP nDN DnP gmR", "mS", "malhars"],
["Gaud Malhar", "SRGmPmPDNS", "SnDPmGRS", "RGm GmG GRG mPm nDP", "mS", "malhars"],
["Chandrakauns", "SgmdNS", "SNdmgS", "Sgm mdN Ndm dmg mgS", "mS", "malkauns"],
["Puriya", "NrGMDNS", "SNDMGrS", "NrG GMG MDN NMG MGr", "GN", "marwa"],
["Sohani", "SGMDNS", "SrSNDMGrS", "GMD MDN DNS SrS NDM", "DG", "marwa"],
["Bibhas", "SrGPDS", "SDPGrS", "GPD DPG PGr PGP SDS", "DrP", "marwa"],
["Multani", "NSgMPNS", "SNdPMgrS", "NSg gMP PMg MgS grS", "PS", "multani"],
["Madhuvanti", "NSgMPNS", "SNDPMgRS", "NSg gMP PMg MgR gRS", "PS", "multani"],
["Nand", "SGmPDNS", "SNDMPGmDPRS", "GmD mDP DPR SGm GmP", "GS", "nand"],
["Gorakh Kalyan", "SRmDnS", "SnDmRS", "SRm RmR mDn DmR nDS", "mS", "narayani"],
["Narayani", "SRmPDS", "SnDPmRS", "RmR mPn nDP DmP mRS", "RP", "narayani"],
["Chhayanat", "SRGmPDNS", "SNDnDPMPRGmRS", "RGm mPR PRG GmR DnP", "PR", "nats"],
["Poorvi", "SrGMPdNS", "SNdPMGmGrS", "rGM MPd NdP GmG MGr", "GN", "poorvi"],
["Puriya Dhanashri", "NrGMPdNS", "SNdPMGrS", "NrG GMP PdP MGr GrS", "PG", "poorvi"],
["Basant", "SGMdNS", "SNdPMGmGrS", "GMd MdN NdP PMG mGr", "SP", "poorvi"],
["Madhmad Sarang", "SRmPnS", "SnPmRS", "nSR RmP PnP mRm mRS", "RP", "sarang"],
["Shuddha Sarang", "SRMPNS", "SNDPMmRS", "NSR RMP PNS PMm mRS", "RP", "sarang"],
["Brindavani Sarang", "SRmPNS", "SnPmRS", "NSR RmP PNS SnP mRS", "RP", "sarang"],
["Bhupal Todi", "SrgPdS", "SdPgrS", "Srg rgP PdS dPg grS", "gd", "todi"],
["Bilaskhani Todi", "SrgPdS", "SndmgrS", "rgP PdS ndm dmg rgr", "gd", "todi"],
["Hameer", "SGmDNS", "SNDPMPGmRS", "GmN mND NDN DMP GmR", "DG", "hameer"],
["Shree", "SrMPNS", "SNdPMGrS", "SrM rMP rPG MGr GrS", "rP", "shree"],
["Shankara", "SGPNDS", "SNPGRS", "PGP NDS SNP GPR PRG", "PG", "shankara"],
["Marubihag", "NSGMPNS", "SNDPMGmGS", "NSG GMP PMG GmG mGS", "GN", "marubihag"],
["Gaud Sarang", "SGRmGMPDNS", "SNDPMGmGRS", "GRm RmG GmG mGP PmG", "GD", "gaudsarang"],
['Deshkar','SGPDS','SDPDGPGRS','PGPD PDGP DGP DRS','PDS','bhoopali'],
['Tilak Kamod','SRGSRmPNS','SPDmGSRGSN','SRGS RGSN RPmG SPDm DmG','NGS','des'],
['Des','SRmPNS','SnDPmGRS','RmPN nDP PmGR DmGR RnD','RP','des'],
['Bihag','NSGmPNS','SNDPmGRS','NSG GmG GmP PmG','GN','bihag'],
['Kedar','SmPDNS','SNDPMmRS','SmP DmS SRSm PMm','mS','kedar'],
['Yaman','NRGMDNS','SNDPMGRS','NRG RGM MDN MGR','SRGPN','kalyan'],
['Bhupali','SRGPDS','SDPGRS','DSR GRP PRG GRS PGR','GS','bhoopali'],
['Bhairav','SrGmPdNS','SNdPmGrS','GmP PGm mGr Gmd','rdS','bhairav'],
['Malkauns','SgmdnS','SndmgS','dnS ngS gmgS mdm gmd mdn dmg','Sgmdn','malkauns'],
['Bageshri','SgmDnS','SnDmPmgRS','DnS Sgm gmD DnD Dmg mgR','mS','bageshree'],
['Durga','SRmPDS','SDPmRS','RmP DPm mRS'],
['Kafi','SRgmPDnS','SnDPmgRS','Rgm mgR gRS nDnP PDm','PS','kafi'],
['Bilawal','SRGmPDNS','SND PmGRS'.replace(' ',''),'GRG mGP DNP','GD','bilawal'],
['Khamaj','SGmPDNS','SnDPmGRS','GmP DnD PDm DmG','G','khamaj'],
['Asavari','SRmPdS','SndPmgRS','RmP dPm mgR'],
['Bhimpalasi','ngmPnS','SnDPmgRS','nSg nSm gmn gmP Pmg mgR','mS','bhimpalasi'],
['Marwa','NrGMDNS','SNDMGrS','DNr NrG GrN DMG MGr','rD','marwa'],
['Todi','Sr gMdNS'.replace(' ',''),'SNdPMgrS','rgr gMd Mgr grS','gd','todi'],
['Bhairavi','SrgmPdnS','SndPmgrS','Srg gmd dPm PmP mgr grS','mS','bhairavi'],
['Hansadhwani','SRGPNS','SNPGRS','RGP PNP GRS'],
['Ahir Bhairav','SrGmPDnS','SnDPmGrS','nrS GrS DnD']
]
function pitch(x,start,rate){
 // YIN cumulative mean normalized difference over a fixed comparison window
 const max=Math.ceil(rate/65), n=3*max, d=new Float64Array(max+2)
 let power=0,total=0
 for(let i=0;i<n;i++)power+=x[start+i]**2
 if(power/n<1e-7)return
 for(let lag=1;lag<=max+1;lag++){
 let sum=0
 for(let j=start;j<start+n;j++)sum+=(x[j]-x[j+lag])**2
 total+=sum;d[lag]=sum*lag/(total||1)
 const k=lag-1
 if(k>=rate/1150&&d[k]<.22&&d[k]<d[lag]&&d[k]<=d[k-1]){
 const f=rate/(k+.5*(d[k-1]-d[lag])/(d[k-1]+d[lag]-2*d[k]))
 return 69+12*Math.log2(f/440)
 }
 }
}
async function extract(x,rate,progress){
 const frames=[],hop=Math.round(rate*.03)
 let a=0,b=0
 for(let i=0;i+4*Math.ceil(rate/65)+2<x.length;i+=hop){
 let p=pitch(x,i,rate); frames.push(p)
 if(p!=null){a+=Math.cos(2*Math.PI*p);b+=Math.sin(2*Math.PI*p)}
 if(frames.length%200===0){progress(Math.round(100*i/x.length));await new Promise(r=>setTimeout(r,0))}
 }
 const offset=Math.atan2(b,a)/(2*Math.PI),notes=[]
 for(let i=0,j;i<frames.length;i=j){
 let p=Math.round(frames[i]-offset)
 for(j=i+1;j<frames.length&&Math.round(frames[j]-offset)===p;j++);
 const prev=notes.at(-1),gap=prev?i*hop/rate-prev.t-prev.len*hop/rate:1
 const slide=prev&&Math.abs(prev.p-p)>=2&&gap<.24&&frames.slice(Math.max(0,i-Math.round(gap*rate/hop)),i).some(v=>v>Math.min(prev.p,p)+offset+.45&&v<Math.max(prev.p,p)+offset-.45)
 if(j-i>=3)notes.push({gap,slide,p,t:i*hop/rate,hz:440*2**((p+offset-69)/12),len:j-i})
 }
 notes.seconds=x.length/rate
 if(typeof spectrum==="function")notes.spectrum=spectrum(x,rate,offset)
 return notes
}
function rank(notes,tonic=-1){
 const all=[]
 for(let sa=0;sa<12;sa++){
 if(tonic>=0&&sa!=tonic)continue
 const seq=notes.map(n=>keys[(n.p-sa+120)%12]).join(''), distinct=new Set(seq)
 let weight=0,root=0
 notes.forEach((n,i)=>{let w=Math.sqrt(n.len);weight+=w;if(seq[i]=='S')root+=w})
 for(const [name,up,down,phrases,rests="S"] of library){
 const scale=new Set(up+down)
 let fit=0,steps=0,count=0
 notes.forEach((n,i)=>{
 if(scale.has(seq[i]))fit+=Math.sqrt(n.len)
 if(i&&n.p!==notes[i-1].p){
 count++
 if((n.p>notes[i-1].p?up:down).includes(seq.slice(i-1,i+1)))steps++
 }
 })
 const hits=phrases.split(' ').filter(s=>seq.includes(s))
 const coverage=[...scale].filter(s=>distinct.has(s)).length/scale.size
 const score=.4*fit/weight+.19*coverage+.16*steps/(count||1)+.13*Math.min(1,hits.length/2)+.08*Math.min(1,root/weight*4)+.04*(seq.endsWith('S')?1:0)
 all.push({coverage,steps:steps/(count||1),phrases,rests,name,sa,score,seq,hits,up,down,fit:fit/weight})
 }
 }
 return all.sort((a,b)=>b.score-a.score)
}
function sample(seq,base){
 const rate=16000,size=7200,x=new Float32Array(size*seq.length)
 for(let i=0;i<x.length;i++){
 const t=i%size/rate,p=2*Math.PI*base*2**(seq[Math.floor(i/size)]/12)*t
 x[i]=Math.min(1,t*60,(.45-t)*40)*Math.exp(-2*t)*(.5*Math.sin(p)+.2*Math.sin(2*p)+.1*Math.sin(3*p))
 }
 return x
}
