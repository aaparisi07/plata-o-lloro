# Genera src/data/historia/mapas_aventura.json (Aventura, fase 1): Marxalenes, Ruta 1 e interiores dibujados
# con un carácter por casilla (leyenda en el propio JSON). Uso: npm run mapas:aventura. Después se puede retocar el JSON a mano.
import json
def chk(rows):
    w=len(rows[0])
    for i,r in enumerate(rows): assert len(r)==w,(i,r)
    return rows
# ---------- MARXALENES 32x31 ----------
# Marxalenes: abajo, delante del centro, el estanco y el gimnasio, una calle de 4 filas (acera y césped)
# y después 5 filas de árboles, para que la cámara enseñe la calle entera por encima de la caja de texto.
W,H=32,37
g=[[',']*W for _ in range(H)]
for y in range(H):
    g[y][0]='T' if y%2==0 else 'X'; g[y][W-1]='T' if y%2==0 else 'X'
for x in range(W):
    g[0][x]='T' if x%2==0 else 'X'
    # 2 filas de césped (sólidas) y luego los árboles: el árbol mide casi 3 casillas y si no tapaba la calle
    for y in range(32,H): g[y][x]='T' if y in (34,36) and (x+y)%2==0 else 'X'
for y in range(0,12): g[y][16]='.'; g[y][17]='.'
for (x,y) in [(3,2),(4,2),(5,3),(11,2),(12,3),(22,2),(23,3),(26,2),(28,4),(8,3),(20,4),(29,21),(30,24)]: g[y][x]='*'
for x in range(1,W-1):
    g[12][x]='s'; g[13][x]='B'; g[14][x]='a'; g[15][x]='l' if x%3 else 'a'; g[16][x]='a'; g[17][x]='b'; g[18][x]='s'; g[28][x]='s'; g[29][x]='s'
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
# interiores: 2 filas de pared arriba (con ventanas 'V'), suelo y la salida abajo (docs/aventura-fase1.md §9)
def room(W,H,pared,suelo,puerta,ventanas=()):
    r=[pared*W, ''.join('V' if x in ventanas else pared for x in range(W))]
    r+=[suelo*W for _ in range(H-3)]
    r.append(''.join('E' if x in puerta else suelo for x in range(W)))
    return chk(r)
casa=room(10,8,'H','q',(4,5))
centro=room(12,9,'C','k',(5,6))
estanco=room(12,9,'S','r',(5,6))
casal=room(13,9,'K','g',(5,6))
gim=chk([
"OOOOOOOOOOOOO",
"OoooooooooooO",
"OoooooooooooO",
"OoooooooooooO",
"OOOOOooOOOOOO",
"OOOOOoooOOOOO",
"OOOOOooOOOOOO",
"OOOOO22OOOOOO",
"OoooooooooooO",
"OoooooooooooO",
"OoooooooooooO",
"OOOOOooOOOOOO",
"OOOOoooOOOOOO",
"OOOOOooOOOOOO",
"OOOOO11OOOOOO",
"OoooooooooooO",
"OoooooooooooO",
"OoooooooooooO",
"OoooooooooooO",
"OoooooooooooO",
"OOOOOEEOOOOOO"])
def O(img,col,fila,sol=None,suelo=False,atraves=False,id=None,on=None,dx=0):
    o={"img":"interiores/"+img,"col":col,"fila":fila}
    if dx: o["dx"]=dx
    if on: o["on"]="interiores/"+on
    if sol: o["s"]=sol
    if suelo: o["suelo"]=True
    if atraves: o["atraves"]=True
    if id: o["id"]=id
    return o
out={
 "_info":"Mapas de la Aventura (docs/aventura-fase1.md, sección 2). 'filas' es un dibujo con un carácter por casilla de 16 px (ver 'leyenda'). objetos: imágenes apoyadas por abajo (col = primera columna, fila = fila de la base, dx = píxeles a mover en horizontal; s = casillas sólidas [x0,y0,x1,y1]). puertas: si estás en (x,y) y empujas hacia dir, pasas al mapa 'a' en (ax,ay). npcs: personajes con 'habla' (id de ui_aventura.json > npcs) o 'accion'; 'retrato' (opcional) = imagen de entrenadores/ que sale en grande al hablar (si existe <retrato>_reto.png se usa al retar); 'color' (opcional) = franja de su etiqueta de nombre. puertas con 'a' = entrables (felpudo si llevan de fuera a un interior, y flecha al acercarte); con 'cerrada' (true o id de cartel) o 'proximament' = no entrables, sin felpudo ni flecha. entrenadores: id de entrenadores_aventura.json. eventos: casillas que lanzan algo al pisarlas. carteles: texto al mirar la casilla. animados: animaciones de public/assets/anim/ (x,y casilla o px,py en píxeles, apoyadas por abajo). suelo: objetos brillando en el suelo que se cogen con A (una vez). fondo: fondo de combate (una zona de fondos_combate.json > por_zona o el id de un fondo).",
 "leyenda":{
   "_info":"tileset: frame. 'solido' = no se pisa. 'hierba' = tipo de encuentro (encuentros.json). 'pared' = pared (la fila de arriba se pinta sin zócalo). Interiores: tiles/interior_tiles.png. Muebles: objetos con img interiores/<id> ('suelo' = se pinta por debajo de los personajes; 'atraves' = se habla por encima, como en un mostrador).",
   ",":{"t":"ruta","f":0}, "\"":{"t":"ruta","f":1,"hierba":"hierba"}, "w":{"t":"ruta","f":1,"hierba":"acequia"},
   ".":{"t":"ruta","f":2}, "~":{"t":"ruta","f":3,"solido":True,"agua":True}, "=":{"t":"ruta","f":4,"solido":True,"agua":True},
   "|":{"t":"ruta","f":5,"solido":True}, "*":{"t":"ruta","f":6}, ":":{"t":"ruta","f":7},
   "T":{"t":"ruta","f":0,"solido":True,"arbol":True}, "X":{"t":"ruta","f":0,"solido":True},
   "s":{"t":"calle","f":4,"var":5}, "a":{"t":"calle","f":0,"var":1}, "l":{"t":"calle","f":2}, "c":{"t":"calle","f":3},
   "b":{"t":"calle","f":6}, "B":{"t":"calle","f":7},
   "1":{"t":"interior","f":4,"puerta_tramo":1}, "2":{"t":"interior","f":4,"puerta_tramo":2},
   "q":{"t":"interior","f":0}, "k":{"t":"interior","f":1}, "g":{"t":"interior","f":2}, "r":{"t":"interior","f":3}, "o":{"t":"interior","f":4},
   "E":{"t":"interior","f":5},
   "H":{"t":"interior","f":6,"solido":True,"pared":True}, "C":{"t":"interior","f":7,"solido":True,"pared":True},
   "S":{"t":"interior","f":8,"solido":True,"pared":True}, "K":{"t":"interior","f":9,"solido":True,"pared":True},
   "O":{"t":"interior","f":10,"solido":True,"pared":True}, "V":{"t":"interior","f":11,"solido":True,"pared":True}
 },
 "mapas":{
  "marxalenes":{"nombre":"marxalenes","exterior":True,"fondo":"ciudad","filas":marx,
    "animados":[{"anim":"flores","x":x,"y":y} for x,y in [(2,3),(7,3),(24,2),(29,4),(28,21),(30,25),(5,24),(14,26)]],
    "suelo":[{"id":"marx_horchata","x":30,"y":26,"objeto":"horchata","n":1}],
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
      {"x":10,"y":12,"dir":"up","cerrada":True},
      {"x":23,"y":12,"dir":"up","a":"casal","ax":5,"ay":7,"dirLlegada":"up"},
      {"x":5,"y":28,"dir":"up","a":"centro","ax":5,"ay":7,"dirLlegada":"up"},
      {"x":12,"y":28,"dir":"up","a":"estanco","ax":5,"ay":7,"dirLlegada":"up"},
      {"x":24,"y":28,"dir":"up","a":"gimnasio","ax":5,"ay":19,"dirLlegada":"up"},
      {"x":16,"y":0,"dir":"up","a":"ruta1","ax":10,"ay":49,"dirLlegada":"up","necesita":"inicial"},
      {"x":17,"y":0,"dir":"up","a":"ruta1","ax":11,"ay":49,"dirLlegada":"up","necesita":"inicial"}
    ],
    "carteles":[{"x":15,"y":11,"texto":"cartelRuta"},{"x":22,"y":28,"texto":"cartelGimnasio"},{"x":7,"y":28,"texto":"cartelCentro"}],
    "npcs":[
      {"id":"fredyPorta","sprite":"fredy","retrato":"fredy","x":23,"y":13,"dir":"up","si":"fredyPorta"},
      {"id":"vecina","sprite":"ruta_iaia","retrato":"clase_abuela","x":27,"y":15,"dir":"left","habla":"vecina"},
      {"id":"xiquet2","sprite":"ruta_xiquet","retrato":"clase_chaval","x":6,"y":20,"dir":"down","habla":"xiquetPlaca"}
    ],
    "eventos":[{"x":16,"y":1,"si_no":"inicial","accion":"sinBicho"},{"x":17,"y":1,"si_no":"inicial","accion":"sinBicho"}]
  },
  "ruta1":{"nombre":"ruta1","exterior":True,"fondo":"ruta","filas":ruta,
    "animados":[{"anim":"flores","x":x,"y":y} for x,y in [(7,4),(14,5),(19,10),(6,25),(19,35),(13,47),(3,48),(20,49)]],
    "suelo":[{"id":"r1_taronja","x":19,"y":25,"objeto":"taronja","n":1}],
    "objetos":[{"img":"objetos/banco","col":12,"fila":40,"s":[12,40,12,40]},{"img":"objetos/banco","col":17,"fila":25,"s":[17,25,17,25]}],
    "puertas":[
      {"x":10,"y":49,"dir":"down","a":"marxalenes","ax":16,"ay":0,"dirLlegada":"down"},
      {"x":11,"y":49,"dir":"down","a":"marxalenes","ax":17,"ay":0,"dirLlegada":"down"},
      {"x":9,"y":0,"dir":"up","proximament":True},{"x":10,"y":0,"dir":"up","proximament":True}
    ],
    "carteles":[{"x":11,"y":1,"texto":"cartelBenicalap"},{"x":12,"y":48,"texto":"cartelRuta1"}],
    "npcs":[{"id":"guardia","sprite":"vigilant","x":9,"y":2,"dir":"down","habla":"guardia","aparta":{"medalla":"careta","x":11,"y":3}}],
    "entrenadores":[{"id":"xiquet","x":18,"y":37,"dir":"left"},{"id":"iaia","x":4,"y":27,"dir":"right"}],
    "eventos":[{"x":9,"y":9,"medalla":"careta","si_no":"fredy2","accion":"fredy2"},{"x":10,"y":9,"medalla":"careta","si_no":"fredy2","accion":"fredy2"}],
    "cruce":{"desde":[10,49],"hasta":[9,9]},
    "fredy":{"x":10,"y":6}
  },
  "casa":{"nombre":"casa","filas":casa,"objetos":[
      O("cama",0,3,[0,2,1,3]), O("escritorio",2,2,[2,2,3,2]), O("silla",3,3,[3,3,3,3]),
      O("estanteria",5,2,[5,2,6,2]), O("cocina",7,2,[7,2,9,2]), O("cuadro_falla",4,1),
      O("alfombra",0,6,suelo=True), O("tele",0,5,[0,5,1,5]), O("sofa",0,7,[0,7,2,7]),
      O("mesa_comedor",6,5,[6,5,8,5]), O("nevera",9,4,[9,4,9,4],dx=-4), O("planta",9,6,[9,6,9,6],dx=-4),
      O("escalera",8,7,[8,7,9,7]), O("felpudo",4,7,suelo=True)],
    "puertas":[{"x":4,"y":7,"dir":"down","a":"marxalenes","ax":3,"ay":12,"dirLlegada":"down"},{"x":5,"y":7,"dir":"down","a":"marxalenes","ax":3,"ay":12,"dirLlegada":"down"}],
    "npcs":[{"id":"mare","sprite":"ruta_madre","retrato":"madre","color":"#e0607e","x":7,"y":3,"dir":"left","habla":"mare"}],"inicio":[2,4,"up"]},
  "centro":{"nombre":"centro","filas":centro,
    "animados":[{"anim":"centro_curar","id":"maquinaCis","px":60,"py":56}],"objetos":[
      O("reloj",2,1), O("puerta_cristal",9,1),
      O("dispensador_horchata",3,2,[3,2,3,2]), O("ordenador_trastero",10,2,[10,2,11,2]),
      O("mostrador_centro",3,3,[3,3,7,3],atraves=True), O("palmera_maceta",0,3,[0,3,1,3]), O("fuente_agua",11,4,[11,4,11,4]),
      O("expositor_horchata",0,5,[0,5,1,5]), O("banco_espera",1,7,[1,7,3,7]), O("mesita_revistas",9,6,[9,6,10,6]), O("banco_espera",8,7,[8,7,10,7]),
      O("alfombra_centro",5,8,suelo=True)],
    "puertas":[{"x":5,"y":8,"dir":"down","a":"marxalenes","ax":5,"ay":28,"dirLlegada":"down"},{"x":6,"y":8,"dir":"down","a":"marxalenes","ax":5,"ay":28,"dirLlegada":"down"}],
    "npcs":[{"id":"cis","sprite":"cis","retrato":"enfermero_cis","color":"#2fb3a0","x":5,"y":2,"dir":"down","accion":"curar"},{"id":"pc","x":10,"y":2,"accion":"trastero","invisible":True},{"id":"pc2","x":11,"y":2,"accion":"trastero","invisible":True}],
    "respawn":[5,4,"up"]},
  "estanco":{"nombre":"estanco","filas":estanco,"objetos":[
      O("puerta_tienda",10,1), O("expositor_loteria",8,1),
      O("estanteria_tabaco",0,2,[0,2,1,2]), O("estanteria_chuches",2,2,[2,2,3,2]), O("postales",7,2,[7,2,7,2]), O("nevera_bebidas",10,3,[10,2,11,3]),
      O("taburete",4,2,[4,2,4,2]), O("mostrador_tienda",4,3,[4,3,6,3],atraves=True),
      O("caja_naranjas",0,5,[0,5,1,5]), O("caja_mandarinas",0,6,[0,6,1,6]), O("caja_limones",0,7,[0,7,1,7]),
      O("revistero",10,6,[10,6,11,6])],
    "puertas":[{"x":5,"y":8,"dir":"down","a":"marxalenes","ax":12,"ay":28,"dirLlegada":"down"},{"x":6,"y":8,"dir":"down","a":"marxalenes","ax":12,"ay":28,"dirLlegada":"down"}],
    "npcs":[{"id":"estanquero","sprite":"estanquero","retrato":"estanquero","color":"#7a9a2e","x":5,"y":2,"dir":"down","accion":"tienda"}]},
  "casal":{"nombre":"casal","filas":casal,"objetos":[
      O("estandarte",3,1), O("paella_pared",7,1),
      O("estanteria_casal",0,2,[0,2,1,2]), O("vitrina_premios",10,2,[10,2,12,2]), O("ninot_pedestal",8,2,[8,2,9,2]),
      O("mesa_iniciales_vacia",4,4,[4,4,6,4],atraves=True,id="mesaIniciales"),
      O("mesa_presidente",0,5,[0,4,2,5]), O("mesa_cenas",9,6,[9,5,11,6]), O("sillas_apiladas",12,5,[12,4,12,5],dx=-4),
      O("barra_cerveza",0,8,[0,7,2,8]), O("mesa_dj",10,8,[10,8,12,8]), O("futbolin_casal",8,8,[8,8,9,8])],
    "puertas":[{"x":5,"y":8,"dir":"down","a":"marxalenes","ax":23,"ay":12,"dirLlegada":"down"},{"x":6,"y":8,"dir":"down","a":"marxalenes","ax":23,"ay":12,"dirLlegada":"down"}],
    "npcs":[{"id":"fredyCasal","sprite":"fredy","retrato":"fredy","x":5,"y":3,"dir":"down","si_no":"inicial","accion":"apunta"},{"id":"fallerCasal","sprite":"ruta_faller","retrato":"fallero_despistado","x":8,"y":4,"dir":"left","habla":"fallerCasal"}]},
  "gimnasio":{"nombre":"gimnasio","filas":gim,"oscuro":True,"fondo":"gym_marz","objetos":[
      O("marz_telarana",1,0), O("marz_telarana",11,0), O("marz_candelabro",4,0,on="marz_candelabro_on"), O("marz_candelabro",8,0,on="marz_candelabro_on"),
      O("marz_careta",2,2,[2,2,3,2]), O("marz_cuerpo_ninot",9,2,[9,2,10,2]), O("marz_niebla",4,3,suelo=True),
      O("marz_valla",8,4), O("marz_valla",1,4), O("marz_valla",2,11), O("marz_valla",9,11),
      O("marz_cabeza_ninot",2,9,[2,9,3,9]), O("marz_mesa_taller",7,10,[7,10,8,10]), O("marz_niebla",9,8,suelo=True),
      O("marz_espejo",1,18,[1,18,2,18]), O("marz_fantasma",9,16,[9,16,10,16]), O("marz_cajas",9,19,[9,19,10,19]), O("marz_niebla",7,17,suelo=True)],
    "puertas":[{"x":5,"y":20,"dir":"down","a":"marxalenes","ax":24,"ay":28,"dirLlegada":"down"},{"x":6,"y":20,"dir":"down","a":"marxalenes","ax":24,"ay":28,"dirLlegada":"down"}],
    "entrenadores":[{"id":"faller","x":4,"y":12,"dir":"right"},{"id":"fallera","x":7,"y":5,"dir":"left"}],
    "marz":[{"x":2,"y":16,"dir":"right"},{"x":10,"y":9,"dir":"left"},{"x":6,"y":2,"dir":"down"}],
    "antorchas":[[1,15,0],[11,15,0],[1,19,0],[11,19,0],[1,8,1],[11,8,1],[1,10,1],[11,10,1],[1,1,2],[11,1,2],[1,3,2],[11,3,2]],
    "npcs":[{"id":"guia","sprite":"vigilant","x":3,"y":18,"dir":"right","habla":"guiaGimnas"}],
    "inicio":[5,19,"up"]}
 }
}
json.dump(out,open('src/data/historia/mapas_aventura.json','w'),ensure_ascii=False,indent=1)
