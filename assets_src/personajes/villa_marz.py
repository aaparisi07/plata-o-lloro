import render
from PIL import Image
def save(name,cfg):
    a=render.render(cfg); im=Image.fromarray(a); im.save(name+'.png')
    bg=Image.new('RGBA',im.size,(120,184,96,255)); bg.alpha_composite(im)
    bg.resize((im.width*8,im.height*8),Image.NEAREST).save(name+'_preview.png')
save('villa',dict(piel='#f0c4a0',pelo='#f0dca0',barba='#d8b070',camiseta='#232326',collar='#c8ccd4',pantalon='#34466c',zapatos='#f0f0f0',
     mods=[render.pelo_corto,render.barba_corta,render.collar,render.aro,render.ancho]))
save('marz',dict(piel='#e8bc98',pelo='#1a1210',mechas='#3a2a24',barba='#1a1210',camiseta='#1c1c1e',pantalon='#222226',zapatos='#202020',
     mods=[render.rizado_corto,render.barba,render.rinonera]))
a=Image.open('villa_preview.png');b=Image.open('marz_preview.png')
s=Image.new('RGBA',(a.width+b.width+40,a.height),(255,255,255,255));s.paste(a,(0,0));s.paste(b,(a.width+40,0));s.save('villa_marz_preview.png')
