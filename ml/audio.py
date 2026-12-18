from collect import *
import hashlib
aliases={'Bhoop':'Bhupali','Bhoopali':'Bhupali','Bageshree':'Bageshri','Tilakkamod':'Tilak Kamod','Hamsadhwani':'Hansadhwani','Desh':'Des','Bihag':'Bihag'}
allowed='Deshkar Yaman Bhupali Bhairav Malkauns Bageshri Durga Kafi Bilawal Khamaj Asavari Bhimpalasi Marwa Todi Bhairavi Hansadhwani Des Bihag Kedar'.split()+['Tilak Kamod','Ahir Bhairav']
rows=[]
for artist,label,url,source in json.loads((root/'rows.json').read_text()):
 label=re.split(' [–-] ',label)[0]
 label=aliases.get(label,label)
 if label in allowed:rows.append([label,artist,url,source])
for article in 'kafi khamaj des malkauns bageshree bhoopali bhimpalasi marwa todi bhairav bihag kedar bhairavi kalyan'.split():
 counts=collections.Counter()
 if article in ('des','bhoopali'):
  for url,artist,tag in re.findall(r'href="(https://www.parrikar.org/music/[^/"]+/([a-zA-Z0-9]+)_(des[12]?|bhoopali|bhoop|deshkar|tilakkamod)(?:_[a-z0-9]+)?\.mp3)"',(root/article).read_text()):
   if artist=='vandemataram':continue
   name=tag.rstrip('12').capitalize()
   rows.append([aliases.get(name,name),artist,url,base+'hindustani/'+article+'/'])
  continue
 for url,artist,tag in re.findall('href="(https://www.parrikar.org/music/[^/"]+/([a-zA-Z0-9]+)_([a-zA-Z]+)\\.mp3)"',(root/article).read_text()):
  label=aliases.get(tag.capitalize(),tag.capitalize())
  if label not in allowed or artist in ['vandemataram','kvn','mss','ncboral'] or counts[label]>=14:continue
  counts[label]+=1
  rows.append([label,artist,url,base+'hindustani/'+article+'/'])
def audio(row):
 label,artist,url,source=row
 key=hashlib.sha256(url.encode()).hexdigest()[:14]
 path=root/(key+'.pcm')
 if not path.exists():
  with subprocess.Popen(['curl','-fsL','--max-time','50',url],stdout=subprocess.PIPE) as p:
   data=subprocess.run(['ffmpeg','-threads','1','-loglevel','quiet','-i','pipe:0','-t','90','-ar','16000','-ac','1','-f','s16le','pipe:1'],stdin=p.stdout,capture_output=True).stdout
   p.stdout.close()
  if len(data)<320000:print('skip',url,flush=True);return
  path.write_bytes(data)
 return [key,*row]
print(len(rows),flush=True)
with cf.ThreadPoolExecutor(3) as pool:
 for r in pool.map(audio,rows):
  if r:(root/(r[0]+'.json')).write_text(json.dumps(r))
