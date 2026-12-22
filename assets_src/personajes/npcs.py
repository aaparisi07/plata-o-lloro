import render, numpy as np
from PIL import Image
def save(name,cfg,scale=1):
    a=render.render(cfg); im=Image.fromarray(a)
    if scale!=1:
        # 1,5x: cada frame de 16x32 pasa a 24x48
        fr=[]
        for r in range(4):
            row=[im.crop((c*16,r*32,c*16+16,r*32+32)).resize((24,48),Image.NEAREST) for c in range(3)]
            fr.append(row)
        big=Image.new('RGBA',(72,192))
        for r in range(4):
            for c in range(3): big.paste(fr[r][c],(c*24,r*48))
        im=big
    im.save(name+'.png')
    bg=Image.new('RGBA',im.size,(120,184,96,255)); bg.alpha_composite(im)
    bg.resize((im.width*8,im.height*8),Image.NEAREST).save(name+'_preview.png')
    return name+'_preview.png'
P=[]
P.append(save('fu',dict(piel='#ecc8a0',pelo='#18141a',camiseta='#b8202a',pantalon='#2a2a30',zapatos='#202020',mods=[render.pelo_corto])))
P.append(save('santi',dict(piel='#ecc8a0',pelo='#18141a',camiseta='#f2f2f2',pantalon='#2a2a30',zapatos='#202020',mods=[render.raya_lado,render.ancho])))
P.append(save('sam',dict(piel='#c8946a',pelo='#16120f',barba='#16120f',camiseta='#2e5a3a',pantalon='#3a3e4a',zapatos='#f0f0f0',mods=[render.pelo_corto,render.barba_corta,render.alto])))
P.append(save('camarera',dict(piel='#e8b890',pelo='#3a2418',camiseta='#f4f4f4',pantalon='#1e1e22',zapatos='#202020',mods=[render.coleta,render.delantal])))
P.append(save('estanquero',dict(piel='#f0c8a8',pelo='#b8b8bc',gafas='#6a5a50',camiseta='#6a6e58',pantalon='#4a4038',zapatos='#3a2a20',mods=[render.entradas,render.gafas,render.ancho])))
P.append(save('borja',dict(piel='#f0c4a0',pelo='#f0c4a0',barba='#4a3020',camiseta='#22242a',pantalon='#3a4a78',zapatos='#202020',mods=[render.calvo,render.barba_corta,render.ancho]),scale=1.5))
ims=[Image.open(p) for p in P]
H=max(i.height for i in ims); W=sum(i.width for i in ims)+30*5
s=Image.new('RGBA',(W,H),(255,255,255,255)); x=0
for i in ims: s.paste(i,(x,H-i.height)); x+=i.width+30
s.save('npcs_preview.png')
