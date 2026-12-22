import render
from PIL import Image
def save(name,cfg):
    a=render.render(cfg); im=Image.fromarray(a); im.save(name+'.png')
    bg=Image.new('RGBA',im.size,(120,184,96,255)); bg.alpha_composite(im)
    bg.resize((im.width*8,im.height*8),Image.NEAREST).save(name+'_preview.png')
save('prota_chico',dict(piel='#f0c8a0',pelo='#5a3420',gorro='#8a2030',camiseta='#7a1c2c',pantalon='#262028',zapatos='#202020',mods=[render.mocador,render.mangas]))
save('prota_chica',dict(piel='#f0c8a8',pelo='#4a2a1a',camiseta='#c8507a',pantalon='#c8507a',zapatos='#f0e0c0',mods=[render.vestido_largo,render.moños]))
ims=[Image.open(n+'_preview.png') for n in ('prota_chico','prota_chica')]
s=Image.new('RGBA',(ims[0].width*2+30,ims[0].height),(255,255,255,255)); s.paste(ims[0],(0,0)); s.paste(ims[1],(ims[0].width+30,0)); s.save('protas_preview.png')
