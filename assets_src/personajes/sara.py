import render
from PIL import Image
cfg=dict(piel='#f0c4a0',pelo='#7a5a3a',mechas='#e0c080',camiseta='#f6f6f6',pantalon='#d8cfb8',zapatos='#f0f0f0',
     mods=[render.pelo_largo,render.puntas_claras,render.tirantes])
a=render.render(cfg); im=Image.fromarray(a); im.save('sara.png')
bg=Image.new('RGBA',im.size,(120,184,96,255)); bg.alpha_composite(im)
bg.resize((im.width*8,im.height*8),Image.NEAREST).save('sara_preview.png')
