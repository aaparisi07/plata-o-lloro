# Efectos del acto 2 y 3 (mangueras, avión, pesca, ritmo de Villa, mascletà, campana, notificaciones)
import sys; sys.path.insert(0,''+__import__('os').path.dirname(__file__))
from sfx import *  # noqa (solo usa las funciones; no regenera los del pack 1)
import numpy as np
from chip import SR,save
OUT='/home/claude/plata-o-lloro/public/assets/audio/aventura/sfx'
rng=np.random.default_rng(7)
def lp(x,k):
    return np.convolve(x,np.ones(k)/k,'same')
def fade(x,a=0.02,r=0.05):
    n=len(x); e=np.ones(n); ia=int(a*SR); ir=int(r*SR)
    e[:ia]=np.linspace(0,1,ia); e[n-ir:]=np.linspace(1,0,ir); return x*e
def sine(f0,f1,dur,decay):
    n=int(dur*SR); f=np.linspace(f0,f1,n); return np.sin(2*np.pi*np.cumsum(f)/SR)*np.exp(-t(n)*decay)
def bell(f,dur=2.5):
    return sum(a*sine(f*r,f*r,dur,d) for r,a,d in ((1,1,1.5),(2.0,0.5,2.5),(2.76,0.4,3),(5.4,0.25,5),(0.5,0.35,1)))
# manguera: chorro de agua (ruido filtrado con pulsos), 1,2 s, pensado para repetirse
n=int(1.2*SR); w=rng.uniform(-1,1,n); w=w-lp(w,6); mod=0.7+0.3*np.sin(2*np.pi*9*t(n))
manguera=fade(w*mod*0.5,0.05,0.15)
# avión: rumor que pasa (sube y baja), 4 s
n=int(4*SR); r=lp(rng.uniform(-1,1,n),40)*6; env_=np.sin(np.pi*t(n)/4)**2
hum=sum(np.sin(2*np.pi*np.cumsum(np.linspace(f*1.06,f*0.94,n))/SR)*0.15 for f in (110,165,220))
avion=(r+hum)*env_*0.6
# acople: pitido que sube de golpe
n=int(0.7*SR); f=np.linspace(2200,3400,n)+60*np.sin(2*np.pi*7*t(n))
acople=np.sin(2*np.pi*np.cumsum(f)/SR)*np.minimum(1,t(n)*12)*np.exp(-np.maximum(0,t(n)-0.5)*20)*0.5
# ritmo: acierto y fallo del puzle de Villa
ritmo_ok=seq(tone(1047,1047,0.05,0.25,25),tone(1568,1568,0.08,0.25,20))*0.45
ritmo_fallo=tone(220,110,0.18,0.5,10)*0.5
metronomo=tone(1800,1800,0.03,0.5,80)*0.4
# pesca
lanzar_cana=seq(tone(300,1200,0.18,0.125,4)*0.3,sil(0.25),nz(0.15,25,True)*0.4)
picada=seq(tone(1200,1200,0.04,0.5,30),sil(0.06),tone(1200,1200,0.04,0.5,30),sil(0.1),nz(0.25,14,True)*0.5)*0.6
chapoteo=mix(nz(0.35,10,True)*0.5,tone(600,200,0.2,0.5,12)*0.2)
palanca=seq(thump(0.08,180,90)*0.8,sil(0.04),tone(500,300,0.06,0.5,30)*0.4,thump(0.1,120,60)*0.7)
pasarela=seq(tone(200,150,0.35,0.5,3)*0.3,thump(0.12,100,50)*0.8)
# mascletà: explosión grande, traca (ráfaga que acelera y acaba en golpe), aviso de franja
pum=mix(nz(0.7,6)*0.9,thump(0.5,200,25)*1.0,nz(0.15,30,True)*0.6)
parts=[]; d=0.22
while d>0.035:
    parts+= [mix(nz(0.08,40,True)*0.7,thump(0.05,300,120)*0.5),sil(d)]; d*=0.9
traca=seq(*parts,sil(0.1),pum)
aviso_franja=seq(*[tone(880,880,0.06,0.5,20),sil(0.06)]*3)*0.45
# campana del Micalet
campana=bell(196)*0.5
# 200 notificaciones: dings que se aceleran y se pisan
nt=np.zeros(int(3.2*SR)); pos=0.0; gap=0.25
for i in range(90):
    p=int(pos*SR); f=rng.choice([1319,1568,1760,2093]); dg=seq(tone(f,f,0.05,0.5,25),tone(f*1.5,f*1.5,0.08,0.5,20))*0.25
    nt[p:p+len(dg)]+=dg[:len(nt)-p]; pos+=gap; gap=max(0.018,gap*0.94)
    if pos>3.0: break
notificaciones=nt
Y=dict(manguera=manguera,avion=avion,acople=acople,ritmo_ok=ritmo_ok,ritmo_fallo=ritmo_fallo,metronomo=metronomo,
 lanzar_cana=lanzar_cana,picada=picada,chapoteo=chapoteo,palanca=palanca,pasarela=pasarela,pum=pum,traca=traca,
 aviso_franja=aviso_franja,campana=campana,notificaciones=notificaciones)
for k,v in Y.items():
    m=np.max(np.abs(v)); v=v/m*0.8 if m>0.8 else v
    save(np.clip(v,-1,1),k,OUT)
print(len(Y))
