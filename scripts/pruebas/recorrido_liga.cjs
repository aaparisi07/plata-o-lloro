// Repaso general, tramo 4: de la 8ª medalla al campeón, jugado de verdad desde la partida que deja recorrido_acto3.cjs
// (partidas/acto3.json): la Ruta 8, la plaza de la Catedral (Fredy), las tres escaleras del Micalet (la pizarra de la
// Operació Silenci una vez) y Javi, Borja en la salida a la Ruta Victòria, sus cinco entrenadores, Fredy 6 en la Ciudad
// de las Artes, la recepción de la Liga, las cinco salas del Alto Mando y Alex (guardando y recargando entre combate y
// combate), la falla, la cremà, los créditos y la vuelta a casa con el post-juego. Guarda en partidas/campeon.json, de
// donde sale recorrido_postjuego.cjs. Entrenar no se juega: el equipo sube de nivel (subeNivel).
// Uso: node scripts/pruebas/recorrido_liga.cjs
const path = require('path');
const { jugador } = require('./jugar.cjs');
const comun = require('./recorrido_comun.cjs');
(async () => {
  const T = await comun.desde('acto3');
  const p = T.p, J = jugador(T);
  const { ok, fin, revisaMapa, foto, subeNivel, objetos, vistos, guardaAqui } = comun(T, J, 'LIGA');
  const llega = async (m) => { if (!vistos.has(m)) { vistos.add(m); await revisaMapa(m); } };
  const viaja = (m, o = {}) => J.viaja(m, { alLlegar: llega, ...o });
  const vencidos = () => T.ev(() => [...window.__av.vencidos]);
  const flag = (k) => T.ev((k) => window.__av.flags[k], k);
  const recarga = async (nombre) => {
    const pos = await J.estado(); await J.guardaYRecarga(); const pos2 = await J.estado();
    ok(`${nombre}: guardar y recargar`, pos2.mapa === pos.mapa && pos2.x === pos.x && pos2.y === pos.y, JSON.stringify([pos, pos2]));
    return pos2;
  };
  let e = await J.estado();
  ok('se empieza donde acabó el tramo 3', (await T.ev(() => window.__av.medallas.length)) === 8, JSON.stringify(e));
  // 1. la Catedral y el Micalet
  await subeNivel(56);
  await viaja('plaza_catedral');
  for (let i = 0; i < 3 && !(await flag('fredyCatedral')); i++) { await J.anda(11, 19); await J.resuelve(); }
  ok('Fredy te para en la plaza (una vez)', !!(await flag('fredyCatedral')));
  const n0 = J.lineas.length; await J.anda(12, 20); await J.anda(12, 19); await J.resuelve();
  ok('y no lo repite al volver a pasar', J.lineas.length === n0, JSON.stringify(J.lineas.slice(n0)));
  await recarga('plaza de la Catedral');
  await viaja('micalet2');
  const s0 = J.lineas.length; await J.anda(6, 8); await J.resuelve();
  ok('la pizarra de la Operació Silenci', !!(await flag('silencioVisto')));
  await J.anda(6, 7); const s1 = J.lineas.length; await J.anda(6, 8); await J.resuelve();
  ok('la pizarra sale una sola vez', J.lineas.length === s1);
  await recarga('escalera del Micalet');
  await viaja('micalet3');
  for (let i = 0; i < 3 && !(await flag('javiMicalet')); i++) { await J.anda(7, 7); await J.resuelve(); if ((await J.estado()).mapa !== 'micalet3') await viaja('micalet3'); }
  ok('Javi en el campanario: el Micalet vuela', !!(await flag('javiMicalet')) && !!(await flag('micaletLibre')), JSON.stringify(await vencidos()));
  ok('Javi y los reclutas ya no están', !(await J.pos('javiMicalet')) && !(await J.pos('reclutaM3a')));
  // 2. la Ruta Victòria: Borja te deja pasar
  await subeNivel(58);
  await viaja('ruta_victoria');
  ok('Borja te deja pasar a la Ruta Victòria', (await J.estado()).mapa === 'ruta_victoria');
  await recarga('Ruta Victòria');
  // un equipo de verdad para la Liga (solo con el inicial se queda sin PP a la segunda sala): cinco bichos de los
  // túneles bajo los puentes, con Llimones compradas en la tienda de la recepción de la Liga
  const salvajes = async (n) => {
    for (let paso = 0; paso < 400 && (await T.ev(() => window.__av.equipo.length)) < n; paso++) {
      if ((await J.estado()).mapa !== 'ruta_victoria') await viaja('ruta_victoria');
      if ((await T.ev(() => window.__av.bolsa.llimona || 0)) < 1) return false;
      const e = await J.estado();
      if (e.y < 13 || e.y > 16) { await J.anda(9, 14); continue; }
      await J.paso(paso % 2 ? 'up' : 'down');
      if ((await T.scenes()).includes('AvBattle')) await J.captura({ pegar: false });
      else if ((await T.scenes()).includes('Dialog')) await J.resuelve();
    }
    return (await T.ev(() => window.__av.equipo.length)) >= n;
  };
  // 3. Fredy 6 delante de la Liga
  await viaja('ciudad_artes');
  for (let i = 0; i < 3 && !(await flag('fredy6Ok')); i++) { await J.anda(12, 20); await J.resuelve(); if ((await J.estado()).mapa !== 'ciudad_artes') await viaja('ciudad_artes'); }
  ok('Fredy 6 en la puerta de la Liga', !!(await flag('fredy6Ok')), JSON.stringify(await vencidos()));
  // 4. la Liga: recepción (comprar Llimones y coger equipo), cinco salas y Alex, guardando entre combate y combate
  await viaja('liga_recepcion');
  await J.habla('recepcionista', { overlay: async (s) => {
    if (s !== 'AvShop') return 'salir';
    for (let i = 0; i < 12; i++) { const it = await T.ev(() => { const s = window.__game.scene.getScene('AvShop'); return s.list[s.sel]; }); if (it === 'llimona') break; await T.k('ArrowDown', 1, 150); }
    await T.k('ArrowRight', 9, 40); await T.k('Enter', 1, 600);
    for (let i = 0; i < 6 && (await T.scenes()).includes('Dialog'); i++) await T.k('Enter', 1, 300);
    await T.k('Escape', 1, 500);
  } });
  ok('la recepcionista vende Llimones', (await T.ev(() => window.__av.bolsa.llimona || 0)) >= 5, JSON.stringify(await objetos()));
  ok('cinco bichos de los túneles de la Ruta Victòria', await salvajes(6), JSON.stringify(await T.ev(() => window.__av.equipo.map((m) => m.id))));
  await subeNivel(72);
  await viaja('liga_recepcion');
  await J.cura('liga_recepcion', { alLlegar: llega });
  const LIGA = [['liga_erika', 'alto_erika'], ['liga_sonia', 'alto_sonia'], ['liga_claudia', 'alto_claudia'], ['liga_sandra', 'alto_sandra'], ['liga_irene', 'alto_irene'], ['liga_campeon', 'campeon_alex']];
  const cristal = await T.ev(() => window.__AV.mapas.mapas.liga_recepcion.puertas.find((q) => q.a === 'liga_erika'));
  let recargado = false;
  for (let intento = 0; intento < 3 && !(await flag('campeon')); intento++) {
    if (intento) { console.log('      (Liga perdida: otra vez desde la recepción)'); await J.cura('liga_recepcion', { alLlegar: llega }); }
    // la puerta de cristal avisa de que no hay vuelta atrás
    const n0 = J.lineas.length;
    await J.puerta(cristal.x, cristal.y, cristal.dir); await J.resuelve();
    if (!intento) ok('la puerta de cristal avisa de que no hay vuelta atrás', J.lineas.slice(n0).some((l) => /seguro|vuelta atr/i.test(l)), JSON.stringify(J.lineas.slice(n0)));
    for (const [i, [sala, quien]] of LIGA.entries()) {
      if ((await J.estado()).mapa !== sala) {
        const q = await T.ev((m) => window.__AV.mapas.mapas[m].puertas.find((d) => d.a && d.a.startsWith('liga_') && d.a !== 'liga_recepcion'), (await J.estado()).mapa);
        if (q) { await J.puerta(q.x, q.y, q.dir); await J.resuelve(); }
      }
      if ((await J.estado()).mapa !== sala) break; // perdida: a la recepción
      await llega(sala);
      await J.anda(6, 6); await J.resuelve();
      if (i === 5) break;
      if (!(await vencidos()).includes(quien)) break;
      // entre combate y combate: guardar y recargar, y todo sigue igual (la sala, a quién has ganado)
      if (!recargado && (i === 1 || i === 3)) {
        const antes = await vencidos();
        await recarga(`Liga, después de ${quien}`);
        ok(`Liga: al recargar siguen ganadas ${antes.filter((v) => /^alto_/.test(v)).length}`, JSON.stringify(await vencidos()) === JSON.stringify(antes));
        if (i === 3) recargado = true;
      }
    }
  }
  // 5. Alex, la falla, la cremà, los créditos y a casa
  for (let i = 0; i < 300 && !(await flag('campeon')); i++) { await J.resuelve(); await T.k('Enter', 1, 250); }
  ok('campeón', !!(await flag('campeon')), JSON.stringify(await vencidos()));
  for (let i = 0; i < 400 && (await J.estado()).mapa !== 'casa'; i++) { await J.resuelve(); await T.k('Enter', 1, 250); }
  await J.resuelve();
  ok('después de los créditos, en casa', (await J.estado()).mapa === 'casa', JSON.stringify(await J.estado()));
  ok('la Sala de la fama apunta tu equipo', await T.ev(() => (window.__av.fama || []).length === 1));
  ok('mamá avisa del post-juego (una vez)', !(await flag('casaFinal')));
  await foto('liga_casa');
  await recarga('en casa, de campeón');
  await guardaAqui(path.join(__dirname, 'partidas/campeon.json'));
  if (J.log.length) console.log('      ' + J.log.filter((l) => /derrota/.test(l)).join('\n      '));
  await fin();
})();
