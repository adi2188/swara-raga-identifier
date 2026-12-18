import re,subprocess,concurrent.futures as cf,pathlib,html,json,collections,sys
root=pathlib.Path('corpus')
root.mkdir(exist_ok=True)
def get(pair):
 name,url=pair
 path=root/name
 if not path.exists():
  r=subprocess.run(['curl','-fsSL','--max-time','25',url],capture_output=True)
  if not r.returncode:path.write_bytes(r.stdout)
 return path.read_text(errors='ignore') if path.exists() else ''
base='https://www.parrikar.org/'
def run():
 cat=get(('catalogue',base+'vpl/catalogue/')).split('Carnatic Musicians')[0]
 pages=dict(re.findall('href="(https://www.parrikar.org/vpl/\\?page_id=\\d+)"><strong>([^<]+)',cat))
 print(len(pages),flush=True)
 articles='kafi bilawal kamod malkauns bageshree bhoopali bhairavi kalyan bhimpalasi marwa todi bhairav bihag khamaj des kedar kanada shree multani'.split()
 with cf.ThreadPoolExecutor(4) as pool:
  list(pool.map(get,[(a,base+'hindustani/'+a+'/') for a in articles]))
  rows=[]
  for (url,artist),page in zip(pages.items(),pool.map(get,[(u.split('=')[-1],u) for u in pages])):
   for link,label in re.findall('href="(https://www.parrikar.org/music/[^"]+\\.mp3)"[^>]*>(.*?)</a>',page,re.S|re.I):
    label=html.unescape(re.sub('<[^>]*>','',label)).strip('♫ \n')
    if label.startswith('Raga '):rows.append([artist,label[5:].strip(),link,url])
   (root/'rows.json').write_text(json.dumps(rows))
 print(collections.Counter(r[1] for r in rows).most_common(40))
if __name__=='__main__':run()
