import render
from PIL import Image
cfg=dict(piel='#f0c4a0',pelo='#8a8a8a',barba='#b07a40',gafas='#2a2228',camiseta='#262028',pantalon='#262028',zapatos='#202020',gorro='#2a2630',mods=[render.ancho,render.mocador,render.mangas,render.barba,render.gafas,render.faja])
a=render.render(cfg); im=Image.fromarray(a); im.save('fredy.png')
bg=Image.new('RGBA',im.size,(120,184,96,255)); bg.alpha_composite(im); bg.resize((im.width*8,im.height*8),Image.NEAREST).save('fredy_preview.png')
