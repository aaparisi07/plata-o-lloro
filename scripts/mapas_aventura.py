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
# la iaia corta el paso: valla a lo ancho con un hueco, y ella en el hueco (hay que ganarle para pasar)
for x in range(4,W-1):
    if x!=10: g[27][x]='|'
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
    "entrenadores":[{"id":"xiquet","x":18,"y":37,"dir":"left"},{"id":"iaia","x":10,"y":27,"dir":"down","aparta":{"x":8,"y":26}}],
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

# =====================================================================================================
# FASE 2 (docs/aventura-rutas.md, Rutas 2 y 3; docs/aventura-historia.md, acto 1; aventura-gimnasios.md §2)
# Benicalap, Ruta 2, Burjassot (los Silos y el campus), Ruta 3, las cuevas de Paterna, Paterna y el gimnasio
# de Félix. Mismas normas que la fase 1: nada a menos de 2 casillas del borde, felpudo y flecha en las puertas.
# =====================================================================================================
from PIL import Image
def ancho(img):
    try: return Image.open('public/assets/'+img+'.png').size[0]
    except Exception: return 16
def X(img,col,fila,filas=1,solido=True,suelo=False,dx=0,id=None,cols=None):
    """objeto de exterior apoyado por abajo; sólido en sus 'filas' de abajo"""
    o={"img":img,"col":col,"fila":fila}
    if dx: o["dx"]=dx
    n=cols or max(1,-(-ancho(img)//16))
    if solido and not suelo: o["s"]=[col,fila-filas+1,col+n-1,fila]
    if suelo: o["suelo"]=True
    if id: o["id"]=id
    return o
def lienzo(W,H,c=','):
    return [[c]*W for _ in range(H)]
def borde(g,huecos=()):
    H=len(g); W=len(g[0])
    for y in range(H):
        for x in (0,W-1):
            if (x,y) not in huecos: g[y][x]='T' if y%2==0 else 'X'
    for x in range(W):
        for y in (0,H-1):
            if (x,y) not in huecos: g[y][x]='T' if x%2==0 else 'X'
def rect(g,x0,y0,x1,y1,c):
    for y in range(y0,y1+1):
        for x in range(x0,x1+1): g[y][x]=c
def filas(g): return chk([''.join(r) for r in g])
def puerta2(x,y,dir,a,ax,ay,dl):
    return [{"x":x,"y":y,"dir":dir,"a":a,"ax":ax,"ay":ay,"dirLlegada":dl},{"x":x+1,"y":y,"dir":dir,"a":a,"ax":ax+1 if dir in('up','down') else ax,"ay":ay if dir in('up','down') else ay+1,"dirLlegada":dl}]
def interior(base,id,sale,ax,ay,nombre=None):
    """copia de un interior de la fase 1 (centro, estanco) con la salida a otro pueblo"""
    m=json.loads(json.dumps(out["mapas"][base]))
    m["nombre"]=nombre or id
    for p in m["puertas"]: p.update({"a":sale,"ax":ax,"ay":ay})
    return m

# ---------- nuevas casillas ----------
out["leyenda"].update({
  "p":{"t":"ext","f":0}, "u":{"t":"ext","f":1}, "U":{"t":"ext","f":1,"hierba":"cueva","oculta":True},
  "L":{"t":"ext","f":2}, "W":{"t":"ext","f":3,"solido":True,"pared":True}, "h":{"t":"ext","f":4},
  "v":{"t":"ext","f":4,"solido":True,"bancal":True}, "f":{"t":"ruta","f":1,"hierba":"falla"},
  "m":{"t":"ext","f":1,"alfombra":True,"sobre":"interiores/felix_alfombra"}
})
out["leyenda"]["_info"]+=" Fase 2: tileset 'ext' = tiles/exterior_tiles.png (0 tierra ocre, 1 suelo de cueva, 2 losas de los Silos, 3 pared de cueva, 4 tierra labrada). 'bancal' = se salta hacia abajo (dos casillas, sfx bancal) y no se sube. 'oculta' = encuentros sin animación de hierba (el suelo de la cueva). 'alfombra' = gimnasio de Félix: si te quedas quieto 3 s, te duermes. 'sobre' = imagen que se pinta encima del suelo en esa casilla."

# ---------- RUTA 1: la salida de arriba lleva a Benicalap ----------
r1=out["mapas"]["ruta1"]
r1["puertas"]=[p for p in r1["puertas"] if not p.get("proximament")]+[
  {"x":9,"y":0,"dir":"up","a":"benicalap","ax":13,"ay":25,"dirLlegada":"up"},
  {"x":10,"y":0,"dir":"up","a":"benicalap","ax":14,"ay":25,"dirLlegada":"up"}]

# ---------- BENICALAP 28x26 ----------
W,H=28,26
g=lienzo(W,H); borde(g,{(0,13),(0,14),(13,25),(14,25)})
rect(g,1,12,W-1,12,'s'); rect(g,0,13,W-1,14,'a'); rect(g,1,15,W-1,15,'s')
for x in range(0,W):
    if x%3==0: g[14][x]='l'
rect(g,12,16,12,24,'s'); rect(g,15,16,15,24,'s'); rect(g,13,16,14,25,'a')
rect(g,1,23,11,24,'s'); rect(g,16,23,26,24,'s')
for (x,y) in [(3,3),(9,2),(20,3),(24,4),(6,9),(18,19),(25,19)]: g[y][x]='*'
beni=filas(g)
out["mapas"]["benicalap"]={"nombre":"benicalap","exterior":True,"fondo":"ciudad","filas":beni,
  "animados":[{"anim":"flores","x":x,"y":y} for x,y in [(2,4),(8,3),(21,2),(25,5),(5,10),(19,20)]],
  "objetos":[
    X("edificios/historia/centro_curacion",3,11,5), X("edificios/estanco",11,11,4), X("exterior/casa_blanca",21,11,4),
    X("exterior/casa_amarilla",2,22,4), X("exterior/casa_azul",7,22,4), X("exterior/casa_ladrillo",17,22,4),
    X("exterior/naranjo",22,22,2), X("exterior/naranjo_peq",24,19,1),
    X("objetos/farola",10,12), X("objetos/banco",20,16), X("objetos/papelera",17,16), X("exterior/pozo",9,17,1),
    X("exterior/cartel",15,24,1,id="cartelBenicalap")],
  "puertas":[
    {"x":6,"y":12,"dir":"up","a":"centro_benicalap","ax":5,"ay":7,"dirLlegada":"up"},
    {"x":13,"y":12,"dir":"up","a":"estanco_benicalap","ax":5,"ay":7,"dirLlegada":"up"},
    {"x":23,"y":12,"dir":"up","a":"casa_benicalap","ax":4,"ay":6,"dirLlegada":"up"},
    {"x":4,"y":23,"dir":"up","cerrada":True},{"x":9,"y":23,"dir":"up","cerrada":True},{"x":19,"y":23,"dir":"up","cerrada":True},
    {"x":13,"y":25,"dir":"down","a":"ruta1","ax":9,"ay":0,"dirLlegada":"down"},
    {"x":14,"y":25,"dir":"down","a":"ruta1","ax":10,"ay":0,"dirLlegada":"down"},
    {"x":0,"y":13,"dir":"left","a":"ruta2","ax":39,"ay":6,"dirLlegada":"left"},
    {"x":0,"y":14,"dir":"left","a":"ruta2","ax":39,"ay":7,"dirLlegada":"left"}],
  "carteles":[{"x":15,"y":24,"texto":"cartelBenicalap2"}],
  "npcs":[{"id":"vecinoBeni","sprite":"ruta_xiquet","retrato":"clase_chaval","x":18,"y":17,"dir":"left","habla":"vecinoBeni"},
          {"id":"vecinaBeni","sprite":"ruta_iaia","retrato":"clase_abuela","x":4,"y":16,"dir":"down","habla":"vecinaBeni"}]}
out["mapas"]["centro_benicalap"]=interior("centro","centro_benicalap","benicalap",6,12,"centro")
out["mapas"]["estanco_benicalap"]=interior("estanco","estanco_benicalap","benicalap",13,12,"estanco")
cb=out["mapas"]["casa"]; casaB=json.loads(json.dumps(cb)); casaB["nombre"]="casa_benicalap"
for p in casaB["puertas"]: p.update({"a":"benicalap","ax":23,"ay":12})
casaB.pop("inicio",None)
casaB["npcs"]=[{"id":"senoraBeni","sprite":"ruta_madre","retrato":"madre","x":7,"y":3,"dir":"left","habla":"senoraBeni"}]
out["mapas"]["casa_benicalap"]=casaB

# ---------- RUTA 2 40x14 (el esquema de docs/aventura-rutas.md, en espejo: Benicalap a la derecha) ----------
W,H=40,14
g=lienzo(W,H); borde(g,{(0,6),(0,7),(W-1,6),(W-1,7)})
for x in range(W): g[1][x]='T' if x%2 else 'X'; g[12][x]='T' if x%2 else 'X'
rect(g,0,6,W-1,7,'.')                                   # el camino
rect(g,28,2,34,4,'"'); rect(g,26,9,30,11,'"')           # huerta de la derecha (hierba)
rect(g,3,2,8,4,'"'); rect(g,9,9,12,11,'"')              # huerta de la izquierda
rect(g,14,2,24,11,'a'); rect(g,14,6,24,7,'.')           # explanada de la falla
rect(g,13,2,13,11,'|'); rect(g,25,2,25,11,'|'); g[6][13]='.'; g[7][13]='.'; g[6][25]='.'; g[7][25]='.'
rect(g,16,9,22,11,'f')                                  # la hierba de la falla
rect(g,3,8,10,8,'v')                                    # el bancal (se salta hacia abajo)
rect(g,3,9,8,11,'h')                                    # tierra labrada debajo del bancal
rect(g,35,9,37,10,'h')
ruta2=filas(g)
out["mapas"]["ruta2"]={"nombre":"ruta2","exterior":True,"fondo":"huerta","filas":ruta2,
  "animados":[{"anim":"flores","x":x,"y":y} for x,y in [(36,3),(27,4),(10,3),(2,10),(31,10)]],
  "objetos":[
    X("exterior/naranjo",36,4,1), X("exterior/naranjo_peq",26,3,1), X("exterior/naranjo_peq",10,4,1), X("exterior/cipres",2,4,1),
    X("exterior/acequia_recta",26,8,1), X("exterior/acequia_recta",32,8,1), X("exterior/acequia_recta",35,8,1), X("exterior/pasarela_acequia",29,8,suelo=True),
    X("exterior/lechugas",35,10,1,cols=3), X("exterior/alcachofas",31,11,1),
    X("exterior/valla_canyes",26,5,1), X("exterior/valla_canyes",9,5,1),
    X("av_carpa",15,4,2,cols=6), X("objetos/mesa_sombrilla",22,4,1), X("objetos/banco",21,10), X("objetos/farola",14,5),
    X("exterior/cartel",37,5,1,id="cartelRuta2")],
  "suelo":[{"id":"r2_taronja1","x":4,"y":10,"objeto":"farto","n":1},{"id":"r2_taronja2","x":33,"y":3,"objeto":"taronja","n":1},
           {"id":"r2_taronja3","x":11,"y":10,"objeto":"taronja","n":1},{"id":"r2_taronja4","x":23,"y":9,"objeto":"taronja","n":1},
           {"id":"r2_agua","x":36,"y":11,"objeto":"agua_valencia","n":1}],
  "puertas":[
    {"x":39,"y":6,"dir":"right","a":"benicalap","ax":0,"ay":13,"dirLlegada":"right"},{"x":39,"y":7,"dir":"right","a":"benicalap","ax":0,"ay":14,"dirLlegada":"right"},
    {"x":0,"y":6,"dir":"left","a":"burjassot","ax":29,"ay":26,"dirLlegada":"left"},{"x":0,"y":7,"dir":"left","a":"burjassot","ax":29,"ay":27,"dirLlegada":"left"}],
  "carteles":[{"x":37,"y":5,"texto":"cartelRuta2"}],
  "npcs":[{"id":"fran","sprite":"cameo_fran","retrato":"cameo_fran","color":"#3d8fe0","x":17,"y":5,"dir":"down","accion":"intercambioFalla","finde":True},
          {"id":"sara","sprite":"cameo_sara","retrato":"cameo_sara","color":"#e0607e","x":18,"y":5,"dir":"down","accion":"intercambioFalla","finde":True},
          {"id":"carpaNadie","x":17,"y":5,"invisible":True,"habla":"carpaVacia","sin_finde":True}],
  "entrenadores":[{"id":"labrador_r2","x":31,"y":5,"dir":"down"},{"id":"fallero_r2","x":21,"y":5,"dir":"down"},{"id":"fallera_r2","x":16,"y":8,"dir":"up"},
                  {"id":"musico_r2","x":6,"y":5,"dir":"down"},{"id":"xiquet_r2","x":2,"y":9,"dir":"up"}],
  "cruce":{"desde":[39,6],"hasta":[0,6]}}

# ---------- BURJASSOT 30x32: el campus arriba, los Silos en medio y el pueblo abajo ----------
W,H=30,32
g=lienzo(W,H); borde(g,{(14,0),(15,0),(W-1,26),(W-1,27)})
rect(g,14,0,15,11,'.')                                   # camino del campus
rect(g,2,12,27,18,'L')                                   # la explanada de los Silos
rect(g,1,25,W-1,25,'s'); rect(g,0,26,W-1,27,'a'); rect(g,1,28,W-1,28,'s')
for x in range(W):
    if x%3==0: g[27][x]='l'
rect(g,20,19,21,24,'L'); rect(g,10,19,10,24,'L')
for (x,y) in [(4,3),(9,6),(22,3),(25,7),(6,30),(23,30)]: g[y][x]='*'
burj=filas(g)
bal=[X("exterior/balaustrada",c,11,1) for c in (2,5,8,11)]+[X("exterior/balaustrada",c,11,1) for c in (16,19,22,25)]
for o in bal:
    if o["col"]==11: o["s"]=[11,11,12,11]
    if o["col"]==16: o["s"]=[16,11,18,11]
out["mapas"]["burjassot"]={"nombre":"burjassot","exterior":True,"fondo":"ciudad","filas":burj,
  "animados":[{"anim":"flores","x":x,"y":y} for x,y in [(3,4),(10,7),(21,4),(26,6),(5,29),(24,29)]],
  "objetos":bal+[
    X("exterior/escalinata",13,11,suelo=True),
    X("exterior/casa_ladrillo",4,8,3), X("exterior/pino",20,6,1), X("exterior/pino",23,9,1), X("exterior/cipres",11,5,1), X("exterior/cipres",18,4,1),
    X("objetos/banco",8,9), X("objetos/banco",19,9),
    X("exterior/silo_redondo",4,14,1), X("exterior/silo_cuadrado",8,16,1), X("exterior/silo_redondo",12,14,1), X("exterior/silo_cuadrado",17,16,1),
    X("exterior/silo_redondo",6,17,1), X("exterior/ermita",22,17,3), X("exterior/palmera",2,17,1), X("exterior/palmera",25,13,1),
    X("exterior/farola",15,13), X("exterior/farola",19,13),
    X("edificios/historia/centro_curacion",2,24,5), X("edificios/estanco",11,24,4), X("exterior/casa_blanca",22,24,4),
    X("exterior/naranjo_peq",3,29,1), X("exterior/naranjo_peq",12,29,1), X("exterior/naranjo_peq",20,29,1)],
  "puertas":[
    {"x":5,"y":25,"dir":"up","a":"centro_burjassot","ax":5,"ay":7,"dirLlegada":"up"},
    {"x":13,"y":25,"dir":"up","a":"estanco_burjassot","ax":5,"ay":7,"dirLlegada":"up"},
    {"x":24,"y":25,"dir":"up","cerrada":True},{"x":6,"y":9,"dir":"up","cerrada":"cartelFacultad"},{"x":23,"y":18,"dir":"up","cerrada":"cartelErmita"},
    {"x":29,"y":26,"dir":"right","a":"ruta2","ax":0,"ay":6,"dirLlegada":"right"},{"x":29,"y":27,"dir":"right","a":"ruta2","ax":0,"ay":7,"dirLlegada":"right"},
    {"x":14,"y":0,"dir":"up","a":"ruta3","ax":6,"ay":39,"dirLlegada":"up"},{"x":15,"y":0,"dir":"up","a":"ruta3","ax":7,"ay":39,"dirLlegada":"up"}],
  "carteles":[{"x":4,"y":14,"texto":"cartelSilos"},{"x":5,"y":14,"texto":"cartelSilos"}],
  "npcs":[
    {"id":"nerea","sprite":"cameo_nerea","retrato":"cameo_nerea","color":"#9b59d0","x":8,"y":10,"dir":"down","accion":"nerea"},
    {"id":"xiquetPetardet","sprite":"ruta_xiquet","retrato":"clase_chaval","x":12,"y":13,"dir":"up","si_no":"visto_burjassot","habla":"xiquetLlora"},
    {"id":"xiquetContento","sprite":"ruta_xiquet","retrato":"clase_chaval","x":12,"y":13,"dir":"down","si":"visto_burjassot","habla":"xiquetContento"},
    {"id":"reclutaBurj","sprite":"clase_recluta_visto","retrato":"clase_recluta_visto","color":"#f08a2a","x":15,"y":8,"dir":"down","si_no":"visto_burjassot","habla":"reclutaEspera"}],
  "entrenadores":[{"id":"estudiante1","x":10,"y":3,"dir":"right"},{"id":"estudiante2","x":21,"y":8,"dir":"left"}],
  "eventos":[{"x":14,"y":12,"si_no":"visto_burjassot","accion":"teamVisto"},{"x":15,"y":12,"si_no":"visto_burjassot","accion":"teamVisto"},
             {"x":14,"y":2,"si_no":"fredy3","accion":"fredy","id":"fredy3"},{"x":15,"y":2,"si_no":"fredy3","accion":"fredy","id":"fredy3"}],
  "fredy":{"x":14,"y":0},
  "recluta":{"x":15,"y":8}}
out["mapas"]["centro_burjassot"]=interior("centro","centro_burjassot","burjassot",5,25,"centro")
out["mapas"]["estanco_burjassot"]=interior("estanco","estanco_burjassot","burjassot",13,25,"estanco")

# ---------- RUTA 3 14x40: pinar y barranco; la entrada a las cuevas ----------
W,H=14,40
g=lienzo(W,H); borde(g,{(6,0),(7,0),(6,H-1),(7,H-1)})
for y in range(H): g[y][1]='T' if y%2 else 'X'; g[y][12]='T' if y%2 else 'X'
rect(g,6,0,7,H-1,'p')
rect(g,6,30,9,31,'p'); rect(g,8,18,10,19,'p'); rect(g,3,10,6,11,'p')
rect(g,2,33,5,37,'"'); rect(g,8,24,11,28,'"'); rect(g,2,14,5,20,'"'); rect(g,8,4,11,8,'"')
ruta3=filas(g)
out["mapas"]["ruta3"]={"nombre":"ruta3","exterior":True,"fondo":"cueva","filas":ruta3,
  "objetos":[
    X("exterior/pino",8,36,1), X("exterior/pino",2,28,1), X("exterior/pino",8,15,1), X("exterior/pino",2,6,1),
    X("exterior/talud",8,22,1), X("exterior/talud",2,25,1),
    X("exterior/entrada_cueva",8,29,2), X("exterior/rocas_ocre",3,22), X("exterior/roca_ocre",10,11), X("exterior/arbusto_seco",4,12,solido=False,suelo=True), X("exterior/matojo",9,33,solido=False,suelo=True),
    X("exterior/cartel",8,38,1,id="cartelRuta3")],
  "suelo":[{"id":"r3_antimosquits","x":3,"y":37,"objeto":"antimosquits","n":1},{"id":"r3_taronja1","x":11,"y":24,"objeto":"taronja","n":1},{"id":"r3_taronja2","x":3,"y":11,"objeto":"taronja","n":1}],
  "puertas":[
    {"x":6,"y":39,"dir":"down","a":"burjassot","ax":14,"ay":0,"dirLlegada":"down"},{"x":7,"y":39,"dir":"down","a":"burjassot","ax":15,"ay":0,"dirLlegada":"down"},
    {"x":9,"y":30,"dir":"up","a":"cueva1","ax":8,"ay":12,"dirLlegada":"up"},{"x":10,"y":30,"dir":"up","a":"cueva1","ax":9,"ay":12,"dirLlegada":"up"},
    {"x":6,"y":0,"dir":"up","a":"paterna","ax":14,"ay":28,"dirLlegada":"up"},{"x":7,"y":0,"dir":"up","a":"paterna","ax":15,"ay":28,"dirLlegada":"up"}],
  "carteles":[{"x":8,"y":38,"texto":"cartelRuta3"}],
  "entrenadores":[{"id":"runner_r3","x":9,"y":19,"dir":"left"}],
  "cruce":{"desde":[6,39],"hasta":[6,0]}}

# ---------- CUEVAS DE PATERNA: 2 salas medio a oscuras ----------
cueva1=chk([
"WWWWWWWWWWWWWWWWWW",
"WWWWWWWWWWWWWWWWWW",
"WWUUUUUWWWUUUUUUWW",
"WWUUUUUWWWUUUUUUWW",
"WWUWWWWUUUUUWWUUWW",
"WWUWWWWUUUUUWWUUWW",
"WWUUUUUUWWUUUUUUWW",
"WWWWUUUUWWUUUUWWWW",
"WWUUUUUUUUUUUUUUWW",
"WWUUUUWWUUUUWWUUWW",
"WWUUUUWWUUUUWWUUWW",
"WWWWWWWWuuuWWWWWWW",
"WWWWWWWWuuuWWWWWWW",
"WWWWWWWWuuuWWWWWWW"])
out["mapas"]["cueva1"]={"nombre":"cueva1","fondo":"cueva","filas":cueva1,"oscuro":"cueva","sinMapaExterior":True,
  "objetos":[X("exterior/farol_poste",2,9,1,cols=1),X("exterior/farol_poste",15,3,1,cols=1),X("exterior/estalagmita",11,5),X("exterior/escombros",14,9,1),
             X("exterior/viga_mina",6,7,solido=False,suelo=True),X("exterior/charco",2,6,solido=False,suelo=True),X("exterior/agujero",4,3,solido=False,suelo=True)],
  "luces":[[2,9],[15,3]],
  "rocas":[{"id":"roca1","x":2,"y":5}],
  "puertas":[{"x":8,"y":13,"dir":"down","a":"ruta3","ax":9,"ay":30,"dirLlegada":"down"},{"x":9,"y":13,"dir":"down","a":"ruta3","ax":10,"ay":30,"dirLlegada":"down"},{"x":10,"y":13,"dir":"down","a":"ruta3","ax":10,"ay":30,"dirLlegada":"down"}],
  "eventos":[{"x":4,"y":3,"accion":"agujero","a":"cueva2","ax":3,"ay":3},{"x":5,"y":3,"accion":"agujero","a":"cueva2","ax":3,"ay":3}],
  "inicio":[9,12,"up"]}
cueva2=chk([
"WWWWWWWWWWWWWWWWWW",
"WWWWWWWWWWWWWWWWWW",
"WWUUUUUUWWWWUUUUWW",
"WWUUUUUUUUUUUUUUWW",
"WWWWUUWWWWUUWWUUWW",
"WWUUUUUUUUUUWWUUWW",
"WWUUWWWWWWUUUUUUWW",
"WWUUUUUUUUUUWWUUWW",
"WWWWUUWWWWWWWWUUWW",
"WWUUUUUUUUUUUUUUWW",
"WWWWWWWWWWWWWWWWWW",
"WWWWWWWWWWWWWWWWWW"])
out["mapas"]["cueva2"]={"nombre":"cueva2","fondo":"cueva","filas":cueva2,"oscuro":"cueva",
  "objetos":[X("exterior/escalera_mano",2,2,1,cols=1),X("exterior/farol_poste",11,7,1,cols=1),X("exterior/vagoneta",6,5,1),X("exterior/viga_mina",13,3,solido=False,suelo=True),
             X("exterior/estalagmita",8,9),X("exterior/charco",10,3,solido=False,suelo=True)],
  "luces":[[11,7],[2,2]],
  "suelo":[{"id":"cueva_cremaet","x":3,"y":9,"objeto":"cremaet","n":1},{"id":"cueva_mandarina","x":15,"y":9,"objeto":"mandarina","n":1}],
  "puertas":[{"x":2,"y":3,"dir":"up","a":"cueva1","ax":6,"ay":3,"dirLlegada":"down"}],
  "entrenadores":[{"id":"dormido_cueva","x":11,"y":5,"dir":"left"}]}

# ---------- PATERNA 30x30: casas cueva, el gimnasio de Félix y el bar de enfrente ----------
W,H=30,30
g=lienzo(W,H,'p'); borde(g,{(14,H-1),(15,H-1)})
rect(g,1,12,W-2,12,'s'); rect(g,1,13,W-2,14,'a'); rect(g,1,15,W-2,15,'s')
for x in range(W):
    if x%3==0: g[14][x]='l'
rect(g,1,22,W-2,22,'s'); rect(g,1,23,W-2,24,'a'); rect(g,1,25,W-2,25,'s')
rect(g,14,16,15,21,'a'); rect(g,14,26,15,H-1,'a')
for (x,y) in [(3,2),(10,3),(25,2),(6,27),(22,27)]: g[y][x]=','
pat=filas(g)
out["mapas"]["paterna"]={"nombre":"paterna","exterior":True,"fondo":"ciudad","filas":pat,
  "objetos":[
    X("exterior/casa_cueva",2,10,2), X("exterior/casa_cueva_ventana",7,10,2),
    X("exterior/chimenea_alta",4,6,1,cols=1,dx=4), X("exterior/chimenea_med",8,6,1,cols=1), X("exterior/chimenea_peq",3,4,1,cols=1),
    X("edificios/historia/gimnasio_felix",13,11,5), X("exterior/torre_paterna",23,10,3),
    X("edificios/historia/centro_curacion",2,21,5), X("exterior/bar_esquina",9,21,4), X("edificios/estanco",18,21,4),
    X("exterior/rocas_ocre",3,27), X("exterior/arbusto_seco",11,27,solido=False,suelo=True), X("exterior/matojo",24,27,solido=False,suelo=True),
    X("exterior/roca_ocre",26,18), X("exterior/arbusto_seco",27,4,solido=False,suelo=True), X("objetos/farola",12,12), X("objetos/banco",22,16), X("exterior/cartel",22,12,1), X("exterior/cartel",16,22,1)],
  "puertas":[
    {"x":3,"y":11,"dir":"up","a":"casa_paterna","ax":4,"ay":6,"dirLlegada":"up"},{"x":4,"y":11,"dir":"up","a":"casa_paterna","ax":5,"ay":6,"dirLlegada":"up"},
    {"x":17,"y":12,"dir":"up","a":"gimnasio_felix","ax":7,"ay":22,"dirLlegada":"up"},
    {"x":5,"y":22,"dir":"up","a":"centro_paterna","ax":5,"ay":7,"dirLlegada":"up"},
    {"x":11,"y":22,"dir":"up","a":"bar_paterna","ax":5,"ay":7,"dirLlegada":"up"},
    {"x":20,"y":22,"dir":"up","a":"estanco_paterna","ax":5,"ay":7,"dirLlegada":"up"},
    {"x":14,"y":29,"dir":"down","a":"ruta3","ax":6,"ay":0,"dirLlegada":"down"},{"x":15,"y":29,"dir":"down","a":"ruta3","ax":7,"ay":0,"dirLlegada":"down"}],
  "carteles":[{"x":22,"y":12,"texto":"cartelGimFelix"},{"x":23,"y":12,"texto":"cartelGimFelix"},{"x":16,"y":22,"texto":"cartelBar"},{"x":17,"y":22,"texto":"cartelBar"},{"x":24,"y":10,"texto":"cartelTorre"},{"x":25,"y":10,"texto":"cartelTorre"}],
  "npcs":[{"id":"vecinaPaterna","sprite":"ruta_iaia","retrato":"clase_abuela","x":7,"y":17,"dir":"right","habla":"vecinaPaterna"}]}
out["mapas"]["centro_paterna"]=interior("centro","centro_paterna","paterna",5,22,"centro")
out["mapas"]["estanco_paterna"]=interior("estanco","estanco_paterna","paterna",20,22,"estanco")
bar=json.loads(json.dumps(out["mapas"]["casal"])); bar["nombre"]="bar_paterna"
bar["objetos"]=[o for o in bar["objetos"] if o["img"].split("/")[-1] in ("barra_cerveza","mesa_cenas","futbolin_casal","sillas_apiladas","paella_pared")]
for p in bar["puertas"]: p.update({"a":"paterna","ax":11,"ay":22})
bar["npcs"]=[]
bar["entrenadores"]=[{"id":"camarero","x":3,"y":5,"dir":"down"}]
out["mapas"]["bar_paterna"]=bar
casaP=json.loads(json.dumps(out["mapas"]["casa"])); casaP["nombre"]="casa_paterna"; casaP.pop("inicio",None)
for p in casaP["puertas"]: p.update({"a":"paterna","ax":3,"ay":11})
casaP["puertas"][1]["ax"]=4
casaP["npcs"]=[{"id":"abueloPaterna","sprite":"ruta_iaia","retrato":"clase_abuela","x":7,"y":3,"dir":"left","habla":"abueloPaterna"}]
out["mapas"]["casa_paterna"]=casaP

# ---------- GIMNASIO DE FÉLIX 15x24: "Si te paras, te duermes" ----------
gf=chk([
"WWWWWWWWWWWWWWW",
"WWWWWWWWWWWWWWW",
"WWuuuuuuuuuuuWW",
"WWuuuuuuuuuuuWW",
"WWWWWWmmmWWWWWW",
"WWmmmmmmmmmmuWW",
"WWmWWWWWWWWWmWW",
"WWmWWuuuuuWWmWW",
"WWmmmmmuummmmWW",
"WWWWWWmWWWWWWWW",
"WWuummmmmmmmmWW",
"WWWWWWWWWWWWmWW",
"WWmmmmmmmmmmmWW",
"WWmWWWWWWWWWWWW",
"WWmmmmmuummmmWW",
"WWWWWWWWWWWWmWW",
"WWuummmmmmmmmWW",
"WWuWWWWWWWWWWWW",
"WWuuuuuuuuuuuWW",
"WWWWWWWuWWWWWWW",
"WWuuuuuuuuuuuWW",
"WWuuuuuuuuuuuWW",
"WWuuuuuuuuuuuWW",
"WWWWWWWEEWWWWWW"])
out["mapas"]["gimnasio_felix"]={"nombre":"gimnasio_felix","fondo":"gym_felix","filas":gf,"dormir":{"entrada":[7,21,"up"],"segundos":3,"trampa":2},
  "objetos":[
    O("felix_sofa",4,20,[4,20,6,20]), O("felix_mesa_cremaet",9,20,[9,20,10,20]), O("felix_lampara_pie",11,21,[11,21,11,21]),
    O("felix_sillon",9,7,[9,7,10,7]), O("felix_sofa",5,7,[5,7,7,7]), O("felix_sillon",4,11),
    O("felix_hamaca",6,2,[6,2,8,2]), O("felix_cojines",3,3,[3,3,3,3]), O("felix_gato",11,3,[11,3,11,3]), O("felix_manta",2,22,suelo=True),
    O("felix_pilar",2,18,[2,18,2,18]), O("felix_pilar",12,18,[12,18,12,18]), O("felix_mesita_lampara",12,2,[12,2,12,2])],
  "trampas":[[6,8],[7,8],[9,8],[10,8],[4,12],[5,12]],
  "puertas":[{"x":7,"y":23,"dir":"down","a":"paterna","ax":17,"ay":12,"dirLlegada":"down"},{"x":8,"y":23,"dir":"down","a":"paterna","ax":17,"ay":12,"dirLlegada":"down"}],
  "npcs":[{"id":"felixSofa","sprite":"lider_felix","retrato":"lider_felix","color":"#7a6ad8","x":7,"y":19,"dir":"down","si_no":"felixDespierto","accion":"felixSofa"},
          {"id":"felixLider","sprite":"lider_felix","retrato":"lider_felix","color":"#7a6ad8","x":7,"y":3,"dir":"down","si":"felixDespierto","accion":"felixLider"}],
  "entrenadores":[{"id":"dormido_gym","x":12,"y":14,"dir":"left"},{"id":"pijama_gym","x":2,"y":8,"dir":"right"}],
  "inicio":[7,21,"up"]}

json.dump(out,open('src/data/historia/mapas_aventura.json','w'),ensure_ascii=False,indent=1)
