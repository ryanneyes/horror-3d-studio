"""Susun timeline + mix. Output: data/chXX_timings.json, audio/mix/chXX.wav, audio/mix/full.wav (-14 LUFS, 2-pass).
python3 audio/build.py [--draft] [--only 1]   --draft: baris tanpa rekaman tetap boleh (durasi ditaksir, suara 'blip' retro)."""
import numpy as np,json,os,sys,subprocess,re
from scipy.signal import butter,sosfilt
from speech import *
from split_takes import read,write,words
SR=48000;FPS=30;SPF=SR//FPS;TEMPO=float(os.environ.get('TEMPO',1.10))
DRAFT='--draft' in sys.argv;ONLY=int(sys.argv[sys.argv.index('--only')+1]) if '--only' in sys.argv else None
rng=np.random.default_rng(7)
T=lambda d:np.arange(int(d*SR))/SR
def sq(f,t,du=.5): return np.where((f*t)%1<du,1.,-1.)
def tri(f,t): return 2*np.abs(2*((f*t)%1)-1)-1
def filt(x,lo=None,hi=None,o=2):
    if lo: x=sosfilt(butter(o,lo,'high',fs=SR,output='sos'),x)
    if hi: x=sosfilt(butter(o,hi,'low',fs=SR,output='sos'),x)
    return x
def note(f,d,du=.25,dec=6): t=T(d);return sq(f,t,du)*np.exp(-dec*t)*np.minimum(1,t*400)
def at(n,evs):
    o=np.zeros(int(n*SR))
    for t,x in evs:
        i=int(t*SR);x=x[:max(0,len(o)-i)];o[i:i+len(x)]+=x
    return o
nz=lambda d:rng.standard_normal(int(d*SR))
def mk():
    S={};t=T(1.1);S['boom']=np.sin(2*np.pi*(48*t+18*(1-np.exp(-9*t))))*np.exp(-3.6*t)*.8+filt(nz(1.1),None,300)*np.exp(-7*t)*.5
    t=T(.42);ph=np.cumsum(500+900*np.sin(2*np.pi*7*t)*np.exp(-3*t))/SR;S['scratch']=filt(nz(.42)*(.5+.5*np.sign(np.sin(2*np.pi*11*t)))+np.sin(2*np.pi*ph)*.5,500,6000)*np.exp(-3*t)*.35
    S['blip']=at(.2,[(0,note(880,.08)),(.07,note(1318,.12))])*.22
    S['tick']=at(1.0,[(i*.07,note(1100+90*(i%4),.04,.5,40)) for i in range(12)])*.16
    S['type']=at(1.6,[(i*.085+rng.random()*.03,filt(nz(.03),1500,7000)*np.exp(-120*T(.03))) for i in range(17)])*.35
    S['chime']=at(1.1,[(i*.09,note(f,.6,.25,5)) for i,f in enumerate([659,784,988,1318])])*.17
    S['fanfare']=at(1.5,[(a,(note(f,d,.5,3)+note(f*1.26,d,.25,3)*.6)) for a,f,d in [(0,523,.14),(.13,523,.14),(.26,523,.14),(.4,698,.35),(.68,659,.18),(.84,784,.6)]])*.15
    S['unlock']=at(1.3,[(i*.065,note(f,.5,.5,5)) for i,f in enumerate([523,659,784,1046,1318,1568])])*.16
    t=T(.25);S['stamp']=(np.sin(2*np.pi*90*t)*np.exp(-22*t)+filt(nz(.25),800,5000)*np.exp(-60*t)*.6)*.6
    t=T(.55);S['error']=(sq(155,t)+sq(147,t))*.13*((t<.2)|(t>.28))
    t=T(.8);S['glitch']=(np.repeat(rng.choice([-1,1],len(t)//60+1),60)[:len(t)]*(rng.random(len(t)//2400+1).repeat(2400)[:len(t)]>.45))*.16*np.exp(-1.5*t)
    t=T(1.3);S['alarm']=sq(np.where((t*4)%1<.5,740,560),t,.5)*.1*np.minimum(1,(1.3-t)*5)
    t=T(.12);S['knock']=at(.8,[(i*.18,(np.sin(2*np.pi*170*t)*np.exp(-40*t)+filt(nz(.12),300,2500)*np.exp(-70*t)*.5)) for i in range(3)])*.7
    S['gavel']=at(.7,[(0,S['stamp']*1.1),(.24,S['stamp']*1.1)])
    t=T(.5);S['mic']=np.sin(2*np.pi*1750*t)*.06*np.sin(np.pi*t/.5)+at(.5,[(0,S['stamp'][:9000]*.4)])
    t=T(.35);S['swoosh']=filt(nz(.35),600,5000)*np.sin(np.pi*t/.35)**2*.16
    t=T(1.8);n=nz(1.8);S['explode']=(filt(n,None,900)*np.exp(-2.4*t)*1.1+np.sin(2*np.pi*42*t)*np.exp(-3*t))*.75
    return S
SFX=mk()
def music(kind,n):
    """Loop chiptune sederhana: bass segitiga, arpeggio pulse, hihat noise."""
    P={'lofi':(80,[[57,60,64,67],[53,57,60,64],[55,59,62,65],[52,55,59,62]],.125),
       'march':(112,[[48,52,55,60],[53,57,60,65],[55,59,62,67],[48,52,55,60]],.5),
       'tense':(126,[[45,48,52,57],[45,48,53,57],[44,47,52,56],[45,48,52,57]],.25)}[kind]
    b=60/P[0];bar=4*b;L=int(4*bar*SR);o=np.zeros(L+SR);hz=lambda m:440*2**((m-69)/12)
    def put(t,x): i=int(t*SR);x=x[:len(o)-i];o[i:i+len(x)]+=x
    for k,ch in enumerate(P[1]):
        for s in range(4):
            r=ch[0]-12 if s%2==0 or kind=='tense' else ch[2]-12;t=T(b*.8);put(k*bar+s*b,tri(hz(r),t)*np.exp(-3*t)*.5)
        for s in range(8):
            if kind=='lofi' and s%4==3: continue
            put(k*bar+s*b/2,note(hz(ch[[0,2,1,3,2,1,3,2][s]]+12),b*.6,P[2],7)*.16)
        for s in range(8): put(k*bar+s*b/2,filt(nz(.04),6000)*np.exp(-90*T(.04))*(.12 if s%2 else .05))
        if kind=='march':
            for s in (0,2): put(k*bar+s*b,SFX['stamp']*.35)
    o[:SR]+=o[L:];o=o[:L];return np.tile(o,n//L+2)[:n]
MOOD={'kosan':'lofi','warung':'lofi','map':'lofi','dermaga':'lofi','rapat':'march','stage':'march','tenda':'march','parch':'march','split':'march','klas':'march','swarm':'march',
      'server':'tense','term':'tense','chart':'tense','quad':'march','loket':'march','phone':'lofi','city':'lofi'}
def babble(t,d):   # pengganti sementara: gumaman retro ala game RPG
    o=np.zeros(int(d*SR));i=.02
    for w in say(t).split():
        for s in range(max(1,len(w)//3)):
            f=135+25*rng.random();x=T(.1);y=(sq(f,x,.3)*.5+tri(f*2.02,x)*.5)*np.sin(np.pi*x/.1);k=int(i*SR);y=y[:max(0,len(o)-k)];o[k:k+len(y)]+=y;i+=.115
        i+=.05
    return filt(o,300,2600)*.35
def ff(x,af):
    r=subprocess.run(['ffmpeg','-v','error','-f','f32le','-ar',str(SR),'-ac','1','-i','-','-af',af,'-f','f32le','-ar',str(SR),'-ac','1','-'],input=x.astype(np.float32).tobytes(),capture_output=True,check=True)
    return np.frombuffer(r.stdout,np.float32).copy()
def rms(x): e=np.abs(x);return np.sqrt((x[e>.01]**2).mean()) if (e>.01).any() else 1
def voice(l):
    p=os.path.join(ROOT,'audio/cache',key(l['sp'],l['t']));sp=l['sp']
    if os.path.exists(p+'.wav'):
        x=read(p+'.wav');W=json.load(open(p+'.json'));x=ff(x,f'atempo={TEMPO}');w=[[a,b/TEMPO,c/TEMPO] for a,b,c in W['words']];eng=W['engine']
    else:
        if not DRAFT: sys.exit(f"Rekaman belum ada: [{sp}] {say(l['t'])}\nJalankan: python3 audio/tts_edge.py")
        d=len(say(l['t']))/15.5+.25;x=babble(l['t'],d) if sp=='O' else np.zeros(int(d*SR));T0=say(l['t']).split();c=np.cumsum([0]+[len(q)+1 for q in T0])/sum(len(q)+1 for q in T0)*d
        w=[[q,float(c[i]),float(c[i+1])] for i,q in enumerate(T0)];eng='missing'
    if eng!='missing':
        x=x/rms(x)*.12
        if sp=='O': x=ff(x,'rubberband=pitch=0.9,highpass=f=280,lowpass=f=3600,acompressor=threshold=0.1:ratio=4,aecho=0.8:0.6:70|130:0.18|0.09,volume=1.15')
        elif sp=='S': x=ff(x,'highpass=f=120,acompressor=threshold=0.12:ratio=3')
        else: x=ff(x,'highpass=f=70,equalizer=f=3500:t=q:w=1:g=2,acompressor=threshold=0.12:ratio=3')
    return x,w,eng
def subs(raw,W,d):
    """Potongan subtitle (<=44 huruf) dgn waktu mulai dari timing kata; angka tampil singkat sesuai markup."""
    toks=[];pos=0;spk=say(raw)
    for m in re.finditer(r'\{([^|}]*)\|([^}]*)\}(\S*)|(\S+)',raw):
        a,b=(m[1]+(m[3] or ''),m[2]+(m[3] or '')) if m[1] is not None else (m[4],m[4])
        A=a.split();n=len(say(b))+1
        for i,q in enumerate(A): toks.append((q,pos+n*i/len(A)))
        pos+=n
    cum=[0]
    for w in W: cum.append(cum[-1]+len(w[0])+1)
    tm=lambda p:float(np.interp(p/pos*cum[-1],cum,[W[0][1]]+[w[2] for w in W]))
    out=[];cur=[];st=0
    for i,(q,p) in enumerate(toks):
        L=len(' '.join(cur+[q]))
        if cur and L>44: out.append([' '.join(cur),st]);cur=[]
        if not cur: st=tm(p)
        cur.append(q);rest=sum(len(x[0])+1 for x in toks[i+1:])
        if q[-1] in '.!?' and len(' '.join(cur))>9 or (q[-1] in ',:' and len(' '.join(cur))>20 and rest>10): out.append([' '.join(cur),st]);cur=[]
    if cur: out.append([' '.join(cur),st])
    return [[a,round(t,3),round(out[i+1][1] if i+1<len(out) else d+.25,3)] for i,(a,t) in enumerate(out)]
def chapter(c):
    cur=.25;scenes=[];ev=[];miss=0;vo=[]
    for si,s in enumerate(c['scenes']):
        t0=cur
        if s['type']=='thumb':
            ev+=[(0,'boom',.9),(.12,'fanfare',1.1),(1.6,'unlock',.6)];n0=0;cur=s['props']['dur'];scenes.append(dict(type='thumb',props=s['props'],hud=s['hud'],pop=None,start=0,end=round(cur*FPS),lines=[]));continue
        ev.append((t0-.1,'swoosh',.8));cur+=1.5 if (si==(2 if c['id']==1 else 0)) else .4;ls=[]
        for li,l in enumerate(s['lines']):
            if s.get('pop',{}).get('line')==li: ev.append((cur+.25,'unlock',1))
            x,w,eng=voice(l);d=len(x)/SR;miss+=eng=='missing'
            vo.append((cur,x));fx=l.get('fx')
            if fx: ev.append((cur+d+.04 if fx=='scratch' else max(0,cur-.12),fx,1))
            if s['type']=='server' and s['props'].get('mode')=='boom' and li==1: ev.append((cur-.35,'explode',1))
            ls.append(dict(sp=l['sp'],text=cap(l['t']),b=l.get('b'),t=round(cur-t0,3),d=round(d,3),subs=subs(l['t'],w,d),fx=fx));cur+=d+l.get('p',.4)
        cur+=.15;n0=round(t0*FPS);n1=round(cur*FPS);scenes.append(dict(type=s['type'],props=s['props'],hud=s['hud'],pop=s.get('pop'),start=n0,end=n1,lines=ls))
    scenes[0]['start']=0
    F=scenes[-1]['end'];N=F*SPF;m=np.zeros(N);bed=np.zeros(N);amb=np.zeros(N)
    for t,x in vo: i=int(t*SR);x=x[:N-i];m[i:i+len(x)]+=x
    fxb=np.zeros(N)
    for t,k,g in ev:
        i=max(0,int(t*SR));x=SFX[k][:N-i]*g;fxb[i:i+len(x)]+=x
    M={k:music(k,N) for k in ('lofi','march','tense')};G={k:np.zeros(N) for k in M};noise=filt(nz(N/SR+1)[:N],80,700);tt=np.arange(N)/SR
    for s in scenes:
        a,b=s['start']*SPF,s['end']*SPF;k=MOOD.get(s['type'],'march')
        if s['props'].get('focus') in('gas','coast') : k='tense'
        if s['props'].get('mode')=='end': k='lofi'
        G[k][a:b]=1
        if s['type'] in('kosan','split'):
            e=b
            if s['props'].get('mode')=='end': e=a+int(s['lines'][-1]['t']*SR); G[k][e:b]=.35
            amb[a:e]+=noise[a:e]*(.55+.45*np.sin(2*np.pi*9*tt[a:e]))*.028
        elif s['type'] in('map','dermaga') or s['props'].get('focus')=='coast': amb[a:b]+=noise[a:b]*(.5+.5*np.sin(2*np.pi*.18*tt[a:b]))*.035
        else: amb[a:b]+=noise[a:b]*.008
    ker=np.hanning(int(.5*SR));ker/=ker.sum()
    from scipy.signal import fftconvolve
    for k in M: bed+=M[k]*fftconvolve(G[k],ker,'same')
    act=fftconvolve((np.abs(m)>.01).astype(float),ker,'same').clip(0,1)
    bed*=.12*10**(-15/20)/max(1e-9,np.sqrt((bed**2).mean()))*(1-.45*act)   # kira-kira -24 dB di bawah VO setelah ducking puncak
    out=m+fxb*.5+bed+amb;fo=int(.35*SR);out[-fo:]*=np.linspace(1,0,fo)
    json.dump(dict(id=c['id'],name=c['name'],frames=F,fps=FPS,missing=miss,scenes=scenes),open(os.path.join(ROOT,f"data/ch{c['id']:02d}_timings.json"),'w'),ensure_ascii=False,indent=0)
    print(f"ch{c['id']:02d} {F} frame {F/FPS:.1f}s  baris tanpa rekaman: {miss}");return out
def loud(inp,out):
    """Pass 1 ukur EBU R128; pass 2 gain linear + limiter true-peak (192 kHz) -1,5 dB, dikoreksi sampai -14 LUFS (stereo)."""
    g=0;st='pan=stereo|c0=c0|c1=c0'
    for i in range(4):
        af=f'{st},volume={g:.2f}dB,aresample=192000,alimiter=limit=0.8:level=false:attack=4:release=60,aresample=48000'
        r=subprocess.run(['ffmpeg','-hide_banner','-i',inp,'-af',af+',ebur128=framelog=quiet','-f','null','-'],capture_output=True,text=True,check=True).stderr
        d=-14-float(re.findall(r'I:\s+(-?[\d.]+) LUFS',r)[-1])
        if abs(d)<.1: break
        g+=d
    subprocess.run(['ffmpeg','-v','error','-y','-i',inp,'-af',af,'-ar',str(SR),'-c:a','pcm_s16le',out],check=True)
if __name__=='__main__':
    mx=os.path.join(ROOT,'audio/mix');os.makedirs(mx,exist_ok=True);os.makedirs(os.path.join(ROOT,'data'),exist_ok=True);allx=[]
    for c in load()['chapters']:
        if ONLY and c['id']!=ONLY: continue
        x=chapter(c);write(f"{mx}/raw{c['id']:02d}.wav",x);loud(f"{mx}/raw{c['id']:02d}.wav",f"{mx}/ch{c['id']:02d}.wav");allx.append(x)
    if not ONLY:
        x=np.concatenate(allx);write(f'{mx}/rawfull.wav',x);loud(f'{mx}/rawfull.wav',f'{mx}/full.wav');print(f'TOTAL {len(x)/SR/60:.2f} menit')
        m=len(x)/SR/60
        if m>17.95 and 'RETEMPO' not in os.environ:   # jaga batas 18 menit untuk suara apa pun
            os.environ.update(RETEMPO='1',TEMPO=f'{TEMPO*m/17.6:.3f}');print('Terlalu panjang, ulangi dengan TEMPO',os.environ['TEMPO'],flush=True);os.execv(sys.executable,[sys.executable]+sys.argv)
