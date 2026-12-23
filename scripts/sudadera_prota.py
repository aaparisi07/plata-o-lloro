# La Sudadera Rinoseronte (fase 11): copia de las hojas del prota (32×32) con la camiseta en verde oscuro.
# Cambia solo los colores de la ropa (la camisa clara del chico, el naranja del vestido de la chica) y deja la piel y el pelo.
# Uso: python3 scripts/sudadera_prota.py  → public/assets/sprites/personajes32/prota_*_sudadera.png
import colorsys
from PIL import Image
D='public/assets/sprites/personajes32/'
def es_ropa(n,r,g,b,y):
    h,s,v=colorsys.rgb_to_hsv(r/255,g/255,b/255)
    if n=='prota_chico': return s<0.32 and v>0.62 and 17<=y%32<=24   # la camisa clara (sin la cara)
    return 0.07<h<0.12 and s>0.55 and v>0.8                 # el vestido naranja
for n in ('prota_chico','prota_chica'):
    im=Image.open(D+n+'.png').convert('RGBA'); px=im.load()
    for y in range(im.height):
        for x in range(im.width):
            r,g,b,a=px[x,y]
            if a and es_ropa(n,r,g,b,y):
                v=max(r,g,b)/255
                px[x,y]=(int(30+40*v),int(70+70*v),int(40+35*v),a)
    im.save(D+n+'_sudadera.png')
    im.resize((im.width*4,im.height*4),Image.NEAREST).save(f'/tmp/claude-0/s/721872680024/scratchpad/{n}_sud.png')
    Image.open(D+n+'.png').resize((im.width*4,im.height*4),Image.NEAREST).save(f'/tmp/claude-0/s/721872680024/scratchpad/{n}_orig.png')
