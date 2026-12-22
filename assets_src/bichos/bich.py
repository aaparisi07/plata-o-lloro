"""Recorta una línea evolutiva de una imagen de Copilot (fondo blanco) y saca sprites de 96x96."""
import sys, numpy as np
from PIL import Image
from scipy import ndimage
def run(src, names, out, sizes=None, colors=64):
    im0=Image.open(src).convert('RGBA'); im=Image.new('RGBA',im0.size,(255,255,255,255)); im.alpha_composite(im0); im=im.convert('RGB'); a=np.asarray(im).astype(int)
    white=(a.min(2)>235)
    # fondo = blanco conectado con los bordes
    lab,n=ndimage.label(white); border=set(np.unique(np.r_[lab[0],lab[-1],lab[:,0],lab[:,-1]]))-{0}
    sizes_=ndimage.sum(white,lab,range(1,n+1))
    big={i+1 for i,v in enumerate(sizes_) if v>400}   # huecos blancos grandes dentro del bicho (p. ej. dentro de una curva) también son fondo
    bg=np.isin(lab,list(border|big))
    light=a.min(2)>190
    for _ in range(3): bg=bg|(ndimage.binary_dilation(bg)&light)   # quita el halo claro del borde
    fg=~bg
    fg=ndimage.binary_opening(fg,iterations=1)
    lab2,n2=ndimage.label(ndimage.binary_dilation(fg,iterations=3))
    objs=ndimage.find_objects(lab2)
    allc=sorted([(s,(s[0].stop-s[0].start)*(s[1].stop-s[1].start),i+1) for i,s in enumerate(objs)],key=lambda t:-t[1])
    main=[[c[0],[c[2]]] for c in allc[:len(names)]]
    # chispas, rayos, vapor...: se pegan al bicho más cercano
    for s2,_,lid in allc[len(names):]:
        def gap(m):
            a=m[0]; gx=max(0,a[1].start-s2[1].stop,s2[1].start-a[1].stop); gy=max(0,a[0].start-s2[0].stop,s2[0].start-a[0].stop)
            return (gx*gx+gy*gy)**.5
        d=[gap(m) for m in main]
        j=int(np.argmin(d))
        if d[j]<80:
            s1=main[j][0]
            main[j][0]=(slice(min(s1[0].start,s2[0].start),max(s1[0].stop,s2[0].stop)),slice(min(s1[1].start,s2[1].start),max(s1[1].stop,s2[1].stop)))
            main[j][1].append(lid)
    comps=sorted([tuple(m) for m in main],key=lambda t:t[0][1].start)
    res=[]
    tgt={1:[94],2:[72,94],3:[62,80,94]}[len(names)] if not sizes else sizes
    for i,((s,ids),name) in enumerate(zip(comps,names)):
        k=tgt[i]/max(s[0].stop-s[0].start,s[1].stop-s[1].start)
        crop=im.crop((s[1].start,s[0].start,s[1].stop,s[0].stop)).convert('RGBA')
        m=Image.fromarray(((fg[s]&np.isin(lab2[s],ids))*255).astype(np.uint8))
        crop.putalpha(m)
        w,h=crop.size; nw,nh=max(1,round(w*k)),max(1,round(h*k))
        small=crop.resize((nw,nh),Image.BOX)
        al=np.asarray(small)[:,:,3]
        rgb=small.convert('RGB').quantize(colors,method=Image.Quantize.FASTOCTREE).convert('RGB')
        o=Image.new('RGBA',(96,96),(0,0,0,0))
        t=rgb.convert('RGBA'); t.putalpha(Image.fromarray(np.where(al>140,255,0).astype(np.uint8)))
        o.paste(t,((96-nw)//2,94-nh),t)   # apoyados abajo
        o.save(f'{out}/{name}.png'); res.append(o)
    # vista previa
    pv=Image.new('RGBA',(len(res)*100,100),(236,236,236,255))
    for i,r in enumerate(res): pv.alpha_composite(r,(i*100+2,2))
    pv.resize((pv.width*4,pv.height*4),Image.NEAREST).save(f'{out}/_preview_{names[0]}.png')
if __name__=='__main__':
    run(sys.argv[1],sys.argv[3].split(','),sys.argv[2],[int(x) for x in sys.argv[4].split(',')] if len(sys.argv)>4 else None)
