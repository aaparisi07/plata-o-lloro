# Aventura de bichos — PULIDO (después del final)

Tres partes: el Alto Mando (A), los bugs de Alex jugando en el iPhone (B) y los gráficos nuevos (C).

## A · El Alto Mando y la sim de la Liga

### Niveles
Los bichos que no son el as suben a 40-42 (ya no quedan por debajo de la Ruta Victòria, 36-41). Los ases no cambian.

| | Equipo |
|---|---|
| Erika | Bunyolàs 40 · Gambot 40 · Sargantanot 41 · Bengalàs 41 · **Fumarola 45** |
| Sonia | Llaunàs 40 · Altaveuàs 40 · Garsa Reial 41 · Medusot 41 · **Traca 46** |
| Claudia | Polpàs 41 · Tortugàs 41 · Gambot 41 · Clòtxina 42 · **Sardinot 47** |
| Sandra | Mosquitigre 41 · Panerolassa 41 · Clòtxina 42 · Caragolàs 42 · **Abellot 48** |
| Irene | Colom de Plaça 40 · Sombrillot 40 · Rajolàs 41 · Garsa Reial 41 · **Penyal 48** |
| Irene si empiezas con Xufeta | Colom de Plaça 40 · Rajolàs 40 · Sombrillot 40 · Clòtxina 40 · **Penyal 48** (dos Volador menos y dos que sufren con la Huerta) |

### Alex con Xufeta
- Ya no le bajan 6 niveles (`menos_inicial` quitado).
- Lleva otro equipo, a los niveles de siempre (`equipo_por_inicial` en `entrenadores_aventura.json`, lo leen el combate y la sim):
  - Ós Bru 39 · **Hamacàs 39** (en vez de Ratpenat Reial, Volador) · Traca 40 · Orxatot 40 · **Ninot Indultat 41** (en vez de Cremàdrac, Fuego) · **Allipebre 50**.
- Con este equipo, Alex contra Xufeta sale al 51-61 % según la tanda, más o menos lo mismo que con los 6 niveles de menos. Así que lo dejo.

### La sim, con objetos como un jugador normal (`npm run sim:aventura -- fase=9`)
- **Antes de la Liga** compra en la tienda de la recepcionista con la plata que lleva (unas 50.000 a esas alturas). Se guarda 1000 y compra:
  - 4 Cremaets, 10 Bunyols y 4 Cocas.
  - Si le sigue sobrando plata, sube hasta 10 Cremaets, 20 Bunyols y 10 Cocas.
- **Entre sala y sala:** reanima a los debilitados (Paella o Cremaet) y cura a los que van por debajo del 85 %.
- **En combate:** usa una cura cuando el bicho que lucha baja del 40 %.
- **PP:** si varios ataques debilitan seguro al rival, usa el que más PP le queda, para no gastarlos (en la Liga no hay forma de recuperarlos).
- `objetos=0` hace la misma Liga sin comprar ni usar nada, para comparar. `ini=xufeta` simula un solo inicial.

### Cifras (500 partidas por inicial: Brasilla / Anguileta / Xufeta)
| | Con objetos | Sin objetos |
|---|---|---|
| Erika | 99 / 100 / 100 | 91 / 95 / 79 |
| Sonia | 99 / 89 / 95 | 26 / 8 / 6 |
| Claudia | 72 / 92 / 98 | 13 / 6 / 4 |
| Sandra | 98 / 94 / 92 | 3 / 2 / 0 |
| Irene | 94 / 91 / 47 | 1 / 1 / 0 |
| Alex | 83 / 74 / 51 | 0 / 0 / 0 |
| **Liga de un tirón** | **49 / 53 / 19** | **0 / 0 / 0** |
| Campeón en ≤ 3 intentos | 99 / 95 / 83 | 0 / 0 / 0 |

- **Fácil:** Liga de un tirón 100 / 95 / 93.
- **Sin Tupper:** Liga de un tirón 50 / 17 / 14.

**Lo que no llega: Xufeta en la Liga de un tirón (19-24 %).** El problema son los PP.
- La línea de Xufeta aprende ataques fuertes con pocos PP: Excavar 10, Tormenta de Hojas 15, Surf 15 y Rayo Solar 10.
- Al llegar a Irene (la quinta) ya los ha gastado casi todos, y el resto del equipo no puede con el Penyal 48.
- Curas no le faltan: llega a Irene con 8-10 Bunyols y 10 Cocas sin usar.
- No he inventado un objeto que recupere PP, porque no está en los docs ni hay icono. Si se quiere, es lo que más subiría a Xufeta.
- Las otras dos salidas serían bajar el Penyal de Irene contra Xufeta o cambiarlo por otro as. No lo he hecho, porque pediste dejar los ases como están.
