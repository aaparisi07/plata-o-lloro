import render
from PIL import Image
def save(name,cfg):
    a=render.render(cfg); im=Image.fromarray(a); im.save('ruta_'+name+'.png'); return im
C={
 'madre':dict(piel='#f0c8a8',pelo='#5a3a28',camiseta='#c06a8a',pantalon='#3a3a5a',zapatos='#3a2a20',mods=[render.pelo_largo]),
 'xiquet':dict(piel='#f4d0b0',pelo='#6a4028',camiseta='#3a8adc',pantalon='#2a5a9a',zapatos='#f0f0f0',mods=[render.bajito,render.gorro],gorro='#e04040'),
 'iaia':dict(piel='#f0c8a8',pelo='#d8d8dc',camiseta='#6a4a6a',pantalon='#4a3a4a',zapatos='#2a2020',gafas='#8a7a6a',mods=[render.bajito,render.gafas,render.vestido_largo]),
 'faller':dict(piel='#f0c4a0',pelo='#3a2a20',gorro='#2a2630',camiseta='#3a5a3a',pantalon='#262028',zapatos='#202020',mods=[render.mocador,render.mangas,render.faja]),
 'fallera':dict(piel='#f0c8a8',pelo='#3a2418',camiseta='#6aa0d0',pantalon='#6aa0d0',zapatos='#f0e0c0',mods=[render.vestido_largo,render.moños]),
 'pescador':dict(piel='#e0b088',pelo='#5a5a5a',barba='#6a6a6a',gorro='#e8e0c8',camiseta='#5a6a3a',pantalon='#4a4a3a',zapatos='#3a2a20',mods=[render.gorro,render.barba_corta]),
 'runner':dict(piel='#f0c8a0',pelo='#2a1a14',camiseta='#f0e040',pantalon='#202028',zapatos='#e04040',mods=[render.delgado]),
 'llaurador':dict(piel='#d8a078',pelo='#4a3a2a',gorro='#d8c070',camiseta='#8a6a4a',pantalon='#3a4a6a',zapatos='#3a2a20',mods=[render.gorro]),
 'musico':dict(piel='#f0c8a8',pelo='#2a2020',gorro='#1a2a5a',camiseta='#1a2a5a',pantalon='#1a1a2a',zapatos='#101010',mods=[render.gorro]),
 'estudiant':dict(piel='#f0c8a8',pelo='#8a5a30',camiseta='#c84040',pantalon='#3a4a7a',zapatos='#f0f0f0',gafas='#3a3a40',mods=[render.gafas]),
 'futbolista':dict(piel='#e8b890',pelo='#2a1a14',camiseta='#f4f4f4',pantalon='#202028',zapatos='#202020',mods=[]),
 'recluta_visto':dict(piel='#f0c4a0',pelo='#5a3420',camiseta='#f08a20',pantalon='#262028',zapatos='#202020',mods=[render.tirantes]),
 'turista':dict(piel='#f4a088',pelo='#e8c070',gorro='#f0f0f0',camiseta='#40b0a0',pantalon='#e8d8b0',zapatos='#a06a40',mods=[render.gorro,render.gafas_sol]),
}
ims=[save(n,c) for n,c in C.items()]
W=ims[0].width; o=Image.new('RGBA',(len(ims)*(W+4),ims[0].height//4+4),(120,184,96,255))
for i,im in enumerate(ims): o.alpha_composite(im.crop((0,0,W,32)),(i*(W+4)+2,2))
o.resize((o.width*6,o.height*6),Image.NEAREST).save('ruta_npcs_preview.png')
