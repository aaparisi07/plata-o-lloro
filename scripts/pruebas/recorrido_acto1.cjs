// Repaso general, tramo 1: de la partida nueva a la 2ª medalla, jugado de verdad (sin teletransportar ni poner flags):
// la intro, la madre, el casal y el inicial, Fredy 1, Cis, la Ruta 1 (el xiquet y la iaia), el gimnasio a oscuras de
// Marz, Fredy 2, Benicalap, la Ruta 2, Burjassot y el Team Visto, y Fredy 3 a la salida hacia la Ruta 3. Al acabar,
// guarda la partida en partidas/acto1a.json para que el tramo siguiente (recorrido_acto1b.cjs: la cueva, Paterna y
// Félix) empiece desde ahí. Mira en cada mapa lo de recorrido_comun (NPCs que tapan,
// bordes, puertas sin flecha o felpudo), que los diálogos de la historia no se repitan, que los objetos clave se den
// una vez, y guarda y recarga en los mapas importantes y a mitad de cada gimnasio.
// Lo único que no es jugar: para no pasar horas en la hierba, entre gimnasio y gimnasio el equipo sube de nivel
// (subeNivel), como si hubieras entrenado. Ni posición ni flags se tocan a mano.
// Uso: node scripts/pruebas/recorrido_acto1.cjs
const fs = require('fs'), path = require('path');
const { open } = require('./lib.cjs');
const { jugador } = require('./jugar.cjs');
const comun = require('./recorrido_comun.cjs');
(async () => {
  const T = await open();
  const p = T.p, J = jugador(T);
  const { ok, fin, revisaMapa, foto, subeNivel, objetos, vistos, guardaAqui } = comun(T, J, 'ACTO 1');
  // cada mapa se revisa la primera vez que llegas; los que tienen el paso cerrado a propósito hasta que pasa algo (la
  // iaia de la Ruta 1, el guardia sin medalla, los tramos a oscuras de Marz...), cuando ya se ha abierto (revisaLuego)
  const luego = new Set(['ruta1', 'gimnasio']);
  const llega = async (m) => { if (!vistos.has(m) && !luego.has(m)) { vistos.add(m); await revisaMapa(m); } };
  const revisaLuego = async (m) => { luego.delete(m); vistos.add(m); await revisaMapa(m); };
  const viaja = (m, o = {}) => J.viaja(m, { alLlegar: llega, ...o });
  // 1. partida nueva
  let e = await J.nuevaPartida();
  ok('partida nueva: empiezas en casa', e.mapa === 'casa', JSON.stringify(e));
  await llega('casa');
  const lm = await J.habla('mare');
  ok('la madre te habla de la Apuntà', (lm || []).some((l) => /Apuntà/i.test(l)), (lm || []).join(' / '));
  // 2. el casal: Fredy y el inicial
  await viaja('casal');
  const lf = await J.habla('fredyCasal', { overlay: async (s) => { if (s === 'AvInicial') { await foto('a1_inicial'); await T.k('Enter', 1, 600); await T.k('Enter', 1, 600); return; } return 'salir'; } });
  await J.resuelve();
  const eq = await T.ev(() => window.__av.equipo.map((m) => m.id + ' ' + m.nivel));
  ok('Fredy te da un inicial', eq.length === 1, JSON.stringify([eq, (lf || []).slice(0, 3)]));
  ok('Fredy no está ya en el casal (se va a la puerta)', !(await J.pos('fredyCasal')));
  // 3. Fredy 1 en la puerta del casal: un paso y te reta
  await viaja('marxalenes');
  await J.paso('left'); await J.resuelve();
  ok('primer combate contra Fredy, en la puerta del casal', J.combates >= 1, String(J.combates));
  ok('Fredy da Taronjas y el móvil', await T.ev(() => (window.__av.bolsa.taronja || 0) >= 5 && !!window.__av.flags.bitxodex && !!window.__av.flags.fredy1), JSON.stringify(await objetos()));
  ok('Fredy ya no está en la puerta', !(await J.pos('fredyPorta')));
  // 4. Cis cura
  await viaja('centro');
  const lc = await J.habla('cis');
  ok('Cis cura', (lc || []).some((l) => /cur/i.test(l)) && (await T.ev(() => window.__av.equipo.every((m) => m.ps === m.psMax || m.ps > 0))), (lc || []).join(' / '));
  // 5. la Ruta 1: el xiquet y la iaia (te ven y te retan), hasta el guardia del final
  await subeNivel(8);
  await viaja('ruta1');
  const vencidos = () => T.ev(() => [...window.__av.vencidos]);
  // (si pierdes, te despiertas en el centro: vuelta a la ruta, como haría cualquiera)
  for (let i = 0; i < 3 && !(await vencidos()).includes('iaia'); i++) {
    if ((await J.estado()).mapa !== 'ruta1') await viaja('ruta1');
    await J.anda(17, 37); await J.anda(10, 28);
  }
  await J.anda(10, 26);
  const v1 = await vencidos();
  ok('la Ruta 1: el xiquet y la iaia te retan', ['xiquet', 'iaia'].every((k) => v1.includes(k)), JSON.stringify(v1));
  ok('la iaia da el Tupper', await T.ev(() => !!window.__av.flags.tupper));
  const lg = await J.habla('guardia');
  ok('sin medalla, el guardia no deja pasar', (lg || []).length > 0 && (await J.estado()).y > 2, (lg || []).join(' / '));
  // 6. el gimnasio a oscuras de Marz
  await subeNivel(13);
  await viaja('gimnasio');
  await foto('a1_marz_oscuro');
  const marz = async () => {
    for (let n = 0; n < 4; n++) {
      const g = await T.ev(() => window.__av.gimnasio);
      if (g >= 3) return true;
      const m = await T.ev(() => { const w = window.__game.scene.getScene('AvWorld'); return [w.marz.x, w.marz.y]; });
      const [x, y] = m;
      if (!(await J.anda([[x, y + 1], [x, y - 1], [x - 1, y], [x + 1, y]]))) return false;
      await J.mira(x, y);
      // esperar a que se le vea y hablarle
      for (let i = 0; i < 60 && !(await T.ev(() => window.__game.scene.getScene('AvWorld').marzOn)); i++) await p.waitForTimeout(100);
      await T.k('Enter', 1, 400);
      await J.resuelve();
      if (n === 0) {
        // a mitad del puzle: guardar y recargar
        const g1 = await T.ev(() => window.__av.gimnasio);
        const pos = await J.estado();
        await J.guardaYRecarga();
        const pos2 = await J.estado();
        ok('Marz: al recargar a mitad, el tramo sigue abierto y estás en tu sitio', (await T.ev(() => window.__av.gimnasio)) === g1 && pos2.x === pos.x && pos2.y === pos.y && pos2.mapa === 'gimnasio', JSON.stringify([g1, pos, pos2]));
      }
    }
    return T.ev(() => window.__av.gimnasio >= 3);
  };
  ok('Marz: se le pilla 3 veces y se le gana', await marz(), JSON.stringify(await T.ev(() => [window.__av.gimnasio, window.__av.medallas])));
  ok('Medalla Careta', await T.ev(() => window.__av.medallas.includes('careta')));
  await revisaLuego('gimnasio');
  const lm2 = await J.habla('guia');
  ok('el guía del gimnasio habla', (lm2 || []).length > 0);
  // 7. la Ruta 1 otra vez: Fredy 2 al llegar arriba, y el guardia ya deja pasar. Si pierdes contra Fredy, te
  // despiertas en el centro y vuelve a estar ahí.
  await subeNivel(16);
  await viaja('ruta1');
  await revisaLuego('ruta1');
  await viaja('benicalap');
  if (J.derrotas) { console.log(`      (${J.derrotas} derrotas por el camino)`); await viaja('benicalap'); }
  ok('Fredy 2 en la Ruta 1, con la medalla', await T.ev(() => !!window.__av.flags.fredy2 || window.__av.vencidos.includes('fredy2')), JSON.stringify(await vencidos()));
  // 8. Benicalap, la Ruta 2 (5 entrenadores) y Burjassot: el Team Visto, el xiquet sin Petardet y Fredy 3
  await subeNivel(20);
  await J.cura('centro', { alLlegar: llega });
  await viaja('burjassot');
  if ((await J.estado()).mapa !== 'burjassot') await viaja('burjassot');
  // el Team Visto sale al pasar por el campus
  await J.anda(14, 13); await J.anda(14, 11);
  ok('Burjassot: el recluta del Team Visto', await T.ev(() => !!window.__av.flags.visto_burjassot), JSON.stringify(await vencidos()));
  // el chaval, sin salir del mapa, ya no llora (antes seguía diciendo que le habían robado el Petardet)
  const t0 = await objetos();
  const lx1 = await J.habla('xiquetContento'), lx2 = await J.habla('xiquetContento');
  ok('el xiquet ya tiene su Petardet: no llora ni repite premio', !!lx1 && !(lx1 || []).some((l) => /robado/i.test(l)) && JSON.stringify(t0) === JSON.stringify(await objetos()), JSON.stringify([lx1, lx2]));
  const ln = await J.habla('nerea');
  ok('Nerea habla', (ln || []).length > 0);
  // guardar y recargar en Burjassot
  {
    const pos = await J.estado(); await J.guardaYRecarga(); const pos2 = await J.estado();
    ok('guardar y recargar en Burjassot', pos2.mapa === 'burjassot' && pos2.x === pos.x && pos2.y === pos.y, JSON.stringify([pos, pos2]));
  }
  // Fredy 3 a la salida del campus, hacia la Ruta 3
  for (let i = 0; i < 3 && !(await vencidos()).includes('fredy3'); i++) await viaja('ruta3');
  ok('Fredy 3 a la salida del campus', (await vencidos()).includes('fredy3') || await T.ev(() => !!window.__av.flags.fredy3), JSON.stringify([await vencidos(), J.lineas.filter((l) => /FREDY/.test(l)).slice(-3)]));
  await guardaAqui(path.join(__dirname, 'partidas/acto1a.json'));
  await foto('a1_fin');
  if (J.log.length) console.log('      ' + J.log.filter((l) => /derrota/.test(l)).join('\n      '));
  await fin();
})();
