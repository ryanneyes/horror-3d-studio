"""Teks ucapan dari naskah: markup {tampil|ucap} + normalisasi akronim."""
import json,re,os,hashlib
ROOT=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
FIX=[('SI PALING SINERGI BANGET','Si Paling Sinergi Banget'),('SI PALING SINERGI','Si Paling Sinergi'),('SI LEMOT','Si Lemot'),
     ('SI MANTAN','Si Mantan'),('PUSING','Pusing'),('masuk SD','masuk es de'),('di HP','di ha pe'),('Huruf L.','Huruf el.')]
def say(t):
    t=re.sub(r'\{([^|}]*)\|([^}]*)\}',r'\2',t)
    for a,b in FIX: t=t.replace(a,b)
    return t
def cap(t): return re.sub(r'\{([^|}]*)\|([^}]*)\}',r'\1',t)
def load(): return json.load(open(os.path.join(ROOT,'script/master_script.json')))
def lines(d=None):
    """[(ch, scene, line, dict)] urut tayang"""
    d=d or load()
    return [(c['id'],si,li,l) for c in d['chapters'] for si,s in enumerate(c['scenes']) for li,l in enumerate(s['lines'])]
def key(sp,t): return hashlib.sha1((sp+'|'+say(t)).encode()).hexdigest()[:16]
def takes():
    """10 naskah rekaman: narator per chapter, S & O masing-masing satu take."""
    L=lines();out={f'n{c}':[l for l in L if l[0]==c and l[3]['sp']=='N'] for c in range(1,9)}
    out['s']=[l for l in L if l[3]['sp']=='S'];out['o']=[l for l in L if l[3]['sp']=='O'];return out
if __name__=='__main__':
    for k,v in takes().items():
        t='\n'.join(say(l[3]['t']) for l in v);print(f'##### {k} {len(v)} baris {len(t)} char\n{t}')
