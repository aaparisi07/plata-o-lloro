import numpy as np, random
from PIL import Image
random.seed(7)
T=16
def tile(fn):
    a=np.zeros((T,T,4),np.uint8); fn(a); return a
def put(a,x,y,c): a[y%T,x%T]=c+(255,)
G1,G2,G3=(104,176,72),(88,156,60),(132,200,92)
def grass(a,var=0):
    a[:,:]=G1+(255,)
    rnd=random.Random(var)
    for _ in range(14):
        x,y=rnd.randrange(T),rnd.randrange(T)
        put(a,x,y,G2); put(a,x,y-1,G2)
    for _ in range(6):
        x,y=rnd.randrange(T),rnd.randrange(T); put(a,x,y,G3)
TC1,TC2,TC3=(214,120,80),(184,96,64),(232,150,104)
def terracota(a):
    a[:,:]=TC1+(255,)
    for i in range(T):
        put(a,i,7,TC2); put(a,i,15,TC2); put(a,7,i,TC2); put(a,15,i,TC2)
    for (x,y) in [(1,1),(2,1),(1,2),(9,9),(10,9),(9,10)]: put(a,x,y,TC3)
S1,S2,S3=(226,218,200),(196,186,166),(244,238,226)
def piedra(a):
    a[:,:]=S1+(255,)
    for i in range(T): put(a,i,15,S2); put(a,15,i,S2)
    for i in range(T): put(a,i,0,S3)
W1,W2,W3=(246,240,226),(214,204,186),(170,150,130)
def muro(a):
    a[:,:]=W1+(255,)
    for i in range(T): put(a,i,0,W3); put(a,i,1,W2); put(a,i,15,W2); put(a,i,14,W3)
tiles=[tile(lambda a:grass(a,1)),tile(lambda a:grass(a,2)),tile(lambda a:grass(a,3)),tile(terracota),tile(piedra),tile(muro)]
names=['cesped_1','cesped_2','cesped_3','baldosa_terracota','borde_piedra','muro_blanco']
sheet=np.concatenate(tiles,axis=1)
Image.fromarray(sheet).save('chalet_tiles.png')
open('chalet_tiles.txt','w').write('\n'.join(f'{i}: {n}' for i,n in enumerate(names)))
# mapa de prueba
Wt,Ht=14,11
M=np.zeros((Ht*T,Wt*T,4),np.uint8)
for ty in range(Ht):
    for tx in range(Wt):
        t=tiles[random.randrange(3)]
        if ty==0 or tx in (0,Wt-1): t=tiles[5]
        if 7<=ty<=9 and 1<=tx<=4: t=tiles[3]
        if 5<=ty<=9 and 7<=tx<=12: t=tiles[4]
        M[ty*T:(ty+1)*T,tx*T:(tx+1)*T]=t
img=Image.fromarray(M)
casa=Image.open('chalet_casa.png')
img.alpha_composite(casa,(56,-40))
img=img.crop((0,0,Wt*T,Ht*T))
img.resize((img.width*3,img.height*3),Image.NEAREST).save('chalet_mapa_prueba.png')

# --- piscina ---
A1,A2,A3,A4=(100,190,240),(70,150,220),(200,236,255),(40,110,180)
def agua(a,fase=0):
    a[:,:]=A1+(255,)
    for (x,y) in [(2,3),(3,3),(4,3),(10,9),(11,9),(12,9)]: put(a,x+fase*3,y,A3)
    for (x,y) in [(6,12),(7,12),(13,4),(14,4)]: put(a,x+fase*2,y,A2)
def agua_borde(a,fase=0):   # fila de agua pegada al borde de arriba: sombra
    agua(a,fase)
    for i in range(T): put(a,i,0,A4); put(a,i,1,A2)
def escalera(a):
    a[:,:]=0
    for y in range(2,15):
        put(a,4,y,(200,200,210)); put(a,11,y,(200,200,210)); put(a,5,y,(120,120,135)); put(a,12,y,(120,120,135))
    for y in (5,9,13):
        for x in range(5,11): put(a,x,y,(180,180,190))
pisc=[tile(lambda a:agua(a,0)),tile(lambda a:agua(a,1)),tile(lambda a:agua_borde(a,0)),tile(lambda a:agua_borde(a,1)),tile(escalera)]
Image.fromarray(np.concatenate(pisc,axis=1)).save('piscina_tiles.png')
