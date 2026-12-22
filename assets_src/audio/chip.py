import numpy as np, re, subprocess, os
SR=32000
NAMES={'C':0,'C#':1,'Db':1,'D':2,'D#':3,'Eb':3,'E':4,'F':5,'F#':6,'Gb':6,'G':7,'G#':8,'Ab':8,'A':9,'A#':10,'Bb':10,'B':11}
def midi(n):
    m=re.match(r'([A-G][#b]?)(\d)',n); return 12*(int(m.group(2))+1)+NAMES[m.group(1)]
def freq(m): return 440*2**((m-69)/12)
def parse_mel(s):
    out=[]
    for tok in s.split():
        n,d=tok.split('/'); out.append((None if n=='-' else midi(n),int(d)))
    return out
def chord_tones(c):
    m=re.match(r'([A-G][#b]?)(m|dim|7|maj7|m7)?$',c); r=NAMES[m.group(1)]; q=m.group(2) or ''
    iv={'':[0,4,7],'m':[0,3,7],'dim':[0,3,6],'7':[0,4,7,10],'maj7':[0,4,7,11],'m7':[0,3,7,10]}[q]
    return r,iv
def env(n,a=0.004,d=0.08,s=0.6,r=0.03,gate=0.85):
    t=np.arange(n)/SR; L=n/SR; g=L*gate
    e=np.where(t<a,t/a,np.where(t<a+d,1-(1-s)*(t-a)/d,s))
    e=np.where(t>g,e*np.clip(1-(t-g)/r,0,1),e); return e
def pulse(f,n,duty=0.5,vib=0.0,phase0=0.0):
    t=np.arange(n)/SR
    ff=f*(1+vib*np.sin(2*np.pi*5.5*t)*np.clip((t-0.15)/0.2,0,1))
    ph=(phase0+np.cumsum(ff)/SR)%1.0
    return np.where(ph<duty,1.0,-1.0)
def tri(f,n):
    t=np.arange(n)/SR; ph=(f*t)%1.0; w=4*np.abs(ph-0.5)-1
    return np.round(w*7.5)/7.5
rng=np.random.default_rng(7)
def noise(n): return rng.uniform(-1,1,n)
def drum(kind,n):
    t=np.arange(n)/SR
    if kind=='k':
        f=60+120*np.exp(-t*40); ph=np.cumsum(f)/SR; return np.sin(2*np.pi*ph)*np.exp(-t*18)*1.0
    if kind=='s':
        return noise(n)*np.exp(-t*22)*0.55+np.sin(2*np.pi*190*t)*np.exp(-t*30)*0.3
    if kind=='h':
        x=noise(n); x=np.diff(x,prepend=0); return x*np.exp(-t*90)*0.25
    if kind=='o':
        x=noise(n); x=np.diff(x,prepend=0); return x*np.exp(-t*20)*0.2
    return np.zeros(n)
def render(song):
    bpm=song['bpm']; step=60/bpm/4; ns=int(round(step*SR))
    chords=song['chords']; bars=len(chords); total=bars*16*ns
    out=np.zeros(total+SR)
    def put(x,pos,vol):
        out[pos:pos+len(x)]+=x*vol
    # lead
    for key,duty,vol,vib,octs in song.get('leads',[('mel',0.5,0.22,0.006,0)]):
        pos=0
        for bar in song[key]:
            for m,d in parse_mel(bar):
                n=d*ns
                if m is not None:
                    put(pulse(freq(m+12*octs),n,duty,vib)*env(n,s=0.55,d=0.12,gate=song.get('gate',0.9)),pos,vol)
                pos+=n
    # bass
    style=song.get('bass','drive'); bv=song.get('bassvol',0.32)
    for b,c in enumerate(chords):
        r,iv=chord_tones(c); root=48+r if r<=4 else 36+r
        base=b*16*ns
        if style=='drive': pat=[(i*2,2,root+(12 if i%2 else 0)) for i in range(8)]
        elif style=='pump': pat=[(0,4,root),(4,4,root+iv[2]),(8,4,root),(12,4,root+iv[2])]
        elif style=='walk': pat=[(i*2,2,root+[0,7,12,7][i%4]) for i in range(8)]
        elif style=='half': pat=[(0,8,root),(8,8,root+iv[2])]
        elif style=='sneak': pat=[(0,2,root),(3,1,root),(6,2,root+12),(8,2,root),(11,1,root+iv[1]),(14,2,root+iv[2])]
        for st,d,m in pat:
            n=d*ns; put(tri(freq(m),n)*env(n,s=0.9,d=0.05,gate=0.9),base+st*ns,bv)
    # harmony
    hs=song.get('harm','arp'); hv=song.get('harmvol',0.07)
    for b,c in enumerate(chords):
        r,iv=chord_tones(c); base=b*16*ns; tones=[60+r+i for i in iv]
        tones=[t-12 if t>=72 else t for t in tones]
        if hs=='arp':
            seq=tones+[tones[1]+12] if len(tones)==3 else tones
            for i in range(16):
                m=seq[i%len(seq)]; n=ns; put(pulse(freq(m),n,0.125)*env(n,s=0.4,d=0.05,gate=0.8),base+i*ns,hv)
        elif hs=='stab':
            for st in (2,6,10,14):
                for m in tones:
                    n=ns*2; put(pulse(freq(m),n,0.25)*env(n,s=0.3,d=0.06,gate=0.6),base+st*ns,hv*0.7)
        elif hs=='pad':
            for m in tones:
                n=16*ns; put(pulse(freq(m),n,0.25)*env(n,a=0.08,s=0.7,d=0.3,gate=0.95,r=0.1),base,hv*0.6)
    # drums
    pat=song.get('drums'); dv=song.get('drumvol',0.5)
    if pat:
        for b in range(bars):
            p=pat[b%len(pat)] if isinstance(pat,list) else pat
            for i,ch in enumerate(p):
                if ch!='.': put(drum(ch,int(0.25*SR)),b*16*ns+i*ns,dv)
    loop=out[:total]; tail=out[total:]
    if song.get('loop',True): loop[:len(tail)]+=tail[:len(loop)]
    else: loop=out[:total+int(0.6*SR)]
    peak=np.max(np.abs(loop)); rms=np.sqrt((loop**2).mean()); loop=loop*min(0.85/peak,0.19/rms)
    return loop
def save(x,name,outdir):
    os.makedirs(outdir,exist_ok=True)
    wav=f'/tmp/{name}.wav'
    import wave
    with wave.open(wav,'w') as w:
        w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes((x*32767).astype(np.int16).tobytes())
    subprocess.run(['ffmpeg','-y','-loglevel','error','-i',wav,'-codec:a','libmp3lame','-b:a','96k',f'{outdir}/{name}.mp3'],check=True)
    subprocess.run(['ffmpeg','-y','-loglevel','error','-i',wav,'-codec:a','libvorbis','-q:a','4',f'{outdir}/{name}.ogg'],check=True)
