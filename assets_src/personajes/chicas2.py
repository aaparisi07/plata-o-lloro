import render
from PIL import Image
def save(name,cfg):
    a=render.render(cfg); im=Image.fromarray(a); im.save(name+'.png')
    bg=Image.new('RGBA',im.size,(120,184,96,255)); bg.alpha_composite(im)
    bg.resize((im.width*8,im.height*8),Image.NEAREST).save(name+'_preview.png')
save('isa',dict(piel='#f4d4c0',pelo='#d8a060',mechas='#ecc488',camiseta='#5a3a42',pantalon='#2a2a34',zapatos='#f0f0f0',
     mods=[render.pelo_largo,render.puntas_claras]))
save('nerea',dict(piel='#f0c8a8',pelo='#2a1a14',camiseta='#c8283a',pantalon='#c8283a',zapatos='#d8b040',
     mods=[render.pelo_largo,render.vestido_largo]))
save('irene',dict(piel='#f0c8a8',pelo='#2a1a16',gafas='#a07858',camiseta='#fbfbf6',pantalon='#fbfbf6',zapatos='#f0f0f0',
     mods=[render.pelo_largo,render.gafas,render.vestido_largo,render.velo]))
ims=[Image.open(n+'_preview.png') for n in ('isa','nerea','irene')]
W=sum(i.width for i in ims)+60; s=Image.new('RGBA',(W,ims[0].height),(255,255,255,255)); x=0
for i in ims: s.paste(i,(x,0)); x+=i.width+30
s.save('chicas2_preview.png')
