# Resuelve las dos salas del talaiot de Menorca (mapas_aventura.json: rocas + hoyos) con una búsqueda en anchura:
# desde la entrada, empujando piedras (una piedra que cae en un hoyo lo tapa y desaparece), hay que llegar a la salida
# de arriba (talaiot1) o al lado del Sargantanot (talaiot2). Dice cuántos pasos hacen falta, como mínimo.
# Uso: python3 scripts/pruebas/talaiot.py
import json, sys
from collections import deque
D=json.load(open('src/data/historia/mapas_aventura.json')); L=D['leyenda']
def resuelve(mid, meta):
    m=D['mapas'][mid]; F=m['filas']; H=len(F); W=len(F[0])
    sol=lambda x,y: x<0 or y<0 or x>=W or y>=H or L.get(F[y][x],{}).get('solido')
    hoyos={tuple(h) for h in m['hoyos']}
    ini=(tuple(m['inicio'][:2]), frozenset((r['x'],r['y']) for r in m['rocas']), frozenset())
    q=deque([(ini,'')]); seen={ini}
    while q:
        (p,R,T),n=q.popleft()
        if p in meta: return n
        for dx,dy,k in ((1,0,'R'),(-1,0,'L'),(0,1,'D'),(0,-1,'U')):
            a=(p[0]+dx,p[1]+dy)
            if sol(*a) or (a in hoyos and a not in T): continue
            R2,T2=R,T
            if a in R:
                b=(a[0]+dx,a[1]+dy)
                if sol(*b) or b in R: continue
                if b in hoyos and b not in T: R2=R-{a}; T2=T|{b}
                else: R2=(R-{a})|{b}
            s=(a,R2,T2)
            if s not in seen: seen.add(s); q.append((s,n+k))
    return None
r1=resuelve('talaiot1',{(5,2),(6,2)}); r2=resuelve('talaiot2',{(5,3),(4,2),(6,2)})
if '--camino' in sys.argv: print(json.dumps({'talaiot1':r1,'talaiot2':r2})); sys.exit(0)
print(f'talaiot1: {len(r1 or "")} pasos ({r1}) · talaiot2: {len(r2 or "")} pasos ({r2})')
print('TALAIOT OK' if r1 and r2 else 'TALAIOT FALLA'); sys.exit(0 if r1 and r2 else 1)
