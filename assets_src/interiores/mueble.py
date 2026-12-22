"""Recorta una hoja de muebles de Copilot (cuadrícula, fondo blanco). Uso: mueble.py img salida nombre:anchoCasillas,..."""
import sys, numpy as np
from PIL import Image
from scipy import ndimage
import os; BIG=int(os.environ.get("BIG","1500"))
src,out,spec=sys.argv[1],sys.argv[2],sys.argv[3].split(',')
names=[s.split(':')[0] for s in spec]; tiles=[float(s.split(':')[1]) for s in spec]
im0=Image.open(src).convert('RGBA'); im=Image.new('RGBA',im0.size,(255,255,255,255)); im.alpha_composite(im0); im=im.convert('RGB')
a=np.asarray(im).astype(int)
white=a.min(2)>235
lab,n=ndimage.label(white); border=set(np.unique(np.r_[lab[0],lab[-1],lab[:,0],lab[:,-1]]))-{0}
sz=ndimage.sum(white,lab,range(1,n+1)); big={i+1 for i,v in enumerate(sz) if v>BIG}
bg=np.isin(lab,list(border|big)); light=a.min(2)>190
for _ in range(3): bg=bg|(ndimage.binary_dilation(bg)&light)
fg=ndimage.binary_opening(~bg,iterations=1)
lab2,_=ndimage.label(ndimage.binary_dilation(fg,iterations=4))
objs=ndimage.find_objects(lab2)
allc=sorted([(s,(s[0].stop-s[0].start)*(s[1].stop-s[1].start),i+1) for i,s in enumerate(objs)],key=lambda t:-t[1])
main=[[c[0],[c[2]]] for c in allc[:len(names)]]
for s2,_,lid in allc[len(names):]:
    def gap(m):
        q=m[0]; gx=max(0,q[1].start-s2[1].stop,s2[1].start-q[1].stop); gy=max(0,q[0].start-s2[0].stop,s2[0].start-q[0].stop); return (gx*gx+gy*gy)**.5
    d=[gap(m) for m in main]; j=int(np.argmin(d))
    if d[j]<40:
        q=main[j][0]; main[j][0]=(slice(min(q[0].start,s2[0].start),max(q[0].stop,s2[0].stop)),slice(min(q[1].start,s2[1].start),max(q[1].stop,s2[1].stop))); main[j][1].append(lid)
# ordenar por filas
H=a.shape[0]
main.sort(key=lambda m:(m[0][0].start+m[0][0].stop)/2)
rows=[]; 
for m in main:
    cy=(m[0][0].start+m[0][0].stop)/2
    if rows and abs(cy-rows[-1][0])<H*0.12: rows[-1][1].append(m)
    else: rows.append([cy,[m]])
ordered=[m for _,r in rows for m in sorted(r,key=lambda m:m[0][1].start)]
res=[]
for (s,ids),name,t in zip(ordered,names,tiles):
    crop=im.crop((s[1].start,s[0].start,s[1].stop,s[0].stop)).convert('RGBA')
    crop.putalpha(Image.fromarray(((fg[s]&np.isin(lab2[s],ids))*255).astype(np.uint8)))
    W=round(t*16); k=W/crop.width; Hh=max(1,round(crop.height*k))
    sm=crop.resize((W,Hh),Image.BOX); al=np.asarray(sm)[:,:,3]
    rgb=sm.convert('RGB').quantize(48,method=Image.Quantize.FASTOCTREE).convert('RGBA')
    rgb.putalpha(Image.fromarray(np.where(al>140,255,0).astype(np.uint8)))
    rgb.save(f'{out}/{name}.png'); res.append((name,rgb))
pw=sum(r.width for _,r in res)+4*len(res)+4; ph=max(r.height for _,r in res)+8
pv=Image.new('RGBA',(pw,ph),(200,200,190,255)); x=4
for _,r in res: pv.alpha_composite(r,(x,ph-4-r.height)); x+=r.width+4
pv.resize((pv.width*3,pv.height*3),Image.NEAREST).save(f'{out}/_preview_{names[0]}.png')
print([(n,r.size) for n,r in res])
