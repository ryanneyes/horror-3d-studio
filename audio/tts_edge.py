"""Engine edge-tts (Codespaces). Mengisi baris yang belum ada di cache, atau semua baris dgn --all.
Narator id-ID-ArdiNeural, perempuan id-ID-GadisNeural, dengan variasi rate/pitch per kalimat."""
import asyncio,sys,json,os,re,tempfile
from speech import *
from split_takes import read,write
V={'N':('id-ID-ArdiNeural',4,0),'O':('id-ID-ArdiNeural',-6,-12),'S':('id-ID-GadisNeural',6,6)}
def prosody(sp,t):
    v,r,p=V[sp]
    if t.rstrip().endswith('!'): r+=5;p+=8
    elif '?' in t: r+=2;p+=4
    elif len(t)<45: r-=5;p-=3      # punchline pendek: lebih datar & pelan
    return v,f'{r:+d}%',f'{p:+d}Hz'
async def one(sp,t):
    import edge_tts
    k=key(sp,t);o=os.path.join(ROOT,'audio/cache',k);v,r,p=prosody(sp,say(t))
    try: c=edge_tts.Communicate(say(t),v,rate=r,pitch=p,boundary='WordBoundary')
    except TypeError: c=edge_tts.Communicate(say(t),v,rate=r,pitch=p)
    mp3=tempfile.mktemp('.mp3');w=[]
    with open(mp3,'wb') as f:
        async for ch in c.stream():
            if ch['type']=='audio': f.write(ch['data'])
            elif ch['type']=='WordBoundary': w.append([ch['text'],round(ch['offset']/1e7,3),round((ch['offset']+ch['duration'])/1e7,3)])
    y=read(mp3);os.remove(mp3);write(o+'.wav',y[:int((w[-1][2]+.12)*48000)] if w else y)
    json.dump({'engine':'edge','words':w,'text':say(t)},open(o+'.json','w'),ensure_ascii=False)
async def main():
    os.makedirs(os.path.join(ROOT,'audio/cache'),exist_ok=True)
    L=[(l[3]['sp'],l[3]['t']) for l in lines()]
    if '--all' not in sys.argv: L=[l for l in L if not os.path.exists(os.path.join(ROOT,'audio/cache',key(*l)+'.wav'))]
    else:
        def done(l):
            j=os.path.join(ROOT,'audio/cache',key(*l)+'.json');return os.path.exists(j) and json.load(open(j)).get('engine')=='edge'
        L=[l for l in L if not done(l)]
    print('edge-tts:',len(L),'baris');s=asyncio.Semaphore(4)
    async def g(l):
        async with s:
            for i in range(4):
                try: return await one(*l)
                except Exception as e:
                    if i==3: raise
                    await asyncio.sleep(2*(i+1))
    await asyncio.gather(*map(g,L))
asyncio.run(main())
