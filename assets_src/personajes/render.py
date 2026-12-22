import numpy as np, copy
from PIL import Image
import base
def hexc(h): h=h.lstrip('#'); return tuple(int(h[i:i+2],16) for i in (0,2,4))
def shade(c,f): return tuple(max(0,min(255,int(v*f))) for v in c)
def render(cfg):
    fr=base.frames()
    pal={'O':(40,28,28),'S':hexc(cfg.get('piel','#f0c8a0')),'E':(30,24,24),'M':shade(hexc(cfg.get('piel','#f0c8a0')),0.75),
         'H':hexc(cfg['pelo']),'T':hexc(cfg['camiseta']),'P':hexc(cfg.get('pantalon','#3a4a78')),'F':hexc(cfg.get('zapatos','#2a2a2a'))}
    pal['s']=shade(pal['S'],0.85); pal['A']=pal['S']; pal['t']=shade(pal['T'],0.78); pal['p']=shade(pal['P'],0.75)
    pal['B']=hexc(cfg.get('barba',cfg['pelo'])); pal['G']=(200,220,240); pal['C']=hexc(cfg.get('collar','#d8d8e0'))
    pal['g']=hexc(cfg.get('gafas','#9696a0')); pal['n']=(30,30,40); pal['w']=hexc(cfg.get('raya','#e8e8e8')); pal['W']=(244,244,244); pal['r']=(50,50,56); pal['l']=hexc(cfg.get('mechas',cfg['pelo'])); pal['e']=hexc(cfg.get('logo','#1e4a30')); pal['Y']=(230,190,60); pal['m']=(90,50,140); pal['v']=(170,196,224); pal['V']=(210,224,240); pal['q']=(120,130,170); pal['b']=tuple((a*2+b)//3 for a,b in zip(pal['S'],pal['B']))
    pal['h']=hexc(cfg.get('gorro','#f4f0e6')); pal['k']=shade(pal['h'],0.8)
    sheet=[]
    for d in ('down','left','up'):
        row=[]
        for g in fr[d]:
            g=copy.deepcopy(g)
            for fn in cfg.get('mods',[]): fn(g,d)
            img=np.zeros((32,16,4),np.uint8)
            for y in range(32):
                for x in range(16):
                    c=g[y][x]
                    if c!='.': img[y,x]=pal[c]+(255,)
            row.append(img)
        sheet.append(row)
    # right = espejo de left
    sheet.insert(1,[im[:,::-1] for im in sheet[1]])   # fila 1 = izquierda (espejo), fila 2 = derecha
    rows=[np.concatenate(r,axis=1) for r in sheet]   # orden: down,left,right,up
    return np.concatenate(rows,axis=0)
# ---- modificadores ----
def barba(g,d):
    if d=='down':
        for y,xs in [(12,range(4,12)),(13,range(4,12)),(14,range(5,11)),(15,range(6,10))]:
            for x in xs:
                if g[y][x] in 'SsM' and not (y==12 and 5<x<10): g[y][x]='B'
        g[14][7]='M'; g[14][8]='M'
    elif d=='left':
        for y,xs in [(13,range(7,13)),(14,range(6,12)),(15,range(6,11))]:
            for x in xs:
                if g[y][x] in 'SsM': g[y][x]='B'
        g[14][10]='M'
def gorro(g,d):
    rows={'down':[".....hhhhhh.....","....hhhhhhhh....","...hhhhhhhhhh...","..kkkkkkkkkkkk.."],
          'up':[".....hhhhhh.....","....hhhhhhhh....","...hhhhhhhhhh...","..kkkkkkkkkkkk.."],
          'left':[".....hhhhhh.....","....hhhhhhhh....","...hhhhhhhhhh...","..kkkkkkkkkkkk.."]}[d]
    for i,r in enumerate(rows):
        y=4+i
        for x,c in enumerate(r):
            if c!='.': g[y][x]=c
    for x in range(16):
        if g[3][x]=='.' and g[4][x]=='h': pass
    # contorno arriba del gorro
    for x in range(5,11): g[3][x]='O'
def bajito(g,d):
    # quita una fila del torso (más bajo): desplaza la cabeza 1px abajo
    for y in range(20,1,-1): g[y]=g[y-1][:]
    g[1]=list('.'*16)

def ancho(g,d):
    """Torso 1px más ancho por cada lado (anchote). Solo de frente y de espaldas."""
    if d=='left': return
    for y in range(16,23):
        r=g[y]; s=''.join(r)
        L=s.find('O'); R=s.rfind('O')
        if L<=0 or R>=15: continue
        new=['.']*16
        for x in range(16):
            if r[x]=='.': continue
            nx = x-1 if x<8 else x+1
            new[nx]=r[x]
        # rellenar huecos interiores con el color de dentro
        for x in range(1,15):
            if new[x]=='.' and new[x-1] not in '.O' : new[x]=new[x-1]
        g[y]=new
def gafas(g,d):
    if d=='down':
        for x in (4,6,9,11): g[11][x]='g'
        for x in (5,10): g[10][x]='g'
        g[11][7]='g'; g[11][8]='g'
    elif d=='left':
        for y in (11,12):
            for x in (9,11): g[y][x]='g'
        g[11][12]='g'
def entradas(g,d):
    """Pelo corto con la frente despejada."""
    if d=='down':
        for x in range(5,11): g[9][x]='S'
        g[8][6]='S'; g[8][9]='S'
def barba_corta(g,d):
    """Barba de pocos días (color 'b', mezcla de piel y pelo)."""
    if d=='down':
        for y,xs in [(13,(4,5,10,11)),(14,range(5,11)),(15,range(6,10))]:
            for x in xs:
                if g[y][x] in 'SsM': g[y][x]='b'
    elif d=='left':
        for y,xs in [(14,range(7,12)),(15,range(6,11))]:
            for x in xs:
                if g[y][x] in 'SsM': g[y][x]='b'

def alto(g,d):
    """1px más alto: sube cabeza y torso, alarga piernas."""
    for y in range(0,25): g[y]=g[y+1][:]
    g[24]=g[25][:]
def tupe(g,d):
    """Tupé: pelo levantado por encima de la cabeza."""
    top={'down':[".....OOOOOOO....","....OHHHHHHHO...","...OHHHHHHHHHO.."],
         'up':["....OOOOOOO.....","...OHHHHHHHO....","..OHHHHHHHHHO..."],
         'left':["......OOOOOOO...",".....OHHHHHHHO..","....OHHHHHHHHHO."]}[d]
    # localizar la primera fila con 'O' de la cabeza
    y0=next(y for y in range(32) if 'O' in g[y])
    for i,r in enumerate(top):
        y=y0-2+i
        if y<0: continue
        for x,c in enumerate(r):
            if c!='.': g[y][x]=c
    # el borde superior original pasa a ser pelo
    for x in range(16):
        if g[y0][x]=='O' and g[y0+1][x]=='H': g[y0][x]='H'
def movil(g,d):
    y=next(y for y in range(31,0,-1) if g[y][2]=='O' or g[y][13]=='O' or 'A' in g[y])
    if d=='down':
        # en la mano derecha (lado derecho de la imagen)
        for yy in range(32):
            if g[yy][12]=='S' and g[yy][13]=='O': 
                g[yy-1][12]='n'; g[yy-1][13]='n'; g[yy][13]='n'; break
    elif d=='left':
        for yy in range(32):
            if g[yy][7]=='A' and g[yy+1][7]!='A':
                g[yy][8]='n'; g[yy][9]='n'; g[yy-1][9]='n'; break
def pelo_largo(g,d):
    """Melena por los hombros."""
    if d=='down':
        for y in range(9,19):
            for x in (3,12):
                if g[y][x] in 'OTtA.': g[y][x]='H'
            for x in (2,13):
                if g[y][x]=='.': g[y][x]='O'
        for x in (4,11): g[9][x]='H'; g[10][x]='H'
        for y in range(13,17):
            for x in (4,5,10,11):
                if g[y][x]=='.': g[y][x]='H'
    elif d=='up':
        for y in range(9,20):
            for x in range(3,13):
                if g[y][x] in 'SsOTt.' and y<=19 and 3<=x<=12: g[y][x]='H'
            for x in (2,13):
                if g[y][x]=='.': g[y][x]='O'
    elif d=='left':
        for y in range(9,19):
            for x in (3,4,5):
                if g[y][x] in 'OST.': g[y][x]='H'
            if g[y][2]=='.': g[y][2]='O'

def gafas_sol(g,d):
    if d=='down':
        for x in (4,5,10,11): g[11][x]='n'
        for x in (5,10): g[12][x]='n'
        g[11][7]='n'; g[11][8]='n'
    elif d=='left':
        for x in (9,10,11,12): g[11][x]='n'
        g[12][10]='n'
def barba_larga(g,d):
    barba(g,d)
    if d=='down':
        for x in (6,7,8,9): g[16][x]='B'
        g[17][7]='B'; g[17][8]='B'
    elif d=='left':
        for x in (8,9,10): g[16][x]='B'
        g[17][9]='B'
def cuadros(g,d):
    """Camisa de cuadros: rayas claras sobre la camisa oscura y camiseta blanca debajo."""
    for y in range(16,23):
        for x in range(16):
            if g[y][x] in 'Tt':
                if (x%4==1) or (y%4==2): g[y][x]='w'
    if d=='down':
        for y in range(17,22):
            for x in (7,8):
                if g[y][x] in 'Ttw': g[y][x]='W'
def rinonera(g,d):
    if d=='down':
        for i,(x,y) in enumerate([(5,17),(6,18),(7,19),(8,20),(9,20),(10,20)]): g[y][x]='r'
    elif d=='up':
        for (x,y) in [(10,17),(9,18),(8,19),(7,20)]: g[y][x]='r'
def rizado(g,d):
    pelo_largo(g,d)
    # contorno ondulado y mechas cobrizas
    for y in range(6,19):
        for x in range(16):
            if g[y][x]=='H' and (x<=4 or x>=11 or y<=7) and (x*7+y*3)%5==0: g[y][x]='l'

def sudadera(g,d):
    """Sudadera con capucha clara y logo verde en el pecho."""
    if d=='down':
        for (x,y) in [(6,18),(7,18),(8,18),(9,18),(7,19),(8,19)]: 
            if g[y][x] in 'Tt': g[y][x]='e'
        g[16][6]='t'; g[16][9]='t'
    elif d=='up':
        for x in range(5,11): g[16][x]='t'
        for x in range(6,10): g[17][x]='t'
def pelo_corto(g,d):
    """Pelo muy corto (degradado): cabeza más redonda, menos volumen."""
    if d=='down':
        for x in (4,11): g[9][x]='S'
    elif d=='left':
        for y in (9,10): g[y][5]='S' if g[y][5]=='H' else g[y][5]

def collar(g,d):
    if d=='down':
        for (x,y) in [(5,16),(6,17),(7,17),(8,17),(9,17),(10,16)]: g[y][x]='C'
    elif d=='left':
        for (x,y) in [(7,16),(8,17),(9,17)]: g[y][x]='C'
def aro(g,d):
    if d=='down': g[12][3]='Y'
    elif d=='left': g[12][5]='Y'
def madrid(g,d):
    """Camiseta blanca del Madrid: ribete morado y escudo."""
    if d=='down':
        for x in range(5,11):
            if g[16][x] in 'Tt': g[16][x]='m'
        g[18][10]='Y'; g[18][9]='m'
    elif d=='up':
        for x in range(5,11):
            if g[16][x] in 'Tt': g[16][x]='m'
def pijama(g,d):
    """Pijama de enfermero: mismo color arriba y abajo, cuello en V."""
    if d=='down':
        g[16][7]='S'; g[16][8]='S'; g[17][7]='S'; g[17][8]='t'
def raya_lado(g,d):
    """Pelo peinado de lado: flequillo cayendo a un lado."""
    if d=='down':
        for x in (4,5,6,7): g[9][x]='H'
        g[10][4]='H'
def delgado(g,d):
    """Más delgado: estrecha el torso 1px por la derecha (solo frente/espalda)."""
    if d=='left': return
    for y in range(16,22):
        r=g[y]
        if r[13]=='O' and r[12] in 'AS': r[12]='O'; r[13]='.'
        if r[2]=='O' and r[3] in 'AS': r[3]='O'; r[2]='.'

def flequillo(g,d):
    """Pelo algo largo y despeinado con flequillo hacia un lado."""
    if d=='down':
        for x in range(4,10): g[9][x]='H'
        for x in (4,5,6): g[10][x]='H'
    elif d=='left':
        for x in range(8,12): g[9][x]='H'
        g[10][11]='H'
def tirantes(g,d):
    """Camiseta de tirantes: hombros al aire."""
    if d in ('down','up'):
        for y in (16,17):
            for x in range(16):
                if g[y][x] in 'Tt' and (x<=5 or x>=10): g[y][x]='S'
    elif d=='left':
        for x in range(16):
            if g[16][x] in 'Tt' and x<=7: g[16][x]='S'

def rizado_corto(g,d):
    """Pelo rizado corto: contorno ondulado arriba y algún rizo más claro."""
    y0=next(y for y in range(32) if 'O' in g[y])
    row=g[y0]
    for x in range(16):
        if row[x]=='O' and x%2==0: g[y0-1][x]='O'; g[y0][x]='H'
    for y in range(y0,y0+5):
        for x in range(16):
            if g[y][x]=='H' and (x+y)%3==0: g[y][x]='l'
def fallero(g,d):
    """Traje de fallero: camisa clara, chaleco de brocado azul claro y pañuelo de rayas al hombro."""
    for y in range(16,23):
        for x in range(16):
            if g[y][x] in 'Tt':
                if d=='down' and 6<=x<=9: continue          # camisa visible en el centro
                g[y][x]='v' if (x+y)%3 else 'V'
    if d=='down':
        for (x,y) in [(4,16),(5,17),(11,16),(10,17)]: g[y][x]='q'
    elif d=='up':
        for x in range(4,12): g[16][x]='q'

def lunares(g,d):
    for y in range(16,23):
        for x in range(16):
            if g[y][x] in 'Tt' and y%2==1 and (x+(y//2)*2)%4==0: g[y][x]='w'
def puntas_claras(g,d):
    """Melena con mechas: las puntas más claras."""
    for y in range(14,20):
        for x in range(16):
            if g[y][x]=='H': g[y][x]='l'

def vestido_largo(g,d):
    """Vestido hasta los tobillos: rellena las piernas y el hueco entre ellas, con vuelo abajo."""
    for y in range(22,30):
        r=g[y]; idx=[x for x in range(16) if r[x]!='.']
        if not idx: continue
        L,R=min(idx),max(idx)
        if y>=26: L=max(1,L-1); R=min(14,R+1)
        for x in range(L,R+1): r[x]='T' if x<(L+R)//2+2 else 't'
        r[L]='O'; r[R]='O'
    for x in range(16):
        if g[29][x] in 'Tt': g[29][x]='O'
def melena_corta(g,d):
    """Melena por la barbilla (bob)."""
    pelo_largo(g,d)
    for y in range(16,20):
        for x in range(16):
            if g[y][x]=='H':
                g[y][x]= 'T' if d!='left' else 'T'
    if d=='up':
        for y in range(16,20):
            for x in range(3,13):
                if g[y][x]=='T': pass
def velo(g,d):
    """Velo de novia blanco por detrás de la cabeza."""
    if d=='up':
        for y in range(12,22):
            for x in range(4,12):
                if g[y][x] in 'HSs': g[y][x]='W'
    elif d=='left':
        for y in range(9,20):
            for x in (2,3):
                if g[y][x] in '.HO': g[y][x]='W'
    elif d=='down':
        for y in range(10,19):
            for x in (2,13):
                if g[y][x]=='.': g[y][x]='W'

def calvo(g,d):
    """Cabeza rapada: el pelo pasa a piel (con brillo arriba)."""
    for y in range(16):
        for x in range(16):
            if g[y][x] in 'Hl': g[y][x]='S' if not (d=='up' and y>12) else 's'
    if d!='up': 
        for x in range(6,9):
            if g[6][x]=='S' or g[7][x]=='S': pass
def delantal(g,d):
    """Delantal negro de camarera."""
    if d in ('down','left'):
        for y in range(19,26):
            for x in range(5,11):
                if g[y][x] in 'TtPp': g[y][x]='n'
def coleta(g,d):
    """Coleta alta."""
    if d=='up':
        for y in range(12,19):
            for x in (7,8):
                g[y][x]='H'
    elif d=='left':
        for y in range(9,16):
            if g[y][3] in '.O': g[y][3]='H'
            if g[y][2]=='.': g[y][2]='O'

def mangas(g,d):
    """Mangas blancas de camisa (los brazos de piel pasan a blanco, salvo las manos)."""
    for y in range(16,21):
        for x in range(16):
            if g[y][x]=='A': g[y][x]='W'
def moños(g,d):
    """Moños de fallera a los lados y peineta dorada."""
    if d=='down':
        for y in range(8,12):
            for x in (1,2,13,14):
                g[y][x]='H' if x in (2,13) and 8<y<11 else ('O' if g[y][x]=='.' else g[y][x])
        for y,xs in [(3,range(6,10)),(4,range(5,11))]:
            for x in xs: g[y][x]='Y'
    elif d=='up':
        for y in range(9,13):
            for x in range(5,11): g[y][x]='Y' if y==9 else 'H'
        for y,xs in [(3,range(6,10)),(4,range(5,11))]:
            for x in xs: g[y][x]='Y'
    elif d=='left':
        for y in range(8,12):
            for x in (1,2):
                g[y][x]='H' if x==2 and 8<y<11 else 'O'
        for x in range(4,9): g[4][x]='Y'

def mocador(g,d):
    """Pañuelo de fallero anudado en la cabeza (sin ala) y camisa blanca bajo el chaleco."""
    for y in range(3,9):
        for x in range(16):
            if g[y][x]=='H': g[y][x]='h'
    if d=='up':
        for y in range(9,11):
            for x in range(6,10):
                if g[y][x] in 'H': g[y][x]='h'
        g[10][7]='k'; g[11][7]='k'; g[11][8]='k'
    elif d=='left':
        g[8][3]='k'; g[9][2]='k'; g[9][3]='k'
    for x in range(7,9):
        if g[16][x] in 'Tt': g[16][x]='W'
        if g[17][x] in 'Tt': g[17][x]='W'

def faja(g,d):
    """Faja de fallero en la cintura (color 'Y')."""
    for y in (21,22):
        for x in range(16):
            if g[y][x] in 'TtPp': g[y][x]='Y'
