// Genera los 4 mapas de Marxalenes (chalet, bares, falla, cedro) en formato Tiled JSON con los gráficos nuevos
// (assets_src/README.md): suelo con los tiles de 16x16 de calle, chalet y piscina, y edificios y objetos como
// imágenes sueltas en la capa de objetos 'objetos'.
//
// Capas:
//   suelo     tiles: calle_tiles (gid 1-11), chalet_tiles (12-17), piscina_tiles (18-22). collides = no se pisa
//   encima    tiles que van sobre el suelo (la escalera de la piscina)
//   objetos   imágenes: name = clave de la textura (edificios/<id> u objetos/<id>), x = izquierda, y = base (px).
//             Propiedad 'solido' = "x0,y0,x1,y1" en casillas: lo que no se puede pisar (la fachada o la base).
//             Se pintan con profundidad = y de la base, así que los personajes pasan por delante y por detrás.
//   carteles  (rectángulos; name = id del texto en src/data/npcs.json > signs)
//   rotulos   (puntos; name = texto). Solo los que no salen ya en los letreros de los edificios
//   senales   (puntos; name = izq | der | arriba: señal de cambio de zona; cesped: cartelito de no pisar). Propiedad 'solido'
//   puertas   (puntos; name = id del sitio, la casilla de delante de la puerta, para el final)
//   inicio    (punto de salida de la noche)
// Propiedad del mapa 'parcela' (chalet) = "x0,y0,x1,y1": el césped de ahí dentro es el de Juan, y no se pisa.
// Propiedad del mapa 'calle': fila de la acera de arriba. Todas las zonas tienen la misma calle (acera, bordillo,
// 3 filas de calzada, bordillo y acera), y al pasar de una zona a otra se conserva la fila relativa a la calle.
//
// Uso: npm run mapas
import { writeFileSync, readFileSync } from 'node:fs';

const root = new URL('../', import.meta.url).pathname;
const T = 16;

// tamaño de cada PNG (cabecera IHDR)
const sizeOf = (rel) => {
  const b = readFileSync(`${root}public/assets/${rel}.png`);
  return { w: b.readUInt32BE(16), h: b.readUInt32BE(20) };
};

// ---------- tiles ----------
const TS = [
  { name: 'calle', file: 'calle_tiles', count: 11, first: 1, names: ['asfalto', 'asfalto_2', 'linea', 'cebra', 'acera', 'acera_2', 'bordillo_abajo', 'bordillo_arriba', 'arena', 'arena_2', 'alcorque'], solid: [] },
  { name: 'chalet', file: 'chalet_tiles', count: 6, first: 12, names: ['cesped', 'cesped_2', 'cesped_3', 'baldosa', 'borde', 'muro'], solid: [5] },
  { name: 'piscina', file: 'piscina_tiles', count: 5, first: 18, names: ['agua', 'agua_2', 'agua_borde', 'agua_borde_2', 'escalera'], solid: [0, 1, 2, 3, 4] },
];
const G = {
  asfalto: 1, asfalto2: 2, linea: 3, cebra: 4, acera: 5, acera2: 6, bordAbajo: 7, bordArriba: 8, arena: 9, arena2: 10, alcorque: 11,
  cesped: 12, cesped2: 13, cesped3: 14, baldosa: 15, borde: 16, muro: 17,
  agua: 18, agua2: 19, aguaBorde: 20, aguaBorde2: 21, escalera: 22,
};
// el píxel del pie (tronco, poste o ruedas) dentro del dibujo: se centra en la casilla que no se pisa, para que se vea cuál es
const PIE = { 'objetos/arbol': 16, 'objetos/palmera': 13, 'objetos/farola': 13, 'objetos/moto': 9 };
const noise = (x, y) => (x * 73 + y * 151 + x * y * 7) % 11;

function zone(id, W, H, calle) {
  const suelo = Array(W * H).fill(G.acera);
  const encima = Array(W * H).fill(0);
  const solid = Array(W * H).fill(0); // solo para comprobar al generar
  const objs = [], signs = [], labels = [], doors = [], senales = [];
  let spawn = null;
  const inside = (x, y) => x >= 0 && y >= 0 && x < W && y < H;
  const set = (x, y, g) => { if (inside(x, y)) suelo[y * W + x] = typeof g === 'function' ? g(x, y) : g; };
  const fill = (x0, y0, x1, y1, g) => { for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) set(x, y, g); };
  const mark = (x0, y0, x1, y1) => { for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) if (inside(x, y)) solid[y * W + x] = 1; };
  const cesped = (x, y) => [G.cesped, G.cesped, G.cesped2, G.cesped3][noise(x, y) % 4];
  const acera = (x, y) => (noise(x, y) % 5 === 0 ? G.acera2 : G.acera);
  const arena = (x, y) => (noise(x, y) % 4 === 0 ? G.arena2 : G.arena);
  const asfalto = (x, y) => (noise(x, y) % 6 === 0 ? G.asfalto2 : G.asfalto);

  // imagen suelta apoyada por abajo. col: primera columna; row: fila de la base (la última que ocupa).
  // sw/sh: casillas sólidas (ancho centrado y alto hacia arriba desde la base); dx/dy: ajuste fino en px.
  const put = (key, col, row, o = {}) => {
    const { w, h } = sizeOf(key);
    const cols = Math.max(1, Math.ceil(w / T));
    const x = (PIE[key] ? col * T + T / 2 - PIE[key] : col * T + Math.floor((cols * T - w) / 2)) + (o.dx || 0);
    const y = (row + 1) * T + (o.dy || 0);
    const sw = o.sw ?? cols, sh = o.sh ?? 1;
    const sx0 = PIE[key] ? col : col + Math.floor((cols - sw) / 2);
    const s = sw > 0 && sh > 0 ? [sx0, row - sh + 1, sx0 + sw - 1, row] : null;
    if (s) mark(...s);
    objs.push({ name: key, x, y, w, h, s, depth: o.depth });
    return { cols, x, y, w, h };
  };
  // edificio: base en la fila de encima de la acera; toda la fachada (con su terraza) es sólida.
  // door: columna de la puerta (relativa); place: id del sitio para el final y el cartel 'puerta'
  const building = (name, col, o = {}) => {
    const key = `edificios/${name}`;
    const { w, h } = sizeOf(key);
    const cols = Math.ceil(w / T);
    const base = (o.base ?? calle) - 1;
    const top = base - Math.ceil((h - 10) / T) + 1;
    put(key, col, base, { sw: cols, sh: base - top + 1 });
    if (o.door !== undefined) {
      const dx = col + o.door;
      if (o.place) doors.push([o.place, dx, base + 1]);
      // toda la fachada dice algo, no solo la puerta (los textos, en npcs.json > signs)
      if (o.sign !== false) signs.push([o.sign || o.place, col, base, cols, 1]);
    }
    return { col, cols, base };
  };

  // la calle: acera, acera con bordillo, 3 filas de calzada con línea, bordillo y acera
  const street = (x0 = 0, x1 = W - 1) => {
    const c = calle;
    fill(x0, c, x1, c, acera);
    fill(x0, c + 1, x1, c + 1, G.bordAbajo);
    fill(x0, c + 2, x1, c + 2, asfalto);
    fill(x0, c + 3, x1, c + 3, (x) => (x % 3 === 2 ? G.asfalto : G.linea));
    fill(x0, c + 4, x1, c + 4, asfalto);
    fill(x0, c + 5, x1, c + 5, G.bordArriba);
    fill(x0, c + 6, x1, c + 6, acera);
  };
  const zebra = (x0, x1) => fill(x0, calle + 2, x1, calle + 4, G.cebra);

  return {
    id, W, H, calle, set, fill, mark, put, building, street, zebra, cesped, acera, arena, asfalto,
    signs, labels, doors, senales, objs, suelo, encima, solid,
    sign: (sid, x, y, w = 1, h = 1) => signs.push([sid, x, y, w, h]),
    label: (text, x, y, color = '#fffff4d6') => labels.push([text, x, y, color]),
    senal: (name, x, y) => { mark(x, y, x, y); senales.push([name, x, y]); },
    spawn: (x, y) => { spawn = [x, y]; },
    getSpawn: () => spawn,
    top: (x, y, g) => { encima[y * W + x] = g; },
  };
}

// farola, papelera o alcorque con árbol en el bordillo de arriba (fila calle+1)
function curb(z, items) {
  const r = z.calle + 1;
  items.forEach(([what, x]) => {
    if (what === 'farola') z.put('objetos/farola', x, r, { sw: 1, dy: -2 });
    if (what === 'papelera') z.put('objetos/papelera', x, r, { dy: -2 });
    if (what === 'arbol') { z.set(x, r, G.alcorque); z.put('objetos/arbol', x, r, { sw: 1, dx: 0, dy: -3 }); }
  });
}
// lo mismo en el bordillo de abajo (fila calle+5)
function curbSouth(z, items) {
  const r = z.calle + 5;
  items.forEach(([what, x]) => {
    if (what === 'farola') z.put('objetos/farola', x, r, { sw: 1, dy: -2 });
    if (what === 'papelera') z.put('objetos/papelera', x, r, { dy: -2 });
    if (what === 'arbol') { z.set(x, r, G.alcorque); z.put('objetos/arbol', x, r, { sw: 1, dy: -3 }); }
    if (what === 'contenedor_verde' || what === 'contenedor_azul') z.put(`objetos/${what}`, x, r, { dy: -1 });
  });
}
// coche aparcado en el carril de arriba (fila calle+2) o de abajo (calle+4)
const car = (z, model, x, lane = 'arriba') => z.put(`objetos/${model}`, x, z.calle + (lane === 'arriba' ? 2 : 4), { dy: -2 });

// ---------- las 4 zonas ----------
const ZONES = {};

// CHALET DE JUAN (zona 1): la parcela con muro, que se recorre por dentro, y la calle por abajo.
// Por el oeste no se sale.
{
  const z = zone('chalet', 26, 27, 17);
  const { calle: c } = z;
  // fuera de la parcela: césped por arriba y a la derecha, la calle y un seto abajo
  z.fill(0, 0, z.W - 1, c - 1, z.cesped);
  z.street();
  z.fill(0, c + 7, z.W - 1, z.H - 1, z.cesped);
  // parcela: muro (cols 0-19, filas 0-16) con la entrada abajo (cols 9-12)
  const X0 = 0, X1 = 19, Y0 = 0, Y1 = c - 1;
  z.fill(X0, Y0, X1, Y1, z.cesped);
  z.parcela = [X0, Y0, X1, Y1];
  z.fill(X0, Y0, X1, Y0, G.muro); z.fill(X0, Y1, X1, Y1, G.muro);
  z.fill(X0, Y0, X0, Y1, G.muro); z.fill(X1, Y0, X1, Y1, G.muro);
  z.fill(9, Y1, 12, Y1, G.baldosa); // la entrada, ancha para no tener que ir alineado
  z.fill(9, Y1 - 1, 12, Y1 - 1, G.baldosa);
  z.put('objetos/felpudo', 10, Y1 + 1, { sw: 0, dx: -8 }); // el felpudo, en la acera
  z.sign('felpudo', 10, Y1 + 1, 2, 1);
  z.fill(10, 8, 11, Y1 - 2, G.baldosa); // caminito de terracota de la entrada a la casa
  // la casa arriba, en el centro (solo el exterior)
  z.building('chalet_casa', 7, { base: 8, door: 3, place: 'chalet', sign: false });
  z.sign('persiana', 7, 7, 7, 1); // la casa está cerrada: persiana bajada, no una puerta que parezca que se abre
  z.put('objetos/arbol', 2, 3, { sw: 1 });
  z.put('objetos/seto', 14, 2, { sh: 1 });
  z.put('objetos/arbol', 16, 7, { sw: 1 });
  // terraza de terracota abajo a la izquierda: mesa con sombrilla (donde espera Juan), barbacoa y futbolín
  z.fill(1, 10, 8, 15, G.baldosa);
  z.put('objetos/barbacoa', 1, 9, { sh: 1 });
  z.put('objetos/mesa_sombrilla', 2, 13, { sh: 2 });
  z.sign('mesa_juan', 2, 12, 3, 2);
  z.put('objetos/futbolin', 6, 15, { sh: 2 });
  // tumbonas debajo de la casa
  z.put('objetos/tumbonas', 12, 10, { sh: 2 });
  // piscina en L abajo a la derecha: borde de piedra y agua (no se pisa); escalera encima
  z.fill(12, 12, 18, 14, G.borde);
  z.fill(13, 15, 18, 15, G.borde);
  z.fill(15, 9, 18, 11, G.borde);
  z.fill(13, 13, 17, 14, G.agua);
  z.fill(16, 10, 17, 12, G.agua);
  z.fill(13, 13, 15, 13, G.aguaBorde); z.fill(16, 10, 17, 10, G.aguaBorde);
  z.top(14, 14, G.escalera);
  z.sign('piscina', 13, 10, 6, 5);
  // fuera: un par de árboles, contenedores y el coche del vecino
  z.put('objetos/arbol', 21, 3, { sw: 1 });
  z.put('objetos/palmera', 23, 9, { sw: 1 });
  z.put('objetos/arbol', 21, 14, { sw: 1 });
  curb(z, [['farola', 18], ['farola', 21], ['papelera', 15]]);
  z.senal('der', 24, c + 1); z.senal('arriba', 13, c - 1); // clavada en el seto: así el poste no quita paso
  // en el césped, por si alguien se despista
  z.senal('cesped', 9, 12); z.senal('cesped', 13, 11);
  curbSouth(z, [['contenedor_verde', 3], ['contenedor_azul', 5], ['farola', 12], ['arbol', 20]]);
  car(z, 'coche_gris', 16, 'abajo');
  for (let x = 1; x < z.W; x += 3) z.put('objetos/seto', x, z.H - 1, { sh: 1 });
  ZONES.chalet = z;
}

// LOS BARES (zona 2): Teu Lloc, Bar Santi, Chino Carpa, Mini Rioja y T'kedas; abajo el parque de Marxalenes.
{
  const z = zone('bares', 58, 24, 8);
  const { calle: c } = z;
  z.fill(0, 0, z.W - 1, c - 1, z.acera);
  z.street();
  z.fill(0, c + 7, z.W - 1, z.H - 1, z.cesped);
  z.fill(0, c + 10, z.W - 1, c + 10, z.arena); // el caminito del parque
  // los bares, apoyados en la acera de arriba
  z.building('teu_lloc', 2, { door: 2, place: 'teu_lloc' });
  z.building('bar_santi', 13, { door: 4, place: 'bar_santi' });
  z.building('chino_carpa', 24, { door: 4, place: 'chino_carpa' });
  z.building('mini_rioja', 35, { door: 3, place: 'rioja' });
  z.building('tkedas', 45, { door: 3, place: 'tkedas' });
  // la terraza del Teu Lloc montada delante: mesas en la acera (en el bordillo, dejando delante de la puerta un hueco de cuatro casillas)
  z.put('objetos/mesa_sombrilla', 6, c + 1, { sh: 1, dy: 2 });
  z.put('objetos/mesa_sombrilla', 9, c + 1, { sh: 1, dy: 2 });
  z.sign('mesa', 6, c + 1, 6, 1);
  // mobiliario de la acera de arriba
  z.senal('izq', 1, c + 1); z.senal('izq', 1, c + 11);
  z.senal('der', 56, c + 1); z.senal('der', 56, c + 9);
  curb(z, [['arbol', 12], ['farola', 18], ['papelera', 22], ['arbol', 23], ['farola', 30], ['arbol', 34], ['papelera', 53], ['farola', 52]]);
  // entre los bares: contenedores y una moto
  z.put('objetos/contenedor_verde', 11, c - 1, { dy: -1 });
  z.put('objetos/moto', 33, c - 1, { sw: 1, dy: -1 });
  z.put('objetos/contenedor_azul', 42, c - 1, { dy: -1 });
  z.put('objetos/palmera', 55, c - 1, { sw: 1 });
  // la calle: pasos de cebra, el i20 de Gregor delante del Bar Santi y coches aparcados
  z.zebra(20, 21); z.zebra(42, 43);
  car(z, 'i20', 16);
  z.sign('i20', 16, c + 2, 2, 1);
  car(z, 'coche_blanco', 27); car(z, 'coche_rojo', 38, 'abajo'); car(z, 'coche_gris', 50);
  // acera de abajo y parque
  curbSouth(z, [['farola', 4], ['arbol', 9], ['papelera', 15], ['farola', 24], ['arbol', 31], ['contenedor_verde', 36], ['contenedor_azul', 38], ['farola', 46], ['arbol', 52]]);
  [[1, 16], [6, 21], [12, 16], [17, 22], [27, 16], [33, 21], [41, 16], [47, 22], [53, 16], [56, 21]].forEach(([x, y]) => z.put('objetos/arbol', x, y, { sw: 1 }));
  [[23, 15], [36, 22], [45, 15]].forEach(([x, y]) => z.put('objetos/palmera', x, y, { sw: 1 }));
  z.put('objetos/banco', 20, 17); z.sign('banco_piti', 20, 17, 2, 1);
  z.put('objetos/banco', 30, 17); z.sign('banco_joseja', 30, 17, 2, 1);
  z.put('objetos/banco', 14, 20); z.sign('banco', 14, 20, 2, 1);
  z.put('objetos/papelera', 25, 17);
  for (let x = 0; x < z.W; x += 2) z.put('objetos/seto', x, z.H - 1, { sh: 1 });
  z.label('PARQUE DE MARXALENES', 28 * T, (c + 10) * T + 3, '#ffc9f0a8');
  z.spawn(28, c + 6);
  ZONES.bares = z;
}

// FALLA PORTUGAL-FRAGATA (zona 3): el casal con su plaza peatonal, el estanco y una placita; abajo la explanada.
{
  const z = zone('falla', 46, 24, 8);
  const { calle: c } = z;
  z.fill(0, 0, z.W - 1, c - 1, z.acera);
  z.street();
  // delante del casal la calle es peatonal: baldosa de acera de lado a lado
  z.fill(0, c, 12, c + 6, z.acera);
  z.fill(13, c + 1, 13, c + 1, G.bordAbajo);
  // explanada de arena
  z.fill(0, c + 7, z.W - 1, z.H - 1, z.arena);
  z.building('casal_falla', 2, { door: 4, place: 'falla', sign: 'carpa' });
  z.sign('carpa', 2, 2, 9, 6);
  z.building('estanco', 16, { door: 3, place: 'estanco' });
  // al lado del estanco, una placita con césped y bancos
  z.fill(28, 1, 38, c - 2, z.cesped);
  [[28, 5], [32, 4], [36, 5]].forEach(([x, y]) => z.put('objetos/arbol', x, y, { sw: 1 }));
  z.put('objetos/palmera', 34, c - 1, { sw: 1 });
  z.put('objetos/banco', 30, c - 1); z.sign('banco', 30, c - 1, 2, 1);
  z.put('objetos/banco', 37, c - 1); z.sign('banco', 37, c - 1, 2, 1);
  // la plaza peatonal: dos banquitos y una farola
  z.put('objetos/banco', 1, c + 3); z.sign('banco', 1, c + 3, 2, 1);
  z.put('objetos/banco', 9, c + 3); z.sign('banco', 9, c + 3, 2, 1);
  z.put('objetos/farola', 5, c + 5, { sw: 1, dy: -2 });
  z.put('objetos/arbol', 13, c - 1, { sw: 1 });
  z.put('objetos/contenedor_verde', 26, c - 1, { dy: -1 });
  z.put('objetos/palmera', 40, c - 1, { sw: 1 });
  z.put('objetos/arbol', 43, c - 1, { sw: 1 });
  curb(z, [['farola', 15], ['papelera', 25], ['farola', 28], ['arbol', 39], ['farola', 42]]);
  z.senal('izq', 1, c + 1); z.senal('izq', 1, c + 7);
  z.senal('der', 44, c + 1); z.senal('der', 44, c + 13);
  z.zebra(14, 15);
  car(z, 'coche_blanco', 36); car(z, 'coche_rojo', 41, 'abajo');
  curbSouth(z, [['farola', 18], ['arbol', 24], ['farola', 32], ['arbol', 40]]);
  // la explanada: el escudo de la falla en grande y algo de sombra
  z.put('edificios/escudo_falla', 24, c + 11, { sw: 2, sh: 1 });
  z.label('FALLA PORTUGAL-FRAGATA', 25 * T, (c + 12) * T + 2, '#ffffcf3f');
  [[2, 22], [14, 22], [33, 22], [43, 18]].forEach(([x, y]) => z.put('objetos/arbol', x, y, { sw: 1 }));
  [[8, 22], [38, 22]].forEach(([x, y]) => z.put('objetos/palmera', x, y, { sw: 1 }));
  z.put('objetos/banco', 29, 18); z.sign('banco', 29, 18, 2, 1);
  ZONES.falla = z;
}

// EL CEDRO (zona 4): el Club de la Birra, el Friend's (con Sam en la puerta) y el parque. Por el este no se sale.
{
  const z = zone('cedro', 36, 24, 8);
  const { calle: c } = z;
  z.fill(0, 0, z.W - 1, c - 1, z.acera);
  z.street();
  z.fill(0, c + 7, z.W - 1, z.H - 1, z.cesped);
  // el parque: arena en el centro, árboles, palmeras y bancos
  z.fill(4, c + 8, 31, c + 13, z.arena);
  z.building('club_birra', 6, { door: 4, place: 'clubbirra' });
  z.put('objetos/arbol', 2, c - 1, { sw: 1 });
  z.building('friends', 19, { door: 2, place: 'friends' });
  z.put('objetos/contenedor_verde', 15, c - 1, { dy: -1 });
  z.put('objetos/contenedor_azul', 17, c - 1, { dy: -1 });
  z.put('objetos/palmera', 30, c - 1, { sw: 1 });
  curb(z, [['farola', 4], ['papelera', 16], ['farola', 18], ['farola', 24], ['arbol', 29], ['farola', 32]]);
  z.senal('izq', 1, c + 1); z.senal('izq', 1, c + 11);
  car(z, 'coche_gris', 24); car(z, 'coche_blanco', 30, 'abajo');
  curbSouth(z, [['farola', 6], ['arbol', 12], ['papelera', 18], ['farola', 26], ['arbol', 31]]);
  [[1, 16], [2, 21], [31, 21], [9, 22], [26, 22]].forEach(([x, y]) => z.put('objetos/arbol', x, y, { sw: 1 }));
  [[6, 16], [29, 16], [17, 22]].forEach(([x, y]) => z.put('objetos/palmera', x, y, { sw: 1 }));
  z.put('objetos/banco', 11, 17); z.sign('banco', 11, 17, 2, 1);
  z.put('objetos/banco', 23, 17); z.sign('banco', 23, 17, 2, 1);
  z.put('objetos/papelera', 14, 17);
  for (let y = 0; y < z.H; y++) z.mark(z.W - 1, y, z.W - 1, y); // por el este no se sale
  for (let y = 1; y < z.H; y += 3) z.put('objetos/seto', 33, y, { sw: 0, dx: 8 });
  z.label('EL CEDRO', 18 * T, (c + 8) * T + 2, '#ffc9f0a8');
  ZONES.cedro = z;
}

// ---------- salida ----------
function toTiled(z) {
  let oid = 1;
  const pt = (name, x, y, props = []) => ({ id: oid++, name, type: '', point: true, x, y, width: 0, height: 0, rotation: 0, visible: true, properties: props });
  const rect = (name, x, y, w, h) => ({ id: oid++, name, type: '', x: x * T, y: y * T, width: w * T, height: h * T, rotation: 0, visible: true });
  const group = (id, name, objects) => ({ id, name, type: 'objectgroup', draworder: 'topdown', objects, opacity: 1, visible: true, x: 0, y: 0 });
  const tl = (id, name, data) => ({ id, name, type: 'tilelayer', width: z.W, height: z.H, x: 0, y: 0, opacity: 1, visible: true, data });
  const sp = z.getSpawn();
  return {
    compressionlevel: -1, type: 'map', version: '1.10', tiledversion: '1.10.2', orientation: 'orthogonal', renderorder: 'right-down',
    infinite: false, width: z.W, height: z.H, tilewidth: T, tileheight: T, nextlayerid: 9, nextobjectid: 1000,
    properties: [{ name: 'calle', type: 'int', value: z.calle }, ...(z.parcela ? [{ name: 'parcela', type: 'string', value: z.parcela.join(',') }] : [])],
    layers: [
      tl(1, 'suelo', z.suelo),
      tl(2, 'encima', z.encima),
      group(3, 'objetos', z.objs.map((o) => ({
        id: oid++, name: o.name, type: 'imagen', x: o.x, y: o.y, width: o.w, height: o.h, rotation: 0, visible: true,
        properties: o.s ? [{ name: 'solido', type: 'string', value: o.s.join(',') }] : [],
      }))),
      group(4, 'carteles', z.signs.map(([n, x, y, w, h]) => rect(n, x, y, w, h))),
      group(5, 'rotulos', z.labels.map(([n, x, y, col]) => pt(n, x, y, [{ name: 'color', type: 'color', value: col }]))),
      group(6, 'puertas', z.doors.map(([n, x, y]) => pt(n, x * T + T / 2, y * T + T / 2))),
      group(8, 'senales', z.senales.map(([n, x, y]) => pt(n, x * T + T / 2, y * T + T / 2, [{ name: 'solido', type: 'string', value: [x, y, x, y].join(',') }]))),
      group(7, 'inicio', sp ? [pt('inicio', sp[0] * T + T / 2, sp[1] * T + T / 2)] : []),
    ],
    tilesets: TS.map((t) => ({
      firstgid: t.first, name: t.name, image: `../tiles/${t.file}.png`, imagewidth: t.count * T, imageheight: T,
      tilewidth: T, tileheight: T, tilecount: t.count, columns: t.count, margin: 0, spacing: 0,
      tiles: t.names.map((n, i) => ({
        id: i,
        properties: [{ name: 'nombre', type: 'string', value: n }, { name: 'collides', type: 'bool', value: t.solid.includes(i) }],
      })),
    })),
  };
}

// mapa de casillas sólidas en texto, para revisar (npm run mapas -- ver)
const show = process.argv.includes('ver');
for (const z of Object.values(ZONES)) {
  writeFileSync(`${root}public/assets/maps/${z.id}.json`, JSON.stringify(toTiled(z)));
  if (show) {
    console.log(`\n${z.id} ${z.W}x${z.H}`);
    for (let y = 0; y < z.H; y++) {
      let line = '';
      for (let x = 0; x < z.W; x++) {
        const g = z.suelo[y * z.W + x];
        const wall = TS.some((t) => g >= t.first && g < t.first + t.count && t.solid.includes(g - t.first));
        line += z.solid[y * z.W + x] ? '#' : wall ? '~' : z.doors.some(([, dx, dy]) => dx === x && dy === y) ? 'D' : '.';
      }
      console.log(String(y).padStart(2) + ' ' + line);
    }
  }
}
console.log(`4 mapas en public/assets/maps/ (${Object.values(ZONES).map((z) => `${z.id} ${z.W}x${z.H}`).join(', ')})`);
