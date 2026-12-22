import render
from PIL import Image
cfg=dict(piel='#f0c8a8',pelo='#2e1e16',mechas='#4a3426',barba='#2e1e16',camiseta='#f6f0dc',pantalon='#f6f0dc',zapatos='#202020',
     mods=[render.rizado_corto,render.barba_corta,render.fallero])
a=render.render(cfg); im=Image.fromarray(a); im.save('fran.png')
bg=Image.new('RGBA',im.size,(120,184,96,255)); bg.alpha_composite(im)
bg.resize((im.width*8,im.height*8),Image.NEAREST).save('fran_preview.png')
