import render
from PIL import Image
def save(name,cfg):
    a=render.render(cfg); im=Image.fromarray(a); im.save(name+'.png')
    bg=Image.new('RGBA',im.size,(120,184,96,255)); bg.alpha_composite(im)
    bg.resize((im.width*8,im.height*8),Image.NEAREST).save(name+'_preview.png')
save('alvarito',dict(piel='#eab890',pelo='#2a1c14',barba='#2a1c14',camiseta='#26305c',pantalon='#7aa0d0',zapatos='#f0f0f0',
     mods=[render.barba_corta,render.ancho,render.movil,render.tupe,render.alto]))
save('erika',dict(piel='#f0c8a8',pelo='#3a261c',camiseta='#f4f4f4',pantalon='#2a2a30',zapatos='#f0f0f0',
     mods=[render.pelo_largo]))
