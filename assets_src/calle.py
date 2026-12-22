import numpy as np, random
from PIL import Image
T=16
def new(c): a=np.zeros((T,T,4),np.uint8); a[:,:]=c+(255,); return a
def put(a,x,y,c):
    if 0<=x<T and 0<=y<T: a[y,x]=c+(255,)
def speckle(a,cols,n,seed):
    r=random.Random(seed)
    for _ in range(n): put(a,r.randrange(T),r.randrange(T),r.choice(cols))
AS1,AS2,AS3=(92,96,108),(80,84,96),(108,112,124)
WHITE=(236,236,232); YEL=(232,196,64)
AC1,AC2,AC3=(190,188,184),(166,164,160),(206,204,200)
BOR1,BOR2=(150,148,146),(120,118,116)
AR1,AR2,AR3=(222,196,150),(204,176,130),(236,214,172)
def asfalto(seed=0):
    a=new(AS1); speckle(a,[AS2,AS3],22,seed); return a
def linea():  # línea discontinua horizontal en medio
    a=asfalto(5)
    for x in range(2,12): put(a,x,7,WHITE); put(a,x,8,WHITE)
    return a
def cebra():   # paso de cebra (franjas verticales; se repite en horizontal)
    a=asfalto(9)
    for y in range(T):
        for x in list(range(1,6))+list(range(9,14)): put(a,x,y,WHITE)
    return a
def acera(seed=0):
    a=new(AC1)
    for i in range(T): put(a,i,7,AC2); put(a,i,15,AC2)
    for i in range(T): put(a,7,i if i<8 else i,AC2) if i<7 else None
    for y in range(0,7): put(a,7,y,AC2)
    for y in range(8,15): put(a,15,y,AC2)
    speckle(a,[AC3],6,seed); return a
def bordillo_abajo():  # acera arriba, bordillo, asfalto abajo
    a=acera(3)
    for x in range(T): put(a,x,12,(220,218,214)); put(a,x,13,BOR1); put(a,x,14,BOR2)
    for x in range(T): put(a,x,15,AS2)
    return a
def bordillo_arriba():  # asfalto arriba, bordillo, acera abajo
    a=acera(4)
    for x in range(T): put(a,x,0,AS2); put(a,x,1,BOR2); put(a,x,2,BOR1); put(a,x,3,(220,218,214))
    return a
def arena(seed=0):
    a=new(AR1); speckle(a,[AR2,AR3],18,seed); return a
def alcorque():  # hueco de árbol en la acera
    a=acera(6)
    for y in range(3,13):
        for x in range(3,13): put(a,x,y,(110,80,56))
    for i in range(3,13): put(a,i,3,BOR2); put(a,i,12,BOR1); put(a,3,i,BOR2); put(a,12,i,BOR1)
    speckle_r=random.Random(2)
    for _ in range(8): put(a,speckle_r.randrange(4,12),speckle_r.randrange(4,12),(130,98,70))
    return a
tiles=[asfalto(1),asfalto(2),linea(),cebra(),acera(1),acera(2),bordillo_abajo(),bordillo_arriba(),arena(1),arena(2),alcorque()]
names=['asfalto_1','asfalto_2','asfalto_linea','paso_cebra','acera_1','acera_2','bordillo_abajo','bordillo_arriba','arena_1','arena_2','alcorque']
Image.fromarray(np.concatenate(tiles,axis=1)).save('calle_tiles.png')
open('calle_tiles.txt','w').write('\n'.join(f'{i}: {n}' for i,n in enumerate(names)))
