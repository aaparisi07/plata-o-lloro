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
# el gimnasio de Marz: un laberinto a oscuras en 4 tramos (de abajo arriba). En cada uno, un entrenador escondido
# mira al único camino hacia la puerta del tramo siguiente ('1', '2', '3': se abren al ganarle). Marz espera arriba.
gim=chk([
"OOOOOOOOOOOOO",
"OoooooooooooO",
"OoooooooooooO",
"OoooooooooooO",
"OOOOOO3OOOOOO",
"OoooOoooooooO",
"OoOoOoOOOOOoO",
"OoOoooOoooOoO",
"OoOOOoOoOoOoO",
"OoooooooOoooO",
"OOOOO2OOOOOOO",
"OoooooooOoooO",
"OOOoOOOoOoOoO",
"OoooOoooOoOoO",
"OoOOOoOOOoOoO",
"OoooooooooooO",
"OOOOOOOO1OOOO",
"OoooooooooooO",
"OoOOOOOOOoOoO",
"OoooOoooOoOoO",
"OOOoOoOoOoOoO",
"OoooOoOoooOoO",
"OoOOOoOOOOOoO",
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
   "1":{"t":"interior","f":4,"puerta_tramo":1}, "2":{"t":"interior","f":4,"puerta_tramo":2}, "3":{"t":"interior","f":4,"puerta_tramo":3},
   "q":{"t":"interior","f":0}, "k":{"t":"interior","f":1}, "g":{"t":"interior","f":2}, "r":{"t":"interior","f":3}, "o":{"t":"interior","f":4},
   "E":{"t":"interior","f":5},
   "H":{"t":"interior","f":6,"solido":True,"pared":True}, "C":{"t":"interior","f":7,"solido":True,"pared":True},
   "S":{"t":"interior","f":8,"solido":True,"pared":True}, "K":{"t":"interior","f":9,"solido":True,"pared":True},
   "O":{"t":"interior","f":10,"solido":True,"pared":True}, "V":{"t":"interior","f":11,"solido":True,"pared":True}
 },
 "mapas":{
  "marxalenes":{"nombre":"marxalenes","exterior":True,"fondo":"ciudad","filas":marx,
    "animados":[{"anim":"flores","x":x,"y":y} for x,y in [(2,3),(7,3),(24,2),(29,4),(28,21),(30,25),(5,24),(14,26)]],
    "suelo":[{"id":"marx_horchata","x":29,"y":26,"objeto":"horchata","n":1}],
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
    # el casal de la falla (donde te dan el inicial): su rótulo tapa el del bajo de antes, y una flecha encima
    # mientras no tengas inicial
    "rotulos":[{"x":23.5,"y":10.35,"texto":"casal","fila":11}],
    "objetivos":[{"x":23.5,"y":7.2,"si_no":"inicial"}],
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
    # toda la fila 9 (hasta_x): por los lados también se pasaba sin ver a Fredy
    "eventos":[{"x":4,"hasta_x":20,"y":9,"medalla":"careta","si_no":"fredy2","accion":"fredy2"}],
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
    "npcs":[{"id":"fredyCasal","sprite":"fredy","retrato":"fredy","x":5,"y":3,"dir":"down","si_no":"inicial","accion":"apunta"},{"id":"fallerCasal","sprite":"clase_fallero","retrato":"fallero_despistado","x":8,"y":4,"dir":"left","habla":"fallerCasal"}]},
  "gimnasio":{"nombre":"gimnasio","filas":gim,"oscuro":True,"fondo":"gym_marz","objetos":[
      O("marz_telarana",1,0), O("marz_telarana",11,0), O("marz_candelabro",4,0,on="marz_candelabro_on"), O("marz_candelabro",8,0,on="marz_candelabro_on"),
      O("marz_careta",2,2,[2,2,3,2]), O("marz_cuerpo_ninot",9,2,[9,2,10,2]), O("marz_niebla",4,3,suelo=True),
      O("marz_niebla",6,7,suelo=True), O("marz_niebla",2,13,suelo=True), O("marz_niebla",7,21,suelo=True),
      O("marz_espejo",1,25,[1,25,2,25]), O("marz_cajas",10,25,[10,25,11,25])],
    "puertas":[{"x":5,"y":26,"dir":"down","a":"marxalenes","ax":24,"ay":28,"dirLlegada":"down"},{"x":6,"y":26,"dir":"down","a":"marxalenes","ax":24,"ay":28,"dirLlegada":"down"}],
    "entrenadores":[{"id":"faller","x":10,"y":17,"dir":"left"},{"id":"fallera","x":2,"y":11,"dir":"right"},{"id":"ninot_sin_cabeza","x":9,"y":5,"dir":"left"}],
    # Marz espera arriba (se le ve al ganar a los 3); mientras, aparece y desaparece de fondo en 'marzSombras' (por tramo)
    "marz":[{"x":6,"y":1,"dir":"down"}],
    "marzSombras":[[[6,23],[1,17],[11,21],[3,19]],[[6,13],[11,12],[1,15],[3,11]],[[3,7],[11,9],[7,5],[1,5]]],
    # fila de arriba de cada tramo (0: la entrada ... 3: la sala de Marz)
    "tramos":[17,11,5,1],
    # antorchas [x, y, tramo]: al ganar al 1º se encienden las del tramo 0 y el 1; al 2º, las del 2; al 3º, las de Marz
    "antorchas":[[0,24,0],[12,24,0],[3,22,0],[6,20,0],[5,18,0],[0,15,1],[12,15,1],[3,14,1],[8,12,1],[4,13,1],
                 [0,9,2],[12,9,2],[7,6,2],[2,8,2],[8,9,2],[0,2,3],[12,2,3],[3,0,3],[9,0,3]],
    "npcs":[{"id":"guia","sprite":"vigilant","x":3,"y":24,"dir":"right","habla":"guiaGimnas"}],
    "inicio":[5,25,"up"]}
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
    X("objetos/farola",10,12), X("objetos/banco",20,16), X("objetos/papelera",17,16), X("exterior/pozo",9,17,1), X("exterior/fuente",12,6,1,dx=-8), X("objetos/banco",10,6,solido=False,suelo=True), X("objetos/banco",15,6,solido=False,suelo=True), X("exterior/kiosco_flores",19,20,2),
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
  "entrenadores":[{"id":"labrador_r2","x":31,"y":5,"dir":"down"},{"id":"fallero_r2","x":22,"y":5,"dir":"down"},{"id":"fallera_r2","x":16,"y":8,"dir":"up"},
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
             {"x":14,"y":2,"si_no":"fredy3","accion":"fredy","id":"fredy3"},{"x":15,"y":2,"si_no":"fredy3","accion":"fredy","id":"fredy3"},
             {"x":14,"y":1,"si_no":"fredy3","accion":"fredy","id":"fredy3"},{"x":15,"y":1,"si_no":"fredy3","accion":"fredy","id":"fredy3"}],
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
pat=filas(g)   # (sin casillas de hierba sueltas sobre la arena: se veían como cuadrados verdes)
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
  "npcs":[{"id":"vecinaPaterna","sprite":"ruta_iaia","retrato":"clase_abuela","x":16,"y":17,"dir":"left","habla":"vecinaPaterna"}]}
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
# el pilar de la izquierda estaba en (2,18) y tapaba la única subida: ahora está en (2,20)
out["mapas"]["gimnasio_felix"]={"nombre":"gimnasio_felix","fondo":"gym_felix","filas":gf,"dormir":{"entrada":[7,21,"up"],"segundos":3,"trampa":2},
  "objetos":[
    O("felix_sofa",4,20,[4,20,6,20]), O("felix_mesa_cremaet",9,20,[9,20,10,20]), O("felix_lampara_pie",11,21,[11,21,11,21]),
    O("felix_sillon",9,7,[9,7,10,7]), O("felix_sofa",5,7,[5,7,7,7]), O("felix_sillon",4,11),
    O("felix_hamaca",6,2,[6,2,8,2]), O("felix_cojines",3,3,[3,3,3,3]), O("felix_gato",11,3,[11,3,11,3]), O("felix_manta",2,22,suelo=True),
    O("felix_pilar",2,20,[2,20,2,20]), O("felix_pilar",12,18,[12,18,12,18]), O("felix_mesita_lampara",12,2,[12,2,12,2])],
  "trampas":[[6,8],[7,8],[9,8],[10,8],[4,12],[5,12]],
  "puertas":[{"x":7,"y":23,"dir":"down","a":"paterna","ax":17,"ay":12,"dirLlegada":"down"},{"x":8,"y":23,"dir":"down","a":"paterna","ax":17,"ay":12,"dirLlegada":"down"}],
  "npcs":[{"id":"felixSofa","sprite":"lider_felix","retrato":"lider_felix","color":"#7a6ad8","x":7,"y":19,"dir":"down","si_no":"felixDespierto","accion":"felixSofa"},
          {"id":"felixLider","sprite":"lider_felix","retrato":"lider_felix","color":"#7a6ad8","x":7,"y":3,"dir":"down","si":"felixDespierto","accion":"felixLider"}],
  "entrenadores":[{"id":"dormido_gym","x":2,"y":10,"dir":"right"},{"id":"pijama_gym","x":2,"y":8,"dir":"right"}],  # el dormido tapaba en (12,14) la única subida: ahora está en el hueco sin salida de la fila 10
  "inicio":[7,21,"up"]}

# >>> FASE 3
# =====================================================================================================
# FASE 3 (docs/aventura-rutas.md, Rutas 4 y 5; aventura-gimnasios.md §3 y §4; aventura-historia.md, acto 2)
# Ruta 4 (Parque Natural del Turia), Riba-roja y el invernadero de Juan, Ruta 5 (huerta, aeropuerto y polígono
# de Manises), Mislata con el campo de fútbol y el gimnasio de Ra. Mismas normas: nada a menos de 2 casillas del
# borde, felpudo y flecha en las puertas.
# =====================================================================================================
out["leyenda"].update({
  "P":{"t":"ruta","f":1,"hierba":"pinar"}, "D":{"t":"ruta","f":1,"hierba":"descampado"}, "F":{"t":"ruta","f":1,"hierba":"campo"}
})
out["leyenda"]["_info"]+=" Fase 3: 'P' hierba del pinar, 'D' hierba del descampado, 'F' hierba junto al campo (cada una con su tabla en encuentros.json)."
def suelo(id,x,y,obj,n=1): return {"id":id,"x":x,"y":y,"objeto":obj,"n":n}
def P2(x,y,dir,a,ax,ay,dl=None,**k):
    """dos casillas de salida (en horizontal si dir es up/down, en vertical si es left/right)"""
    d=dl or dir
    if dir in ('up','down'): return [dict({"x":x,"y":y,"dir":dir,"a":a,"ax":ax,"ay":ay,"dirLlegada":d},**k),dict({"x":x+1,"y":y,"dir":dir,"a":a,"ax":ax+1,"ay":ay,"dirLlegada":d},**k)]
    return [dict({"x":x,"y":y,"dir":dir,"a":a,"ax":ax,"ay":ay,"dirLlegada":d},**k),dict({"x":x,"y":y+1,"dir":dir,"a":a,"ax":ax,"ay":ay+1,"dirLlegada":d},**k)]
def calle(g,y,x0,x1):
    """acera, dos filas de asfalto con raya y acera"""
    rect(g,x0,y,x1,y,'s'); rect(g,x0,y+1,x1,y+2,'a'); rect(g,x0,y+3,x1,y+3,'s')
    for x in range(x0,x1+1):
        if x%3==0: g[y+2][x]='l'

# ---------- PATERNA: salida al oeste (Ruta 4) por la calle de arriba ----------
pa=out["mapas"]["paterna"]; f=[list(r) for r in pa["filas"]]
f[13][0]='a'; f[14][0]='a'; pa["filas"]=filas(f)
pa["puertas"]+=P2(0,13,"left","ruta4",47,9)

# ---------- RUTA 4 48x16: el Parque Natural del Turia (de Paterna, a la derecha, a Riba-roja) ----------
W,H=48,16
g=lienzo(W,H); borde(g,{(0,9),(0,10),(W-1,9),(W-1,10)})
rect(g,1,2,W-2,5,'~')                       # el río
rect(g,1,9,W-1,10,'.')                      # la senda
rect(g,44,6,45,8,'='); rect(g,44,11,45,14,'=')   # la acequia que baja al río (pasarela por encima de la senda)
rect(g,33,6,40,7,'"'); rect(g,3,6,9,7,'"'); rect(g,24,6,28,7,'"')            # hierba de la orilla
rect(g,13,12,18,13,'P'); rect(g,36,12,41,13,'P')                             # pinar
rect(g,22,12,30,13,'h')                                                       # huerta
for x in range(22,31):
    if x not in (25,26): g[11][x]='|'
ruta4=filas(g)
out["mapas"]["ruta4"]={"nombre":"ruta4","exterior":True,"fondo":"huerta","filas":ruta4,
  "objetos":[
    X("exterior/pantalan",11,6,solido=False,suelo=True), X("exterior/pantalan",30,6,solido=False,suelo=True),
    X("exterior/pasos_rio",15,5,solido=False,suelo=True), X("exterior/orilla",40,6,solido=False,suelo=True),
    X("exterior/carrizo",2,8,1), X("exterior/carrizo",10,7,1), X("exterior/carrizo",29,7,1), X("exterior/carrizo",41,7,1),
    X("exterior/alamo",19,7,1), X("exterior/alamo",31,8,1), X("exterior/sauce",14,8,1), X("exterior/sauce",42,8,1), X("exterior/sauce",21,8,1),
    X("exterior/pasarela_acequia",43,10,solido=False,suelo=True),
    X("exterior/pino",11,13,1), X("exterior/pino",33,13,1), X("exterior/pino",2,13,1), X("exterior/alamo",8,13,1),
    X("exterior/lechugas",22,13,1,cols=3), X("exterior/alcachofas",27,13,1),
    X("exterior/cartel",42,11,1,id="cartelRuta4"), X("exterior/fuente",16,7,1)],
  "suelo":[suelo("r4_horchata1",35,7,"horchata"),suelo("r4_horchata2",16,12,"horchata"),suelo("r4_bunyol",29,12,"bunyol"),
           suelo("r4_taronja1",4,6,"taronja"),suelo("r4_taronja2",40,13,"taronja"),suelo("r4_coca",34,8,"coca_llanda")],
  "puertas":P2(W-1,9,"right","paterna",0,13)+P2(0,9,"left","ribaroja",31,17),
  "carteles":[{"x":42,"y":11,"texto":"cartelRuta4"}],
  # (QA del tramo 2) a mitad de la ruta, la fuente de la labradora: te cura el equipo
  "npcs":[{"id":"fuenteR4","sprite":"clase_labradora","retrato":"clase_labradora","x":17,"y":8,"dir":"down","habla":"fuenteR4","cura":True}],
  "entrenadores":[{"id":"runner_r4a","x":38,"y":8,"dir":"down"},{"id":"runner_r4b","x":32,"y":11,"dir":"up"},
                  {"id":"labrador_r4","x":25,"y":12,"dir":"up"},{"id":"pescador_r4","x":12,"y":8,"dir":"down"},
                  {"id":"labradora_r4","x":6,"y":11,"dir":"up"}],
  "cruce":{"desde":[W-1,9],"hasta":[0,9]}}

# ---------- RIBA-ROJA 32x33: el castillo en lo alto, la calle, el invernadero de Juan y la noria ----------
W,H=32,33
g=lienzo(W,H); borde(g,{(W-1,17),(W-1,18),(14,H-1),(15,H-1)})
rect(g,10,2,23,8,'p')                                  # el alto del castillo
rect(g,18,9,19,15,'p')                                 # la cuesta
calle(g,16,1,W-1)
rect(g,13,20,13,H-1,'s'); rect(g,16,20,16,H-1,'s'); rect(g,14,20,15,H-1,'a')
rect(g,1,26,12,26,'s'); rect(g,17,26,W-2,26,'s')
rect(g,2,29,7,30,'=')                                  # la acequia de la noria
for (x,y) in [(3,3),(27,4),(6,10),(25,2),(5,22),(21,22),(27,29)]: g[y][x]='*'
rr=filas(g)
out["mapas"]["ribaroja"]={"nombre":"ribaroja","exterior":True,"fondo":"huerta","filas":rr,
  "animados":[{"anim":"flores","x":x,"y":y} for x,y in [(4,3),(26,4),(7,10),(4,22),(22,22)]],
  "objetos":[
    X("exterior/castillo",14,6,3), X("exterior/muro_piedra",10,8,1), X("exterior/muro_piedra",13,8,1), X("exterior/muro_piedra",20,8,1),
    X("exterior/olivo",10,5,1), X("exterior/olivo",21,5,1), X("exterior/cipres",12,3,1,cols=1),
    X("edificios/historia/centro_curacion",2,15,5), X("edificios/estanco",9,15,4),
    X("edificios/historia/gimnasio_juan",21,15,5),
    X("exterior/alqueria",2,25,4,dx=8), X("exterior/casa_amarilla",19,25,4), X("exterior/casa_blanca",24,25,4),
    X("exterior/noria",8,30,2), X("exterior/naranjo",19,29,1), X("exterior/naranjo",24,29,1), X("exterior/naranjo_peq",10,23,1),
    X("objetos/farola",17,16), X("objetos/banco",22,20), X("exterior/cartel",17,20,1,id="cartelRibaroja"), X("exterior/cartel",20,15,1,id="cartelGimJuan")],
  "puertas":[
    {"x":5,"y":16,"dir":"up","a":"centro_ribaroja","ax":5,"ay":7,"dirLlegada":"up"},
    {"x":11,"y":16,"dir":"up","a":"estanco_ribaroja","ax":5,"ay":7,"dirLlegada":"up"},
    {"x":25,"y":16,"dir":"up","a":"gimnasio_juan","ax":7,"ay":27,"dirLlegada":"up"},
    {"x":4,"y":26,"dir":"up","a":"chalet_juan","ax":4,"ay":6,"dirLlegada":"up"},
    {"x":21,"y":26,"dir":"up","cerrada":True},{"x":26,"y":26,"dir":"up","cerrada":True}]
    +P2(W-1,17,"right","ruta4",0,9)+P2(14,H-1,"down","ruta5",6,0),
  "carteles":[{"x":17,"y":20,"texto":"cartelRibaroja"},{"x":20,"y":15,"texto":"cartelGimJuan"},{"x":15,"y":6,"texto":"cartelCastillo"},{"x":16,"y":6,"texto":"cartelCastillo"},{"x":17,"y":6,"texto":"cartelCastillo"}],
  "npcs":[{"id":"vecinoRiba","sprite":"clase_labrador","retrato":"clase_labrador","x":11,"y":21,"dir":"down","habla":"vecinoRiba"},
          {"id":"iaiaRiba","sprite":"ruta_iaia","retrato":"clase_abuela","x":21,"y":7,"dir":"left","habla":"iaiaRiba"}]}
out["mapas"]["centro_ribaroja"]=interior("centro","centro_ribaroja","ribaroja",5,16,"centro")
out["mapas"]["estanco_ribaroja"]=interior("estanco","estanco_ribaroja","ribaroja",11,16,"estanco")
ch=json.loads(json.dumps(out["mapas"]["casa"])); ch["nombre"]="chalet_juan"; ch.pop("inicio",None)
for p in ch["puertas"]: p.update({"a":"ribaroja","ax":4,"ay":26})
ch["npcs"]=[{"id":"isa","sprite":"cameo_isa","retrato":"cameo_isa","color":"#e07ab0","x":6,"y":3,"dir":"down","habla":"isa"}]
out["mapas"]["chalet_juan"]=ch

# ---------- GIMNASIO DE JUAN 15x29: "El interrogatorio" (invernadero de 3 salas) ----------
# De abajo arriba: sala 1 (entrada), puerta con pregunta, sala 2, puerta, sala 3, puerta, Juan.
# En cada sala, una pizarra con el plan de una quedada; al pisar la casilla delante de la puerta, Juan pregunta por
# el altavoz. Las mangueras riegan una fila entera a ritmo fijo: si te pillan, vuelves al principio de la sala.
gj=chk([
"VVVVVVVVVVVVVVV",
"VVVVVVVVVVVVVVV",
"V,,,,,,,,,,,,,V",
"V,,,,,,,,,,,,,V",
"V,,,,,,,,,,,,,V",
"V,,,,,,,,,,,,,V",
"VVVVVVVpVVVVVVV",
"V,,,,,,,,,,,,,V",
"V,,,,,,,,,,,,,V",
"V,,,,,,,,,,,,,V",
"V,,,,,,,,,,,,,V",
"V,,,,,,,,,,,,,V",
"V,,,,,,,,,,,,,V",
"VVVVVVVpVVVVVVV",
"V,,,,,,,,,,,,,V",
"V,,,,,,,,,,,,,V",
"V,,,,,,,,,,,,,V",
"V,,,,,,,,,,,,,V",
"V,,,,,,,,,,,,,V",
"V,,,,,,,,,,,,,V",
"VVVVVVVpVVVVVVV",
"V,,,,,,,,,,,,,V",
"V,,,,,,,,,,,,,V",
"V,,,,,,,,,,,,,V",
"V,,,,,,,,,,,,,V",
"V,,,,,,,,,,,,,V",
"V,,,,,,,,,,,,,V",
"V,,,,,,,,,,,,,V",
"VVVVVVVEEVVVVVV"])
out["mapas"]["gimnasio_juan"]={"nombre":"gimnasio_juan","fondo":"gym_juan","filas":gj,"verde":True,
  "objetos":[
    O("juan_puerta",7,6,id="puertaJuan3"), O("juan_puerta",7,13,id="puertaJuan2"), O("juan_puerta",7,20,id="puertaJuan1"),
    O("juan_altavoz",9,6), O("juan_altavoz",9,13), O("juan_altavoz",9,20),
    O("juan_pizarra",3,13,id="pizarra2"), O("juan_pizarra",3,20,id="pizarra1"), O("juan_pizarra",3,6,id="pizarra3"),
    O("juan_bancal_lechugas",2,26,[2,26,3,26]), O("juan_bancal_alcachofas",11,26,[11,26,12,26]), O("juan_macetas",2,22,[2,22,2,22]),
    O("juan_regadera",12,22,[12,22,12,22]), O("juan_carretilla",11,17,[11,17,12,17]), O("juan_bancal_lechugas",2,17,[2,17,3,17]),
    O("juan_banco",11,8,[11,8,12,8]), O("juan_futbolin",2,9,[2,9,3,9]), O("juan_naranjo",2,3,[2,3,2,3]), O("juan_naranjo",12,3,[12,3,12,3]),
    O("juan_bancal_alcachofas",11,15,[11,15,12,15]), O("juan_macetas",12,10,[12,10,12,10])],
  "cerrojos":[{"x":7,"y":20,"flag":"juan_p1"},{"x":7,"y":13,"flag":"juan_p2"},{"x":7,"y":6,"flag":"juan_p3"}],
  "preguntas":[{"x":7,"y":21,"sala":1},{"x":7,"y":14,"sala":2},{"x":7,"y":7,"sala":3}],
  "salas":[{"desde":21,"hasta":27,"inicio":[7,27,"up"]},{"desde":14,"hasta":19,"inicio":[7,19,"up"]},{"desde":7,"hasta":12,"inicio":[7,12,"up"]}],
  "mangueras":[
    {"x":1,"fila":24,"dir":"right","ms":2600,"on":1100,"fase":0},
    {"x":13,"fila":17,"dir":"left","ms":2400,"on":1000,"fase":600},{"x":1,"fila":16,"dir":"right","ms":2400,"on":1000,"fase":1800},
    {"x":13,"fila":11,"dir":"left","ms":2200,"on":950,"fase":0},{"x":1,"fila":9,"dir":"right","ms":2200,"on":950,"fase":1100}],
  "carteles":[{"x":3,"y":20,"texto":"pizarraJuan1"},{"x":4,"y":20,"texto":"pizarraJuan1"},{"x":3,"y":13,"texto":"pizarraJuan2"},{"x":4,"y":13,"texto":"pizarraJuan2"},
              {"x":3,"y":6,"texto":"pizarraJuan3"},{"x":4,"y":6,"texto":"pizarraJuan3"}],
  "puertas":[{"x":7,"y":28,"dir":"down","a":"ribaroja","ax":25,"ay":16,"dirLlegada":"down"},{"x":8,"y":28,"dir":"down","a":"ribaroja","ax":25,"ay":16,"dirLlegada":"down"}],
  "npcs":[{"id":"juanLider","sprite":"lider_juan","retrato":"lider_juan","color":"#3fae4a","x":7,"y":3,"dir":"down","accion":"juanLider"}],
  "entrenadores":[{"id":"labrador_juan","x":11,"y":23,"dir":"left"},{"id":"labradora_juan","x":3,"y":15,"dir":"right"},{"id":"futbolin_juan","x":11,"y":10,"dir":"left"}],
  "inicio":[7,27,"up"]}

# ---------- RUTA 5 40x24 (en L): huerta, la valla del aeropuerto y el polígono de Manises ----------
W,H=40,24
g=lienzo(W,H); borde(g,{(6,0),(7,0),(W-1,15),(W-1,16)})
for y in range(1,11):
    for x in range(14,W-1): g[y][x]='L' if y>=10 else ','
rect(g,6,0,7,16,'.'); rect(g,6,15,W-1,16,'.')
rect(g,2,4,4,11,'"'); rect(g,9,6,12,12,'"'); rect(g,2,18,5,21,'"')     # huerta
rect(g,24,18,33,21,'D')                                                 # descampado del polígono
rect(g,14,21,22,21,'L'); rect(g,30,11,31,14,'L')
for x in range(14,W-1):
    if x not in (30,31): g[11][x]='|'                                   # la valla del aeropuerto
for y in range(1,11): g[y][14]='|'
rect(g,34,12,37,13,'F')                                                 # el césped junto al campo de Mislata
r5=filas(g)
out["mapas"]["ruta5"]={"nombre":"ruta5","exterior":True,"fondo":"huerta","filas":r5,"aviones":{"y":3,"cada":14000},
  "objetos":[
    X("edificios/historia/aeropuerto",25,9,3), X("exterior/nave_peq",16,9,2), X("exterior/contenedor",21,9,1), X("exterior/cajas",22,7,1),
    X("exterior/puerta_valla",30,11,solido=False,suelo=True),
    X("exterior/taller_ceramica",15,20,3), X("exterior/jarrones",20,20,1), X("exterior/plato_ceramica",21,18,1,cols=1), X("exterior/macetas",19,18,1,cols=1),
    X("exterior/palets",35,20,1), X("exterior/escombros",25,22,solido=False,suelo=True), X("exterior/bidon",34,18,1,cols=1), X("exterior/farola_poligono",23,14,1,cols=1),
    X("exterior/naranjo",9,4,1), X("exterior/naranjo",2,15,1), X("exterior/lechugas",8,19,1,cols=3), X("exterior/alcachofas",8,21,1),
    X("exterior/olivo",10,2,1),
    X("exterior/cartel",8,2,1,id="cartelRuta5"), X("exterior/cartel",28,13,1,id="cartelAeropuerto")],
  "suelo":[suelo("r5_llimona",3,20,"llimona"),suelo("r5_cremaet",32,20,"cremaet"),suelo("r5_taronja1",11,12,"taronja"),
           suelo("r5_taronja2",3,5,"taronja"),suelo("r5_taronja3",36,12,"taronja")],
  "puertas":P2(6,0,"up","ribaroja",14,31)+P2(W-1,15,"right","mislata",0,16)+[
    {"x":17,"y":21,"dir":"up","a":"taller_ceramica","ax":4,"ay":6,"dirLlegada":"up"},
    {"x":30,"y":10,"dir":"up","a":"aeropuerto","ax":7,"ay":10,"dirLlegada":"up","medallas":5,"cerrada_hasta":"aeropuertoCerrado"},
    {"x":31,"y":10,"dir":"up","a":"aeropuerto","ax":8,"ay":10,"dirLlegada":"up","medallas":5,"cerrada_hasta":"aeropuertoCerrado"}],
  "carteles":[{"x":8,"y":2,"texto":"cartelRuta5"},{"x":28,"y":13,"texto":"cartelAeropuerto"}],
  "entrenadores":[{"id":"abuela_r5","x":10,"y":5,"dir":"left"},
                  {"id":"labrador_r5","x":3,"y":13,"dir":"right"},{"id":"estudiante_r5","x":22,"y":13,"dir":"down"},
                  {"id":"futbolista_r5a","x":33,"y":13,"dir":"down"},{"id":"futbolista_r5b","x":37,"y":18,"dir":"up"}],
  "cruce":{"desde":[6,0],"hasta":[W-1,15]}}
tc=json.loads(json.dumps(out["mapas"]["casa"])); tc["nombre"]="taller_ceramica"; tc.pop("inicio",None)
for p in tc["puertas"]: p.update({"a":"ruta5","ax":17,"ay":21})
tc["objetos"]=[o for o in tc["objetos"] if "felpudo" in o["img"]]+[
  {"img":"exterior/jarrones","col":1,"fila":3,"s":[1,3,3,3]},{"img":"exterior/plato_ceramica","col":5,"fila":2,"s":[5,2,5,2]},
  {"img":"exterior/macetas","col":8,"fila":3,"s":[8,3,8,3]},{"img":"exterior/jarrones","col":7,"fila":6,"s":[7,6,9,6]}]
tc["npcs"]=[{"id":"ceramista","sprite":"ruta_madre","retrato":"clase_abuela","x":5,"y":4,"dir":"down","habla":"ceramista"}]
out["mapas"]["taller_ceramica"]=tc

# ---------- MISLATA 30x26: el campo de fútbol, el centro, el estanco y el gimnasio de Ra ----------
W,H=30,26
g=lienzo(W,H); borde(g,{(0,15),(0,16),(14,H-1),(15,H-1)})
calle(g,14,0,W-2)
rect(g,13,18,13,H-1,'s'); rect(g,16,18,16,H-1,'s'); rect(g,14,18,15,H-1,'a')
rect(g,2,19,11,23,',')                                  # el campo (césped)
for x in range(2,12): g[21][x]=','
rect(g,17,22,W-2,22,'s')
for (x,y) in [(4,3),(12,2),(24,3),(20,20),(26,20)]: g[y][x]='*'
mis=filas(g)
out["mapas"]["mislata"]={"nombre":"mislata","exterior":True,"fondo":"ciudad","filas":mis,
  "animados":[{"anim":"flores","x":x,"y":y} for x,y in [(5,3),(13,2),(23,3)]],
  "objetos":[
    X("edificios/historia/centro_curacion",2,13,5), X("edificios/estanco",10,13,4), X("edificios/historia/gimnasio_ra",19,13,5),
    {"img":"interiores/ra_porteria_peq","col":2,"fila":20,"s":[2,20,3,20]},
    {"img":"interiores/ra_porteria_peq","col":10,"fila":20,"s":[10,20,11,20]},
    {"img":"interiores/ra_grada","col":5,"fila":18,"s":[5,18,7,18]},{"img":"interiores/ra_grada","col":2,"fila":18,"s":[2,18,4,18]},
    {"img":"interiores/ra_banderin","col":2,"fila":23}, {"img":"interiores/ra_banderin","col":11,"fila":23},
    {"img":"interiores/ra_balon","col":7,"fila":21,"suelo":True},
    X("exterior/casa_azul",18,21,4), X("exterior/casa_ladrillo",23,21,4),
    X("objetos/farola",17,14), X("objetos/papelera",17,18), X("exterior/cartel",27,13,1,id="cartelGimRa"), X("exterior/cartel",12,18,1,id="cartelCampo")],
  "puertas":[
    {"x":5,"y":14,"dir":"up","a":"centro_mislata","ax":5,"ay":7,"dirLlegada":"up"},
    {"x":12,"y":14,"dir":"up","a":"estanco_mislata","ax":5,"ay":7,"dirLlegada":"up"},
    {"x":23,"y":14,"dir":"up","a":"gimnasio_ra","ax":7,"ay":19,"dirLlegada":"up"},
    {"x":20,"y":22,"dir":"up","cerrada":True},{"x":25,"y":22,"dir":"up","cerrada":True}]
    +P2(0,15,"left","ruta5",39,15)+P2(14,H-1,"down","ruta6",7,0,proximament=True),
  "carteles":[{"x":27,"y":13,"texto":"cartelGimRa"},{"x":12,"y":18,"texto":"cartelCampo"}],
  "npcs":[{"id":"marta","sprite":"cameo_marta","retrato":"cameo_marta","color":"#d06a3a","x":9,"y":18,"dir":"down","accion":"marta"},
          {"id":"vecinoMislata","sprite":"ruta_xiquet","retrato":"clase_chaval","x":20,"y":17,"dir":"up","habla":"vecinoMislata"}],
  # la fila 24, delante de la salida a la Ruta 6 (en la 20 se rodeaba por las columnas 1 y 28)
  "eventos":[{"x":1,"hasta_x":28,"y":24,"medalla":"xiulet","si_no":"fredy4","accion":"fredy","id":"fredy4"}],
  "fredy":{"x":9,"y":21}}
out["mapas"]["centro_mislata"]=interior("centro","centro_mislata","mislata",5,14,"centro")
out["mapas"]["estanco_mislata"]=interior("estanco","estanco_mislata","mislata",12,14,"estanco")

# ---------- GIMNASIO DE RA 15x21: "Gana a los benjamines" (campo cubierto) ----------
gr=["OOOOOOOOOOOOOOO","OOOOOOOOOOOOOOO"]+["O,,,,,,,,,,,,,O" for _ in range(17)]+["O,,,,,,,,,,,,,O","OOOOOOOEEOOOOOO"]
gr=chk(gr)
out["mapas"]["gimnasio_ra"]={"nombre":"gimnasio_ra","fondo":"gym_ra","filas":gr,
  "objetos":[
    O("ra_porteria",6,3,[6,3,8,3]), O("ra_marcador",3,1), O("ra_foco",13,4,[13,4,13,4]), O("ra_foco",1,4,[1,4,1,4]),
    O("ra_pizarra",10,1), O("ra_banquillo",11,17,[11,17,13,17]), O("ra_saco_balones",2,17,[2,17,2,17]), O("ra_botellas",3,17,[3,17,3,17]),
    O("ra_conos",5,12,suelo=True), O("ra_conos",9,12,suelo=True), O("ra_banderin",1,10,[1,10,1,10]), O("ra_banderin",13,10,[13,10,13,10]),
    O("ra_balon",7,7,suelo=True)],
  "puertas":[{"x":7,"y":20,"dir":"down","a":"mislata","ax":23,"ay":14,"dirLlegada":"down"},{"x":8,"y":20,"dir":"down","a":"mislata","ax":23,"ay":14,"dirLlegada":"down"}],
  "carteles":[{"x":10,"y":1,"texto":"pizarraRa"},{"x":11,"y":1,"texto":"pizarraRa"}],
  "npcs":[{"id":"raLider","sprite":"lider_ra","retrato":"lider_ra","color":"#d0453a","x":10,"y":6,"dir":"left","accion":"raLider"}],
  "entrenadores":[{"id":"benjamin_delantero","x":7,"y":13,"dir":"down"},{"id":"benjamin_defensa","x":4,"y":10,"dir":"down"},
                  {"id":"benjamin_portero","x":7,"y":4,"dir":"down"}],
  "penalti":{"x":7,"y":7},
  "inicio":[7,19,"up"]}
# <<< FASE 3
# >>> FASE 4
# =====================================================================================================
# FASE 4 (docs/aventura-rutas.md, Ruta 6; aventura-gimnasios.md §5; aventura-historia.md, acto 2)
# Ruta 6 (huerta sur y polígono de Torrent), la nave del Team Visto (laberinto de flechas), Torrent con la torre de
# Joseja, el kebab de Sam y el aeropuerto de Manises por dentro. Mismas normas que las fases 1 a 3.
# =====================================================================================================
out["leyenda"].update({
  "^":{"t":"interior","f":3,"flecha":"up","sobre":"exterior/flecha_arriba"},
  ">":{"t":"interior","f":3,"flecha":"right","sobre":"exterior/flecha_derecha"},
  "_":{"t":"interior","f":3,"flecha":"down","sobre":"exterior/flecha_abajo"},
  "<":{"t":"interior","f":3,"flecha":"left","sobre":"exterior/flecha_izquierda"},
  "0":{"t":"interior","f":3,"stop":True,"sobre":"exterior/casilla_stop"}
})
out["leyenda"]["_info"]+=" Fase 4: '^' '>' '_' '<' flechas del suelo de la nave (al pisarlas te deslizan en esa dirección hasta una casilla '0' de stop o hasta chocar; otra flecha te cambia la dirección)."

# ---------- MISLATA: se abre la salida al sur (Ruta 6) ----------
mi=out["mapas"]["mislata"]
for p in mi["puertas"]:
    if p.get("a")=="ruta6": p.pop("proximament",None)

# ---------- RUTA 6 16x44 (vertical): huerta sur y el polígono de Torrent ----------
W,H=16,44
g=lienzo(W,H); borde(g,{(7,0),(8,0),(7,H-1),(8,H-1)})
rect(g,7,0,8,20,'.')
rect(g,2,3,5,8,'"'); rect(g,10,9,13,14,'"'); rect(g,2,13,5,17,'"')   # huerta
rect(g,10,3,13,6,'h')
rect(g,1,21,W-2,H-2,'L'); rect(g,7,21,8,H-1,'.')                       # el polígono
rect(g,1,23,2,41,'L')
rect(g,2,34,5,38,'D'); rect(g,10,38,13,40,'D')                         # solares
r6=filas(g)
nave_col=4
out["mapas"]["ruta6"]={"nombre":"ruta6","exterior":True,"fondo":"huerta","filas":r6,
  "objetos":[
    X("exterior/naranjo",2,11,1), X("exterior/naranjo",11,17,1), X("exterior/olivo",11,2,1),
    X("exterior/lechugas",10,4,1,cols=3), X("exterior/alcachofas",12,6,1),
    X("exterior/valla_metal",1,20,1), X("exterior/valla_metal",3,20,1), X("exterior/valla_metal",5,20,1,cols=2),
    X("exterior/valla_metal",9,20,1), X("exterior/valla_metal",11,20,1), X("exterior/valla_metal",13,20,1),
    X("exterior/puerta_valla",7,20,solido=False,suelo=True),
    X("exterior/nave_visto",nave_col,27,4),
    X("exterior/conos",10,22,1), X("exterior/cajas",2,23,1), X("exterior/farola_poligono",5,23,1,cols=1), X("exterior/farola_poligono",10,30,1,cols=1),
    X("exterior/contenedor",2,31,1), X("exterior/palets",11,32,1), X("exterior/bidon",13,30,1,cols=1),
    X("exterior/nave_peq",9,36,3), X("exterior/carretilla",2,41,1), X("exterior/cajas",11,41,1),
    X("exterior/cartel",9,2,1,id="cartelRuta6"), X("exterior/cartel",12,27,1,id="cartelNave")],
  "suelo":[suelo("r6_coca",12,12,"coca_llanda"),suelo("r6_llimona",3,36,"llimona"),suelo("r6_antimosquits",13,25,"antimosquits"),
           suelo("r6_taronja",4,4,"taronja")],
  "puertas":P2(7,0,"up","mislata",14,25)+P2(7,H-1,"down","torrent",15,0)+[
    {"x":nave_col+3,"y":28,"dir":"up","a":"nave1","ax":8,"ay":16,"dirLlegada":"up"},
    {"x":nave_col+4,"y":28,"dir":"up","a":"nave1","ax":9,"ay":16,"dirLlegada":"up"}],
  "carteles":[{"x":9,"y":2,"texto":"cartelRuta6"},{"x":12,"y":27,"texto":"cartelNave"}],
  "entrenadores":[{"id":"padre_r6","x":5,"y":10,"dir":"right"},{"id":"labrador_r6","x":10,"y":16,"dir":"left"}],
  "cruce":{"desde":[7,0],"hasta":[7,H-1]}}

# ---------- NAVE DEL TEAM VISTO (mazmorra): dos plantas, tres salas, laberinto de flechas ----------
# Los laberintos salen de scratchpad/gen_flechas.py y se han comprobado con un resolvedor que usa la misma regla que el
# juego (se llega a la salida y desde cualquier casilla en la que te puedes parar se puede volver a la entrada).
# '#' = bloque (cajas, jaulas o bidones del Team Visto, sólidos).
lab1=['OOOOOOOOOOOOOOOOOO', 'Or##rrrrrrr##r0#rO', 'Orrrrrr>0##_r<rr<O', 'O>rrrr^r0rrr_r^rrO', 'Orrrrrrrrr^r_rr##O', 'Orrrr<rr0rrrr^r>_O', 'Or##r<##rr##__rrrO', 'O###rrrrrr##r>0#rO', 'OOOOOOOOOOOOOOOOOO']
lab2=['OOOOOOOOOOOOOOOOOO', 'O#r0###r##rrrrr##O', 'Or>0rrrrrr^r^rrrrO', 'Orrr###rrrr^rr0rrO', 'Or>_rrr<##r^rrr##O', 'O^rrrrr0<rrr_##0rO', 'Or##0r_>r0rrr0<rrO', 'O###rr<rrr###rr#rO', 'OOOOOOOOOOOOOOOOOO']
def bloques(lab,dy,imgs):
    """los '#' del laberinto pasan a ser objetos sólidos (de dos en dos si se puede)"""
    obs=[]; k=0
    for y,row in enumerate(lab):
        x=0
        while x<len(row):
            if row[x]=='#':
                if x+1<len(row) and row[x+1]=='#':
                    im=imgs[k%len(imgs)]; k+=1
                    obs.append({"img":im,"col":x,"fila":y+dy,"s":[x,y+dy,x+1,y+dy]}); x+=2; continue
                obs.append({"img":"exterior/bidon","col":x,"fila":y+dy,"s":[x,y+dy,x,y+dy]})
            x+=1
    return obs
def suelo_lab(lab): return [r.replace('#','r') for r in lab]
# planta baja: sala A (entrada, rows 10-16) y sala B (flechas, rows 2-8); salida arriba en (14,1) a la planta de arriba
n1=["OOOOOOOOOOOOOOOOOO","OOOOOOOOOOOOOOEOOO"]+suelo_lab(lab1)[1:8]+["OOOOOOOOrrOOOOOOOO"]+["Orrrrrrrrrrrrrrrr"+"O" for _ in range(7)]+["OOOOOOOOEEOOOOOOOO"]
n1=chk(n1)
cajas=["interiores/micalet_cajas_visto","exterior/cajas","exterior/jaula","exterior/cajas"]
out["mapas"]["nave1"]={"nombre":"nave1","fondo":"nave_visto","musica":"team_visto","filas":n1,
  "objetos":bloques(lab1[1:8],2,cajas)+[
    {"img":"exterior/servidor","col":1,"fila":11,"s":[1,11,2,11]},{"img":"exterior/servidor","col":13,"fila":11,"s":[13,11,14,11]},
    {"img":"exterior/servidor","col":15,"fila":11,"s":[15,11,16,11]},
    {"img":"exterior/cinta","col":2,"fila":15,"s":[2,15,4,15]},{"img":"exterior/cinta","col":13,"fila":15,"s":[13,15,15,15]},
    {"img":"exterior/jaula","col":4,"fila":16,"s":[4,16,5,16]},
    {"img":"exterior/pantalla_visto","col":11,"fila":9}],
  "puertas":[{"x":8,"y":17,"dir":"down","a":"ruta6","ax":nave_col+3,"ay":28,"dirLlegada":"down"},
             {"x":9,"y":17,"dir":"down","a":"ruta6","ax":nave_col+4,"ay":28,"dirLlegada":"down"},
             {"x":14,"y":1,"dir":"up","a":"nave2","ax":14,"ay":14,"dirLlegada":"up"}],
  "carteles":[{"x":11,"y":9,"texto":"pantallaVisto"},{"x":12,"y":9,"texto":"pantallaVisto"}],
  "entrenadores":[{"id":"recluta_n1","x":3,"y":12,"dir":"right"},{"id":"recluta_n2","x":14,"y":13,"dir":"left"}],
  "inicio":[8,16,"up"]}
# planta de arriba: sala de flechas (rows 8-14) y la sala del fondo (rows 2-6) con la pizarra, la pantalla y la Paella
n2=["OOOOOOOOOOOOOOOOOO","OOOOOOOOOOOOOOOOOO"]+["Orrrrrrrrrrrrrrrr"+"O" for _ in range(5)]+["OOOrOOOOOOOOOOOOOO"]+suelo_lab(lab2)[1:8]+["OOOOOOOOOOOOOOEOOO"]
n2[5]=n2[5][:17]+"E"   # salida de emergencia (a la derecha de la sala del fondo)
n2=chk(n2)
out["mapas"]["nave2"]={"nombre":"nave2","fondo":"nave_visto","musica":"team_visto","filas":n2,
  "objetos":bloques(lab2[1:8],8,cajas)+[
    {"img":"interiores/juan_pizarra","col":5,"fila":1},{"img":"exterior/pantalla_visto","col":9,"fila":1},
    {"img":"exterior/servidor","col":12,"fila":2,"s":[12,2,13,2]},{"img":"exterior/servidor","col":1,"fila":2,"s":[1,2,2,2]},
    {"img":"exterior/jaula","col":5,"fila":6,"s":[5,6,6,6]},{"img":"exterior/jaula","col":7,"fila":6,"s":[7,6,8,6]},
    {"img":"exterior/cinta","col":10,"fila":6,"s":[10,6,12,6]}],
  "suelo":[suelo("nave_paella",16,3,"paella")],
  "puertas":[{"x":14,"y":15,"dir":"down","a":"nave1","ax":14,"ay":2,"dirLlegada":"down"},
             {"x":17,"y":5,"dir":"right","a":"ruta6","ax":nave_col+8,"ay":26,"dirLlegada":"right"}],
  "carteles":[{"x":5,"y":1,"texto":"pizarraSilencio"},{"x":6,"y":1,"texto":"pizarraSilencio"},{"x":9,"y":1,"texto":"pantallaVisto"},{"x":10,"y":1,"texto":"pantallaVisto"}],
  "entrenadores":[{"id":"recluta_n3","x":5,"y":3,"dir":"down"},{"id":"recluta_n4","x":12,"y":4,"dir":"down"}],
  "eventos":[{"x":14,"y":y,"si_no":"javiNave","accion":"javi"} for y in range(2,7)],
  "javi":{"x":16,"y":2,"sale":[16,5]},
  "inicio":[14,14,"up"]}

# ---------- TORRENT 34x38: la torre de Joseja, el kebab de Sam, el parque, centro, estanco y casas ----------
W,H=34,38
g=lienzo(W,H); borde(g,{(15,0),(16,0),(15,H-1),(16,H-1)})
rect(g,14,0,14,12,'s'); rect(g,17,0,17,12,'s'); rect(g,15,0,16,12,'a')
calle(g,13,1,W-2)
rect(g,14,17,14,H-1,'s'); rect(g,17,17,17,H-1,'s'); rect(g,15,17,16,H-1,'a')
rect(g,1,26,13,26,'s')                                   # la acera de la torre
rect(g,19,19,30,28,',')                                  # el parque
rect(g,22,23,27,24,'L'); rect(g,24,19,25,28,'L')
rect(g,1,34,13,34,'s'); rect(g,18,34,W-2,34,'s')         # la acera de las casas
for (x,y) in [(20,20),(29,20),(20,27),(29,27),(4,3),(28,3),(9,29),(26,30)]: g[y][x]='*'
tor=filas(g)
out["mapas"]["torrent"]={"nombre":"torrent","exterior":True,"fondo":"ciudad","filas":tor,
  "animados":[{"anim":"flores","x":x,"y":y} for x,y in [(21,20),(28,27),(5,3),(10,29)]],
  "objetos":[
    X("edificios/historia/centro_curacion",2,12,5), X("exterior/bar_esquina",9,12,4,id="kebab"), X("edificios/estanco",20,12,4),
    X("edificios/historia/gimnasio_joseja",2,25,5),
    X("exterior/palmera",30,11,1,cols=2), X("exterior/palmera",21,5,1,cols=2), X("exterior/naranjo",26,5,1),
    X("exterior/palmera",19,21,1,cols=2), X("exterior/palmera",28,21,1,cols=2), X("exterior/naranjo",19,27,1), X("exterior/naranjo",27,27,1),
    X("exterior/banco",22,22,1), X("exterior/banco",26,26,1), X("exterior/mesa_picnic",20,25,1),
    X("exterior/naranjo_peq",11,24,1),
    X("exterior/casa_azul",2,33,4), X("exterior/casa_ladrillo",8,33,4), X("exterior/casa_amarilla",20,33,4), X("exterior/casa_blanca",26,33,4),
    X("objetos/farola",18,13), X("objetos/papelera",13,17),
    X("exterior/cartel",18,17,1,id="cartelTorrent"), X("exterior/cartel",11,26,1,id="cartelTorre"), X("exterior/cartel",8,13,1,id="cartelKebab")],
  "puertas":[
    {"x":5,"y":13,"dir":"up","a":"centro_torrent","ax":5,"ay":7,"dirLlegada":"up"},
    {"x":11,"y":13,"dir":"up","a":"kebab_sam","ax":5,"ay":7,"dirLlegada":"up"},
    {"x":22,"y":13,"dir":"up","a":"estanco_torrent","ax":5,"ay":7,"dirLlegada":"up"},
    {"x":4,"y":26,"dir":"up","a":"torre_joseja","ax":6,"ay":18,"dirLlegada":"up"},
    {"x":5,"y":26,"dir":"up","a":"torre_joseja","ax":7,"ay":18,"dirLlegada":"up"},
    {"x":4,"y":34,"dir":"up","cerrada":True},{"x":10,"y":34,"dir":"up","cerrada":True},{"x":22,"y":34,"dir":"up","cerrada":True},{"x":28,"y":34,"dir":"up","cerrada":True}]
    +P2(15,0,"up","ruta6",7,43)+P2(15,H-1,"down","ruta7",0,0,proximament=True),
  "carteles":[{"x":18,"y":17,"texto":"cartelTorrent"},{"x":11,"y":26,"texto":"cartelTorre"},{"x":8,"y":13,"texto":"cartelKebab"}],
  "npcs":[
    {"id":"vecinaTorrent","sprite":"ruta_madre","retrato":"madre","x":19,"y":16,"dir":"left","habla":"vecinaTorrent"},
    {"id":"vecinoKebab","sprite":"clase_labrador","retrato":"clase_labrador","x":12,"y":17,"dir":"up","habla":"vecinoKebab"},
    {"id":"iaiaParque","sprite":"ruta_iaia","retrato":"clase_abuela","x":30,"y":24,"dir":"left","habla":"iaiaParque"},
    {"id":"carritoTorre","img":"interiores/joseja_carrito","x":8,"y":26,"dir":"down","accion":"carrito","sitio":"torre","si_no":"josejaVisto","joseja":[9,26]},
    {"id":"carritoParque","img":"interiores/joseja_carrito","x":23,"y":22,"dir":"down","accion":"carrito","sitio":"parque","si_no":"josejaVisto","joseja":[23,21]}]}
out["mapas"]["centro_torrent"]=interior("centro","centro_torrent","torrent",5,13,"centro")
out["mapas"]["estanco_torrent"]=interior("estanco","estanco_torrent","torrent",22,13,"estanco")
kb=interior("estanco","kebab_sam","torrent",11,13)
kb["npcs"]=[dict(n) for n in kb.get("npcs",[])]
for n in kb["npcs"]:
    if n.get("accion")=="tienda" or "estanquero" in str(n.get("sprite","")):
        n.update({"id":"sam","sprite":"cameo_sam","retrato":"cameo_sam","color":"#c8743a","accion":"sam"}); n.pop("habla",None)
kb["objetos"]=[o for o in kb["objetos"] if not any(k in o["img"] for k in ("loteria","tabaco","chuches","postales","caja_","revistero"))]+[
  O("barra_cerveza",0,3,[0,3,2,3]),O("mesa_comedor",8,6,[8,6,10,6])]
kb["npcs"].append({"id":"carritoKebab","img":"interiores/joseja_carrito","x":2,"y":6,"dir":"down","accion":"carrito","sitio":"kebab","si_no":"josejaVisto","joseja":[2,5]})
out["mapas"]["kebab_sam"]=kb

# ---------- LA TORRE (gimnasio de Joseja) 13x20: "El escondite". Dentro no se corre ----------
tj=["SSSSSSSSSSSSS","SSSSSSSSSSSSS"]+["Sqqqqqqqqqqq"+"S" for _ in range(17)]+["SSSSSSEESSSSS"]
tj=chk(tj)
out["mapas"]["torre_joseja"]={"nombre":"torre_joseja","fondo":"gym_joseja","filas":tj,"sinCorrer":True,
  "objetos":[
    O("joseja_almena",2,1), O("joseja_almena",9,1), O("joseja_estandarte",4,1), O("joseja_estandarte",7,1),
    O("joseja_cuna",9,4,[9,4,10,4]), O("joseja_vigilabebes",8,3,[8,3,8,3]), O("joseja_mesa_nota",2,4,[2,4,3,4],id="mesaNota"),
    O("joseja_alfombra_juegos",5,6,suelo=True), O("joseja_caballito",10,9,[10,9,10,9]), O("joseja_bloques",2,9,[2,9,2,9]),
    O("joseja_baul",2,14,[2,14,2,14]), O("joseja_escalera",10,16,[10,16,11,16]), O("joseja_tronera",1,11), O("joseja_tronera",10,11),
    O("joseja_biberon",11,13,[11,13,11,13])],
  "carteles":[{"x":2,"y":4,"texto":"notaJoseja"},{"x":3,"y":4,"texto":"notaJoseja"}],
  "puertas":[{"x":6,"y":19,"dir":"down","a":"torrent","ax":4,"ay":26,"dirLlegada":"down"},{"x":7,"y":19,"dir":"down","a":"torrent","ax":5,"ay":26,"dirLlegada":"down"}],
  "npcs":[{"id":"josejaLider","sprite":"lider_joseja","retrato":"lider_joseja","color":"#8a8a9a","x":6,"y":3,"dir":"down","accion":"josejaLider","si":"josejaVisto"},
          {"id":"carritoGym","img":"interiores/joseja_carrito","x":7,"y":3,"dir":"down","habla":"carritoGym","si":"josejaVisto"}],
  "entrenadores":[{"id":"padre_torre","x":9,"y":12,"dir":"left"},{"id":"madre_torre","x":3,"y":7,"dir":"right"}],
  "inicio":[6,18,"up"]}

# ---------- AEROPUERTO DE MANISES (por dentro) 16x12: se abre con la 5ª medalla ----------
ae=["SSSSSSSSSSSSSSSS","SSSSSSSSSSSSSSSS"]+["Skkkkkkkkkkkkkk"+"S" for _ in range(9)]+["SSSSSSSEESSSSSSS"]
ae=chk(ae)
out["mapas"]["aeropuerto"]={"nombre":"aeropuerto","filas":ae,"musica":"centro",
  "objetos":[
    O("aero_ventana",2,1), O("aero_ventana",10,1),
    O("aero_mostrador",6,4,[6,4,8,4],atraves=True), O("aero_arco",12,4,[12,4,13,4]),
    O("aero_asientos",1,8,[1,8,3,8]), O("aero_asientos",12,8,[12,8,14,8]),
    O("aero_planta",1,3,[1,3,1,3]), O("aero_planta",14,3,[14,3,14,3]), O("aero_maquina",3,4,[3,4,4,4]), O("aero_carrito",10,9,[10,9,11,9])],
  "puertas":[{"x":7,"y":11,"dir":"down","a":"ruta5","ax":30,"ay":10,"dirLlegada":"down"},{"x":8,"y":11,"dir":"down","a":"ruta5","ax":31,"ay":10,"dirLlegada":"down"}],
  "npcs":[{"id":"azafata","sprite":"ruta_madre","retrato":"madre","color":"#3a7ad0","x":7,"y":3,"dir":"down","accion":"aeropuerto"}],
  "carteles":[{"x":12,"y":4,"texto":"cartelVuelos"},{"x":13,"y":4,"texto":"cartelVuelos"}],
  "inicio":[7,10,"up"]}
# <<< FASE 4
# >>> FASE 5
# =====================================================================================================
# FASE 5 (docs/aventura-rutas.md, Ruta 7 y desvío a Cullera; aventura-gimnasios.md §6; aventura-historia.md, acto 3)
# Ruta 7 (arrozales y barracas hasta el lago), La Albufera (la Senyora y el primer combate contra Javi), El Saler
# con el gimnasio de Gregor y el puerto, y Cullera. Mismas normas que las fases 1 a 4.
# =====================================================================================================
out["leyenda"].update({
  "A":{"t":"sext","f":18,"hierba":"arrozal"},
  "n":{"t":"sext","f":5}, "N":{"t":"sext","f":6}, "d":{"t":"sext","f":5,"hierba":"playa","oculta":True},
  "Z":{"t":"sext","f":7,"solido":True,"agua":True}, "Y":{"t":"sext","f":8,"solido":True,"agua":True},
  "j":{"t":"sext","f":17}, "Q":{"t":"sext","f":10}, "R":{"t":"sext","f":11}
})
out["leyenda"]["_info"]+=" Fase 5: tileset 'sext' = tiles/suelos_exterior.png. 'A' arrozal (hierba de la zona albufera), 'n' arena, 'N' arena mojada, 'd' arena de la playa con encuentros (sin animación), 'Z' agua poco profunda, 'Y' agua profunda, 'j' tablones (pantalanes y muelles), 'Q' adoquín, 'R' losas. Con la Barca se navega por las casillas de agua de los mapas con 'barca': true. 'pesca' en encuentros.json = lo que sale con la Canya mirando al agua; 'barca' = lo que sale navegando."

# ---------- TORRENT: se abre la salida al sur (Ruta 7) ----------
to=out["mapas"]["torrent"]
to["puertas"]=[p for p in to["puertas"] if p.get("a")!="ruta7"]+P2(15,37,"down","ruta7",6,0)

# ---------- RUTA 4: con la Barca se llega a la isla (Coca de llanda) ----------
out["mapas"]["ruta4"]["barca"]=True

# ---------- RUTA 7 50x24: arrozales y barracas al norte, el lago al sur (con islas) ----------
W,H=50,24
g=lienzo(W,H); borde(g,{(6,0),(7,0),(W-1,11),(W-1,12)})
rect(g,1,22,W-2,22,'X')
for x in range(1,W-1,2): g[22][x]='T'
rect(g,6,0,7,12,'.'); rect(g,6,11,W-1,12,'.')
rect(g,10,3,17,5,'A'); rect(g,9,6,18,6,'='); g[6][13]='.'; rect(g,10,7,17,9,'A')            # arrozal 1 con su acequia
rect(g,27,2,34,4,'A'); rect(g,26,5,35,5,'='); g[5][30]='.'; rect(g,27,6,34,8,'A')            # arrozal 2
rect(g,41,3,46,8,'A')                                                                       # arrozal 3
rect(g,1,13,W-2,13,'n')                                                                     # la orilla
rect(g,18,14,47,21,'Y'); rect(g,18,14,47,14,'Z'); rect(g,18,14,18,21,'Z')                   # el lago
rect(g,22,13,23,16,'j')                                                                     # el pantalán
rect(g,28,17,31,19,'n'); rect(g,39,16,43,19,'n')                                            # las islas
rect(g,3,16,9,20,'A')                                                                       # arrozal de abajo
rect(g,48,13,48,21,'X')
ruta7=filas(g)
out["mapas"]["ruta7"]={"nombre":"ruta7","exterior":True,"fondo":"albufera","musica":"albufera","barca":True,"filas":ruta7,
  "objetos":[
    X("exterior/pasarela_acequia",12,6,solido=False,suelo=True), X("exterior/pasarela_acequia",29,5,solido=False,suelo=True),
    X("exterior/barraca",20,8,3), X("exterior/barraca_canyes",37,7,2), X("exterior/barraca",11,19,3,dx=0),
    X("exterior/carrizo",19,13,1), X("exterior/carrizo",25,13,1), X("exterior/carrizo",42,16,1), X("exterior/carrizo",14,15,1),
    X("exterior/sauce",2,9,1), X("exterior/sauce",36,9,1), X("exterior/alamo",24,8,1), X("exterior/alamo",47,9,1),
    X("exterior/nasa",34,13,1), X("exterior/red_pesca",37,13,1), X("exterior/barca_remos",24,15,solido=False,suelo=True),
    X("exterior/cartel",9,10,1,id="cartelRuta7")],
  "suelo":[suelo("r7_bunyol1",12,4,"bunyol"),suelo("r7_bunyol2",35,8,"bunyol"),suelo("r7_mandarina1",5,15,"mandarina"),
           suelo("r7_mandarina2",40,17,"mandarina"),suelo("r7_paella",30,18,"paella")],
  "puertas":P2(6,0,"up","torrent",15,37)+P2(W-1,11,"right","albufera",0,10),
  "carteles":[{"x":9,"y":10,"texto":"cartelRuta7"},{"x":10,"y":10,"texto":"cartelRuta7"},{"x":21,"y":9,"texto":"barracaCerrada"}],
  "npcs":[{"id":"tortugas","bicho":"tortugas","nivel":33,"x":42,"y":18,"dir":"down","accion":"bichoQuieto"}],
  "entrenadores":[{"id":"labrador_r7","x":16,"y":10,"dir":"right"},{"id":"pescador_r7a","x":22,"y":16,"dir":"up"},
                  {"id":"pescadora_r7","x":33,"y":13,"dir":"left"},{"id":"pescador_r7b","x":27,"y":13,"dir":"up"},
                  {"id":"recluta_r7a","x":40,"y":10,"dir":"down"},{"id":"recluta_r7b","x":45,"y":13,"dir":"up"}],
  "cruce":{"desde":[6,0],"hasta":[W-1,11]}}

# ---------- LA ALBUFERA 30x22: el lago, el pantalán y la Senyora rodeada por el Team Visto ----------
W,H=30,22
g=lienzo(W,H); borde(g,{(0,10),(0,11),(W-1,10),(W-1,11)})
rect(g,1,1,W-2,1,'X')
rect(g,1,2,W-2,7,'Y'); rect(g,1,8,W-2,8,'Z')
rect(g,1,9,W-2,9,'n'); rect(g,0,10,W-1,11,'.')
rect(g,14,4,15,9,'j')
rect(g,3,13,8,17,'A'); rect(g,19,13,26,17,'A')
rect(g,1,12,W-2,12,'n')
rect(g,1,19,W-2,20,'X')
for x in range(1,W-1,2): g[20][x]='T'
alb=filas(g)
out["mapas"]["albufera"]={"nombre":"albufera","exterior":True,"fondo":"albufera","musica":"albufera","barca":True,"filas":alb,
  "objetos":[
    X("exterior/barraca",10,17,3), X("exterior/barraca_canyes",23,18,2), X("exterior/carrizo",2,9,1), X("exterior/carrizo",26,9,1),
    X("exterior/carrizo",11,9,1), X("exterior/sauce",16,16,1), X("exterior/nasa",18,12,1), X("exterior/red_pesca",4,18,1),
    X("exterior/llaut",22,8,solido=False,suelo=True), X("exterior/cartel",12,12,1,id="cartelAlbufera")],
  "puertas":P2(0,10,"left","ruta7",W-1,11)+P2(W-1,10,"right","el_saler",0,10),
  "carteles":[{"x":12,"y":12,"texto":"cartelAlbufera"},{"x":14,"y":3,"texto":"luzSenyora","si":"javiAlbufera"},{"x":15,"y":3,"texto":"luzSenyora","si":"javiAlbufera"}],
  "npcs":[
    {"id":"senyora","sprite":"legendario_senyora_albufera","x":14,"y":2,"dir":"down","habla":"senyora","si_no":"javiAlbufera","sobreAgua":True,"hoja":32},
    {"id":"reclutaLagoA","sprite":"clase_recluta_visto","retrato":"clase_recluta_visto","color":"#f08a2a","x":11,"y":3,"dir":"right","habla":"reclutaLago","si_no":"javiAlbufera","sobreAgua":True,"barca":True},
    {"id":"reclutaLagoB","sprite":"clase_recluta_visto","retrato":"clase_recluta_visto","color":"#f08a2a","x":18,"y":3,"dir":"left","habla":"reclutaLago","si_no":"javiAlbufera","sobreAgua":True,"barca":True},
    {"id":"javiLago","sprite":"boss_javi","retrato":"boss_javi","color":"#2e9e4f","x":14,"y":5,"dir":"up","habla":"javiLago","si_no":"javiAlbufera"},
    {"id":"gregorLago","sprite":"lider_gregor","retrato":"lider_gregor","color":"#c77a12","x":5,"y":9,"dir":"up","habla":"gregorLago","si_no":"gregorBota"},
    {"id":"pescadorLago","sprite":"ruta_pescador_veterano","retrato":"clase_pescador_veterano","x":25,"y":12,"dir":"up","habla":"pescadorLago"}],
  "eventos":[{"x":9,"y":y,"si_no":"gregorBota","accion":"albufera"} for y in range(9,19) if alb[y][9] in ',.nA'],
  "javi":{"barca":[14,6],"sale":[29,6],"luz":[14,2]}}

# ---------- EL SALER 40x34: el pinar, la calle, el gimnasio de Gregor, el puerto y la playa ----------
W,H=40,34
g=lienzo(W,H); borde(g,{(0,10),(0,11),(16,0),(17,0),(W-1,26),(W-1,27)})
calle(g,9,0,W-2)
rect(g,15,0,15,8,'s'); rect(g,18,0,18,8,'s'); rect(g,16,0,17,8,'a')
rect(g,1,19,W-2,19,'s')
rect(g,1,22,W-2,28,'n'); rect(g,1,29,W-2,29,'N'); rect(g,1,30,W-2,30,'Z'); rect(g,1,31,W-2,32,'Y')
rect(g,31,26,32,31,'j')                                     # el embarcadero
rect(g,16,13,17,18,'R'); rect(g,16,20,17,21,'R')            # el paseo hasta la playa
for (x,y) in [(3,3),(10,2),(30,4),(7,15),(36,15)]: g[y][x]='*'
sal=filas(g)
out["mapas"]["el_saler"]={"nombre":"el_saler","exterior":True,"fondo":"playa","barca":True,"filas":sal,
  "animados":[{"anim":"flores","x":x,"y":y} for x,y in [(4,3),(11,2),(31,4),(8,15)]],
  "objetos":[
    X("edificios/historia/centro_curacion",2,8,5), X("edificios/historia/gimnasio_gregor",21,8,6), X("exterior/casa_azul",32,8,4),
    X("exterior/pino_saler",9,5,2), X("exterior/pino",11,8,1), X("exterior/pino_saler",3,4,1),
    X("edificios/estanco",2,18,4), X("exterior/casa_blanca",11,18,4), X("edificios/historia/puerto",19,18,6), X("exterior/casa_amarilla",33,18,4),
    X("exterior/naranjo_peq",8,21,1), X("exterior/naranjo_peq",24,21,1), X("exterior/naranjo_peq",37,21,1),
    X("exterior/chiringuito",4,25,2), X("exterior/sombrilla",11,25,1), X("exterior/tumbona",13,26,1), X("exterior/sombrilla",20,25,1),
    X("exterior/silla_socorrista",26,24,1), X("exterior/duna",8,28,1), X("exterior/duna",21,28,1),
    X("exterior/barca_vela",33,31,solido=False,suelo=True),
    X("objetos/farola",10,12), X("objetos/papelera",30,12), X("exterior/cartel",19,8,1,id="cartelSaler"), X("exterior/cartel",14,19,1,id="cartelPlaya")],
  "puertas":[
    {"x":5,"y":9,"dir":"up","a":"centro_saler","ax":5,"ay":7,"dirLlegada":"up"},
    {"x":25,"y":9,"dir":"up","a":"gimnasio_gregor","ax":7,"ay":21,"dirLlegada":"up"},
    {"x":34,"y":9,"dir":"up","cerrada":True},
    {"x":4,"y":19,"dir":"up","a":"estanco_saler","ax":5,"ay":7,"dirLlegada":"up"},
    {"x":13,"y":19,"dir":"up","a":"casa_saler","ax":4,"ay":6,"dirLlegada":"up"},
    {"x":23,"y":19,"dir":"up","a":"puerto","ax":7,"ay":10,"dirLlegada":"up","medallas":6,"cerrada_hasta":"puertoCerrado"},
    {"x":35,"y":19,"dir":"up","cerrada":True}]
    +P2(0,10,"left","albufera",29,10)+P2(16,0,"up","ruta8",0,0,proximament=True)+P2(W-1,26,"right","cullera",0,12),
  "carteles":[{"x":19,"y":8,"texto":"cartelSaler"},{"x":20,"y":8,"texto":"cartelSaler"},{"x":14,"y":19,"texto":"cartelPlaya"},{"x":15,"y":19,"texto":"cartelPlaya"}],
  "npcs":[{"id":"vecinaSaler","sprite":"ruta_madre","retrato":"madre","x":8,"y":12,"dir":"down","habla":"vecinaSaler"},
          {"id":"socorristaSaler","sprite":"ruta_socorrista","retrato":"clase_socorrista","x":28,"y":25,"dir":"down","habla":"socorristaSaler"},
          {"id":"pescadorSaler","sprite":"ruta_pescador","retrato":"clase_pescador","x":30,"y":27,"dir":"right","habla":"pescadorSaler"}],
  # la columna 1 junto a la entrada desde la Albufera (en la 10 se rodeaba por las filas 9 y 13)
  "eventos":[{"x":1,"y":9,"hasta_y":12,"si":"gregorBota","si_no":"fredy5","accion":"fredy","id":"fredy5"}],
  "fredy":{"x":13,"y":9}}
out["mapas"]["centro_saler"]=interior("centro","centro_saler","el_saler",5,9,"centro")
out["mapas"]["estanco_saler"]=interior("estanco","estanco_saler","el_saler",4,19,"estanco")
cs=json.loads(json.dumps(out["mapas"]["casa"])); cs["nombre"]="casa_saler"; cs.pop("inicio",None)
for p in cs["puertas"]: p.update({"a":"el_saler","ax":12,"ay":19})
cs["npcs"]=[{"id":"iaiaSaler","sprite":"ruta_iaia","retrato":"clase_abuela","x":7,"y":3,"dir":"left","habla":"iaiaSaler"}]
out["mapas"]["casa_saler"]=cs

# ---------- GIMNASIO DE GREGOR 17x23: "Pesca la llave" (muelle con pasarelas que giran) ----------
# La rejilla y las palancas salen de scratchpad/gregor.py, que lo resuelve con la misma regla que el juego:
# palancas 3, 2 y 1 en ese orden (58 pasos) y, desde cualquier estado alcanzable, se puede llegar a Gregor.
gg=chk([
"OOOOOOOOOOOOOOOOO",
"OOOOOOOOOOOOOOOOO",
"OYYYYYjjjjjYYYYYO",
"OYYYYYjjjjjYYYYYO",
"OYYYYYYYYYYYYYYYO",
"OYYYYjjYYYYYYYYYO",
"OYYYYjjYYYYYYYYYO",
"OYYYYjjYYYYYYYYYO",
"OYYYYjjYYYjjYYYYO",
"OYYYYYYYYYjjYYYYO",
"OYYYYYYYYYjjYYYYO",
"OYjjjjjYYYjjYYYYO",
"OYjjYjYYYYYYYYYYO",
"OYYYYjjjjjYYYYYYO",
"OYYjjjjjjjjjjjYYO",
"OYYjjjjjjjjjjjYYO",
"OYYjjjjjjjjjjjYYO",
"OYYjjjjjjjjjjjYYO",
"OYYjjjjjjjjjjjYYO",
"OYYjjjjjjjjjjjYYO",
"OYYjjjjjjjjjjjYYO",
"OYYjjjjjjjjjjjYYO",
"OOOOOOOEEOOOOOOOO"])
out["mapas"]["gimnasio_gregor"]={"nombre":"gimnasio_gregor","fondo":"gym_gregor","filas":gg,
  "objetos":[
    O("gregor_caseta",2,12,[2,11,3,12]), dict(O("gregor_cuerda",5,12,id="cuerdaGregor"),cerrojo="gregorCaseta"),
    O("gregor_noray",6,2,[6,2,6,2]), O("gregor_noray",10,2,[10,2,10,2]), O("gregor_salvavidas",9,2,[9,2,9,2]),
    O("gregor_cubo",3,21,[3,21,3,21]), O("gregor_noray",13,21,[13,21,13,21]), O("gregor_salvavidas",3,14,[3,14,3,14]),
    O("gregor_cubo",13,14,[13,14,13,14])],
  "cerrojos":[{"x":5,"y":12,"flag":"gregorCaseta"}],
  "puertas":[{"x":7,"y":22,"dir":"down","a":"el_saler","ax":25,"ay":9,"dirLlegada":"down"},{"x":8,"y":22,"dir":"down","a":"el_saler","ax":25,"ay":9,"dirLlegada":"down"}],
  "npcs":[{"id":"gregorLider","sprite":"lider_gregor","retrato":"lider_gregor","color":"#c77a12","x":8,"y":2,"dir":"down","accion":"gregorLider"},
          {"id":"pescadorCana","sprite":"ruta_pescador_veterano","retrato":"clase_pescador_veterano","x":5,"y":20,"dir":"right","accion":"canaVieja"},
          {"id":"casetaGregor","x":5,"y":12,"accion":"caseta","invisible":True,"si_no":"gregorCaseta"}],
  "entrenadores":[{"id":"pescador_gregor","x":12,"y":17,"dir":"left"},{"id":"pescador_bota","x":11,"y":8,"dir":"left"},{"id":"pescadora_gregor","x":5,"y":8,"dir":"right"}],
  "gregor":"gregor",
  "inicio":[7,21,"up"]}

# ---------- EL PUERTO (por dentro) 16x12: se abre con la 6ª medalla ----------
pu=["SSSSSSSSSSSSSSSS","SSSSSSSSSSSSSSSS"]+["Skkkkkkkkkkkkkk"+"S" for _ in range(9)]+["SSSSSSSEESSSSSSS"]
pu=chk(pu)
out["mapas"]["puerto"]={"nombre":"puerto","filas":pu,"musica":"centro",
  "objetos":[
    O("puerto_ventana",2,1), O("puerto_ventana",11,1), O("puerto_panel",12,2,[12,2,14,2]),
    O("puerto_taquilla",6,4,[6,4,7,4],atraves=True), O("puerto_timon",1,3,[1,3,1,3]), O("puerto_salvavidas",14,4,[14,4,14,4]),
    O("puerto_asientos",1,8,[1,8,3,8]), O("puerto_asientos",12,8,[12,8,14,8]), O("puerto_cuerda",10,9,suelo=True)],
  "puertas":[{"x":7,"y":11,"dir":"down","a":"el_saler","ax":23,"ay":19,"dirLlegada":"down"},{"x":8,"y":11,"dir":"down","a":"el_saler","ax":23,"ay":19,"dirLlegada":"down"}],
  "npcs":[{"id":"taquillera","sprite":"ruta_madre","retrato":"madre","color":"#3a7ad0","x":7,"y":3,"dir":"down","accion":"puerto"}],
  "carteles":[{"x":12,"y":2,"texto":"cartelBarcos"},{"x":13,"y":2,"texto":"cartelBarcos"},{"x":14,"y":2,"texto":"cartelBarcos"}],
  "inicio":[7,10,"up"]}

# ---------- CULLERA 32x24 (desvío opcional): el pueblo, el castillo, la playa con turistas y el mar ----------
W,H=32,24
g=lienzo(W,H,'n'); borde(g,{(0,12),(0,13)})
rect(g,1,1,W-2,1,'X')
rect(g,2,2,W-2,8,','); rect(g,0,12,12,13,'R'); rect(g,2,9,25,9,'R')
rect(g,4,14,10,17,'d'); rect(g,16,11,22,15,'d')
rect(g,2,19,25,19,'N'); rect(g,2,20,W-2,20,'Z'); rect(g,2,21,W-2,22,'Y'); rect(g,26,10,W-2,19,'Z'); rect(g,27,10,W-2,19,'Y')
cul=filas(g)
out["mapas"]["cullera"]={"nombre":"cullera","exterior":True,"fondo":"playa","barca":True,"filas":cul,
  "objetos":[
    X("exterior/casa_ibiza",3,8,4), X("exterior/casa_blanca",9,8,4), X("exterior/castillo",17,7,3), X("exterior/palmera",23,8,1),
    X("exterior/chiringuito",12,15,2), X("exterior/sombrilla",4,17,1), X("exterior/sombrilla",19,13,1), X("exterior/tumbona",21,16,1),
    X("exterior/silla_socorrista",23,17,1), X("exterior/palmera_alta",2,10,1), X("exterior/cartel",7,11,1,id="cartelCullera")],
  "suelo":[suelo("cul_horchata",22,11,"horchata"),suelo("cul_bunyol",3,16,"bunyol")],
  "puertas":P2(0,12,"left","el_saler",W-1,26)+[{"x":5,"y":9,"dir":"up","cerrada":True},{"x":11,"y":9,"dir":"up","cerrada":True}],
  "carteles":[{"x":7,"y":11,"texto":"cartelCullera"},{"x":8,"y":11,"texto":"cartelCullera"},{"x":18,"y":7,"texto":"castilloCullera"},{"x":19,"y":7,"texto":"castilloCullera"}],
  "npcs":[{"id":"turistaGuiri","sprite":"ruta_turista","retrato":"clase_turista","x":9,"y":12,"dir":"down","habla":"turistaGuiri"}],
  "entrenadores":[{"id":"turista_cullera_a","x":14,"y":12,"dir":"down"},{"id":"turista_cullera_b","x":20,"y":17,"dir":"left"},{"id":"socorrista_cullera","x":22,"y":18,"dir":"left"}]}
# <<< FASE 5
# >>> FASE 6
# =====================================================================================================
# FASE 6 (docs/aventura-rutas.md, Ruta 8 y desvíos a Alboraya y Meliana; aventura-gimnasios.md §7)
# Ruta 8 (el cauce del Turia: de El Saler a Marxalenes, con la subida a la Catedral, la Ciudad de las Artes con
# Borja y los caminos a Benimaclet y Alboraya), Alboraya (horchatería), Benimaclet con el gimnasio de Villa
# ("Pon el flow") y Meliana. Mismas normas que las fases 1 a 5.
# =====================================================================================================
out["leyenda"].update({
  "G":{"t":"sext","f":2,"hierba":"hierba"},
  "e":{"t":"sext","f":13},
  "M":{"t":"sext","f":1},
  "y":{"t":"interior","f":3,"sobre":"interiores/villa_suelo"},
})
out["leyenda"]["_info"]+=" Fase 6: 'G' césped alto del cauce y de la huerta (tabla 'hierba' del mapa), 'e' pista de running (roja), 'M' césped con flores, 'y' suelo del club de Villa."

# ---------- EL SALER: la salida norte lleva ya a la Ruta 8 ----------
sa=out["mapas"]["el_saler"]
sa["puertas"]=[p for p in sa["puertas"] if p.get("a")!="ruta8"]+P2(16,0,"up","ruta8",52,13)
for p in out["mapas"]["casa_saler"]["puertas"]: p.update({"ax":13})

# ---------- MARXALENES: se abre la calle hacia el este (el cauce) ----------
mx=out["mapas"]["marxalenes"]; f=[list(r) for r in mx["filas"]]
f[14][31]='a'; f[15][31]='l'; f[16][31]='a'; mx["filas"]=filas(f)
mx["puertas"]=[p for p in mx["puertas"] if p.get("a")!="ruta8"]+P2(31,14,"right","ruta8",0,6)
# (QA del tramo 2) la Ruta 8 tiene entrenadores de nivel 33-36: desde Marxalenes no se entra hasta las 5 medallas
# (se llega a ella desde El Saler, como manda la historia)
for p in mx["puertas"]:
    if p.get("a")=="ruta8": p.update({"medallas":5,"cerrada_hasta":"ruta8Cerrada"})

# ---------- RUTA 8 60x14: el cauce del Turia ----------
W,H=60,14
g=lienzo(W,H); borde(g,{(0,6),(0,7),(W-1,6),(W-1,7),(20,0),(21,0),(42,0),(43,0),(54,0),(55,0),(52,H-1),(53,H-1)})
rect(g,0,6,W-1,7,'e')                                   # la pista de running
rect(g,20,0,21,5,'.'); rect(g,42,0,43,5,'.'); rect(g,54,0,55,5,'.'); rect(g,52,8,53,H-1,'.')
rect(g,3,2,12,4,'G'); rect(g,26,2,36,4,'G'); rect(g,46,2,51,3,'G')
rect(g,4,9,13,11,'G'); rect(g,32,9,45,11,'G')
for (x,y) in [(16,2),(24,3),(40,2),(57,10),(29,11)]: g[y][x]='M'
r8=filas(g)
out["mapas"]["ruta8"]={"nombre":"ruta8","exterior":True,"fondo":"ruta","filas":r8,
  "objetos":[
    X("exterior/escalinata",20,1,solido=False,suelo=True,cols=3,dx=-8),
    X("exterior/puente_turia",17,12,2), X("exterior/puente_piedra",47,12,1),
    X("exterior/palmera",14,4,1), X("exterior/palmera",23,4,1,dx=4), X("exterior/palmera",38,4,1), X("exterior/palmera_alta",44,4,1,dx=4),
    X("exterior/palmera",2,12,1), X("exterior/palmera_alta",27,12,1), X("exterior/palmera",55,11,1),
    X("exterior/banco_parque",16,9,1), X("exterior/banco_parque",49,9,1), X("exterior/farola",24,9,1),
    # piezas del cauce (tanda 3): la fuente, la glorieta y una curva de pista de atletismo (se pisa)
    X("exterior/fuente",4,4,2), X("exterior/glorieta",30,4,2), X("exterior/pista_running",28,10,suelo=True),
    X("exterior/valla_metal",57,4,1), X("exterior/cartel",18,4,1,id="cartelCatedral"), X("exterior/cartel",8,9,1,id="cartelRuta8")],
  "suelo":[suelo("r8_coca",12,11,"coca_llanda"),suelo("r8_cremaet1",36,3,"cremaet"),suelo("r8_cremaet2",56,9,"cremaet"),
           suelo("r8_llimona1",2,9,"llimona"),suelo("r8_llimona2",30,11,"llimona")],
  "puertas":P2(0,6,"left","marxalenes",31,14)+P2(52,H-1,"down","el_saler",16,0)+P2(42,0,"up","benimaclet",17,29)
    +P2(54,0,"up","alboraya",14,23)
    +P2(20,0,"up","catedral",0,0,medallas=8,cerrada_hasta="catedralCampana",proximament=True)
    +P2(W-1,6,"right","ciudad_artes",0,0,medallas=8,cerrada_hasta="borjaPortero",proximament=True),
  "carteles":[{"x":18,"y":4,"texto":"cartelCatedral"},{"x":19,"y":4,"texto":"cartelCatedral"},{"x":8,"y":9,"texto":"cartelRuta8"},{"x":9,"y":9,"texto":"cartelRuta8"}],
  "npcs":[{"id":"borja","sprite":"cameo_borja","retrato":"cameo_borja","color":"#2b2b2b","x":56,"y":5,"dir":"down","habla":"borja","escala":1.5}],
  "entrenadores":[{"id":"runner_r8a","x":8,"y":5,"dir":"down"},{"id":"runner_r8b","x":28,"y":8,"dir":"up"},
                  {"id":"musico_r8a","x":26,"y":5,"dir":"down"},{"id":"musico_r8b","x":41,"y":5,"dir":"down"},
                  {"id":"estudiante_r8","x":47,"y":8,"dir":"up"},{"id":"turista_r8","x":50,"y":5,"dir":"down"}],
  "cruce":{"desde":[52,H-1],"hasta":[42,0]}}

# ---------- ALBORAYA 30x24: la horchatería y los campos de chufa ----------
W,H=30,24
g=lienzo(W,H); borde(g,{(14,H-1),(15,H-1)})
calle(g,9,1,W-2)
rect(g,14,13,15,H-1,'s')
rect(g,2,15,11,20,'G'); rect(g,18,15,27,20,'G')        # la chufa
rect(g,2,14,11,14,'h'); rect(g,18,14,27,14,'h')
for (x,y) in [(3,3),(26,4),(8,2)]: g[y][x]='M'
alb6=filas(g)
out["mapas"]["alboraya"]={"nombre":"alboraya","exterior":True,"fondo":"huerta","filas":alb6,
  "animados":[{"anim":"flores","x":x,"y":y} for x,y in [(4,3),(27,4)]],
  "objetos":[
    X("exterior/horchateria",13,8,4), X("exterior/alqueria",2,8,4,dx=8), X("exterior/casa_amarilla",21,8,4),
    X("exterior/puesto_comida",18,8,2), X("exterior/naranjo",9,4,1), X("exterior/naranjo",26,7,1),
    X("exterior/cartel",12,8,1,id="cartelHorchateria"),
    X("exterior/cartel",16,14,1,id="cartelAlboraya")],
  "puertas":[{"x":14,"y":9,"dir":"up","a":"horchateria","ax":5,"ay":7,"dirLlegada":"up"},
             {"x":5,"y":9,"dir":"up","cerrada":True},{"x":23,"y":9,"dir":"up","cerrada":True}]
    +P2(14,H-1,"down","ruta8",54,0),
  "carteles":[{"x":12,"y":8,"texto":"cartelHorchateria"},{"x":16,"y":14,"texto":"cartelAlboraya"}],
  "npcs":[{"id":"labradoraAlboraya","sprite":"ruta_labradora","retrato":"clase_labradora","x":12,"y":17,"dir":"left","habla":"labradoraAlboraya"},
          {"id":"vecinoAlboraya","sprite":"ruta_llaurador","retrato":"clase_labrador","x":20,"y":12,"dir":"down","habla":"vecinoAlboraya"}]}
ho=room(12,9,'S','r',(5,6),ventanas=(2,9))
out["mapas"]["horchateria"]={"nombre":"horchateria","filas":ho,"musica":"centro",
  "objetos":[O("mostrador_tienda",3,3,[3,3,7,3],atraves=True), O("expositor_horchata",8,2,[8,2,9,2]), O("dispensador_horchata",1,3,[1,3,2,3]),
             O("mesa_comedor",2,6,[2,6,3,6]), O("mesa_comedor",8,6,[8,6,9,6]), O("silla",4,6,[4,6,4,6]), O("silla",10,6,[10,6,10,6]),
             O("planta",10,3,[10,3,10,3]), O("cuadro_falla",4,1)],
  "puertas":[{"x":5,"y":8,"dir":"down","a":"alboraya","ax":14,"ay":9,"dirLlegada":"down"},{"x":6,"y":8,"dir":"down","a":"alboraya","ax":14,"ay":9,"dirLlegada":"down"}],
  "npcs":[{"id":"horchatera","sprite":"ruta_madre","retrato":"madre","color":"#e8d9a8","x":5,"y":2,"dir":"down","accion":"horchatera"},
          {"id":"clienteHorchata","sprite":"ruta_iaia","retrato":"clase_abuela","x":2,"y":5,"dir":"down","habla":"clienteHorchata"}],
  "inicio":[5,7,"up"]}

# ---------- BENIMACLET 36x30: la plaza, la iglesia y el club de Villa ----------
W,H=36,30
g=lienzo(W,H); borde(g,{(17,0),(18,0),(17,H-1),(18,H-1)})
calle(g,9,1,W-2)
rect(g,17,0,18,8,'s'); rect(g,17,13,18,H-1,'s')
rect(g,1,19,W-2,19,'s')
rect(g,8,21,27,26,'R')                                  # la plaza
for (x,y) in [(3,23),(31,24),(4,27),(30,27)]: g[y][x]='*'
ben=filas(g)
out["mapas"]["benimaclet"]={"nombre":"benimaclet","exterior":True,"fondo":"ciudad","filas":ben,
  "animados":[{"anim":"flores","x":x,"y":y} for x,y in [(4,23),(32,24)]],
  "objetos":[
    X("edificios/historia/centro_curacion",2,8,5), X("exterior/iglesia_benimaclet",10,8,5), X("edificios/historia/gimnasio_villa",23,8,6),
    X("edificios/estanco",2,18,4), X("exterior/casa_ladrillo",11,18,4), X("exterior/casa_azul",21,18,4), X("exterior/casa_amarilla",27,18,4),
    X("exterior/naranjo",8,24,1), X("exterior/naranjo",26,24,1), X("exterior/banco",12,21,1), X("exterior/banco",22,21,1),
    X("objetos/farola",10,12), X("objetos/papelera",30,12), X("objetos/farola",24,26),
    X("exterior/cartel",20,8,1,id="cartelBenimaclet"), X("exterior/cartel",15,19,1,id="cartelClub")],
  "puertas":[
    {"x":5,"y":9,"dir":"up","a":"centro_benimaclet","ax":5,"ay":7,"dirLlegada":"up"},
    {"x":27,"y":9,"dir":"up","a":"gimnasio_villa","ax":7,"ay":24,"dirLlegada":"up"},
    {"x":4,"y":19,"dir":"up","a":"estanco_benimaclet","ax":5,"ay":7,"dirLlegada":"up"},
    {"x":13,"y":19,"dir":"up","cerrada":True},
    {"x":23,"y":19,"dir":"up","a":"casa_benimaclet","ax":4,"ay":6,"dirLlegada":"up"},
    {"x":29,"y":19,"dir":"up","cerrada":True}]
    +P2(17,H-1,"down","ruta8",42,0)+P2(17,0,"up","meliana",16,21),
  "carteles":[{"x":20,"y":8,"texto":"cartelBenimaclet"},{"x":21,"y":8,"texto":"cartelBenimaclet"},{"x":15,"y":19,"texto":"cartelClub"},{"x":16,"y":19,"texto":"cartelClub"}],
  "npcs":[{"id":"vecinoBenimaclet","sprite":"ruta_estudiant","retrato":"clase_estudiante","x":11,"y":23,"dir":"down","habla":"vecinoBenimaclet"},
          {"id":"musicoBenimaclet","sprite":"ruta_musico","retrato":"clase_musico","x":24,"y":23,"dir":"left","habla":"musicoBenimaclet"},
          {"id":"iaiaBenimaclet","sprite":"ruta_iaia","retrato":"clase_abuela","x":32,"y":12,"dir":"down","habla":"iaiaBenimaclet"}]}
out["mapas"]["centro_benimaclet"]=interior("centro","centro_benimaclet","benimaclet",5,9,"centro")
out["mapas"]["estanco_benimaclet"]=interior("estanco","estanco_benimaclet","benimaclet",4,19,"estanco")
cb=json.loads(json.dumps(out["mapas"]["casa"])); cb["nombre"]="casa_benimaclet"; cb.pop("inicio",None)
for p in cb["puertas"]: p.update({"a":"benimaclet","ax":23,"ay":19})
cb["npcs"]=[{"id":"rockeraBenimaclet","sprite":"ruta_madre","retrato":"madre","x":7,"y":3,"dir":"left","habla":"rockeraBenimaclet"}]
out["mapas"]["casa_benimaclet"]=cb

# ---------- GIMNASIO DE VILLA 15x26: "Pon el flow" (4 puertas al ritmo) ----------
# Cada puerta (3 casillas, cols 6-8) se abre pulsando A 4 veces al compás de villa_ritmo (gimnasios.json > villa).
gv=[]
for y in range(26):
    if y<=1: gv.append("O"*15)
    elif y==25: gv.append("OOOOOOOEEOOOOOO")
    elif y in (5,11,16,21): gv.append("OOOOOOyyyOOOOOO")
    else: gv.append("O"+"y"*13+"O")
gv=chk(gv)
PV=[21,16,11,5]
out["mapas"]["gimnasio_villa"]={"nombre":"gimnasio_villa","filas":gv,"fondo":"gym_villa","musica":"villa_ritmo",
  "objetos":[O("villa_cabina_dj",6,2,[6,2,8,2]), O("villa_neon",2,1), O("villa_neon",11,1), O("villa_bola_disco",7,1,dx=-4),
             O("villa_altavoces",1,4,[1,3,1,4]), O("villa_altavoces",13,4,[13,3,13,4]), O("villa_micro",10,3,[10,3,10,3]),
             O("villa_altavoz",1,9,[1,9,1,9]), O("villa_altavoz",13,9,[13,9,13,9]), O("villa_taburete",12,14,[12,14,12,14]),
             O("villa_taburete",2,14,[2,14,2,14]), O("villa_notas",11,19), O("villa_notas",2,19), O("villa_cordon",3,24,[3,24,4,24]),
             O("villa_cordon",10,24,[10,24,11,24])]
            +[dict(O("villa_puerta",6,d,on="villa_puerta_abierta"),id="villaPuerta%d"%(i+1),cerrojo="villaPuerta%d"%(i+1)) for i,d in enumerate(PV)],
  "cerrojos":[{"x":x,"y":d,"flag":"villaPuerta%d"%(i+1)} for i,d in enumerate(PV) for x in (6,7,8)],
  "villa":{"puertas":[{"y":d,"x":[6,7,8]} for d in PV]},
  "puertas":[{"x":7,"y":25,"dir":"down","a":"benimaclet","ax":27,"ay":9,"dirLlegada":"down"},{"x":8,"y":25,"dir":"down","a":"benimaclet","ax":27,"ay":9,"dirLlegada":"down"}],
  "npcs":[{"id":"villaLider","sprite":"lider_villa","retrato":"lider_villa","color":"#8e3ad0","x":7,"y":3,"dir":"down","accion":"villaLider"},
          {"id":"porteroVilla","sprite":"ruta_dj","retrato":"clase_dj","x":10,"y":23,"dir":"left","habla":"porteroVilla"}],
  "entrenadores":[{"id":"musico_villa","x":3,"y":19,"dir":"right"},{"id":"dj_villa","x":11,"y":14,"dir":"left"},{"id":"rapero_villa","x":3,"y":8,"dir":"right"}],
  "inicio":[7,24,"up"]}

# ---------- MELIANA 34x22 (desvío): la huerta, las abejas y la alquería de la pareja ----------
W,H=34,22
g=lienzo(W,H); borde(g,{(16,H-1),(17,H-1)})
rect(g,16,9,17,H-1,'.'); rect(g,2,9,W-3,10,'.')
rect(g,2,12,12,17,'"'); rect(g,21,12,31,17,'"')
rect(g,22,3,30,6,'h')
for (x,y) in [(14,3),(19,4),(3,4)]: g[y][x]='M'
mel=filas(g)
out["mapas"]["meliana"]={"nombre":"meliana","exterior":True,"fondo":"huerta","filas":mel,
  "objetos":[
    X("exterior/alqueria",4,8,4,dx=8), X("exterior/lechugas",22,4,1,solido=False,suelo=True), X("exterior/alcachofas",26,4,1,solido=False,suelo=True),
    X("exterior/lechugas",22,6,1,solido=False,suelo=True), X("exterior/alcachofas",26,6,1,solido=False,suelo=True),
    X("exterior/naranjo",15,6,1), X("exterior/naranjo",19,7,1), X("exterior/pozo",13,18,1),
    X("exterior/cartel",18,19,1,id="cartelMeliana")],
  "puertas":[{"x":7,"y":9,"dir":"up","a":"casa_meliana","ax":4,"ay":6,"dirLlegada":"up"}]+P2(16,H-1,"down","benimaclet",17,0),
  "carteles":[{"x":18,"y":19,"texto":"cartelMeliana"}],
  "npcs":[{"id":"labradorMeliana","sprite":"ruta_llaurador","retrato":"clase_labrador","x":24,"y":8,"dir":"down","habla":"labradorMeliana"},
          {"id":"apicultora","sprite":"ruta_labradora","retrato":"clase_labradora","x":10,"y":11,"dir":"down","habla":"apicultora"}]}
cm=json.loads(json.dumps(out["mapas"]["casa"])); cm["nombre"]="casa_meliana"; cm.pop("inicio",None)
for p in cm["puertas"]: p.update({"a":"meliana","ax":7,"ay":9})
cm["npcs"]=[{"id":"novio","sprite":"ruta_faller","retrato":"clase_fallero","x":6,"y":3,"dir":"right","habla":"novio"},
            {"id":"novia","sprite":"ruta_fallera","retrato":"clase_fallera","x":8,"y":3,"dir":"left","habla":"novia"}]
out["mapas"]["casa_meliana"]=cm
# <<< FASE 6
# >>> FASE 7
# =====================================================================================================
# FASE 7 (docs/aventura-gimnasios.md §8, aventura-historia.md ACTO 3): Marxalenes en Fallas y el gimnasio de
# Alvarito ("Llega antes de la traca"). Marxalenes crece por abajo: una explanada con el gimnasio de Alvarito.
# Con 7 medallas (y hasta ganar la Medalla Metxa) Marxalenes está en Fallas: lo que va en 'fallas' se añade al mapa.
# =====================================================================================================
out["leyenda"].update({
  "ç":{"t":"sext","f":11,"solido":True},
})
out["leyenda"]["_info"]+=" Fase 7: 'ç' losas con valla (no se pisa), en la mascletà de Alvarito."

# ---------- MARXALENES: la explanada de abajo, con el gimnasio de Alvarito ----------
mx=out["mapas"]["marxalenes"]; f=[list(r) for r in mx["filas"]]
W=len(f[0]); B=lambda y:'T' if y%2==0 else 'X'
nuevas=[]
for y in range(32,44):
    if y==32: r=[','] * W
    elif y<=41: r=['R']*W
    else: r=['s']*W
    r[0]=r[-1]=B(y); nuevas.append(r)
f=f[:32]+nuevas+f[32:]
mx["filas"]=filas(f)
mx["objetos"]=[o for o in mx["objetos"] if "gimnasio_alvarito" not in o["img"]]+[
  X("edificios/historia/gimnasio_alvarito",11,41,9),
  X("objetos/farola",4,42), X("objetos/farola",26,42), X("objetos/banco",7,41), X("objetos/papelera",22,41)]
mx["puertas"]=[p for p in mx["puertas"] if p.get("a")!="gimnasio_alvarito"]+[
  {"x":15,"y":42,"dir":"up","a":"gimnasio_alvarito","ax":8,"ay":34,"dirLlegada":"up","medallas":7,"cerrada_hasta":"alvaritoCerrado"}]
mx["carteles"]=[c for c in mx["carteles"] if c.get("texto")!="cartelAlvarito"]+[{"x":13,"y":42,"texto":"cartelAlvarito"}]
# el edificio verde (el gimnasio de Alvarito, cerrado hasta las 7 medallas) dice lo que es
mx["rotulos"]=mx.get("rotulos",[])+[{"x":15.5,"y":37.7,"texto":"gimnasioAlvarito","color":"#1e5a32","fila":41}]
# en Fallas (7 medallas, hasta ganar la Metxa): la falla, buñuelos, luces, falleros y lo que dicen los vecinos
mx["fallas"]={"medallas":7,"hasta":"metxa","musica":"crema",
  # piezas de la tanda 3 (exterior/): la falla grande y la infantil, la carpa del casal, buñuelos, arcos y guirnaldas
  # de luces (se pasa por debajo), vallas, sillas, la torre de sonido y las cajas de fuegos
  "objetos":[X("exterior/falla_monumento",3,39,2), X("exterior/valla_gris",3,40), X("exterior/valla_gris",7,40),
             X("exterior/carpa",21,36,2), X("exterior/torre_sonido",28,35), X("exterior/falla_infantil",25,40),
             X("exterior/sillas_naranja",21,39), X("exterior/cajas_fuegos",20,41),
             X("exterior/puesto_bunyols",13,21),
             X("exterior/arco_luces",4,32,solido=False), X("exterior/arco_luces",23,32,solido=False),
             X("exterior/guirnalda",2,19,solido=False), X("exterior/guirnalda",8,19,solido=False),
             X("exterior/guirnalda",20,19,solido=False), X("exterior/guirnalda",26,19,solido=False)],
  "npcs":[{"id":"falleroMarx","sprite":"ruta_faller","retrato":"clase_fallero","x":10,"y":36,"dir":"left","habla":"falleroMarx"},
          {"id":"falleraMarx","sprite":"ruta_fallera","retrato":"clase_fallera","x":24,"y":38,"dir":"left","habla":"falleraMarx"},
          {"id":"bunyolera","sprite":"ruta_madre","retrato":"madre","x":16,"y":21,"dir":"down","habla":"bunyolera"},
          {"id":"xiquetPetards","sprite":"ruta_xiquet","retrato":"clase_chaval","x":20,"y":31,"dir":"left","habla":"xiquetPetards"}],
  # dos de la directiva en la calle que baja a la explanada: experiencia justo antes del gimnasio
  "entrenadores":[{"id":"fallero_marx","x":3,"y":31,"dir":"right"},{"id":"fallera_marx","x":28,"y":31,"dir":"left"}],
  "habla":{"vecina":"vecinaFallas","xiquet2":"xiquetFallas"}}

# ---------- GIMNASIO DE ALVARITO 17x36: "Llega antes de la traca" (la mascletà) ----------
# Abajo, la zona segura (entrenadores al llegar). La salida (fila 28) empieza la cuenta atrás. Siete franjas de 2 filas
# separadas por vallas con un hueco que va de un lado al otro; arriba, la mesa de mezclas de Alvarito.
# Franjas, tiempos y orden en gimnasios.json > alvarito.
GW,GH=17,36
VALLAS={28:(7,9),25:(1,2),22:(14,15),19:(1,2),16:(14,15),13:(1,2),10:(14,15),7:(7,9)}
ga=[]
for y in range(GH):
    if y<=1 or y==GH-1: r=['O']*GW
    else:
        r=['O']+['R']*(GW-2)+['O']
        if y in VALLAS:
            a,b=VALLAS[y]; r=['O']+['ç']*(GW-2)+['O']
            for x in range(a,b+1): r[x]='R'
        if y>=29: r=['O']+['Q']*(GW-2)+['O']
    ga.append(r)
ga[GH-1][7]=ga[GH-1][8]='E'
ga=filas(ga)
FRANJAS=[[26,27],[23,24],[20,21],[17,18],[14,15],[11,12],[8,9]]
vallas=[]
for y,(a,b) in VALLAS.items():
    x=1
    while x<GW-1:
        if a<=x<=b: x+=1; continue
        if x+1<GW-1 and not (a<=x+1<=b): vallas.append(O("alvarito_valla",x,y)); x+=2
        else: vallas.append(O("alvarito_cubo_arena",x,y)); x+=1
out["mapas"]["gimnasio_alvarito"]={"nombre":"gimnasio_alvarito","filas":ga,"fondo":"gym_alvarito","musica":"crema",
  "objetos":[O("alvarito_mesa_dj",7,3,[7,3,9,3]), O("alvarito_luces",2,2), O("alvarito_luces",12,2),
             O("alvarito_ristra",1,5,[1,5,2,5]), O("alvarito_ristra",14,5,[14,5,15,5]),
             O("alvarito_caja_fuegos",4,3,[4,3,5,3]), O("alvarito_monumento",12,4,[12,4,13,4]),
             O("alvarito_senal",13,33,[13,33,14,33]), O("alvarito_sillas",2,33,[2,33,2,33]), O("alvarito_sillas",3,33,[3,33,3,33]),
             O("alvarito_petardo",1,30), O("alvarito_petardo",15,30)]+vallas,
  "alvarito":{"franjas":[{"y":ys,"x":[1,GW-2]} for ys in FRANJAS],"salida":28,"meta":6},
  "puertas":[{"x":7,"y":GH-1,"dir":"down","a":"marxalenes","ax":15,"ay":42,"dirLlegada":"down"},{"x":8,"y":GH-1,"dir":"down","a":"marxalenes","ax":15,"ay":42,"dirLlegada":"down"}],
  "npcs":[{"id":"alvaritoLider","sprite":"lider_alvarito","retrato":"lider_alvarito","color":"#e0582a","x":8,"y":4,"dir":"down","accion":"alvaritoLider"},
          {"id":"petardero","sprite":"ruta_faller","retrato":"clase_fallero","x":10,"y":32,"dir":"left","habla":"petardero"}],
  "entrenadores":[{"id":"fallero_alvarito","x":3,"y":31,"dir":"right"},{"id":"fallera_alvarito","x":13,"y":30,"dir":"left"}],
  "inicio":[8,34,"up"]}
# <<< FASE 7
# >>> FASE 8
# =====================================================================================================
# FASE 8 (docs/aventura-historia.md CLÍMAX): con 8 medallas se sube por la escalinata de la Ruta 8 a la plaza de la
# Catedral (Fredy guarda la escalera), y se sube al Micalet en 3 tramos con reclutas del Team Visto. Arriba, Javi.
# Mismas normas que las fases 1 a 7.
# =====================================================================================================
out["leyenda"].update({
  "ï":{"t":"sint","f":6,"sobre":"interiores/micalet_suelo"},
  "Ï":{"t":"sint","f":10,"solido":True,"pared":True},
})
out["leyenda"]["_info"]+=" Fase 8: 'ï' suelo de piedra del Micalet, 'Ï' muro de piedra."

# ---------- RUTA 8: la escalinata lleva a la plaza de la Catedral (8 medallas) ----------
r8=out["mapas"]["ruta8"]
r8["puertas"]=[p for p in r8["puertas"] if p.get("a")!="catedral"]+P2(20,0,"up","plaza_catedral",11,20,medallas=8,cerrada_hasta="catedralCampana")

# ---------- PLAZA DE LA CATEDRAL 24x23 ----------
W,H=24,23
g=lienzo(W,H,'Q'); borde(g,{(11,H-1),(12,H-1)})
rect(g,1,1,W-2,1,',')
pc=filas(g)
out["mapas"]["plaza_catedral"]={"nombre":"plaza_catedral","exterior":True,"fondo":"ciudad","filas":pc,
  "objetos":[X("exterior/catedral",6,13,6),
             X("exterior/fuente",3,18,2), X("exterior/fuente",18,18,2),
             X("exterior/farola",4,14), X("exterior/farola",19,14), X("exterior/farola",8,20), X("exterior/farola",15,20),
             X("exterior/banco_parque",3,11), X("exterior/banco_parque",19,11),
             X("exterior/palmera",3,7,1), X("exterior/palmera",18,7,1),
             X("exterior/cartel",7,15,id="cartelCatedral2")],
  "carteles":[{"x":7,"y":15,"texto":"cartelMicalet"}],
  "puertas":[{"x":9,"y":14,"dir":"up","a":"micalet1","ax":6,"ay":12,"dirLlegada":"up"}]
    +P2(11,H-1,"down","ruta8",20,1),
  "npcs":[{"id":"fredyCatedral","sprite":"fredy","retrato":"fredy","x":13,"y":15,"dir":"down","si_no":"javiMicalet","accion":"fredyCatedral"},
          {"id":"turistaCatedral","sprite":"clase_turista","retrato":"clase_turista","x":16,"y":16,"dir":"left","habla":"turistaCatedral"},
          {"id":"iaiaCatedral","sprite":"clase_abuela","retrato":"clase_abuela","x":6,"y":16,"dir":"right","habla":"iaiaCatedral"}],
  "eventos":[{"x":x,"y":19,"accion":"fredyCatedral","si_no":"fredyCatedral"} for x in (11,12)],
  "inicio":[11,20,"up"]}

# ---------- EL MICALET: 3 tramos de escalera ----------
def torre(W,H):
    r=[['Ï']*W for _ in range(H)]
    for y in range(2,H-1):
        for x in range(1,W-1): r[y][x]='ï'
    return r
# tramo 1 (13x14): entras por la puerta de abajo; dos reclutas; la escalera de caracol arriba a la derecha
t=torre(13,14); t[13][6]='E'
out["mapas"]["micalet1"]={"nombre":"micalet1","filas":filas(t),"fondo":"micalet","musica":"team_visto","musica_hasta":"javiMicalet",
  "objetos":[O("micalet_ventana",2,1), O("micalet_ventana",7,1), O("micalet_escalera_caracol",9,3,[9,2,10,3]),
             O("micalet_candelabro",1,4,[1,4,1,4]), O("micalet_candelabro",11,8,[11,8,11,8]),
             O("micalet_banco_iglesia",2,7,[2,7,3,7]), O("micalet_banco_iglesia",4,7,[4,7,5,7]), O("micalet_banco_iglesia",6,7,[6,7,7,7]),
             O("micalet_banco_piedra",8,10,[8,10,9,10]), O("micalet_cajas_visto",2,11,[2,11,3,11])],
  "puertas":[{"x":6,"y":13,"dir":"down","a":"plaza_catedral","ax":9,"ay":15,"dirLlegada":"down"},
             {"x":9,"y":4,"dir":"up","a":"micalet2","ax":3,"ay":9,"dirLlegada":"up"},{"x":10,"y":4,"dir":"up","a":"micalet2","ax":4,"ay":9,"dirLlegada":"up"}],
  "entrenadores":[{"id":"recluta_m1a","x":10,"y":9,"dir":"left"},{"id":"recluta_m1b","x":3,"y":5,"dir":"right"}],
  "inicio":[6,12,"up"]}
# tramo 2 (13x14): la escalera de bajada abajo a la izquierda, la de subida arriba a la izquierda; las cajas del Team Visto
t=torre(13,14)
out["mapas"]["micalet2"]={"nombre":"micalet2","filas":filas(t),"fondo":"micalet","musica":"team_visto","musica_hasta":"javiMicalet",
  "objetos":[O("micalet_ventana",5,1), O("micalet_ventana",9,1), O("micalet_escalera_caracol",3,12,[3,11,4,12]), O("micalet_escalera_caracol",2,3,[2,2,3,3]),
             O("micalet_cajas_visto",6,5,[6,5,7,5]), O("micalet_cajas_visto",9,5,[9,5,10,5]), O("micalet_cajas_visto",9,9,[9,9,10,9]),
             O("micalet_candelabro",11,11,[11,11,11,11]), O("micalet_banco_piedra",6,9,[6,9,7,9])],
  "puertas":[{"x":3,"y":10,"dir":"down","a":"micalet1","ax":9,"ay":5,"dirLlegada":"down"},{"x":4,"y":10,"dir":"down","a":"micalet1","ax":10,"ay":5,"dirLlegada":"down"},
             {"x":2,"y":4,"dir":"up","a":"micalet3","ax":7,"ay":8,"dirLlegada":"up"},{"x":3,"y":4,"dir":"up","a":"micalet3","ax":8,"ay":8,"dirLlegada":"up"}],
  "entrenadores":[{"id":"recluta_m2a","x":8,"y":11,"dir":"left"},{"id":"recluta_m2b","x":8,"y":7,"dir":"left"}],
  "eventos":[{"x":x,"y":8,"accion":"silencio","si_no":"silencioVisto"} for x in range(1,12)],
  "inicio":[3,9,"up"]}
# tramo 3 (15x12): lo alto del campanario, con la campana. Javi delante (hasta el combate); después, el Micalet (post-juego)
t=torre(15,12)
out["mapas"]["micalet3"]={"nombre":"micalet3","filas":filas(t),"fondo":"micalet","musica":"team_visto","musica_hasta":"javiMicalet",
  "objetos":[O("micalet_balaustrada",1,3,[1,3,3,3]), O("micalet_balaustrada",11,3,[11,3,13,3]), O("micalet_campana_arco",6,3,[6,2,7,3]),
             O("micalet_candelabro",4,3,[4,3,4,3]), O("micalet_candelabro",10,3,[10,3,10,3]),
             O("micalet_cajas_visto",1,7,[1,7,2,7]), O("micalet_cajas_visto",12,7,[12,7,13,7]),
             O("micalet_escalera_caracol",7,11,[7,10,8,11])],
  "puertas":[{"x":7,"y":9,"dir":"down","a":"micalet2","ax":2,"ay":5,"dirLlegada":"down"},{"x":8,"y":9,"dir":"down","a":"micalet2","ax":3,"ay":5,"dirLlegada":"down"}],
  "npcs":[{"id":"javiMicalet","sprite":"boss_javi","retrato":"boss_javi","color":"#2e9e4f","x":7,"y":5,"dir":"down","si_no":"javiMicalet","accion":"javiMicalet"},
          {"id":"reclutaM3a","sprite":"clase_recluta_visto","retrato":"clase_recluta_visto","x":4,"y":6,"dir":"down","si_no":"javiMicalet","habla":"reclutaM3"},
          {"id":"reclutaM3b","sprite":"clase_recluta_visto","retrato":"clase_recluta_visto","x":10,"y":6,"dir":"down","si_no":"javiMicalet","habla":"reclutaM3"},
          ],
  "eventos":[{"x":x,"y":7,"accion":"javiMicalet","si_no":"javiMicalet"} for x in (6,7,8)],
  "inicio":[7,8,"up"]}
# ---------- el Alto Mando, repartido antes de la Liga (docs/aventura-cameos.md): con 8 medallas y hasta ser campeón ----------
AM=dict(medallas=8,si_no="campeon")
out["mapas"]["marxalenes"]["npcs"].append(dict(id="erikaBus",sprite="alto_erika",retrato="alto_erika",color="#e0582a",x=16,y=17,dir="down",habla="erikaBus",**AM))
out["mapas"]["burjassot"]["npcs"].append(dict(id="soniaBiblio",sprite="alto_sonia",retrato="alto_sonia",color="#d8a020",x=3,y=9,dir="down",habla="soniaBiblio",**AM))
out["mapas"]["casal"]["npcs"].append(dict(id="claudiaFalla",sprite="alto_claudia",retrato="alto_claudia",color="#2a7ed8",x=4,y=6,dir="left",habla="claudiaFalla",**AM))
out["mapas"]["torrent"]["npcs"]+= [dict(id="sandraParque",sprite="alto_sandra",retrato="alto_sandra",color="#6aa22a",x=27,y=22,dir="down",habla="sandraParque",**AM),
                                    dict(id="cobaya",img="interiores/sandra_jaula_cobaya",x=26,y=22,dir="down",habla="cobaya",**AM)]
out["mapas"]["casa_meliana"]["npcs"].append(dict(id="ireneMeliana",sprite="alto_irene",retrato="alto_irene",color="#8a6ad8",x=5,y=5,dir="up",habla="ireneMeliana",**AM))
# <<< FASE 8
# >>> FASE 9
# =====================================================================================================
# FASE 9 (docs/aventura-rutas.md RUTA VICTÒRIA; aventura-historia.md LA LLIGA): el cauce de noche hasta la Ciudad de
# las Artes, Fredy 6 en la puerta de la Liga, la recepción con Cis y las 6 salas (Alto Mando y Alex), sin volver atrás.
# =====================================================================================================
out["leyenda"].update({
  "Ú":{"t":"sext","f":10,"hierba":"tunel","oculta":True},
  "Ŵ":{"t":"sint","f":13,"solido":True,"pared":True},
  "ê":{"t":"sint","f":9,"sobre":"interiores/erika_suelo_brasas"},
  "ŝ":{"t":"sint","f":9,"sobre":"interiores/sonia_suelo_rayas"},
  "ś":{"t":"sint","f":9,"sobre":"interiores/sonia_suelo_rayos"},
  "ĉ":{"t":"sint","f":2},
  "ā":{"t":"sint","f":2,"solido":True,"sobre":"interiores/claudia_agua"},
  "š":{"t":"sint","f":1,"sobre":"interiores/sandra_suelo_tablas"},
  "ş":{"t":"sint","f":1,"sobre":"interiores/sandra_suelo_musgo"},
  "ī":{"t":"sint","f":5,"sobre":"interiores/irene_suelo_cielo"},
  "ĩ":{"t":"sint","f":5,"sobre":"interiores/irene_suelo_nube"},
  "č":{"t":"sint","f":8},
})
out["leyenda"]["_info"]+=" Fase 9: 'Ú' suelo de los túneles bajo los puentes de la Ruta Victòria (encuentros 'tunel', ocultos), 'Ŵ' pared de ladrillo, suelos de las salas de la Liga: 'ê' Erika, 'ŝ'/'ś' Sonia, 'ĉ' y 'ā' (agua) Claudia, 'š'/'ş' Sandra, 'ī'/'ĩ' Irene, 'č' Alex."

# ---------- RUTA 8: Borja deja pasar a la Ruta Victòria con 8 medallas y el Micalet sonando ----------
r8=out["mapas"]["ruta8"]
r8["puertas"]=[p for p in r8["puertas"] if p.get("a")!="ciudad_artes"]+[
  {"x":59,"y":6,"dir":"right","a":"ruta_victoria","ax":9,"ay":1,"dirLlegada":"down","medallas":8,"cerrada_hasta":"borjaPortero","flag":"javiMicalet","cartel_flag":"borjaMicalet"},
  {"x":59,"y":7,"dir":"right","a":"ruta_victoria","ax":10,"ay":1,"dirLlegada":"down","medallas":8,"cerrada_hasta":"borjaPortero","flag":"javiMicalet","cartel_flag":"borjaMicalet"}]

# ---------- RUTA VICTÒRIA 20x50: el cauce de noche, con farolas; encuentros solo en los túneles ----------
W,H=20,50
g=lienzo(W,H); borde(g,{(9,0),(10,0),(9,H-1),(10,H-1)})
rect(g,9,1,10,H-2,'e')                                   # la pista de running
rect(g,3,6,6,7,'R'); rect(g,13,20,16,21,'R'); rect(g,3,27,6,28,'R'); rect(g,13,40,16,41,'R')
rect(g,4,13,15,16,'Ú'); rect(g,4,33,15,36,'Ú')           # los túneles bajo los dos puentes
for (x,y) in [(3,3),(15,9),(4,23),(16,26),(3,46),(15,44)]: g[y][x]='M'
rv=filas(g)
farolas=[(7,4),(12,9),(7,19),(12,24),(7,30),(12,39),(7,43),(12,46)]
out["mapas"]["ruta_victoria"]={"nombre":"ruta_victoria","exterior":True,"fondo":"ruta_victoria","filas":rv,"oscuro":"noche",
  "luces":[[x,y-2] for x,y in farolas]+[[9,15],[10,15],[9,35],[10,35]],
  "objetos":[X("exterior/farola",x,y) for x,y in farolas]+[
    dict(X("exterior/puente_turia",5,16,solido=False),encima=True), dict(X("exterior/puente_turia",5,36,solido=False),encima=True),
    X("exterior/palmera",3,11,1), X("exterior/palmera",15,18,1), X("exterior/palmera_alta",3,25,1), X("exterior/palmera",15,31,1),
    X("exterior/palmera",3,39,1), X("exterior/palmera_alta",16,47,1,dx=-4),
    X("exterior/banco_parque",13,5,1), X("exterior/banco_parque",4,21,1), X("exterior/banco_parque",14,29,1), X("exterior/banco_parque",4,45,1),
    X("exterior/cartel",12,2,1,id="cartelVictoria")],
  "puente":[[4,13,15,16],[4,33,15,36]],
  "carteles":[{"x":12,"y":2,"texto":"cartelVictoria"}],
  "suelo":[suelo("rv_paella",3,20,"paella"),suelo("rv_coca1",16,6,"coca_llanda"),suelo("rv_coca2",3,44,"coca_llanda"),
           suelo("rv_llimona1",16,30,"llimona"),suelo("rv_llimona2",16,46,"llimona")],
  "puertas":[{"x":9,"y":0,"dir":"up","a":"ruta8","ax":58,"ay":6,"dirLlegada":"left"},{"x":10,"y":0,"dir":"up","a":"ruta8","ax":58,"ay":7,"dirLlegada":"left"}]
    +P2(9,H-1,"down","ciudad_artes",12,1),
  "entrenadores":[{"id":"fallera_mayor_rv","x":5,"y":8,"dir":"right"},{"id":"pescador_veterano_rv","x":14,"y":11,"dir":"left"},
                  {"id":"runner_medalla_rv","x":11,"y":22,"dir":"left"},{"id":"musico_banda_rv","x":5,"y":29,"dir":"right"},
                  {"id":"recluta_reformado_rv","x":14,"y":42,"dir":"left"}],
  "cruce":{"desde":[9,1],"hasta":[9,H-1]}}

# ---------- CIUDAD DE LAS ARTES 26x24: el edificio de la Liga; Fredy espera en la puerta ----------
W,H=26,24
g=lienzo(W,H,'R'); borde(g,{(12,0),(13,0)})
rect(g,2,1,W-3,2,','); rect(g,2,H-3,W-3,H-2,',')
ca=filas(g)
out["mapas"]["ciudad_artes"]={"nombre":"ciudad_artes","exterior":True,"fondo":"liga","filas":ca,"musica":"liga",
  "objetos":[X("edificios/historia/liga",6,16,11),
             X("exterior/palmera_alta",3,9,1), X("exterior/palmera_alta",21,9,1), X("exterior/palmera",3,17,1), X("exterior/palmera",21,17,1),
             X("exterior/farola",5,19), X("exterior/farola",20,19), X("exterior/cartel",10,18,1,id="cartelLiga")],
  "carteles":[{"x":10,"y":18,"texto":"cartelLiga"}],
  "puertas":[{"x":12,"y":17,"dir":"up","a":"liga_recepcion","ax":5,"ay":7,"dirLlegada":"up","flag":"fredy6Ok","cartel_flag":"fredyPuerta"},
             {"x":13,"y":17,"dir":"up","a":"liga_recepcion","ax":6,"ay":7,"dirLlegada":"up","flag":"fredy6Ok","cartel_flag":"fredyPuerta"}]
    +P2(12,0,"up","ruta_victoria",9,48),
  "npcs":[{"id":"fredyLiga","sprite":"fredy","retrato":"fredy","x":14,"y":18,"dir":"down","accion":"fredyLiga"},
          {"id":"borjaLiga","sprite":"cameo_borja","retrato":"cameo_borja","color":"#2b2b2b","x":19,"y":20,"dir":"left","habla":"borjaLiga","escala":1.5,"si":"fredy6Ok"}],
  "eventos":[{"x":x,"y":20,"accion":"fredyLiga","si_no":"fredy6Ok"} for x in range(2,W-2)],
  "inicio":[12,2,"down"]}

# ---------- LA LIGA: recepción (con Cis) y 6 salas seguidas ----------
rec=interior("centro","liga_recepcion","ciudad_artes",12,18)
f=[list(r) for r in rec["filas"]]; f[1][9]='k'; rec["filas"]=filas(f)
rec["puertas"]+= [{"x":9,"y":1,"dir":"up","a":"liga_erika","ax":6,"ay":10,"dirLlegada":"up","liga":True}]
rec["respawn"]=[5,4,"up"]; rec["musica"]="liga"
rec["npcs"]=rec["npcs"]+[{"id":"recepcionista","sprite":"clase_azafata","x":8,"y":3,"dir":"down","accion":"recepcionLiga"}]
out["mapas"]["liga_recepcion"]=rec

SALAS=[("erika","ê","ê","alto_erika"),("sonia","ŝ","ś","alto_sonia"),("claudia","ĉ","ĉ","alto_claudia"),
       ("sandra","š","ş","alto_sandra"),("irene","ī","ĩ","alto_irene"),("campeon","č","č","campeon_alex")]
def sala(i):
    nom,s1,s2,ent=SALAS[i]
    W,H=13,12
    g=[['Ŵ']*W for _ in range(H)]
    for y in range(2,H-1):
        for x in range(1,W-1): g[y][x]=s1 if (x+y)%5 else s2
    for y in range(2,H-1): g[y][6]=s2
    if i<5: g[1][6]=s1                                    # puerta a la siguiente sala
    return g
deco={
 "erika":[O("erika_brasero",2,3,[2,3,3,3]),O("erika_brasero",9,3,[9,3,10,3]),O("erika_columna_antorcha",1,6,[1,6,1,6]),O("erika_columna_antorcha",11,6,[11,6,11,6]),
          O("erika_falla_ardiendo",2,9,[2,9,3,9]),O("erika_cohetes",9,9,[9,9,10,9]),O("erika_brasas",3,6,[3,6,4,6]),O("erika_manguera",10,7,[10,7,10,7])],
 "sonia":[O("sonia_bobina_tesla",2,3,[2,3,3,3]),O("sonia_bobina_tesla",9,3,[9,3,10,3]),O("sonia_generador",1,7,[1,7,3,7]),O("sonia_movil_gigante",9,7,[9,7,10,7]),
          O("sonia_caja_petardos",2,9,[2,9,3,9]),O("sonia_traca",8,9,[8,9,10,9]),O("sonia_panel",1,4,[1,4,2,4]),O("sonia_cable",4,10,suelo=True)],
 "claudia":[O("claudia_palmera",1,4,[1,4,2,4]),O("claudia_palmera",10,4,[10,4,11,4]),O("claudia_barra",2,7,[2,7,3,7]),O("claudia_fuente",9,7,[9,7,10,7]),
          O("claudia_flamenco",2,9,[2,9,3,9]),O("claudia_cubitera",10,9,[10,9,10,9]),O("claudia_bola_disco",6,1)],
 "sandra":[O("sandra_jaula_cobaya",1,4,[1,4,3,4]),O("sandra_terrario",9,4,[9,4,10,4]),O("sandra_colmena",2,7,[2,7,3,7]),O("sandra_maceta",9,7,[9,7,10,7]),
          O("sandra_planta_colgante",1,9,[1,9,2,9]),O("sandra_saco_pienso",10,9,[10,9,10,9]),O("sandra_telarana",10,2,[10,2,11,2]),O("sandra_hoja",3,10,suelo=True)],
 "irene":[O("irene_arco_boda",5,10,suelo=True),O("irene_globos",2,3,[2,3,2,3]),O("irene_globos",10,3,[10,3,10,3]),O("irene_silla_boda",2,7,[2,7,2,7]),
          O("irene_silla_boda",3,7,[3,7,3,7]),O("irene_tarta",9,7,[9,7,10,7]),O("irene_palomas",9,9,[9,9,10,9]),O("irene_silla_boda",2,9,[2,9,2,9])],
 "campeon":[O("campeon_trono",6,2),O("campeon_columna",1,4,[1,4,2,4]),O("campeon_columna",10,4,[10,4,11,4]),O("campeon_columna",1,8,[1,8,2,8]),
          O("campeon_columna",10,8,[10,8,11,8]),O("campeon_estandarte",3,2),O("campeon_estandarte",8,2),O("campeon_trofeo",9,10,[9,10,10,10]),
          O("campeon_alfombra",6,6,suelo=True),O("campeon_alfombra",6,8,suelo=True)],
}
for i,(nom,s1,s2,ent) in enumerate(SALAS):
    mid="liga_"+nom
    sig="liga_"+SALAS[i+1][0] if i<5 else None
    quien="alto_"+nom if i<5 else "campeon_alex"
    m={"nombre":mid,"filas":filas(sala(i)),"fondo":"liga_"+nom,"musica":"liga","sinSalida":True,
       "objetos":([] if nom=="irene" else [O(nom+"_plataforma",5,4,suelo=True)])+deco[nom],
       "npcs":[{"id":quien,"sprite":quien,"retrato":quien,"x":6,"y":3,"dir":"down","accion":"altoMando","quien":quien}],
       "eventos":[{"x":x,"y":6,"accion":"altoMando","quien":quien,"si_no":quien} for x in range(5,8)],
       "puertas":[],"inicio":[6,10,"up"]}
    if sig: m["puertas"]=[{"x":6,"y":1,"dir":"up","a":sig,"ax":6,"ay":10,"dirLlegada":"up","liga":True,"vencido":quien,"cartel_flag":"ligaPuerta"}]
    out["mapas"][mid]=m
# <<< FASE 9
# >>> FASE 10
# =====================================================================================================
# FASE 10 (docs/aventura-fase10.md): el post-juego. Los 4 legendarios (Micalet en lo alto del campanario, la Senyora en
# la luz del lago de la Albufera, Tirant en el castillo de Riba-roja y la Dama d'Elx en un huerto de palmeras secreto
# que sale de la Ruta 1) y las revanchas de los líderes (en sus gimnasios, ver final.js). Mismas normas que siempre.
# =====================================================================================================
LEG=lambda b,x,y,**k: dict({"id":"leg_"+b,"sprite":"legendario_"+b,"x":x,"y":y,"dir":"down","hoja":32,"accion":"legendario","legendario":b,"si":"campeon"},**k)
# el Micalet vuelve a lo alto del campanario, donde estaba Javi
out["mapas"]["micalet3"]["npcs"].append(LEG("micalet",7,5))
# Tirant, delante del castillo de Riba-roja
out["mapas"]["ribaroja"]["npcs"].append(LEG("tirant",13,6))
# la Senyora: pescando en la luz que dejó en el lago (final.js, pescaLuz)
out["mapas"]["albufera"]["luzSenyora"]=[14,2]
for c in out["mapas"]["albufera"]["carteles"]:
    if c.get("texto")=="luzSenyora": c["si_no"]="campeon"   # de campeón, con la Canya se pesca ahí

# ---------- RUTA 1: un hueco entre los árboles de la derecha lleva al huerto de palmeras (abierto al ser campeón) ----------
r1=out["mapas"]["ruta1"]; g=[list(r) for r in r1["filas"]]
g[25][21]=','; g[26][21]=','
r1["filas"]=filas(g)
r1["puertas"]+=P2(21,25,"right","palmeral",1,7,flag="campeon",cartel_flag="palmeralCerrado")
r1.setdefault("objetos",[]).append(X("exterior/arbusto_seco",20,26,solido=False,suelo=True))

# ---------- HUERTO DE PALMERAS secreto 20x16 (la Dama d'Elx) ----------
W,H=20,16
g=lienzo(W,H,','); borde(g,{(0,7),(0,8)})
rect(g,1,7,6,8,'.')            # el camino de entrada
pm=filas(g)
suelos=[dict(img="exterior/suelo_palmeral",col=x,fila=y,suelo=True) for x in range(2,18,2) for y in range(3,14,2)]
out["mapas"]["palmeral"]={"nombre":"palmeral","exterior":True,"fondo":"huerta","filas":pm,"musica":"albufera",
  "objetos":suelos+[
    X("exterior/altar_iberico",8,4,2),
    X("exterior/palmera_datilera",2,5,1), X("exterior/palmera_datilera",15,5,1), X("exterior/palmera_datilera",3,13,1),
    X("exterior/palmera_datilera",15,13,1), X("exterior/palmera_datilera_peq",12,11,1), X("exterior/palmeras_jovenes",5,11,1),
    X("exterior/columna_rota",6,4,1), X("exterior/columna_rota",12,4,1),
    X("exterior/pozo_piedra",16,9,1), X("exterior/acequia_piedra",8,13,1,solido=False,suelo=True),
    X("exterior/luciernagas",4,3,solido=False), X("exterior/luciernagas",14,3,solido=False), X("exterior/luciernagas",10,10,solido=False)],
  "puertas":P2(0,7,"left","ruta1",20,25),
  "npcs":[LEG("dama_elx",9,6)],
  "carteles":[],
  "inicio":[2,7,"right"]}
# <<< FASE 10

# >>> PIEZAS NUEVAS (docs/aventura-pulido.md, parte C)
# =====================================================================================================
# Las piezas de exterior/ de las tandas 4 y 5 (README) donde antes había otras reutilizadas. Solo gráficos: la historia,
# los NPCs, las puertas y los eventos siguen en sus casillas. Mismas normas: nada a menos de 2 casillas del borde.
# =====================================================================================================
# ---------- CIUDAD DE LAS ARTES: piscinas con borde y pasarela blanca, arco, bancos y farolas modernas ----------
ca=out["mapas"]["ciudad_artes"]
agua=lambda x,y: X("exterior/agua_piscina",x,y)
ca["objetos"]=[X("edificios/historia/liga",6,16,11),
  dict(X("exterior/arco_blanco",6,21,solido=False),encima=True),            # la costilla blanca, en la explanada de abajo: se pasa por debajo
  X("exterior/palmeras_maceta",2,5), X("exterior/palmeras_maceta",20,5),
  # piscina de la izquierda (4×7) con su borde arriba y abajo
  *[X("exterior/borde_piscina",x,7) for x in (2,4)], *[agua(x,y) for x in range(2,6) for y in range(8,15)], *[X("exterior/borde_piscina",x,15) for x in (2,4)],
  # piscina de la derecha (4×9) con la pasarela blanca por el medio (filas 10 a 12, pisable)
  *[X("exterior/borde_piscina",x,6) for x in (19,21)], *[agua(x,y) for x in range(19,23) for y in (7,8,9,13,14,15)], *[X("exterior/borde_piscina",x,16) for x in (19,21)],
  *[X("exterior/agua_piscina",x,y,suelo=True) for x in range(19,23) for y in (10,11,12)],   # el agua de debajo de la pasarela (se pinta antes)
  X("exterior/pasarela_blanca",19,12,suelo=True),
  X("exterior/banco_blanco",2,18), X("exterior/banco_blanco",22,18),
  X("exterior/farola_moderna",4,19), X("exterior/farola_moderna",20,19), X("exterior/cartel",10,18,1,id="cartelLiga")]

# ---------- RUTA VICTÒRIA: farolas antiguas, túneles bajo los puentes y la escalinata de bajada al cauce ----------
rv=out["mapas"]["ruta_victoria"]; g=[list(r) for r in rv["filas"]]
for y0 in (13,33):                       # los encuentros, solo dentro del túnel (por donde pasa la pista)
    for y in range(y0,y0+4):
        for x in range(4,16): g[y][x]='e' if x in (9,10) else ','
    for y in range(y0,y0+4):
        for x in range(8,12): g[y][x]='Ú'
rv["filas"]=filas(g)
farolas=[(6,4),(12,9),(6,19),(12,24),(6,30),(12,39),(6,43),(12,46)]   # la de la izquierda, una casilla más allá: no toca el túnel ni la escalinata
rv["objetos"]=[o for o in rv["objetos"] if o["img"] not in ("exterior/farola","exterior/puente_turia")]
rv["objetos"]+=[X("exterior/farola_antigua",x,y) for x,y in farolas]+[
  dict(X("exterior/tunel_puente",8,16,solido=False),encima=True), dict(X("exterior/tunel_puente",8,36,solido=False),encima=True),
  X("exterior/escalinata_parque",8,3,suelo=True)]
rv["luces"]=[[x,y-4] for x,y in farolas]+[[9,15],[10,15],[9,35],[10,35]]
rv["puente"]=[[8,13,11,16],[8,33,11,36]]

# ---------- EL CENTRO: la plaza de la Catedral (fuente del Turia) se alarga hasta el Ayuntamiento ----------
pcm=out["mapas"]["plaza_catedral"]
W,H=38,23
g=lienzo(W,H,'Q'); borde(g,{(11,H-1),(12,H-1)})
rect(g,1,1,W-2,1,',')
pcm["filas"]=filas(g)
pcm["objetos"]=[o for o in pcm["objetos"] if o["img"]!="exterior/fuente"]+[
  X("exterior/fuente_turia",17,20,2), X("exterior/naranjo_maceta",3,19),
  X("exterior/ayuntamiento",25,8,3),
  X("exterior/kiosco_flores",24,12), X("exterior/kiosco_prensa",32,12), X("exterior/naranjo_maceta",29,13),
  X("exterior/carrito_horchata",24,17), X("exterior/calesa",28,18), X("exterior/guitarra",33,17),
  *[X("exterior/bolardo_piedra",x,20) for x in (24,26,33,35)], X("exterior/valla_hierro",27,20), X("exterior/valla_hierro",30,20)]

# ---------- HUERTO DE PALMERAS: muro de piedra seca y luciérnagas que parpadean ----------
pm=out["mapas"]["palmeral"]
pm["objetos"]=[dict(o,parpadea=True) if o["img"]=="exterior/luciernagas" else o for o in pm["objetos"]]
pm["objetos"]+=[X("exterior/muro_seco",11,13), X("exterior/muro_seco",6,9)]
# dos objetos del suelo que quedaban debajo de las hojas de las palmeras: al lado
for o in rv["suelo"]:
    if o["id"]=="rv_llimona1": o["x"],o["y"]=17,27
    if o["id"]=="rv_llimona2": o["x"],o["y"]=14,45
# <<< PIEZAS NUEVAS

# >>> FASE 11
# =====================================================================================================
# FASE 11 (docs/aventura-viajes.md y docs/aventura-jefe-secreto.md): los viajes a Breslavia y a Baleares y la terraza
# del bar de Fu. Mismas normas: nada a menos de 2 casillas del borde, felpudo y flecha en las puertas.
# =====================================================================================================
out["leyenda"].update({
  "ñ":{"t":"sext","f":19},                                   # nieve
  "Ñ":{"t":"sext","f":2,"hierba":"hierba"},                  # hierba alta del parque (zona breslavia)
  "ä":{"t":"calle","f":0,"solido":True},                     # la vía del tranvía (no se cruza fuera del paso)
})
out["leyenda"]["_info"]+=" Fase 11: 'ñ' nieve, 'Ñ' hierba alta del parque de Breslavia, 'ä' vía del tranvía (sólida)."
G32=lambda id,sprite,x,y,d,**k: dict({"id":id,"sprite":sprite,"retrato":sprite,"x":x,"y":y,"dir":d},**k)
# ---------- BRESLAVIA 40x32: el Rynek nevando, el mercadillo, el tranvía, el parque del río y el centro ----------
W,H=40,32
g=lienzo(W,H,'ñ'); borde(g,{(19,H-1),(20,H-1)})
rect(g,2,6,28,18,'Q')                                     # el Rynek (adoquín)
calle(g,19,1,33)                                          # la calle del tranvía
rect(g,1,20,33,21,'ä')
for x in (14,15,30,31): g[20][x]='c'; g[21][x]='c'        # los pasos
rect(g,35,1,37,H-2,'Y'); rect(g,34,1,34,H-2,'Z')          # el río (Óder), por el este
rect(g,30,3,33,8,'Ñ'); rect(g,30,11,33,16,'Ñ')            # el parque nevado
rect(g,19,22,20,H-1,'Q')                                  # la salida al aeropuerto
rect(g,3,29,9,29,'Q')
bres=filas(g)
kam=["kamienica_rosa","kamienica_verde","kamienica_amarilla"]
EN=[(2,7,"enano"),(7,9,"enano_paraguas"),(27,6,"enano"),(22,9,"enano"),(10,13,"enano_paraguas"),(19,12,"enano"),
    (2,17,"enano"),(28,17,"enano_paraguas"),(2,25,"enano"),(16,27,"enano"),(30,2,"enano_paraguas"),(32,17,"enano")]
out["mapas"]["breslavia"]={"nombre":"breslavia","exterior":True,"fondo":"breslavia","filas":bres,"musica":"pueblo","nieve":True,
  "viaje":"breslavia","centroViaje":"centro_breslavia",
  "tranvia":{"y":21,"x0":-6,"x1":36,"cruces":[14,15,30,31],"cada":11000},
  "objetos":[X("exterior/"+kam[i%3],3+3*i,5,2) for i in range(8)]+[
    X("exterior/ayuntamiento_breslavia",11,13,4),
    X("exterior/puesto_navidad",3,9,2), X("exterior/puesto_navidad",3,14,2), X("exterior/puesto_comida",23,9,2), X("exterior/puesto_comida",23,14,2),
    X("exterior/abeto_nevado",8,17,2), X("exterior/abeto_nevado",20,8,2),
    X("exterior/farola_breslavia",10,9), X("exterior/farola_breslavia",20,17), X("exterior/farola_breslavia",28,10), X("exterior/farola_breslavia",13,24),
    X("edificios/historia/centro_curacion",3,28,5), X("exterior/kamienica_verde",23,28,2), X("exterior/kamienica_rosa",26,28,2),
    X("exterior/abeto_nevado",32,25,2), X("exterior/banco_parque",30,18), X("exterior/cartel",33,18,1,id="cartelJardin"),
    X("exterior/cartel",17,23,1,id="cartelBreslavia"), X("exterior/cartel",31,9,1,id="cartelParque")],
  "puertas":[{"x":6,"y":29,"dir":"up","a":"centro_breslavia","ax":5,"ay":7,"dirLlegada":"up"},
             {"x":24,"y":29,"dir":"up","cerrada":True},{"x":27,"y":29,"dir":"up","cerrada":True}]
    +[dict(p,viaje="breslavia") for p in P2(19,H-1,"down","aeropuerto",7,10,"up")],
  "carteles":[{"x":17,"y":23,"texto":"cartelBreslavia"},{"x":31,"y":9,"texto":"cartelParque"},{"x":33,"y":18,"texto":"jardinJapones"}],
  "npcs":[
    # el grupo de viaje
    G32("alexBres","campeon_alex",10,16,"down",accion="grupoViaje"),
    G32("ireneBres","alto_irene",12,17,"right",accion="grupoViaje"),
    G32("raBres","lider_ra",17,17,"left",accion="grupoViaje"),
    G32("martaBres","cameo_marta",19,15,"down",accion="grupoViaje"),
    G32("erikaBres","alto_erika",22,12,"left",accion="grupoViaje"),
    G32("alvaritoBres","lider_alvarito",8,12,"down",accion="grupoViaje"),
    G32("juanBres","lider_juan",7,15,"left",accion="grupoViaje"),
    G32("isaBres","cameo_isa",26,17,"up",accion="grupoViaje"),
    G32("villaBres","lider_villa",27,8,"down",accion="grupoViaje"),
    G32("gregorBres","lider_gregor",33,10,"right",accion="grupoViaje"),
    # la gente de Breslavia
    G32("guiaBres","clase_guia_breslavia",15,14,"down",accion="guiaBreslavia"),
    dict(G32("vendedoraBres","npc_vendedora_breslavia",25,10,"down",accion="tienda",lista="mercadillo",hola="breslavia.tienda",adios="breslavia.tiendaAdios"),retrato=None),
    dict(G32("abueloBres","npc_abuelo_breslavia",11,26,"down",accion="abueloBreslavia"),retrato=None),
    dict(G32("vecinaBres","clase_madre_parque",22,25,"left",habla="vecina"),accion="viajeHabla"),
    dict(G32("periodicoBres","clase_turista",26,12,"left",habla="periodico"),accion="viajeHabla"),
    {"id":"vinoBres","x":4,"y":13,"accion":"viajeHabla","habla":"vino","invisible":True},
    {"id":"vinoBres2","x":5,"y":13,"accion":"viajeHabla","habla":"vino","invisible":True},
    # el Nan de Bronze de verdad: en el rincón del norte del parque, cuando la guía te lo cuenta
    {"id":"nanBronze","bicho":"nan_de_bronze","nivel":38,"x":32,"y":2,"dir":"down","accion":"bichoQuieto","si":"guiaSecreto"}]
   +[{"id":f"enano_{i+1}","img":"exterior/"+im,"x":x,"y":y,"dir":"down","accion":"enanito","n":i+1} for i,(x,y,im) in enumerate(EN)],
  "entrenadores":[],
  "inicio":[19,29,"up"]}
cb=interior("centro","centro_breslavia","breslavia",6,29,"centro")
for n in cb["npcs"]:
    if n["id"]=="cis": n.update({"id":"enfermeraBres","sprite":"clase_madre_parque","retrato":"clase_madre_parque","color":"#3a7ad0"})
cb["centroTextos"]="enfermera"
out["mapas"]["centro_breslavia"]=cb
# ---------- BALEARES (docs/aventura-viajes.md): Palma, Menorca e Ibiza, unidos por el llaüt del pescador ----------
out["leyenda"].update({
  "ğ":{"t":"sint","f":10},                                 # suelo del talaiot (piedra)
  "Ğ":{"t":"sint","f":14,"solido":True,"pared":True},       # pared de piedra del talaiot
})
out["leyenda"]["_info"]+=" 'ğ' suelo de piedra del talaiot, 'Ğ' su pared."
PESC=lambda x,y,d="right": {"id":"pescadorLlaut","sprite":"npc_pescador_mallorca","x":x,"y":y,"dir":d,"accion":"llaut"}
def costa(g,W,y0,pier):
    """paseo, arena, agua y el embarcadero del llaüt (tablones) en la columna 'pier'"""
    rect(g,1,y0,W-2,y0,'R'); rect(g,1,y0+1,W-2,y0+2,'n'); rect(g,1,y0+3,W-2,y0+3,'N'); rect(g,1,y0+4,W-2,len(g)-2,'Z')
    rect(g,1,y0+5,W-2,len(g)-2,'Y'); rect(g,pier,y0+1,pier+1,len(g)-3,'j')
W,H=30,24
# PALMA: la catedral al fondo, el piso de Fran y Sara, la tienda, el centro, el molino, olivos y almendros, el puerto
g=lienzo(W,H,','); borde(g)
rect(g,1,8,W-2,9,'R')                          # la calle
rect(g,3,11,8,14,'G'); rect(g,23,16,27,16,'R')
costa(g,W,16,14)
pal=filas(g)
out["mapas"]["palma"]={"nombre":"palma","exterior":True,"fondo":"baleares","filas":pal,"musica":"albufera","viaje":"baleares","fase11":True,
  "objetos":[X("exterior/catedral",2,7,3), X("exterior/casa_mallorca",12,7,4), X("exterior/casa_mallorca",17,7,4),
    X("edificios/historia/centro_curacion",21,7,5),
    X("exterior/molino",22,14,2), X("exterior/olivo",10,13,2), X("exterior/almendro",13,12,2), X("exterior/olivo",17,14,2), X("exterior/almendro",3,6,1,solido=False),
    X("exterior/cajas_ensaimada",19,12,1), X("exterior/llaut",16,21,solido=False,suelo=True), X("exterior/cartel",11,9,1,id="cartelPalma")],
  "puertas":[{"x":13,"y":8,"dir":"up","a":"piso_fran_sara","ax":5,"ay":7,"dirLlegada":"up"},
             {"x":18,"y":8,"dir":"up","a":"estanco_palma","ax":5,"ay":7,"dirLlegada":"up"},
             {"x":24,"y":8,"dir":"up","a":"centro_palma","ax":5,"ay":7,"dirLlegada":"up"}],
  "carteles":[{"x":11,"y":9,"texto":"cartelPalma"}],
  "npcs":[PESC(14,20),
    {"id":"vecinaPalma","sprite":"clase_abuela","retrato":"clase_abuela","x":9,"y":10,"dir":"down","accion":"viajeHabla","habla":"vecina"},
    {"id":"turistaPalma","sprite":"clase_turista","retrato":"clase_turista","x":20,"y":17,"dir":"down","accion":"viajeHabla","habla":"turista"}],
  "inicio":[15,18,"up"]}
out["mapas"]["centro_palma"]=interior("centro","centro_palma","palma",24,8,"centro")
for n in out["mapas"]["centro_palma"]["npcs"]:
    if n["id"]=="cis": n.update({"id":"enfermeraPalma","sprite":"clase_madre_parque","retrato":"clase_madre_parque","color":"#3a7ad0"})
out["mapas"]["centro_palma"]["centroTextos"]="enfermera"
ep=interior("estanco","estanco_palma","palma",18,8,"estanco")
for n in ep["npcs"]:
    if n["id"]=="estanquero": n.update({"lista":"palma","hola":"baleares.tienda","adios":"baleares.tiendaAdios"})
out["mapas"]["estanco_palma"]=ep
# el piso de Fran y Sara: el sofá cura y guarda como un centro (y si pierdes en Baleares, apareces en él)
ps=["HHHHHHHHHHHH","HHHHHHHHHHHH"]+["qqqqqqqqqqqq"]*5+["qqqqqEEqqqqq"]
out["mapas"]["piso_fran_sara"]={"nombre":"piso_fran_sara","viaje":"baleares","filas":chk(ps),"fase11":True,"centroTextos":"sofa","respawn":[3,5,"up"],
  "objetos":[O("tele",1,2,[1,2,2,2]), O("sofa",1,4,[1,4,3,4]), O("mesa_comedor",7,3,[7,3,9,3]), O("estanteria",5,2,[5,2,6,2]),
    O("planta",11,2,[11,2,11,2]), O("nevera",10,2,[10,2,10,2]), O("alfombra",1,6,suelo=True), O("felpudo",5,7,suelo=True)],
  "puertas":[{"x":5,"y":7,"dir":"down","a":"palma","ax":13,"ay":9,"dirLlegada":"down"},{"x":6,"y":7,"dir":"down","a":"palma","ax":13,"ay":9,"dirLlegada":"down"}],
  "npcs":[{"id":"sofa1","x":1,"y":4,"accion":"sofa","invisible":True},{"id":"sofa2","x":2,"y":4,"accion":"sofa","invisible":True},{"id":"sofa3","x":3,"y":4,"accion":"sofa","invisible":True},
    G32("saraPiso","cameo_sara",8,5,"down",accion="pisoHabla"), G32("franPiso","cameo_fran",4,3,"down",accion="pisoHabla"),
    G32("erikaPiso","alto_erika",10,5,"left",accion="pisoHabla",medallas=7), G32("villaPiso","lider_villa",9,6,"up",accion="pisoHabla",medallas=7),
    G32("alvaritoPiso","lider_alvarito",11,4,"left",accion="pisoHabla",medallas=7)],
  "inicio":[5,6,"up"]}

# MENORCA: muros de piedra seca, higueras, el talaiot en medio y la hierba alta con Sargantanas
g=lienzo(W,H,','); borde(g)
rect(g,3,3,10,6,'G'); rect(g,19,3,26,6,'G'); rect(g,3,10,8,13,'G'); rect(g,21,10,26,13,'G')
rect(g,14,12,15,15,'.'); rect(g,12,7,17,11,'u')
costa(g,W,16,14)
men=filas(g)
out["mapas"]["menorca"]={"nombre":"menorca","exterior":True,"fondo":"baleares","filas":men,"musica":"ruta","viaje":"baleares","fase11":True,
  "objetos":[X("exterior/talaiot",13,9,2),
    X("exterior/muro_piedra_seca",3,8), X("exterior/muro_piedra_seca",7,8), X("exterior/muro_piedra_seca",20,8), X("exterior/muro_piedra_seca",24,8),
    X("exterior/muro_piedra_seca",9,14), X("exterior/muro_piedra_seca",18,14),
    X("exterior/higuera",11,4,1), X("exterior/higuera",16,4,1), X("exterior/olivo",24,14,1), X("exterior/higuera",3,15,1),
    X("exterior/cartel",17,12,1,id="cartelTalaiot")],
  "puertas":[{"x":14,"y":10,"dir":"up","a":"talaiot1","ax":5,"ay":10,"dirLlegada":"up"}],
  "carteles":[{"x":17,"y":12,"texto":"cartelTalaiot"}],
  "npcs":[PESC(14,20),{"id":"payesMenorca","sprite":"clase_labrador","retrato":"clase_labrador","x":20,"y":15,"dir":"left","accion":"viajeHabla","habla":"payes"}],
  "inicio":[15,18,"up"]}
# el talaiot: dos salas de piedras que se empujan; cada hoyo se tapa con una piedra (scripts/pruebas/talaiot.py lo resuelve)
SALA1=["############",
       "############",
       "#....GG....#",
       "#..........#",
       "####H#######",
       "#..........#",
       "#....R.....#",
       "#R.........#",
       "#.......R..#",
       "#..........#",
       "#..........#",
       "#####PP#####"]
SALA2=["############",
       "############",
       "#..........#",
       "#....GG....#",
       "####H#######",
       "#...H......#",
       "#..........#",
       "#.....R....#",
       "#.........R#",
       "#.R........#",
       "#..........#",
       "#####PP#####"]
def sala(id,S,arriba,abajo):
    f=[]; hoyos=[]; rocas=[]
    for y,r in enumerate(S):
        row=''
        for x,c in enumerate(r):
            if c=='#': row+='Ğ'
            elif c=='P': row+='E'
            else: row+='ğ'
            if c=='H': hoyos.append([x,y])
            if c=='R': rocas.append({"id":f"{id}_r{len(rocas)+1}","x":x,"y":y})
        f.append(row)
    m={"nombre":id,"filas":chk(f),"fondo":"cueva","fase11":True,"hoyos":hoyos,"rocas":rocas,"rocasReinicio":True,
       "objetos":[O("marz_antorcha",1,2), O("marz_antorcha",10,2)],
       "puertas":[{"x":5,"y":11,"dir":"down","a":abajo[0],"ax":abajo[1],"ay":abajo[2],"dirLlegada":"down"},{"x":6,"y":11,"dir":"down","a":abajo[0],"ax":abajo[1]+(1 if abajo[0]!='menorca' else 0),"ay":abajo[2],"dirLlegada":"down"}],
       "carteles":[{"x":4,"y":10,"texto":"talaiotPista"}] if id=="talaiot1" else [],
       "inicio":[5,10,"up"]}
    if arriba: m["puertas"]+=[{"x":5,"y":2,"dir":"up","a":arriba,"ax":5,"ay":10,"dirLlegada":"up"},{"x":6,"y":2,"dir":"up","a":arriba,"ax":6,"ay":10,"dirLlegada":"up"}]; m["objetos"].append(O("escalera",5,2,[5,1,6,1]))
    return m
out["mapas"]["talaiot1"]=sala("talaiot1",SALA1,"talaiot2",("menorca",14,11))
t2=sala("talaiot2",SALA2,None,("talaiot1",5,3))
t2["npcs"]=[{"id":"sargantanot","bicho":"sargantanot","nivel":40,"x":5,"y":2,"dir":"down","accion":"bichoQuieto"}]
t2["suelo"]=[suelo("talaiot_coca",8,2,"coca_llanda",3)]
out["mapas"]["talaiot2"]=t2

# IBIZA: casas blancas, la cala con el chiringuito, el Pingüino Beach y L'Oblit, la playa con Sombrilletas
g=lienzo(W,H,','); borde(g)
rect(g,1,8,W-2,9,'R')
rect(g,1,10,W-2,15,'n'); rect(g,3,12,10,14,'d'); rect(g,19,12,26,14,'d')
costa(g,W,16,14)
ibz=filas(g)
NOCHE=lambda d,**k: dict(d,**k)
out["mapas"]["ibiza"]={"nombre":"ibiza","exterior":True,"fondo":"playa","filas":ibz,"musica":"albufera","viaje":"baleares","fase11":True,"reloj":True,
  "objetos":[X("exterior/casa_ibiza",3,7,4), X("exterior/casa_ibiza",10,7,4), X("exterior/casa_ibiza",17,7,4), X("exterior/casa_ibiza",23,7,4),
    X("exterior/cartel",8,9,1,id="cartelPinguino"), X("exterior/cartel",22,9,1,id="cartelOblit"),
    X("exterior/chiringuito",12,13,2), X("exterior/tumbona",4,11,1), X("exterior/sombrilla",6,11,1), X("exterior/tumbona",20,11,1), X("exterior/sombrilla",25,11,1),
    X("exterior/silla_socorrista",17,13,1), X("exterior/llaut",16,21,solido=False,suelo=True)],
  "puertas":[{"x":5,"y":8,"dir":"up","a":"pinguino","ax":7,"ay":10,"dirLlegada":"up","flag":"nocheTarde","cartel_flag":"pinguinoCerrado"},
             {"x":25,"y":8,"dir":"up","a":"oblit","ax":7,"ay":10,"dirLlegada":"up","flag":"nocheNoche","cartel_flag":"oblitCerrado"},
             {"x":12,"y":8,"dir":"up","cerrada":True},{"x":19,"y":8,"dir":"up","cerrada":True}],
  "carteles":[{"x":8,"y":9,"texto":"cartelPinguino"},{"x":22,"y":9,"texto":"cartelOblit"}],
  "npcs":[PESC(14,20),
    G32("socorristaIbiza","clase_socorrista",17,14,"down",accion="viajeHabla",habla="socorrista"),
    G32("turistaIbiza","clase_turista",9,15,"left",accion="viajeHabla",habla="turistaIbiza"),
    dict(G32("ibicenca","npc_ibicenca",27,11,"left",accion="viajeHabla",habla="ibicenca",si="nocheNoche"),retrato=None),
    # tramo 1, la mañana en la cala: Alex, Alvarito, Cis y Ra
    G32("alexNoche","campeon_alex",11,11,"down",accion="nocheManana",si_no="nocheTarde"),
    G32("alvaritoNoche","lider_alvarito",9,11,"right",accion="nocheManana",si_no="nocheTarde"),
    dict(G32("cisNoche","cis",13,11,"left",accion="nocheManana",si_no="nocheTarde"),retrato="enfermero_cis"),
    G32("raNoche","lider_ra",11,15,"up",accion="nocheManana",si_no="nocheTarde"),
    # tramo 4, el amanecer en la playa
    G32("alexAmanecer","campeon_alex",22,13,"left",accion="nocheAmanecer",si="nocheAmanecer",si_no="pulseraOblit")],
  "inicio":[15,18,"up"]}
# el Pingüino Beach (tramo 2, la tarde): piscina, tumbonas y Ra y Cis, uno detrás de otro
pg=["HHHHHHHHHHHHHHHH","HHHHHHHHHHHHHHHH"]+["ĉĉĉĉĉĉĉĉĉĉĉĉĉĉĉĉ"]*9+["ĉĉĉĉĉĉĉEEĉĉĉĉĉĉĉ"]
out["mapas"]["pinguino"]={"nombre":"pinguino","viaje":"baleares","filas":chk(pg),"fondo":"playa","musica":"villa_ritmo","fase11":True,"reloj":True,"centroTextos":"tramo","respawn":[7,10,"up"],
  "objetos":[*[O("claudia_borde_piscina",x,3) for x in range(9,15)], *[X("exterior/agua_piscina",x,y) for x in range(9,15) for y in range(4,7)],
    O("barra_cerveza",1,3,[1,3,3,3]), X("exterior/tumbona",2,8), X("exterior/tumbona",4,8), X("exterior/tumbona",11,9), X("exterior/tumbona",13,9), X("exterior/sombrilla",6,7), O("planta",15,2,[15,2,15,2])],
  "puertas":[{"x":7,"y":11,"dir":"down","a":"ibiza","ax":5,"ay":9,"dirLlegada":"down"},{"x":8,"y":11,"dir":"down","a":"ibiza","ax":5,"ay":9,"dirLlegada":"down"}],
  "npcs":[G32("raPinguino","lider_ra",6,5,"down",accion="nochePinguino",si_no="nocheNoche"),
          dict(G32("cisPinguino","cis",8,5,"down",accion="nochePinguino",si_no="nocheNoche"),retrato="enfermero_cis")],
  "inicio":[7,10,"up"]}
# L'Oblit (tramo 3, la noche): suelo de discoteca, luces de colores y el DJ en su cabina
ob=["HHHHHHHHHHHHHHHH","HHHHHHHHHHHHHHHH"]+["yyyyyyyyyyyyyyyy"]*9+["yyyyyyyEEyyyyyyy"]
out["mapas"]["oblit"]={"nombre":"oblit","viaje":"baleares","filas":chk(ob),"fondo":"gym_villa","musica":"villa_ritmo","fase11":True,"reloj":True,"oscuro":"noche","centroTextos":"tramo","respawn":[7,10,"up"],
  "luces":[[3,4],[7,3],[12,4],[5,8],[10,8]],"lucesColor":True,
  "objetos":[O("villa_cabina_dj",6,3,[6,3,8,3]), O("villa_altavoz",3,3,[3,3,4,3]), O("villa_altavoz",11,3,[11,3,12,3]), O("barra_cerveza",13,7,[13,7,15,7])],
  "puertas":[{"x":7,"y":11,"dir":"down","a":"ibiza","ax":25,"ay":9,"dirLlegada":"down"},{"x":8,"y":11,"dir":"down","a":"ibiza","ax":25,"ay":9,"dirLlegada":"down"}],
  "npcs":[G32("djOblit","clase_dj",7,2,"down",accion="nocheDJ",si_no="nocheAmanecer"),
          G32("alvaritoOblit","lider_alvarito",3,7,"right",accion="viajeHabla",habla="alvaritoOblit",si_no="nocheAmanecer")],
  "inicio":[7,10,"up"]}
for k in ("breslavia","centro_breslavia"): out["mapas"][k]["fase11"]=True

# ---------- EL GRUPO ENTERO (docs/aventura-jefe-secreto.md): la terraza del bar de Fu, en Marxalenes, de noche ----------
W,H=22,15
g=lienzo(W,H,'a'); borde(g,{(10,H-1),(11,H-1)})
rect(g,1,1,W-2,2,'B')
terraza=filas(g)
GRUPO=[("felix","lider_felix",5,8,"down"),("joseja","lider_joseja",7,8,"down"),("juan","lider_juan",9,8,"down"),("gregor","lider_gregor",11,8,"down"),
       ("villa","lider_villa",5,10,"up"),("ra","lider_ra",7,10,"up"),("alvarito","lider_alvarito",9,10,"up"),("cis","cis",11,10,"up"),
       ("alex","campeon_alex",14,9,"left")]
out["mapas"]["terraza_fu"]={"nombre":"terraza_fu","exterior":True,"fondo":"turia_noche","filas":terraza,"musica":"pueblo","fase11":True,
  "oscuro":"noche","luces":[[6,7],[10,7],[14,7],[3,4],[18,4],[10,11]],"centroTextos":None,
  "objetos":[X("exterior/bar_esquina",8,5,2),
    *[X("exterior/mesa_picnic",x,9,1) for x in (5,7,9,11)],
    X("exterior/sillas_naranja",3,9,1), X("exterior/sillas_naranja",13,10,1),
    *[X("exterior/guirnalda",x,7,solido=False) for x in (4,8,12)],
    X("exterior/farola",2,6), X("exterior/farola",19,6), X("exterior/naranjo_maceta",17,12,1), X("exterior/macetas",3,12)],
  "puertas":[dict(p,dirLlegada="down") for p in P2(10,H-1,"down","marxalenes",10,13)],
  "npcs":[G32("fu","cameo_fu",14,6,"down",accion="grupoEntero")]
    +[dict(G32(f"grupo_{i}",sp,x,y,d,accion="grupoEntero",si_no="grupoHoy"),**({"retrato":"enfermero_cis"} if i=="cis" else {})) for i,sp,x,y,d in GRUPO]
    +[dict(G32("grupo_javi","boss_javi",10,11,"up",accion="grupoEntero"),si="grupoJavi")],
  "inicio":[10,13,"up"]}
del out["mapas"]["terraza_fu"]["centroTextos"]
for q in out["mapas"]["marxalenes"]["puertas"]:
    if q["x"]==10 and q["y"]==12:
        q.clear(); q.update({"x":10,"y":12,"dir":"up","a":"terraza_fu","ax":10,"ay":13,"dirLlegada":"up","flag":"grupoReto","cartel_flag":"barFuCerrado"})
# <<< FASE 11

# hojas de 32×32 que existen (sprites/personajes32/): las que no están se cargan directamente de personajes/ (16×32)
import os
out["sprites32"]=sorted(f[:-4] for f in os.listdir('public/assets/sprites/personajes32') if f.endswith('.png'))
# NPC genéricos de una clase: si existe el muñeco de 32×32 con el nombre de su retrato (clase_*), se usa ese
# en vez de la hoja de 16×32 de siempre (ruta_dj → clase_dj, ruta_iaia de una vecina → clase_abuela...).
for m in out["mapas"].values():
    for n in m.get("npcs",[])+m.get("fallas",{}).get("npcs",[]):
        r=n.get("retrato") or ""
        if r.startswith("clase_") and r in out["sprites32"] and n.get("sprite")!=r: n["sprite"]=r
# las azafatas (aeropuerto y taquilla del puerto) tienen su muñeco; no luchan ni tienen retrato grande
for mid,i in (("aeropuerto","azafata"),("puerto","taquillera")):
    for n in out["mapas"].get(mid,{}).get("npcs",[]):
        if n.get("id")==i: n["sprite"]="clase_azafata"; n.pop("retrato",None)
# Puertas de gimnasio que se ven desde lejos (QA del tramo 2): un rótulo grande encima del edificio
# («GIMNASIO DE JUAN»), una alfombra roja en la acera de delante y dos farolas a los lados. Lo que tapaba
# o bloqueaba la acera de delante (árboles, farolas, carteles) se quita o se aparta.
GIMS={"gimnasio":"gimMarz","gimnasio_felix":"gimFelix","gimnasio_juan":"gimJuan","gimnasio_ra":"gimRa",
      "torre_joseja":"gimJoseja","gimnasio_gregor":"gimGregor","gimnasio_villa":"gimVilla"}
for mid,m in out["mapas"].items():
    if not m.get("exterior"): continue
    hechos=set()
    for p in m.get("puertas",[]):
        if p.get("a") not in GIMS or p["a"] in hechos: continue
        hechos.add(p["a"])
        ps=[q for q in m["puertas"] if q.get("a")==p["a"]]
        x0=min(q["x"] for q in ps); x1=max(q["x"] for q in ps); y=p["y"]
        # el edificio: el objeto que tapa la puerta
        ed=next((o for o in m["objetos"] if o.get("s") and o["s"][0]<=x0<=o["s"][2] and o["s"][1]<=y<=o["s"][3]),None)
        alto=Image.open('public/assets/'+ed["img"]+'.png').size[1] if ed else 96
        top=(ed["fila"]+1 if ed else y+1)-alto/16
        m.setdefault("rotulos",[]).append({"x":(x0+x1+1)/2,"y":round(max(0.7,top+0.35),2),"texto":GIMS[p["a"]],"fila":y+1,"grande":True})
        # lo de delante: 3 casillas de ancho (más la puerta) y 3 de fondo
        fx0,fx1,fy0,fy1=x0-1,x1+1,y+1,y+3
        def tapa(o):
            if o is ed or o.get("suelo"): return False
            c=o["col"]; n=max(1,-(-ancho(o["img"])//16)); r=o.get("s") or [c,o["fila"],c+n-1,o["fila"]]
            return not (r[2]<fx0 or r[0]>fx1 or r[3]<fy0 or r[1]>fy1)
        quita=[o for o in m["objetos"] if tapa(o)]
        for o in quita:
            m["objetos"].remove(o)
            if o.get("id"): m["carteles"]=[c for c in m.get("carteles",[]) if not (c["x"]==o["col"] and c["y"]==o["fila"])]
        if quita: print("delante del", p["a"], "quito", [o["img"] for o in quita])
        m.setdefault("alfombras",[]).append({"x":x0,"y":y+1,"w":x1-x0+1,"h":1})
        for fx in (x0-2,x1+2):
            m["objetos"].append({"img":"objetos/farola","col":fx,"fila":y})

# Vecinos que orientan (QA del tramo 2): en cada pueblo del principio, alguien junto a cada entrada que dice
# hacia dónde está lo siguiente de la historia (el texto lo calcula orientacion.js con la ruta al objetivo).
GUIAS=["clase_chaval","clase_abuela","clase_madre_parque","clase_turista","clase_labradora","clase_labrador"]
PISABLE=set(",p.:")
LEY=out.get("leyenda",{})
for gi,mid in enumerate(["marxalenes","benicalap","burjassot","paterna","ribaroja","mislata","torrent"]):
    m=out["mapas"][mid]; rows=m["filas"]; H=len(rows); W=len(rows[0])
    ocupado=set()
    for o in m["objetos"]:
        if o.get("s"):
            for yy in range(o["s"][1],o["s"][3]+1):
                for xx in range(o["s"][0],o["s"][2]+1): ocupado.add((xx,yy))
        if not o.get("suelo"):
            n=max(1,-(-ancho(o["img"])//16)); [ocupado.add((o["col"]+k,o["fila"])) for k in range(n)]
    for n in m.get("npcs",[])+m.get("entrenadores",[]): ocupado.add((n["x"],n["y"]))
    for q in m.get("puertas",[]): ocupado.add((q["x"],q["y"])); ocupado.add((q["x"],q["y"]+1))
    for c in m.get("carteles",[]): ocupado.add((c["x"],c["y"]))
    grupos={}
    for q in m["puertas"]:
        a2=q.get("a")
        if not a2 or q.get("cerrada") or a2 not in out["mapas"] or not out["mapas"][a2].get("exterior"): continue
        if not (q["x"] in (0,W-1) or q["y"] in (0,H-1)): continue
        grupos.setdefault((a2,q["dir"]),[]).append((q["x"],q["y"]))
    k=0
    for (a2,d),cs in grupos.items():
        cx=sum(c[0] for c in cs)/len(cs); cy=sum(c[1] for c in cs)/len(cs)
        ix,iy={'left':(1,0),'right':(-1,0),'up':(0,1),'down':(0,-1)}[d]
        mejor=None
        for yy in range(2,H-2):
            for xx in range(2,W-2):
                if rows[yy][xx] not in PISABLE or (xx,yy) in ocupado: continue
                # a 3-5 casillas hacia dentro, pegado al camino de la entrada
                dentro=(xx-cx)*ix+(yy-cy)*iy; lado=abs((xx-cx)*iy)+abs((yy-cy)*ix)
                if not (2<=dentro<=6): continue
                junto=any(rows[yy+dy][xx+dx] in "sal" for dx,dy in ((1,0),(-1,0),(0,1),(0,-1)))
                sc=lado+abs(dentro-3)+(0 if junto else 4)
                if mejor is None or sc<mejor[0]: mejor=(sc,xx,yy)
        if not mejor: print("sin sitio para el guía de",mid,a2); continue
        _,gx,gy=mejor; ocupado.add((gx,gy))
        sp=GUIAS[(gi+k)%len(GUIAS)]; k+=1
        m.setdefault("npcs",[]).append({"id":f"guia_{mid}_{a2}","sprite":sp,"retrato":sp,"x":gx,"y":gy,
            "dir":{'left':'right','right':'left','up':'down','down':'up'}[d],"guia":True})
        print("guía",mid,"←",a2,(gx,gy))

# Salidas anchas (QA del tramo 2): una salida a otra ruta o ciudad funciona en todo el ancho del camino que llega
# al borde, aceras incluidas, no solo en las 2 casillas de la calzada. Junto a cada salida del borde, si la casilla
# del borde es un árbol y la de dentro es calle o senda, se abre y lleva al mismo sitio que la salida de al lado.
CAMINO=set('sal.c:bB')
abiertas={}
for mid,m in out["mapas"].items():
    if not m.get("exterior") or not m.get("filas") or mid=="terraza_fu": continue
    rows=[list(r) for r in m["filas"]]; H=len(rows); W=len(rows[0]); nuevas=[]
    for p in list(m.get("puertas",[])):
        a=p.get("a")
        if not a or p.get("cerrada") or p.get("flag") or a not in out["mapas"] or not out["mapas"][a].get("exterior"): continue
        x,y,d=p["x"],p["y"],p["dir"]
        if not ((d=='left' and x==0) or (d=='right' and x==W-1) or (d=='up' and y==0) or (d=='down' and y==H-1)): continue
        ix,iy={'left':(1,0),'right':(-1,0),'up':(0,1),'down':(0,-1)}[d]
        for sx,sy in ([(0,1),(0,-1)] if d in('left','right') else [(1,0),(-1,0)]):
            for k in (1,2):
                nx,ny=x+sx*k,y+sy*k
                if (d in('left','right') and ny in (0,H-1)) or (d in('up','down') and nx in (0,W-1)): break
                if any(q.get("x")==nx and q.get("y")==ny for q in m["puertas"]+nuevas): continue
                if rows[ny+iy][nx+ix] not in CAMINO: break
                if rows[ny][nx] in 'TX': rows[ny][nx]=rows[ny+iy][nx+ix]
                elif rows[ny][nx] not in CAMINO: break   # (si el borde ya era acera, solo faltaba la salida)
                nuevas.append(dict(p,x=nx,y=ny))
    if nuevas:
        m["filas"]=[''.join(r) for r in rows]; m["puertas"]+=nuevas
        abiertas[mid]=[(q["x"],q["y"],q["a"]) for q in nuevas]
print("salidas ensanchadas:", {k:len(v) for k,v in abiertas.items()})
json.dump(out,open('src/data/historia/mapas_aventura.json','w'),ensure_ascii=False,indent=1)
