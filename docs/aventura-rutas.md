# Aventura de bichos — LAS RUTAS

Cada ruta: tamaño en casillas, ambientación, zonas de hierba (con su tabla de encuentros), entrenadores, objetos del suelo y algo especial. Encuentros por zona: `docs/aventura-mundo.md` §4. Clases de entrenador: §5 de ese doc.
Los esquemas son orientativos (Code puede ajustarlos), pero hay que respetar: orden de entrenadores, que la hierba no sea obligatoria entera (siempre hay un camino que la esquiva salvo donde se indica) y los objetos.

**Leyenda de los esquemas:** `.` césped · `"` hierba alta · `=` camino · `~` agua · `#` árbol/valla/muro · `v` bancal (se salta hacia abajo, no se sube) · `1..9` entrenador · `o` objeto en el suelo · `C` cartel · `F` Fredy · `R` recluta Team Visto · `P` pueblo/salida.
Las vallas `#` de huerta son de `ruta_tiles` (5); árboles de `objetos/arbol.png` y `palmera.png`; bancales = borde de tierra de 1 casilla.

**Reglas generales**
- Hierba: 1 encuentro cada ~10 pasos de media. Cada ruta tiene 2–4 manchas de hierba.
- Entrenadores: te ven en línea recta hasta 4 casillas; "!" sobre la cabeza y vienen a por ti.
- Objetos del suelo: una bola naranja brillante; al cogerlo desaparece para siempre.
- Tras la medalla correspondiente, los entrenadores de rutas anteriores no se repiten.

---

## RUTA 1 — Marxalenes → Benicalap (nv 2–6) · 12×36 (vertical)
Huerta de barrio con acequia. Fase 1.
```
P P P P P P P P P P P P   <- Benicalap (cerrado sin medalla: "Próximamente")
# # # # # = = # # # # #
. . " " " = F " " " . .   <- Fredy (2º combate)
. . " " " = = " " " . .
# # # # # . = . # # # #
. o . . . . = . . 2 . .   <- Abuela de la plaza
~ ~ ~ ~ ~ ~ = ~ ~ ~ ~ ~   <- acequia con puente; Granoteta en la hierba de al lado
" " " . . . = . . . . .
" " " . 1 . = . . C . .   <- Chaval del parque · cartel "Ruta 1: Marxalenes – Benicalap"
" " " . . . = . . . . .
# # # # # = = # # # # #
P P P P P P P P P P P P   <- Marxalenes
```
- **Entrenadores:** 1 Chaval del parque (Colomet 4) · 2 Abuela de la plaza (Gatet 4, Rateta 5) · F Fredy (su inicial 9, Colomet 7).
- **Objetos:** Horchata (junto a la acequia) · Taronja ×2 (escondida tras la hierba de la izquierda).

## RUTA 2 — Benicalap → Burjassot (nv 8–12) · 40×14 (horizontal)
Huerta norte y una explanada de falla a medio camino (con su carpa). Primera aparición del Team Visto en Burjassot, al final.
```
# # # # # # # # # # # # # # # # # # # # # # # # # # # # # # # # # # # # # # # #
P = = = = . . " " " " . . . # # # # # # # # # . . " " " " " . . . . . . . . = P
P = . . = . . " " 1 " . . . # . . . . . . . # . . " " " " " . . 4 . . . . . = P
. = . o = . . " " " " . . . # . FALLA . . . # . . . . . . . . . . . . . . . = .
. = = = = = = = = = = = = = = = = 2 . . . 3 = = = = = = = = = = = = = = = = = .
. . . . . . v v v v v v . . # . . . . . . . # . . " " " . . . . . o . . . . . .
. . " " " . . . . . . . . . # # # # # # # # # . . " " " . . 5 . . . . . . . . .
# # # # # # # # # # # # # # # # # # # # # # # # # # # # # # # # # # # # # # # #
```
- **Zonas de hierba:** huerta (izquierda y derecha): zona `marxalenes` nv 8–10 + Taronjeta y Bajoqueta (10 %) · explanada de la falla: zona `falla` nv 9–12.
- **Entrenadores:** 1 Labrador (Bajoqueta 9, Taronjeta 9) · 2 Fallero (Petardet 10, Bunyolet 10) · 3 Fallera (Ninotet 11) · 4 Músico de banda (Petardet 11, Llauneta 11) · 5 Chaval del parque (Colomet 12).
- **Objetos:** Taronja ×3 · Agua de Valencia · Fartó (tras el bancal: hay que dar la vuelta).
- **Especial:** en la falla, Fran y Sara (intercambios) los fines de semana del reloj del juego.

## RUTA 3 — Burjassot → Paterna (nv 12–16) · 14×40 (vertical)
Pinar y barrancos, campus universitario al principio. Entrada a las **cuevas de Paterna** (mini-mazmorra de 2 salas, a oscuras a medias).
- **Hierba:** pinar: zona `paterna` (Ratpenat, Hamaqueta, Mantet) nv 12–15 + Mosquit y Abelleta.
- **Cueva:** sin hierba; encuentros en todo el suelo (Ratpenat 60 %, Panerola 30 %, Còdol 10 %) nv 13–16.
- **Entrenadores:** Estudiante ×2 en el campus (Mantet 13 · Altaveuet 13, Mosquit 13) · Runner (Pilotet 14) · Estudiante dormido en la cueva (Hamaqueta 15, Ratpenat 15).
- **Objetos:** Cremaet (en la cueva) · Antimosquits · Taronja ×2 · Mandarina (al fondo de la cueva).
- **Especial:** **Nerea** en el campus (psicóloga de bichos). **Fredy** (3er combate) a la salida del campus.

## RUTA 4 — Paterna → Riba-roja (nv 16–21) · 48×16 (horizontal)
El **Parque Natural del Turia**: senda junto al río, con pasarelas de madera y huerta en los bordes.
- **Hierba:** orilla: zona `huerta` nv 16–20 + Granoteta · pinar: Caragol y Abelleta.
- **Agua:** el río (sin barca todavía). Con la Canya (más tarde) se pescan Granoteta y Musclet. Los iniciales (Anguileta, etc.) nunca salen salvajes.
- **Entrenadores:** Runner ×2 (Pilotet 17 · Mosquit 17, Colomet 18) · Labrador (Carxofeta 18, Caragol 18) · Pescador (Granoteta 19, Musclet 19) · Labradora (Taronjeta 20, Abelleta 20).
- **Objetos:** Horchata ×2 · Bunyol · Taronja ×2 · en una isla del río (solo con barca): Coca de llanda.

## RUTA 5 — Riba-roja → Manises → Mislata (nv 20–25) · 40×20 (en L)
Huerta, luego la **valla del aeropuerto** (aviones pasando de fondo) y el **polígono** de Manises; al final, el campo de fútbol de Mislata.
- **Hierba:** huerta: zona `huerta` nv 20–22 · descampado del polígono: Llauneta, Panerola, Gatet nv 21–24.
- **Entrenadores:** Abuela de la plaza (Fartonet 21, Gatàs 21) · Labrador (Garrofó 22) · Futbolista ×2 junto al campo (Pilotet 23 · Pilotet 22, Mosquitigre 23) · Estudiante (Altaveuet 23, Llauneta 23).
- **Objetos:** Llimona · Cremaet · Taronja ×3.
- **Especial:** el aeropuerto de Manises está cerrado ("Vuelos a partir de la 5ª medalla"). **Fredy** (4º) en Mislata.

## RUTA 6 — Mislata → Torrent (nv 24–29) · 16×44 (vertical)
Huerta sur y el **polígono de Torrent** con la nave del **escondite del Team Visto** (mazmorra: laberinto de flechas en el suelo que te empujan).
- **Hierba:** huerta: Rajoleta, Còdol, Taronjeta nv 24–27 · solares del polígono: Panerolassa, Gatàs nv 26–28.
- **Entrenadores:** Padre con carrito (Rateta 25, Colomet 25) · Labrador (Garrofó 26, Carxofa 26) · Recluta del Team Visto ×4 dentro de la nave (Tirantet 26 · Llauneta 27 · Tirantet 27, Mosquitigre 27 · Tirantàs 28).
- **Objetos:** Coca de llanda · Llimona · Antimosquits · Paella (al final de la nave).

## RUTA 7 — Torrent → El Saler (nv 28–33) · 50×24 (horizontal)
**Arrozales y acequias** hasta la Albufera; **barracas**. La parte del lago se completa con la Barca (después de Gregor).
- **Hierba (arrozal):** zona `albufera` (Granoteta, Tortugueta, Garseta, Barraqueta) nv 28–31.
- **Agua:** con la Canya: Musclet, Sardineta, Granota; con la Barca: islas con objetos y Tortugàs salvaje.
- **Entrenadores:** Pescador ×2 (Sardineta 29, Musclet 29 · Granota 30) · Labrador del arrozal (Barraqueta 30, Garrofó 30) · Pescadora (Tortugueta 31, Garseta 31) · Recluta del Team Visto ×2 cerca del lago (Tirantàs 31 · Llaunàs 32).
- **Objetos:** Bunyol ×2 · Mandarina ×2 · en isla: Paella.
- **Especial:** escena de la Senyora de l'Albufera y combate contra **Javi**. **Fredy** (5º) en El Saler.

## RUTA 8 — El Saler → ciudad → Benimaclet (nv 32–37) · el **cauce del Turia** (60×14)
El jardín del viejo cauce: puentes por encima, palmeras, pistas de running y zonas de césped. Desvío a **Alboraya** (horchaterías: Fartonet).
- **Hierba (césped alto del cauce):** zona `benimaclet` (Xirimiteta, Tabalet, Altaveuet) + Colomet, Gatet evolucionados nv 32–35 · desvío Alboraya: Fartonet, Taronjeta nv 32–34.
- **Entrenadores:** Runner ×2 (Pilotàs 33 · Mosquitigre 33, Colom de Plaça 33) · Músico de banda ×2 (Xirimiteta 34, Tabalet 34 · Dolçainot 35) · Estudiante (Altaveuet 34, Mantàs 34) · Turista (Sombrilleta 35, Gavinot 35).
- **Objetos:** Coca de llanda · Cremaet ×2 · Llimona ×2.
- **Especial:** acceso a la Catedral (bloqueado hasta las 8 medallas) y a la Ciudad de las Artes (Borja de portero).

## RUTA VICTÒRIA — el cauce de noche hasta la Liga (nv 44–50) · 20×50
Tras las 8 medallas y el clímax. El tramo final del cauce, de noche, con farolas. Sin hierba: encuentros solo en dos túneles bajo los puentes (evoluciones de todas las zonas, nv 44–48).
- **Entrenadores (fuertes, 3 bichos cada uno):** Fallera mayor · Pescador veterano · Runner de la media de Benidorm · Músico de la banda · Recluta reformado del Team Visto ("Ahora contesto todo, mira").
- **Objetos:** Paella · Coca de llanda ×2 · Llimona ×2.
- Al final, **Fredy** (6º combate, equipo de 6) en la puerta de la Liga.

## DESVÍOS OPCIONALES
- **Meliana** (norte, desde Benimaclet): huerta tranquila, Abelleta y Carxofeta; una casa con una pareja que te cuenta lo de la boda (Irene te espera aquí antes de la Liga).
- **Cullera** (sur, desde El Saler, con la Barca o por la playa): zona `costa` (playa con Sombrilleta, Gavinot; agua con Meduseta, Polpet, Gambeta) nv 30–36. Turistas.
- **Puerto** (este): el barco a Baleares tras la 6ª medalla.
