# Genera src/data/historia/mapas_aventura.json (Aventura, fase 1): Marxalenes, Ruta 1 e interiores dibujados
# con un carácter por casilla (leyenda en el propio JSON). Uso: npm run mapas:aventura. Después se puede retocar el JSON a mano.
import json
def chk(rows):
    w=len(rows[0])
    for i,r in enumerate(rows): assert len(r)==w,(i,r)
    return rows
# ---------- MARXALENES 32x31 ----------
W,H=32,31
g=[[',']*W for _ in range(H)]
for y in range(H):
    g[y][0]='T' if y%2==0 else 'X'; g[y][W-1]='T' if y%2==0 else 'X'
for x in range(W):
    g[0][x]='T' if x%2==0 else 'X'
    g[H-1][x]='X'; g[H-2][x]='T' if x%2==1 else 'X'
for y in range(0,12): g[y][16]='.'; g[y][17]='.'
for (x,y) in [(3,2),(4,2),(5,3),(11,2),(12,3),(22,2),(23,3),(26,2),(28,4),(8,3),(20,4),(29,21),(30,24)]: g[y][x]='*'
for x in range(1,W-1):
    g[12][x]='s'; g[13][x]='B'; g[14][x]='a'; g[15][x]='l' if x%3 else 'a'; g[16][x]='a'; g[17][x]='b'; g[18][x]='s'; g[28][x]='s'
for x in range(15,19):
    for y in (14,15,16): g[y][x]='c'
marx=chk([''.join(r) for r in g])
# ---------- RUTA 1 22x50 ----------
W,H=22,50
g=[[',']*W for _ in range(H)]
for y in range(H):
    g[y][0]='T' if y%2==0 else 'X'; g[y][W-1]='T' if y%2==0 else 'X'
for y in range(9,46): g[y][2]='~'; g[y][3]='~'; g[y][1]='T' if y%2==0 else 'X'
g[9][2]='='; g[9][3]='='
def vpath(x,y0,y1):
    for y in range(min(y0,y1),max(y0,y1)+1): g[y][x]='.'; g[y][x+1]='.'
def hpath(y,x0,x1):
    for x in range(min(x0,x1),max(x0,x1)+2): g[y][x]='.'; g[y+1][x]='.'
vpath(10,44,49); hpath(44,10,15); vpath(15,36,45); hpath(36,7,15); vpath(7,26,37); hpath(26,7,14); vpath(14,17,27); hpath(17,9,14); vpath(9,0,18)
def band(y0,y1):
    for y in range(y0,y1+1):
        for x in range(4,W-1): g[y][x]='w' if x in (4,5) else '"'
band(39,43); band(29,33); band(19,23); band(11,14)
for (x0,y0,x1,y1) in [(17,45,19,47),(4,46,6,47),(17,27,19,28),(12,6,15,8)]:
    for y in range(y0,y1+1):
        for x in range(x0,x1+1): g[y][x]='"'
for y in range(15,18): g[y][18]='|'
for x in range(4,7): g[35][x]='|'
for (x,y) in [(5,4),(6,4),(15,4),(16,5),(18,10),(12,47),(5,25),(18,35)]: g[y][x]='*'
for y in range(46,49): g[y][2]=':'; g[y][3]=':'
for x in range(1,W-1):
    if x not in (9,10): g[2][x]='|'
for x in range(1,W-1):
    if x not in (9,10): g[0][x]='T' if x%2==0 else 'X'; g[1][x]=','
g[2][10]='|'
ruta=chk([''.join(r) for r in g])
casa=chk(["##########","#hffffnnf#","#ffffffff#","#ffftffff#","#ffffffff#","#ffffffff#","#ffffffff#","####DD####"])
centro=chk(["############","#ffffffffpf#","#ffmmmmmmff#","#ffffffffff#","#ffffffffff#","#ffffffffff#","#ffffffffff#","#####DD#####"])
estanco=chk(["############","#nnnnnnnnnn#","#ffffffffff#","#ffmmmmmmff#","#ffffffffff#","#ffffffffff#","#ffffffffff#","#####DD#####"])
casal=chk(["############","#nnffffffnn#","#ffffffffff#","#ffffttffff#","#ffffffffff#","#ffffffffff#","#ffffffffff#","#####DD#####"])
gim=chk([
"#############",
"#fffffffffff#",
"#fffffffffff#",
"#fffffffffff#",
"#####ff######",
"#####fff#####",
"#####ff######",
"#####22######",
"#fffffffffff#",
"#fffffffffff#",
"#fffffffffff#",
"#####ff######",
"####fff######",
"#####ff######",
"#####11######",
"#fffffffffff#",
"#fffffffffff#",
"#fffffffffff#",
"#fffffffffff#",
"#fffffffffff#",
"#####DD######"])
out={
 "_info":"Mapas de la Aventura (docs/aventura-fase1.md, sección 2). 'filas' es un dibujo con un carácter por casilla de 16 px (ver 'leyenda'). objetos: imágenes apoyadas por abajo (col = primera columna, fila = fila de la base; s = casillas sólidas [x0,y0,x1,y1]). puertas: si estás en (x,y) y empujas hacia dir, pasas al mapa 'a' en (ax,ay). npcs: personajes con 'habla' (id de ui_aventura.json > npcs) o 'accion'. entrenadores: id de entrenadores_aventura.json. eventos: casillas que lanzan algo al pisarlas. carteles: texto al mirar la casilla.",
 "leyenda":{
   "_info":"tileset: frame. 'solido' = no se pisa. 'hierba' = tipo de encuentro (encuentros.json). 'dibujo' = se pinta encima con formas (muebles).",
   ",":{"t":"ruta","f":0}, "\"":{"t":"ruta","f":1,"hierba":"hierba"}, "w":{"t":"ruta","f":1,"hierba":"acequia"},
   ".":{"t":"ruta","f":2}, "~":{"t":"ruta","f":3,"solido":True,"agua":True}, "=":{"t":"ruta","f":4,"solido":True,"agua":True},
   "|":{"t":"ruta","f":5,"solido":True}, "*":{"t":"ruta","f":6}, ":":{"t":"ruta","f":7},
   "T":{"t":"ruta","f":0,"solido":True,"arbol":True}, "X":{"t":"ruta","f":0,"solido":True},
   "s":{"t":"calle","f":4,"var":5}, "a":{"t":"calle","f":0,"var":1}, "l":{"t":"calle","f":2}, "c":{"t":"calle","f":3},
   "b":{"t":"calle","f":6}, "B":{"t":"calle","f":7},
   "f":{"t":"chalet","f":3}, "#":{"t":"chalet","f":5,"solido":True,"pared":True},
   "D":{"t":"chalet","f":3,"felpudo":True},
   "m":{"t":"chalet","f":3,"solido":True,"dibujo":"mostrador","atraves":True},
   "n":{"t":"chalet","f":3,"solido":True,"dibujo":"estanteria"},
   "p":{"t":"chalet","f":3,"solido":True,"dibujo":"trastero"},
   "h":{"t":"chalet","f":3,"solido":True,"dibujo":"cama"},
   "t":{"t":"chalet","f":3,"solido":True,"dibujo":"mesa","atraves":True},
   "1":{"t":"chalet","f":3,"puerta_tramo":1}, "2":{"t":"chalet","f":3,"puerta_tramo":2}
 },
 "mapas":{
  "marxalenes":{"nombre":"marxalenes","exterior":True,"filas":marx,
    "objetos":[
      {"img":"edificios/chalet_casa","col":2,"fila":11,"s":[2,5,8,11]},
      {"img":"edificios/chalet_casa","col":9,"fila":11,"s":[9,5,15,11]},
      {"img":"edificios/casal_falla","col":19,"fila":11,"s":[19,6,27,11]},
      {"img":"edificios/historia/centro_curacion","col":2,"fila":27,"s":[2,22,8,27]},
      {"img":"edificios/estanco","col":10,"fila":27,"s":[10,23,18,27]},
      {"img":"edificios/historia/gimnasio_marz","col":20,"fila":27,"s":[20,19,28,27]},
      {"img":"objetos/farola","col":9,"fila":12,"s":[9,12,9,12]},
      {"img":"objetos/farola","col":24,"fila":18,"s":[24,18,24,18]},
      {"img":"objetos/banco","col":13,"fila":18,"s":[13,18,13,18]},
      {"img":"objetos/papelera","col":29,"fila":12,"s":[29,12,29,12]},
      {"img":"objetos/seto","col":28,"fila":9,"s":[28,9,29,9]},
      {"img":"objetos/contenedor_verde","col":19,"fila":18,"s":[19,18,19,18]}
    ],
    "puertas":[
      {"x":3,"y":12,"dir":"up","a":"casa","ax":4,"ay":6,"dirLlegada":"up"},
      {"x":10,"y":12,"dir":"up","cerrada":"casaFredy"},
      {"x":23,"y":12,"dir":"up","a":"casal","ax":5,"ay":6,"dirLlegada":"up"},
      {"x":5,"y":28,"dir":"up","a":"centro","ax":5,"ay":6,"dirLlegada":"up"},
      {"x":12,"y":28,"dir":"up","a":"estanco","ax":5,"ay":6,"dirLlegada":"up"},
      {"x":24,"y":28,"dir":"up","a":"gimnasio","ax":5,"ay":19,"dirLlegada":"up"},
      {"x":16,"y":0,"dir":"up","a":"ruta1","ax":10,"ay":49,"dirLlegada":"up","necesita":"inicial"},
      {"x":17,"y":0,"dir":"up","a":"ruta1","ax":11,"ay":49,"dirLlegada":"up","necesita":"inicial"}
    ],
    "carteles":[{"x":15,"y":11,"texto":"cartelRuta"},{"x":22,"y":28,"texto":"cartelGimnasio"},{"x":7,"y":28,"texto":"cartelCentro"}],
    "npcs":[
      {"id":"fredyPorta","sprite":"fredy","x":23,"y":13,"dir":"up","si":"fredyPorta"},
      {"id":"vecina","sprite":"ruta_iaia","x":27,"y":15,"dir":"left","habla":"vecina"},
      {"id":"xiquet2","sprite":"ruta_xiquet","x":6,"y":20,"dir":"down","habla":"xiquetPlaca"}
    ],
    "eventos":[{"x":16,"y":1,"si_no":"inicial","accion":"sinBicho"},{"x":17,"y":1,"si_no":"inicial","accion":"sinBicho"}]
  },
  "ruta1":{"nombre":"ruta1","exterior":True,"filas":ruta,
    "objetos":[{"img":"objetos/banco","col":12,"fila":40,"s":[12,40,12,40]},{"img":"objetos/banco","col":17,"fila":25,"s":[17,25,17,25]}],
    "puertas":[
      {"x":10,"y":49,"dir":"down","a":"marxalenes","ax":16,"ay":0,"dirLlegada":"down"},
      {"x":11,"y":49,"dir":"down","a":"marxalenes","ax":17,"ay":0,"dirLlegada":"down"},
      {"x":9,"y":0,"dir":"up","proximament":True},{"x":10,"y":0,"dir":"up","proximament":True}
    ],
    "carteles":[{"x":11,"y":1,"texto":"cartelBenicalap"},{"x":12,"y":48,"texto":"cartelRuta1"}],
    "npcs":[{"id":"guardia","sprite":"vigilant","x":9,"y":2,"dir":"down","habla":"guardia","aparta":{"medalla":"careta","x":8,"y":1}}],
    "entrenadores":[{"id":"xiquet","x":18,"y":37,"dir":"left"},{"id":"iaia","x":4,"y":27,"dir":"right"}],
    "eventos":[{"x":9,"y":9,"medalla":"careta","si_no":"fredy2","accion":"fredy2"},{"x":10,"y":9,"medalla":"careta","si_no":"fredy2","accion":"fredy2"}],
    "cruce":{"desde":[10,49],"hasta":[9,9]},
    "fredy":{"x":10,"y":6}
  },
  "casa":{"nombre":"casa","filas":casa,"puertas":[{"x":4,"y":7,"dir":"down","a":"marxalenes","ax":3,"ay":12,"dirLlegada":"down"},{"x":5,"y":7,"dir":"down","a":"marxalenes","ax":3,"ay":12,"dirLlegada":"down"}],
    "npcs":[{"id":"mare","sprite":"ruta_madre","x":6,"y":3,"dir":"left","habla":"mare"}],"inicio":[2,2,"down"]},
  "centro":{"nombre":"centro","filas":centro,"puertas":[{"x":5,"y":7,"dir":"down","a":"marxalenes","ax":5,"ay":28,"dirLlegada":"down"},{"x":6,"y":7,"dir":"down","a":"marxalenes","ax":5,"ay":28,"dirLlegada":"down"}],
    "npcs":[{"id":"cis","sprite":"cis","x":5,"y":1,"dir":"down","accion":"curar"},{"id":"pc","x":9,"y":1,"accion":"trastero","invisible":True}],
    "respawn":[5,3,"up"]},
  "estanco":{"nombre":"estanco","filas":estanco,"puertas":[{"x":5,"y":7,"dir":"down","a":"marxalenes","ax":12,"ay":28,"dirLlegada":"down"},{"x":6,"y":7,"dir":"down","a":"marxalenes","ax":12,"ay":28,"dirLlegada":"down"}],
    "npcs":[{"id":"estanquero","sprite":"estanquero","x":5,"y":2,"dir":"down","accion":"tienda"}]},
  "casal":{"nombre":"casal","filas":casal,"puertas":[{"x":5,"y":7,"dir":"down","a":"marxalenes","ax":23,"ay":12,"dirLlegada":"down"},{"x":6,"y":7,"dir":"down","a":"marxalenes","ax":23,"ay":12,"dirLlegada":"down"}],
    "npcs":[{"id":"fredyCasal","sprite":"fredy","x":5,"y":2,"dir":"down","si_no":"inicial","accion":"apunta"},{"id":"fallerCasal","sprite":"ruta_faller","x":9,"y":4,"dir":"left","habla":"fallerCasal"}]},
  "gimnasio":{"nombre":"gimnasio","filas":gim,"oscuro":True,
    "puertas":[{"x":5,"y":20,"dir":"down","a":"marxalenes","ax":24,"ay":28,"dirLlegada":"down"},{"x":6,"y":20,"dir":"down","a":"marxalenes","ax":24,"ay":28,"dirLlegada":"down"}],
    "entrenadores":[{"id":"faller","x":4,"y":12,"dir":"right"},{"id":"fallera","x":7,"y":5,"dir":"left"}],
    "marz":[{"x":2,"y":16,"dir":"right"},{"x":10,"y":9,"dir":"left"},{"x":6,"y":2,"dir":"down"}],
    "antorchas":[[1,15,0],[11,15,0],[1,19,0],[11,19,0],[1,8,1],[11,8,1],[1,10,1],[11,10,1],[1,1,2],[11,1,2],[1,3,2],[11,3,2]],
    "npcs":[{"id":"guia","sprite":"vigilant","x":3,"y":19,"dir":"right","habla":"guiaGimnas"}],
    "inicio":[5,19,"up"]}
 }
}
json.dump(out,open('src/data/historia/mapas_aventura.json','w'),ensure_ascii=False,indent=1)
