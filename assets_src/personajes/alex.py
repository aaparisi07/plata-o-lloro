import render
from PIL import Image
cfg=dict(pelo='#b08050',barba='#c8a060',camiseta='#8ec8e8',pantalon='#3c5a8c',gorro='#f2eee2',mods=[render.bajito,render.barba,render.gorro])
a=render.render(cfg)
im=Image.fromarray(a); im.save('alex.png')
bg=Image.new('RGBA',im.size,(120,184,96,255)); bg.alpha_composite(im)
bg.resize((im.width*8,im.height*8),Image.NEAREST).save('alex_preview.png')
