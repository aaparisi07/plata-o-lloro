import render
from PIL import Image
def save(name,cfg):
    a=render.render(cfg); im=Image.fromarray(a); im.save(name+'.png')
    bg=Image.new('RGBA',im.size,(120,184,96,255)); bg.alpha_composite(im)
    bg.resize((im.width*8,im.height*8),Image.NEAREST).save(name+'_preview.png')
save('ra',dict(piel='#e8bc98',pelo='#1e1814',barba='#1e1814',camiseta='#f4f4f4',pantalon='#20283c',zapatos='#202020',
     mods=[render.raya_lado,render.barba_corta,render.madrid,render.alto]))
save('villa',dict(piel='#f0c4a0',pelo='#8a6040',barba='#8a6040',camiseta='#f4f4f4',collar='#8a8e98',pantalon='#3c4a6c',zapatos='#f0f0f0',
     mods=[render.pelo_corto,render.barba_corta,render.collar,render.aro,render.ancho]))
save('juan',dict(piel='#f0c4a0',pelo='#3a2a20',camiseta='#f0e6c8',pantalon='#6a5a48',zapatos='#8a5a30',
     mods=[render.delgado]))
save('cis',dict(piel='#f0c8a8',pelo='#a07848',camiseta='#3ab0b0',pantalon='#3ab0b0',zapatos='#f0f0f0',
     mods=[render.tupe,render.pijama,render.delgado,render.alto]))
ims=[Image.open(n+'_preview.png') for n in ('ra','villa','juan','cis')]
W=sum(i.width for i in ims)+30*3; s=Image.new('RGBA',(W,ims[0].height),(255,255,255,255)); x=0
for i in ims: s.paste(i,(x,0)); x+=i.width+30
s.save('resto_preview.png')
