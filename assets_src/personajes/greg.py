import render
from PIL import Image
def save(name,cfg):
    a=render.render(cfg); im=Image.fromarray(a); im.save(name+'.png')
    bg=Image.new('RGBA',im.size,(120,184,96,255)); bg.alpha_composite(im)
    bg.resize((im.width*8,im.height*8),Image.NEAREST).save(name+'_preview.png')
save('gregor',dict(piel='#f0c4a0',pelo='#6a4228',barba='#6a4228',camiseta='#26262c',raya='#9a9aa0',pantalon='#222226',zapatos='#202020',
     mods=[render.barba_larga,render.gafas_sol,render.cuadros,render.rinonera]))
save('sonia',dict(piel='#f0c8a8',pelo='#2e1a14',mechas='#8a3a20',camiseta='#4a3e30',pantalon='#6a6a70',zapatos='#5a6038',
     mods=[render.rizado,render.gafas_sol]))
a=Image.open('gregor_preview.png');b=Image.open('sonia_preview.png')
s=Image.new('RGBA',(a.width+b.width+40,a.height),(255,255,255,255));s.paste(a,(0,0));s.paste(b,(a.width+40,0));s.save('greg_sonia_preview.png')
