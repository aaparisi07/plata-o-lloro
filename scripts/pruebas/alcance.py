# Comprueba en los mapas que se le pasan (o en los de la fase 11) que desde el inicio (o desde cada puerta de llegada)
# se llega andando al lado de cada NPC, entrenador, objeto del suelo y puerta, y que nada está a menos de 2 casillas
# del borde en los mapas de fuera. Uso: python3 scripts/pruebas/alcance.py [mapa ...]
import json, sys
from collections import deque
D=json.load(open('src/data/historia/mapas_aventura.json'))
L=D['leyenda']; MAPAS=D['mapas']
def solidos(m):
    H=len(m['filas']); W=len(m['filas'][0])
    s=[[bool(L.get(c,{}).get('solido')) for c in r] for r in m['filas']]
    for o in m.get('objetos',[]):
        if 's' in o and not o.get('atraves'):
            x0,y0,x1,y1=o['s']
            for y in range(max(0,y0),min(H,y1+1)):
                for x in range(max(0,x0),min(W,x1+1)): s[y][x]=True
    return s,W,H
def cosas(m):
    out=[]
    for n in m.get('npcs',[]): out.append(('npc',n['id'],n['x'],n['y']))
    for e in m.get('entrenadores',[]): out.append(('ent',e['id'],e['x'],e['y']))
    for o in m.get('suelo',[]): out.append(('suelo',o['id'],o['x'],o['y']))
    for r in m.get('rocas',[]): out.append(('roca',r['id'],r['x'],r['y']))
    return out
def revisa(mid):
    m=MAPAS[mid]; s,W,H=solidos(m); mal=[]
    ocup={(x,y) for _,_,x,y in cosas(m)}
    for t,i,x,y in cosas(m):
        if t!='suelo' and not m.get('_npcEnSolido') and s[y][x] and not (t=='npc' and m['npcs'][[n['id'] for n in m['npcs']].index(i)].get('invisible')):
            mal.append(f'{mid}: {t} {i} en ({x},{y}) encima de algo sólido')
    ini=m.get('inicio') or [m['puertas'][0]['x'],m['puertas'][0]['y']]
    seen={(ini[0],ini[1])}; q=deque([tuple(ini[:2])])
    while q:
        x,y=q.popleft()
        for dx,dy in ((1,0),(-1,0),(0,1),(0,-1)):
            a,b=x+dx,y+dy
            if 0<=a<W and 0<=b<H and (a,b) not in seen and not s[b][a] and (a,b) not in ocup:
                seen.add((a,b)); q.append((a,b))
    for t,i,x,y in cosas(m):
        if not any((x+dx,y+dy) in seen for dx,dy in ((1,0),(-1,0),(0,1),(0,-1),(0,2),(0,-2))):   # (0,±2): por encima de un mostrador
            mal.append(f'{mid}: no se llega a {t} {i} ({x},{y})')
    for p in m.get('puertas',[]):
        if p.get('cerrada'): continue
        if (p['x'],p['y']) not in seen and not any((p['x']+dx,p['y']+dy) in seen for dx,dy in ((1,0),(-1,0),(0,1),(0,-1))):
            mal.append(f"{mid}: no se llega a la puerta ({p['x']},{p['y']})")
    if m.get('exterior'):
        for t,i,x,y in cosas(m):
            if x<2 or y<2 or x>W-3 or y>H-3: mal.append(f'{mid}: {t} {i} a menos de 2 casillas del borde ({x},{y})')
    return mal
ids=sys.argv[1:] or [k for k,v in MAPAS.items() if v.get('fase11')]
todo=[e for k in ids for e in revisa(k)]
print('\n'.join(todo) if todo else f'ALCANCE OK ({", ".join(ids)})')
sys.exit(1 if todo else 0)
