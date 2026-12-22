import render
from PIL import Image
def save(name,cfg):
    a=render.render(cfg); im=Image.fromarray(a); im.save(name+'.png')
    bg=Image.new('RGBA',im.size,(120,184,96,255)); bg.alpha_composite(im)
    bg.resize((im.width*8,im.height*8),Image.NEAREST).save(name+'_preview.png')
save('marta',dict(piel='#f4d0b4',pelo='#3a2218',camiseta='#9ad83a',pantalon='#2a3448',zapatos='#f0f0f0',mods=[render.pelo_largo]))
save('ra',dict(piel='#e0b088',pelo='#1e1814',barba='#1e1814',camiseta='#f4f4f4',pantalon='#20283c',zapatos='#202020',
     mods=[render.pelo_corto,render.barba_corta,render.aro,render.madrid,render.alto]))
a=Image.open('marta_preview.png');b=Image.open('ra_preview.png')
s=Image.new('RGBA',(a.width+b.width+40,a.height),(255,255,255,255));s.paste(a,(0,0));s.paste(b,(a.width+40,0));s.save('marta_ra_preview.png')
