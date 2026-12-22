import render
from PIL import Image
def save(name,cfg):
    a=render.render(cfg); im=Image.fromarray(a); im.save(name+'.png')
    bg=Image.new('RGBA',im.size,(120,184,96,255)); bg.alpha_composite(im)
    bg.resize((im.width*8,im.height*8),Image.NEAREST).save(name+'_preview.png')
save('alex',dict(piel='#f0c4a0',pelo='#6a4a30',barba='#8a6a48',camiseta='#f2ecdc',pantalon='#6a8cc0',zapatos='#f0f0f0',
     mods=[render.pelo_corto,render.barba_corta,render.sudadera,render.bajito]))
save('joseja',dict(piel='#e8b890',pelo='#2a1e18',barba='#2a1e18',camiseta='#26305a',pantalon='#3a3a44',zapatos='#202020',
     mods=[render.pelo_corto,render.barba,render.gafas_sol,render.ancho,render.alto]))
