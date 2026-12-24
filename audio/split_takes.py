"""Potong take panjang -> 1 wav per baris di audio/cache/<hash>.wav, + timestamp kata.
Pencocokan: DP memilih N-1 jeda hening yang (a) panjang, (b) cocok dgn panjang teks kumulatif."""
import numpy as np,os,json,subprocess,sys,re
from speech import *
SR=48000
def read(p):
    r=subprocess.run(['ffmpeg','-v','error','-i',p,'-ac','1','-ar',str(SR),'-f','f32le','-'],capture_output=True,check=True)
    return np.frombuffer(r.stdout,np.float32).copy()
def write(p,x):
    subprocess.run(['ffmpeg','-v','error','-y','-f','f32le','-ar',str(SR),'-ac','1','-i','-','-c:a','pcm_s16le',p],input=x.astype(np.float32).tobytes(),check=True)
def env(x,h=480):
    n=len(x)//h;return np.sqrt((x[:n*h].reshape(n,h)**2).mean(1)+1e-12)
def weight(t):   # perkiraan durasi ucapan: huruf + jeda tanda baca
    t=say(t);return len(re.sub(r'\W','',t))+2.2*len(re.findall(r'[,;]',t))+4.5*len(re.findall(r'[.:?!]+(?=\s)',t))
def silences(e):
    th=np.percentile(e,95)*0.035;q=e<th;out=[];i=0
    while i<len(q):
        if q[i]:
            j=i
            while j<len(q) and q[j]: j+=1
            if j-i>=12: out.append((i,j))
            i=j
        else: i+=1
    return out,th
def split(name,ls):
    x=read(os.path.join(ROOT,'audio/takes',name+'.flac'));e=env(x);sil,th=silences(e)
    a=0 if not(sil and sil[0][0]==0) else sil.pop(0)[1]
    b=len(e) if not(sil and sil[-1][1]>=len(e)-1) else sil.pop()[0]
    w=np.array([weight(l[3]['t']) for l in ls]);N=len(ls);gap=np.array([s[1]-s[0] for s in sil]);M=len(sil)
    # durasi ucapan tanpa jeda antar baris
    med=np.sort(gap)[-(N-1):].sum() if N>1 else 0
    rate=(b-a-med)/w.sum()
    INF=1e18;D=np.full((N,M+1),INF);P=np.zeros((N,M+1),int)
    st=lambda k:a if k<0 else sil[k][1]
    G=np.sort(gap)[-(N-1):].mean()
    for i in range(N-1):
        for m in range(i,M):
            en=sil[m][0]
            best=INF;bp=-1
            for k in ([-1] if i==0 else range(i-1,m)):
                prev=0 if i==0 else D[i-1][k]
                if prev>=INF: continue
                d=(en-st(k))/(w[i]*rate)
                if d<=0.2: continue
                c=prev+(np.log(d))**2*12+max(0,(G-gap[m])/G)**2*6
                if c<best: best=c;bp=k
            D[i][m]=best;P[i][m]=bp
    if N>1:
        best=min(range(N-2,M),key=lambda m:D[N-2][m]+(np.log(max(.05,(b-st(m))/(w[-1]*rate))))**2*12)
        cut=[best]
        for i in range(N-2,0,-1): cut.append(P[i][cut[-1]])
        cut=cut[::-1]
    else: cut=[]
    seg=[];s=a
    for c in cut: seg.append((s,sil[c][0]));s=sil[c][1]
    seg.append((s,b));rep=[]
    for (s,t),l,wi in zip(seg,ls,w):
        y=x[max(0,s*480-1440):min(len(x),t*480+2880)].copy()
        f=480;y[:f]*=np.linspace(0,1,f);y[-960:]*=np.linspace(1,0,960)
        k=key(l[3]['sp'],l[3]['t']);write(os.path.join(ROOT,'audio/cache',k+'.wav'),y)
        r=(t-s)/(wi*rate);rep.append(r)
        json.dump({'engine':'clips','words':words(say(l[3]['t']),y),'text':say(l[3]['t'])},open(os.path.join(ROOT,'audio/cache',k+'.json'),'w'),ensure_ascii=False)
    print(f'{name}: {N} baris, jeda terpilih {[int(gap[c]*10) for c in cut]} ms, rasio durasi {min(rep):.2f}-{max(rep):.2f}')
    for r,l,(s,t) in zip(rep,ls,seg):
        if r<.72 or r>1.4: print('   periksa',round(r,2),f'{s/100:.2f}-{t/100:.2f}',say(l[3]['t'])[:60])
def words(text,y):
    """Taksiran waktu kata: jeda hening di dalam baris dijangkarkan ke tanda baca, sisanya proporsional huruf."""
    W=text.split();e=env(y);sil,_=silences(e);sil=[s for s in sil if s[0]>3 and s[1]<len(e)-3 and s[1]-s[0]>=15]
    a=3;b=len(e)-6;brk=[i for i,w in enumerate(W[:-1]) if re.search(r'[.,:;?!]$',w)]
    L=np.array([len(re.sub(r'\W','',w))+1.0 for w in W]);cum=np.cumsum(L)/L.sum()
    anchors=[(0,a,a)];used=-1
    for s in sil:
        frac=(s[0]-a)/(b-a);c=[i for i in brk if i>used]
        if not c: break
        i=min(c,key=lambda i:abs(cum[i]-frac))
        if abs(cum[i]-frac)<.18: anchors.append((i+1,s[0],s[1]));used=i
    anchors.append((len(W),b,b));out=[]
    for (i0,_,t0),(i1,t1,_) in zip(anchors,anchors[1:]):
        l=L[i0:i1];c=np.concatenate([[0],np.cumsum(l)/l.sum()])
        for j,w in enumerate(W[i0:i1]): out.append([w,round((t0+(t1-t0)*c[j])/100,3),round((t0+(t1-t0)*c[j+1])/100,3)])
    return out
if __name__=='__main__':
    os.makedirs(os.path.join(ROOT,'audio/cache'),exist_ok=True)
    for n,ls in takes().items():
        if os.path.exists(os.path.join(ROOT,'audio/takes',n+'.flac')): split(n,ls)
    # rekaman sebagian: parts.json = {file: [take, [nomor baris]]}
    pj=os.path.join(ROOT,'audio/takes/parts.json')
    for f,(n,ix) in (json.load(open(pj)) if os.path.exists(pj) else {}).items(): split(f,[takes()[n][i] for i in ix])
    print('baris tanpa rekaman:',sum(not os.path.exists(os.path.join(ROOT,'audio/cache',key(l[3]['sp'],l[3]['t'])+'.wav')) for l in lines()))
