// Repaso general, tramo 2: de la 2ª a la 5ª medalla, jugado de verdad desde la partida que deja recorrido_acto1.cjs
// (partidas/acto1.json): la Ruta 4, Riba-roja y el invernadero de Juan (las preguntas del altavoz, una fallada a
// propósito, y las mangueras), la Ruta 5, Mislata, los benjamines y los penaltis de Ra, Fredy 4, la Ruta 6, la nave
// del Team Visto (el laberinto de flechas y Javi), Torrent, el escondite de Joseja y su torre. Guarda en
// partidas/acto2.json. Como en el tramo 1, lo único que no se juega es entrenar: el equipo sube de nivel (subeNivel).
// Uso: node scripts/pruebas/recorrido_acto2.cjs
const path = require('path');
const { jugador } = require('./jugar.cjs');
const comun = require('./recorrido_comun.cjs');
(async () => {
  const T = await comun.desde('acto1');
  const p = T.p, J = jugador(T);
  const { ok, fin, revisaMapa, foto, subeNivel, objetos, vistos, guardaAqui } = comun(T, J, 'ACTO 2');
  const luego = new Set(['gimnasio_juan', 'gimnasio_ra', 'torre_joseja']);
  const llega = async (m) => { if (!vistos.has(m) && !luego.has(m)) { vistos.add(m); await revisaMapa(m); } };
  const revisaLuego = async (m) => { luego.delete(m); vistos.add(m); await revisaMapa(m); };
  const viaja = (m, o = {}) => J.viaja(m, { alLlegar: llega, ...o });
  const vencidos = () => T.ev(() => [...window.__av.vencidos]);
  const medallas = () => T.ev(() => [...window.__av.medallas]);
  const recarga = async (nombre) => {
    const pos = await J.estado(); await J.guardaYRecarga(); const pos2 = await J.estado();
    ok(`${nombre}: guardar y recargar`, pos2.mapa === pos.mapa && pos2.x === pos.x && pos2.y === pos.y, JSON.stringify([pos, pos2]));
  };
  let e = await J.estado();
  ok('se empieza donde acabó el tramo 1', e.mapa === 'paterna' && (await medallas()).length === 2, JSON.stringify([e, await medallas()]));
  // 1. Riba-roja
  await subeNivel(32);
  await viaja('ribaroja');
  await J.cura('centro_ribaroja', { alLlegar: llega });
  await viaja('chalet_juan'); await J.habla('isa'); await viaja('ribaroja');
  await recarga('Riba-roja');
  // 2. el invernadero de Juan: en cada puerta, la pregunta del altavoz (la 1ª, fallada a propósito: combate con el
  // vecino y la pregunta cambia). La respuesta buena está en la pizarra de la sala.
  const P = await T.ev(() => window.__UAV.juan.preguntas);
  const buena = {}; for (const l of Object.values(P)) for (const q of l) buena[q.p] = q.ok;
  let fallada = false;
  const elige = (t, ch) => {
    const q = Object.keys(buena).find((k) => t.includes(k.slice(0, 30)));
    if (q == null) return 0;
    if (!fallada) { fallada = true; return (buena[q] + 1) % ch.length; }
    return buena[q];
  };
  await viaja('gimnasio_juan');
  let mojado = 0;
  const preguntas = await T.ev(() => window.__AV.mapas.mapas.gimnasio_juan.preguntas);
  const flagJ = (k) => T.ev((k) => !!window.__av.flags[k], k);
  for (const q of preguntas) {
    for (let i = 0; i < 8 && !(await flagJ(`juan_p${q.sala}`)); i++) {
      const n0 = J.lineas.length;
      // la pregunta salta al pisar la casilla de delante de la puerta: si ya estás encima, un paso atrás y otra vez
      const e0 = await J.estado();
      if (e0.x === q.x && e0.y === q.y) await J.paso('down');
      await J.anda(q.x, q.y, { elige });
      await J.resuelve({ elige });
      if (J.lineas.slice(n0).some((l) => /moja|empapad|calad/i.test(l))) mojado++;
      if ((await J.estado()).mapa !== 'gimnasio_juan') await viaja('gimnasio_juan');
    }
    ok(`Juan: la pregunta de la sala ${q.sala}`, await flagJ(`juan_p${q.sala}`));
    if (q.sala === 1) await recarga('invernadero de Juan, a mitad');
  }
  for (let i = 0; i < 4 && !(await vencidos()).includes('juan'); i++) await J.habla('juanLider');
  console.log(`      (las mangueras te han mojado ${mojado} veces)`);
  ok('Juan: las tres puertas y su medalla', (await medallas()).includes('manega') && await T.ev(() => ['juan_p1', 'juan_p2', 'juan_p3'].every((k) => window.__av.flags[k])), JSON.stringify(await vencidos()));
  ok('Juan: al fallar, combate con el vecino', (await vencidos()).includes('vecino_juan') || J.lineas.some((l) => /vecino/i.test(l)));
  await revisaLuego('gimnasio_juan');
  // 3. Mislata y Ra: los tres benjamines, los penaltis y Ra
  await subeNivel(36);
  await viaja('mislata');
  await J.cura('centro_mislata', { alLlegar: llega });
  await J.habla('marta');
  await viaja('gimnasio_ra');
  const penaltis = async (s) => {
    if (s !== 'AvPenaltis') return 'salir';
    for (let i = 0; i < 40 && (await T.scenes()).includes('AvPenaltis'); i++) {
      const fin = await T.ev(() => window.__game.scene.getScene('AvPenaltis').pantallaFinal);
      if (fin) { await p.waitForTimeout(1100); await T.k('Enter', 1, 500); continue; }
      await T.k(['ArrowLeft', 'ArrowUp', 'ArrowRight'][i % 3], 1, 1700);
    }
  };
  for (const b of ['benjamin_delantero', 'benjamin_defensa', 'benjamin_portero']) if (!(await vencidos()).includes(b)) await J.habla(b);
  { const v = await vencidos(); ok('los tres benjamines', ['benjamin_delantero', 'benjamin_defensa', 'benjamin_portero'].every((b) => v.includes(b)), JSON.stringify(v)); }
  for (let i = 0; i < 6 && !(await vencidos()).includes('ra'); i++) await J.habla('raLider', { overlay: penaltis });
  ok('Ra: penaltis superados y medalla', (await medallas()).includes('xiulet') && await T.ev(() => !!window.__av.flags.raPenaltis), JSON.stringify(await vencidos()));
  await revisaLuego('gimnasio_ra');
  await viaja('mislata');
  // la partida de al salir del 4º gimnasio (la base del ?tramo=3)
  await guardaAqui(path.join(__dirname, 'partidas/tras_ra.json'));
  await J.habla('marta');
  ok('Marta da la Llimona después de Ra (una vez)', await T.ev(() => !!window.__av.flags.martaLlimona));
  // Fredy 4, en el campo, a la salida de Mislata hacia la Ruta 6
  for (let i = 0; i < 3 && !(await vencidos()).includes('fredy4'); i++) { await J.anda(14, 24); await J.resuelve(); if ((await J.estado()).mapa !== 'mislata') await viaja('mislata'); }
  ok('Fredy 4 en Mislata', (await vencidos()).includes('fredy4'), JSON.stringify(await vencidos()));
  // 4. la Ruta 6 y la nave del Team Visto: el laberinto de flechas, Javi y la salida
  await subeNivel(39);
  await viaja('nave1');
  await viaja('nave2');
  await J.anda(14, 4); await J.resuelve();
  ok('la nave: Javi te deja en visto', await T.ev(() => !!window.__av.flags.javiNave));
  await recarga('nave del Team Visto');
  await viaja('ruta6');
  ok('de la nave se sale a la Ruta 6', (await J.estado()).mapa === 'ruta6');
  // 5. Torrent: las pistas, los tres carritos y Joseja
  await viaja('torrent');
  await J.cura('centro_torrent', { alLlegar: llega });
  for (const v of ['vecinaTorrent', 'vecinoKebab', 'iaiaParque']) await J.habla(v);
  await J.habla('carritoTorre');
  await J.habla('carritoParque');
  await viaja('kebab_sam'); await J.habla('carritoKebab');
  ok('el tercer carrito: Joseja asoma', await T.ev(() => !!window.__av.flags.josejaVisto));
  await viaja('torrent');
  ok('los carritos ya no están', !(await J.pos('carritoTorre')) && !(await J.pos('carritoParque')));
  await subeNivel(42);
  await viaja('torre_joseja');
  for (let i = 0; i < 4 && !(await vencidos()).includes('joseja'); i++) { await J.habla('josejaLider'); if (i === 0) await recarga('torre de Joseja'); }
  ok('Joseja: Medalla Cotxet', (await medallas()).includes('cotxet'), JSON.stringify(await vencidos()));
  await revisaLuego('torre_joseja');
  // 6. con 5 medallas, el aeropuerto abre
  await viaja('aeropuerto');
  ok('el aeropuerto abre con 5 medallas', (await J.estado()).mapa === 'aeropuerto');
  await guardaAqui(path.join(__dirname, 'partidas/acto2.json'));
  if (J.log.length) console.log('      ' + J.log.filter((l) => /derrota/.test(l)).join('\n      '));
  await fin();
})();
