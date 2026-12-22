import render
from PIL import Image
cfg=dict(piel='#e0a878',pelo='#3a2618',barba='#3a2618',camiseta='#7a7a58',pantalon='#2e3440',
         mods=[render.entradas,render.barba_corta,render.gafas,render.ancho])
a=render.render(cfg); im=Image.fromarray(a); im.save('felix.png')
bg=Image.new('RGBA',im.size,(120,184,96,255)); bg.alpha_composite(im)
bg.resize((im.width*8,im.height*8),Image.NEAREST).save('felix_preview.png')
