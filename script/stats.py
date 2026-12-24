"""Hitung kata & karakter naskah per suara/chapter. Jalankan: python3 script/stats.py"""
import json,re,sys,os
d=json.load(open(os.path.join(os.path.dirname(__file__),'master_script.json')))
say=lambda t:re.sub(r'\{([^|}]*)\|([^}]*)\}',r'\2',t)
W=0;tot={}
for c in d['chapters']:
    s={'N':'','S':'','O':''};n=0
    for sc in c['scenes']:
        for l in sc['lines']: s[l['sp']]+=say(l['t'])+'\n\n'; n+=1
    w=sum(len(v.split()) for v in s.values());W+=w
    for k in s: tot[k]=tot.get(k,0)+len(s[k])
    print(c['id'],c['name'],'scenes',len(c['scenes']),'lines',n,'words',w,{k:len(v) for k,v in s.items()})
print('TOTAL kata',W,'karakter',tot,sum(tot.values()))
