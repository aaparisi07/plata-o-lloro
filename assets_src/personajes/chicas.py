import render
from PIL import Image
def save(name,cfg):
    a=render.render(cfg); im=Image.fromarray(a); im.save(name+'.png')
    bg=Image.new('RGBA',im.size,(120,184,96,255)); bg.alpha_composite(im)
    bg.resize((im.width*8,im.height*8),Image.NEAREST).save(name+'_preview.png')
save('sonia',dict(piel='#f0c8b0',pelo='#161012',mechas='#3a2a2a',camiseta='#4a1e2a',raya='#f0eaea',pantalon='#24242c',zapatos='#202020',
     mods=[render.rizado,render.lunares]))
save('claudia',dict(piel='#e8b898',pelo='#3a2418',mechas='#9a6a44',camiseta='#1c1c20',pantalon='#f2f2f2',zapatos='#f0f0f0',
     mods=[render.pelo_largo,render.puntas_claras]))
a=Image.open('sonia_preview.png');b=Image.open('claudia_preview.png')
s=Image.new('RGBA',(a.width+b.width+40,a.height),(255,255,255,255));s.paste(a,(0,0));s.paste(b,(a.width+40,0));s.save('sonia_claudia_preview.png')
