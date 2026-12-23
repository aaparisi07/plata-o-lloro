// Repaso de la fase 11: Baleares jugado de verdad (sin teletransportar), desde una partida de 6 medallas en el puerto.
// Taquilla → Palma → el piso de Fran y Sara (guardar y recargar allí) → centro y estanco → llaüt a Menorca → el talaiot
// (guardar y recargar a mitad de la sala, la pausa con Reiniciar la sala, la pantalla del final) → Sargantanot → llaüt
// a Ibiza → los 4 tramos de La noche entera (guardar y recargar entre dos tramos) → Palma → València → la madre.
const { execSync } = require('child_process');
const { partida } = require('./lib.cjs');
const { jugador, DELTAS } = require('./jugar.cjs');
const comun = require('./recorrido_comun.cjs');
(async () => {
  const T = await partida({ medallas: ['careta', 'coixi', 'manega', 'xiulet', 'cotxet', 'ham'], vencidos: ['iaia', 'marz', 'felix', 'fredy2', 'fredy3', 'villa'], mapa: 'puerto', x: 7, y: 6, dir: 'up', plata: 3000 }, 55);
  const p = T.p, J = jugador(T);
  const { ok, fin, revisaMapa, foto, equipoFuerte, objetos } = comun(T, J, 'BALEARES');
  await equipoFuerte(58);
  const antes = await objetos();
  const flags = () => T.ev(() => ({ ...window.__av.flags }));
  const dosVeces = async (ids) => {
    for (const id of ids) {
      const l1 = await J.habla(id); const o1 = await objetos();
      const l2 = await J.habla(id); const o2 = await objetos();
      ok(`${id} habla`, l1 && l1.length > 0, (l1 || []).join(' / ').slice(0, 90));
      ok(`${id}: la segunda vez no da nada otra vez`, JSON.stringify(o1) === JSON.stringify(o2));
      void l2;
    }
  };
  const elige = (re) => (t, ch) => { const i = ch.findIndex((c) => re.test(c)); return i >= 0 ? i : 0; };
  // 1. la taquilla del puerto
  await J.habla('taquillera', { elige: (t, ch) => { const i = ch.findIndex((c) => /Baleares|^Sí/.test(c)); return i >= 0 ? i : 0; } });
  await J.resuelve();
  let e = await J.estado();
  ok('llega a Palma', e.mapa === 'palma', JSON.stringify(e));
  ok('escena de llegada', J.lineas.some((l) => /Palma\. El mar/.test(l)));
  await revisaMapa('palma');
  await dosVeces(['vecinaPalma', 'turistaPalma']);
  // 2. el piso de Fran y Sara
  ok('entra en el piso', await J.puerta(13, 8, 'up') === true);
  await revisaMapa('piso_fran_sara');
  await dosVeces(['saraPiso', 'franPiso']);
  ok('con 6 medallas, Erika, Villa y Alvarito aún no están en el piso', !(await J.pos('erikaPiso')) && !(await J.pos('villaPiso')) && !(await J.pos('alvaritoPiso')));
  ok('Sara da la caja de ensaimadas (una vez)', await T.ev(() => !!window.__av.flags.cajaEnsaimadas));
  // guardar y recargar en el piso
  const o0 = await objetos(), e0 = await J.estado(), f0 = await flags();
  ok('guardar en el piso', /guardad/i.test(await J.guardaYRecarga() || ''));
  e = await J.estado();
  ok('al recargar sigue en el piso, en su sitio', e.mapa === 'piso_fran_sara' && e.x === e0.x && e.y === e0.y, JSON.stringify([e0, e]));
  ok('al recargar no se pierde nada', JSON.stringify(await objetos()) === JSON.stringify(o0));
  { const f1 = await flags(); const perdidos = Object.keys(f0).filter((k) => f1[k] === undefined); ok('al recargar no se pierde ningún flag', !perdidos.length, perdidos.join(',')); }
  // el sofá cura (y es el centro)
  await T.ev(() => { window.__av.equipo.forEach((m) => { m.ps = 1; }); });
  await J.habla('sofa2', { elige: elige(/^Sí/) }); await J.resuelve();
  ok('el sofá cura y es el centro', await T.ev(() => window.__av.equipo.every((m) => m.ps > 1) && window.__av.centro.mapa === 'piso_fran_sara'));
  ok('sale del piso', await J.puerta(5, 7, 'down') === true);
  // 3. el centro de Palma y el estanco
  ok('entra en el centro de Palma', await J.puerta(24, 8, 'up') === true);
  await revisaMapa('centro_palma');
  await T.ev(() => { window.__av.equipo.forEach((m) => { m.ps = 1; }); });
  await J.habla('enfermeraPalma'); await J.resuelve();
  ok('la enfermera de Palma cura', await T.ev(() => window.__av.equipo.every((m) => m.ps > 1)));
  ok('sale del centro', await J.puerta(5, 8, 'down') === true);
  ok('entra en el estanco', await J.puerta(18, 8, 'up') === true);
  await revisaMapa('estanco_palma');
  { const d = await T.ev(() => window.__AV.mapas.mapas.estanco_palma.puertas.find((q) => q.a)); ok('sale del estanco', await J.puerta(d.x, d.y, d.dir) === true); }
  // 4. el llaüt a Menorca
  await J.habla('pescadorLlaut', { elige: elige(/Menorca/) }); await J.resuelve();
  ok('el llaüt lleva a Menorca', (await J.estado()).mapa === 'menorca');
  await revisaMapa('menorca');
  await dosVeces(['payesMenorca']);
  // 5. el talaiot: a mitad de la sala 1, guardar y recargar; luego la pausa con Reiniciar la sala
  const camino = JSON.parse(execSync('python3 scripts/pruebas/talaiot.py --camino').toString());
  const DIRS = { U: 'up', D: 'down', L: 'left', R: 'right' };
  const rocas = () => T.ev(() => window.__game.scene.getScene('AvWorld').actors.filter((a) => a.kind === 'roca').map((a) => a.x + ',' + a.y).sort().join(' '));
  const anda = async (c) => {
    for (const m of c) {
      const d = DIRS[m], [dx, dy] = DELTAS[d];
      const roca = await T.ev(([dx, dy]) => { const w = window.__game.scene.getScene('AvWorld'); return w.actors.some((a) => a.kind === 'roca' && a.x === window.__av.x + dx && a.y === window.__av.y + dy); }, [dx, dy]);
      await J.paso(d);
      if (roca) { await J.resuelve(); await J.paso(d); }
      await J.resuelve();
    }
  };
  ok('entra en el talaiot', await J.puerta(14, 10, 'up') === true);
  await revisaMapa('talaiot1');
  const mitad = Math.floor(camino.talaiot1.length / 2);
  await anda(camino.talaiot1.slice(0, mitad));
  const r0 = await rocas(), e1 = await J.estado();
  ok('guardar a mitad del talaiot', /guardad/i.test(await J.guardaYRecarga() || ''));
  e = await J.estado();
  ok('al recargar las piedras siguen donde estaban', (await rocas()) === r0, r0 + ' → ' + await rocas());
  ok('al recargar sigue en su sitio del talaiot', e.mapa === 'talaiot1' && e.x === e1.x && e.y === e1.y, JSON.stringify([e1, e]));
  await anda(camino.talaiot1.slice(mitad, mitad + 2));
  // B: la pausa del talaiot (y no el móvil)
  await T.k('Escape', 1, 500);
  const pz = await T.ev(() => { const w = window.__game.scene.getScene('AvWorld'); return { abierta: !!w.pausaSala?.isOpen, movil: window.__game.scene.isActive('AvPause') }; });
  ok('talaiot: B abre la pausa', pz.abierta && !pz.movil, JSON.stringify(pz));
  await foto('r_talaiot_pausa');
  // Reiniciar la sala → ¿seguro? → Sí
  await T.k('ArrowDown', 1, 200); await T.k('Enter', 1, 400);
  await foto('r_talaiot_seguro');
  await T.k('ArrowDown', 1, 200); await T.k('Enter', 1, 1200);
  await J.resuelve();
  e = await J.estado();
  const ini = await T.ev(() => { const d = window.__AV.mapas.mapas.talaiot1; return { inicio: d.inicio, rocas: d.rocas.map((r) => r.x + ',' + r.y).sort().join(' ') }; });
  ok('reiniciar: las piedras vuelven a su sitio', (await rocas()) === ini.rocas, await rocas());
  ok('reiniciar: vuelves a la entrada', e.mapa === 'talaiot1' && e.x === ini.inicio[0] && e.y === ini.inicio[1], JSON.stringify(e));
  // la pausa también abre el móvil
  await T.k('Escape', 1, 500); await T.k('ArrowDown', 2, 200); await T.k('Enter', 1, 900);
  ok('talaiot: desde la pausa se abre el móvil', (await T.scenes()).includes('AvPause'));
  await T.k('Escape', 1, 600);
  ok('el móvil se cierra y vuelves al talaiot', !(await T.scenes()).includes('AvPause') && !(await T.ev(() => window.__game.scene.getScene('AvWorld').pausaSala.isOpen)));
  // la sala entera: la pantalla del final ignora la A el primer segundo
  J.alFinal = (t) => foto('r_talaiot_final');
  await anda(camino.talaiot1);
  const f1 = (J.finales || []).find((f) => /SALA/.test(f.titulo));
  ok('sala 1: sale la pantalla de SALA RESUELTA', !!f1, JSON.stringify(J.finales));
  ok('la A del primer segundo no la cierra, y luego sí', f1?.aIgnorada && f1?.cerrada, JSON.stringify(f1));
  J.alFinal = null;
  ok('sala 1 resuelta', await T.ev(() => !!window.__av.flags.resuelto_talaiot1));
  // ya resuelta: B abre el móvil, no la pausa
  await T.k('Escape', 1, 600);
  ok('sala resuelta: B abre el móvil', (await T.scenes()).includes('AvPause'));
  await T.k('Escape', 1, 600);
  // se puede volver atrás (bajar a Menorca y subir otra vez) y la sala sigue resuelta
  ok('del talaiot se puede salir', await J.puerta(5, 11, 'down') === true && (await J.estado()).mapa === 'menorca');
  ok('y volver a entrar', await J.puerta(14, 10, 'up') === true);
  ok('la sala 1 sigue resuelta', await T.ev(() => !!window.__av.flags.resuelto_talaiot1 && !window.__game.scene.getScene('AvWorld').actors.some((a) => a.kind === 'roca' && a.x === 4 && a.y === 4)));
  ok('sube a la sala 2', await J.puerta(5, 2, 'up') === true && (await J.estado()).mapa === 'talaiot2');
  await revisaMapa('talaiot2');
  // salir a mitad de la sala 2 la reinicia (para no quedarse atascado)
  await anda(camino.talaiot2.slice(0, 4));
  const rSala2 = await rocas();
  ok('baja a la sala 1 a mitad de la sala 2', await J.puerta(5, 11, 'down') === true || await J.puerta(6, 11, 'down') === true);
  ok('sube otra vez', await J.puerta(5, 2, 'up') === true);
  const ini2 = await T.ev(() => window.__AV.mapas.mapas.talaiot2.rocas.map((r) => r.x + ',' + r.y).sort().join(' '));
  ok('al volver a entrar, la sala 2 sin resolver empieza de cero', (await rocas()) === ini2, rSala2 + ' → ' + await rocas());
  e = await J.estado();
  // el camino del resolvedor sale de la casilla de inicio
  const ini2xy = await T.ev(() => window.__AV.mapas.mapas.talaiot2.inicio);
  if (e.x !== ini2xy[0] || e.y !== ini2xy[1]) await J.anda(ini2xy[0], ini2xy[1]);
  await anda(camino.talaiot2);
  for (let i = 0; i < 20 && (await T.ev(() => window.__game.scene.getScene('AvWorld').busy)); i++) { await p.waitForTimeout(400); await T.k('Enter', 1, 200); }
  ok('sala 2 resuelta', await T.ev(() => !!window.__av.flags.resuelto_talaiot2));
  // el Sargantanot
  const c0 = J.combates;
  await J.habla('sargantanot');
  ok('pelea con el Sargantanot', J.combates > c0);
  ok('el Sargantanot ya no está', !(await J.pos('sargantanot')));
  ok('baja del talaiot', await J.puerta(5, 11, 'down') === true && await J.puerta(5, 11, 'down') === true && (await J.estado()).mapa === 'menorca');
  // 6. Ibiza: la noche entera
  await J.habla('pescadorLlaut', { elige: elige(/Ibiza/) }); await J.resuelve();
  ok('el llaüt lleva a Ibiza', (await J.estado()).mapa === 'ibiza');
  await revisaMapa('ibiza');
  await dosVeces(['socorristaIbiza', 'turistaIbiza']);
  ok("el Pingüino está cerrado por la mañana", await J.puerta(5, 8, 'up') !== true);
  await J.resuelve();
  await J.habla('alexNoche'); await J.resuelve();
  ok('tramo 2: la tarde', (await flags()).nocheTarde === true);
  ok('entra en el Pingüino', await J.puerta(5, 8, 'up') === true);
  await revisaMapa('pinguino');
  ok('si pierdes, vuelves al Pingüino', await T.ev(() => window.__av.centro.mapa === 'pinguino'));
  const c1 = J.combates;
  await J.habla('raPinguino'); await J.resuelve();
  ok('Ra y Cis, sin curar entre medias', J.combates >= c1 + 2, String(J.combates - c1));
  e = await J.estado();
  ok('tramo 3: la noche, de vuelta en la playa', e.mapa === 'ibiza' && (await flags()).nocheNoche === true);
  ok('el centro vuelve a ser el de Palma', await T.ev(() => window.__av.centro.mapa === 'centro_palma'));
  // guardar y recargar entre dos tramos
  const o2 = await objetos(), f2 = await flags(), e2 = await J.estado();
  ok('guardar entre dos tramos', /guardad/i.test(await J.guardaYRecarga() || ''));
  e = await J.estado();
  ok('al recargar sigue en Ibiza, en su sitio', e.mapa === 'ibiza' && e.x === e2.x && e.y === e2.y, JSON.stringify([e2, e]));
  ok('al recargar sigue de noche', (await flags()).nocheNoche === true && /NOCHE/.test(await T.ev(() => window.__game.scene.getScene('AvWorld').reloj?.text || '')));
  ok('al recargar no se pierde nada', JSON.stringify(await objetos()) === JSON.stringify(o2));
  { const f3 = await flags(); const perdidos = Object.keys(f2).filter((k) => f3[k] === undefined); ok('al recargar no se pierde ningún flag', !perdidos.length, perdidos.join(',')); }
  await J.habla('ibicenca'); await J.resuelve();
  ok("entra en L'Oblit", await J.puerta(25, 8, 'up') === true);
  await revisaMapa('oblit');
  await J.habla('alvaritoOblit'); await J.resuelve();
  const c2 = J.combates;
  await J.habla('djOblit'); await J.resuelve();
  ok('pelea con el DJ', J.combates > c2);
  ok('tramo 4: el amanecer', (await flags()).nocheAmanecer === true && (await J.estado()).mapa === 'ibiza');
  await J.habla('alexAmanecer'); await J.resuelve();
  e = await J.estado();
  ok('la pulsera (una vez) y de vuelta en Palma', (await flags()).pulseraOblit === true && e.mapa === 'palma', JSON.stringify(e));
  // la noche ya hecha: en Ibiza no se repite
  await J.habla('pescadorLlaut', { elige: elige(/Ibiza/) }); await J.resuelve();
  ok('Alex ya no está en la playa', !(await J.pos('alexAmanecer')));
  ok('la pulsera no se da dos veces', JSON.stringify((await objetos()).claves) === JSON.stringify(['pulseraOblit', 'cajaEnsaimadas']), JSON.stringify((await objetos()).claves));
  // 7. de vuelta a València
  await J.habla('pescadorLlaut', { elige: elige(/Val/) }); await J.resuelve();
  e = await J.estado();
  ok('vuelve al puerto', e.mapa === 'puerto', JSON.stringify(e));
  ok('vuelve con el centro de Valencia', await T.ev(() => !['centro_palma', 'piso_fran_sara', 'pinguino', 'oblit'].includes(window.__av.centro.mapa)));
  const despues = await objetos();
  ok('no ha perdido objetos de antes', Object.entries(antes.bolsa).every(([k, n]) => (despues.bolsa[k] || 0) >= n) && despues.equipo >= antes.equipo, JSON.stringify([antes, despues]));
  // la madre: las ensaimadas
  await T.ir('casa', 4, 5, 'down');
  await J.habla('mare'); await J.resuelve();
  ok('la madre recibe las ensaimadas', J.lineas.some((l) => /aplastada/.test(l)));
  ok('la caja se entrega (y deja de salir en la mochila)', await T.ev(() => !!window.__av.flags.ensaimadasMadre));
  await fin();
})();
