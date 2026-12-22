import render
from PIL import Image
cfg=dict(piel='#f4d2bc',pelo='#8a3e22',gafas='#5a4048',camiseta='#4a2e26',pantalon='#1e1e22',zapatos='#202020',
     mods=[render.pelo_largo,render.gafas])
a=render.render(cfg); im=Image.fromarray(a); im.save('sandra.png')
bg=Image.new('RGBA',im.size,(120,184,96,255)); bg.alpha_composite(im)
bg.resize((im.width*8,im.height*8),Image.NEAREST).save('sandra_preview.png')
