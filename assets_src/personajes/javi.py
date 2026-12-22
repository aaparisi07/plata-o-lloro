import render
from PIL import Image
cfg=dict(piel='#f0c8a8',pelo='#2a1c16',camiseta='#f08a30',pantalon='#2c3448',zapatos='#202020',
     mods=[render.flequillo,render.ancho,render.tirantes])
a=render.render(cfg); im=Image.fromarray(a); im.save('javi.png')
bg=Image.new('RGBA',im.size,(120,184,96,255)); bg.alpha_composite(im)
bg.resize((im.width*8,im.height*8),Image.NEAREST).save('javi_preview.png')
