import sys; sys.path.insert(0,'/home/claude/musica')
import numpy as np
from chip import SR,pulse,tri,noise,save
OUT='/home/claude/plata-o-lloro/public/assets/audio/aventura/sfx'
def t(n): return np.arange(n)/SR
def tone(f0,f1,dur,duty=0.5,decay=8):
    n=int(dur*SR); f=np.linspace(f0,f1,n); ph=np.cumsum(f)/SR%1; return np.where(ph<duty,1.,-1.)*np.exp(-t(n)*decay)
def seq(*parts): return np.concatenate(parts)
def mix(*xs):
    n=max(len(x) for x in xs); o=np.zeros(n)
    for x in xs: o[:len(x)]+=x
    return o
def sil(d): return np.zeros(int(d*SR))
def nz(dur,decay,hp=False):
    n=int(dur*SR); x=noise(n)
    if hp: x=np.diff(x,prepend=0)
    return x*np.exp(-t(n)*decay)
def thump(dur=0.15,f0=150,f1=50):
    n=int(dur*SR); f=np.linspace(f0,f1,n); return np.sin(2*np.pi*np.cumsum(f)/SR)*np.exp(-t(n)*20)
X={
 'cursor':tone(1400,1400,0.035,0.5,60)*0.5,
 'seleccionar':seq(tone(880,880,0.04,0.5,30),tone(1320,1320,0.07,0.5,25))*0.5,
 'cancelar':seq(tone(880,880,0.04,0.5,30),tone(587,587,0.08,0.5,25))*0.5,
 'texto':tone(1000,1000,0.018,0.25,120)*0.3,
 'golpe':mix(nz(0.18,25)*0.7,thump()*0.8),
 'golpe_eficaz':seq(mix(nz(0.12,25)*0.8,thump(0.12)*0.9),mix(nz(0.2,18)*0.9,thump(0.2,200,40))),
 'golpe_poco':nz(0.12,40,True)*0.5,
 'tiembla':seq(tone(300,200,0.05,0.5,40),sil(0.05),tone(300,200,0.05,0.5,40))*0.6,
 'lanzar':tone(400,1600,0.25,0.25,6)*0.4,
 'abrir_taronja':seq(tone(600,1800,0.15,0.5,10),nz(0.25,12,True)*0.5)*0.5,
 'escapa':seq(nz(0.08,30)*0.8,tone(1200,300,0.25,0.5,6)*0.5),
 'huir':mix(tone(900,200,0.35,0.5,4)*0.3,nz(0.35,6,True)*0.3),
 'choque':thump(0.1,110,60)*0.9,
 'puerta':seq(tone(220,180,0.04,0.5,50),sil(0.05),nz(0.2,15,True)*0.4),
 'bancal':tone(300,600,0.12,0.5,15)*0.5,
 'encuentro':seq(*[tone(f,f,0.05,0.5,10) for f in (1760,1320,1760,1320,1760,1320)])*0.4,
 'exp':tone(500,1500,0.5,0.25,2)*0.3,
 'bajar_ps':tone(800,300,0.3,0.25,3)*0.3,
 'debilitado':seq(tone(600,200,0.4,0.5,3)*0.5,thump(0.2,90,40)*0.7),
 'curar_item':seq(*[tone(f,f,0.07,0.25,12) for f in (523,659,784,1047)])*0.45,
 'estado':seq(tone(400,600,0.08,0.125,10),tone(500,700,0.08,0.125,10),tone(400,600,0.08,0.125,10))*0.4,
 'subir_stat':seq(*[tone(f,f*1.2,0.06,0.5,12) for f in (400,500,600,800)])*0.4,
 'bajar_stat':seq(*[tone(f,f*0.8,0.06,0.5,12) for f in (800,600,500,400)])*0.4,
 'exclamacion':seq(tone(1568,1568,0.06,0.5,20),tone(2093,2093,0.12,0.5,14))*0.45,
 'guardar':seq(tone(784,784,0.08,0.5,15),tone(1047,1047,0.08,0.5,15),tone(1568,1568,0.15,0.5,10))*0.45,
 'petardo':mix(nz(0.3,14)*0.9,thump(0.3,240,30)*0.8),
}
if __name__=="__main__":
    for k,v in X.items():
        v=v/np.max(np.abs(v))*0.8*max(0.4,np.max(np.abs(v))) if np.max(np.abs(v))>1 else v
        save(np.clip(v,-1,1),k,OUT)
    print(len(X))
