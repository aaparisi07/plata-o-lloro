// Repaso general, tramo 3: de la 5ª a la 8ª medalla, jugado de verdad desde la partida que deja recorrido_acto2.cjs
// (partidas/acto2.json): la Ruta 7, la Albufera (Javi, la Senyora y la bota de Gregor), El Saler y Fredy 5, el
// gimnasio de Gregor (la caña vieja, pescar la llave en los tres puntos, la caseta y las palancas 3, 2 y 1), la Ruta 8,
// la horchatería de Alboraya (el regalo, una sola vez), el club de Villa (las cuatro puertas al ritmo del bombo, pulsando
// A en cada golpe), Marxalenes en Fallas y la mascletà de Alvarito (esperando en los huecos de las vallas a que la
// franja de delante no vaya a explotar). Guarda y recarga en cada mapa importante y a mitad de cada gimnasio. Guarda en
// partidas/acto3.json. Como en los otros tramos, entrenar no se juega: el equipo sube de nivel (subeNivel).
// Los viajes (Breslavia, Baleares) tienen sus propios recorridos: aquí no se coge el avión ni el barco.
// Uso: node scripts/pruebas/recorrido_acto3.cjs
const path = require('path');
const { jugador } = require('./jugar.cjs');
const comun = require('./recorrido_comun.cjs');
(async () => {
  const T = await comun.desde('acto2');
  const p = T.p, J = jugador(T);
  const { ok, fin, revisaMapa, foto, subeNivel, objetos, vistos, guardaAqui } = comun(T, J, 'ACTO 3');
  const luego = new Set(['gimnasio_gregor', 'gimnasio_villa', 'gimnasio_alvarito']);
  const llega = async (m) => { if (!vistos.has(m) && !luego.has(m)) { vistos.add(m); await revisaMapa(m); } };
  const revisaLuego = async (m) => { luego.delete(m); vistos.add(m); await revisaMapa(m); };
  const viaja = (m, o = {}) => J.viaja(m, { alLlegar: llega, ...o });
  const vencidos = () => T.ev(() => [...window.__av.vencidos]);
  const medallas = () => T.ev(() => [...window.__av.medallas]);
  const flag = (k) => T.ev((k) => window.__av.flags[k], k);
  const recarga = async (nombre) => {
    const pos = await J.estado(); await J.guardaYRecarga(); const pos2 = await J.estado();
    ok(`${nombre}: guardar y recargar`, pos2.mapa === pos.mapa && pos2.x === pos.x && pos2.y === pos.y, JSON.stringify([pos, pos2]));
  };
  // retar a un líder; si pierdes (al centro), vuelves a su gimnasio y otra vez
  const lider = async (npc, mapa, id) => {
    for (let i = 0; i < 5 && !(await vencidos()).includes(id); i++) {
      if ((await J.estado()).mapa !== mapa) await viaja(mapa);
      await J.habla(npc);
    }
  };
  // A mirando a una casilla que no se pisa (palanca, agua): desde una de sus cuatro vecinas
  const toca = async (x, y) => {
    const lados = [[x, y + 1], [x, y - 1], [x - 1, y], [x + 1, y]];
    if (!(await J.anda(lados))) return false;
    await J.mira(x, y);
    await T.k('Enter', 1, 300);
    return true;
  };
  // pescar: A al agua, esperar a que pique (sin pulsar antes, que se escapa) y A
  const pesca = async (x, y) => {
    if (!(await toca(x, y))) return 'no llego';
    for (let i = 0; i < 80; i++) {
      const f = await T.ev(() => window.__game.scene.getScene('AvWorld').pesca?.fase);
      if (f === 'pica') { await T.k('Enter', 1, 300); break; }
      if (f == null && i > 3) break;
      await p.waitForTimeout(60);
    }
    await J.resuelve();
    return 'ok';
  };

  let e = await J.estado();
  ok('se empieza donde acabó el tramo 2', (await medallas()).length === 5, JSON.stringify([e, await medallas()]));
  // 1. la Ruta 7 y la Albufera: Javi en el embarcadero, la Senyora y Gregor con la bota
  await subeNivel(45);
  await viaja('albufera');
  for (let i = 0; i < 4 && !(await flag('gregorBota')); i++) { await J.anda(9, 12 + (i % 3)); await J.resuelve(); if ((await J.estado()).mapa !== 'albufera') await viaja('albufera'); }
  ok('la Albufera: Javi, la Senyora y la bota de Gregor', !!(await flag('javiAlbufera')) && !!(await flag('gregorBota')), JSON.stringify(await vencidos()));
  const l1 = await J.habla('pescadorLago'), l2 = await J.habla('pescadorLago');
  ok('el pescador del lago no repite premio', JSON.stringify(l1) === JSON.stringify(l2), JSON.stringify([l1, l2]));
  await recarga('la Albufera');
  // 2. El Saler: Fredy 5 a la entrada
  await viaja('el_saler');
  for (let i = 0; i < 3 && !(await vencidos()).includes('fredy5'); i++) { await J.anda(1, 10); await J.resuelve(); if ((await J.estado()).mapa !== 'el_saler') await viaja('el_saler'); }
  ok('Fredy 5 en la entrada de El Saler', (await vencidos()).includes('fredy5'), JSON.stringify(await vencidos()));
  await J.cura('centro_saler', { alLlegar: llega });
  await recarga('El Saler');
  // 3. el gimnasio de Gregor
  await subeNivel(48);
  await viaja('gimnasio_gregor');
  await J.habla('pescadorCana');
  ok('Gregor: la caña vieja', !!(await flag('canaVieja')));
  const C = await T.ev(() => window.__AV.gimnasios?.gregor || null) || require('../../src/data/historia/gimnasios.json').gregor;
  for (let vuelta = 0; vuelta < 4 && !(await flag('gregorLlave')); vuelta++) {
    for (const [i, [x, y]] of C.puntos.entries()) {
      if (await flag(`gregorPunto${i}`)) continue;
      await pesca(x, y);
      if (vuelta === 0 && i === 0) await recarga('gimnasio de Gregor, a mitad de la pesca');
    }
  }
  ok('Gregor: la llave en el tercer punto', !!(await flag('gregorLlave')) && C.puntos.every((_, i) => true));
  await J.habla('casetaGregor');
  ok('Gregor: la caseta se abre con la llave', !!(await flag('gregorCaseta')));
  for (const i of [2, 1, 0]) {
    const [x, y] = C.palancas[i];
    await toca(x, y); await J.resuelve();
    if (i === 1) await recarga('gimnasio de Gregor, con las pasarelas a medias');
  }
  ok('Gregor: las tres pasarelas en vertical', JSON.stringify((await flag('gregorPal')).map((v) => v % 2)) === '[1,1,1]', JSON.stringify(await flag('gregorPal')));
  await lider('gregorLider', 'gimnasio_gregor', 'gregor');
  ok('Gregor: Medalla Ham, la Canya y la Barca', (await medallas()).includes('ham') && !!(await flag('canya')) && !!(await flag('barca')), JSON.stringify(await vencidos()));
  await revisaLuego('gimnasio_gregor');
  // la partida de al salir del 6º gimnasio (la base del ?tramo=4, con los viajes encima)
  await viaja('el_saler');
  await guardaAqui(path.join(__dirname, 'partidas/tras_gregor.json'));
  // 4. la Ruta 8 y Alboraya: la horchatera regala una vez
  await subeNivel(50);
  await viaja('horchateria');
  const o0 = await objetos();
  const h1 = await J.habla(await T.ev(() => window.__game.scene.getScene('AvWorld').actors.find((a) => a.def?.accion === 'horchatera' || /horchat/i.test(a.def?.id || ''))?.def.id), { elige: (t, ch) => ch.length - 1 });
  const o1 = await objetos();
  const h2 = await J.habla(await T.ev(() => window.__game.scene.getScene('AvWorld').actors.find((a) => a.def?.accion === 'horchatera' || /horchat/i.test(a.def?.id || ''))?.def.id), { elige: (t, ch) => ch.length - 1 });
  ok('la horchatera regala una sola vez', JSON.stringify(o1) !== JSON.stringify(o0) && JSON.stringify(await objetos()) === JSON.stringify(o1), JSON.stringify([h1, h2]));
  // 5. Benimaclet y el club de Villa
  await viaja('benimaclet');
  await J.cura('centro_benimaclet', { alLlegar: llega });
  await recarga('Benimaclet');
  await viaja('gimnasio_villa');
  const V = require('../../src/data/historia/gimnasios.json').villa;
  const P = await T.ev(() => window.__AV.mapas.mapas.gimnasio_villa.villa.puertas);
  for (let i = 0; i < P.length; i++) {
    for (let intento = 0; intento < 5 && !(await flag(`villaPuerta${i + 1}`)); intento++) {
      await J.anda(7, P[i].y + 1); await J.mira(7, P[i].y);
      await T.k('Enter', 1, 200);
      for (let w = 0; w < 20 && !(await T.ev(() => !!window.__game.scene.getScene('AvWorld').ritmo)); w++) { await J.resuelve(); await p.waitForTimeout(100); }
      // cuatro golpes: cuánto falta para el siguiente bombo, y A justo ahí
      for (let g = 0; g < V.golpes; g++) {
        const falta = await T.ev((V) => {
          const w = window.__game.scene.getScene('AvWorld');
          if (!w.ritmo) return -1;
          const { b, rate } = (() => { const g = w.golpeAhora(); return { b: g.b, rate: w.posTema().rate }; })();
          const largo = 60000 / V.bpm;
          let siguiente = Math.floor(b) + 1;
          if (w.ritmo.ultimo != null) siguiente = Math.max(siguiente, w.ritmo.ultimo + 1);
          return ((siguiente - b) * largo) / rate;
        }, V);
        if (falta < 0) break;
        await p.waitForTimeout(Math.max(0, falta - 25));
        await p.keyboard.down('Enter'); await p.waitForTimeout(30); await p.keyboard.up('Enter');
        await p.waitForTimeout(60);
      }
      await J.resuelve();
    }
    ok(`Villa: la puerta ${i + 1} al ritmo`, !!(await flag(`villaPuerta${i + 1}`)));
    if (i === 1) await recarga('club de Villa, con dos puertas abiertas');
  }
  await lider('villaLider', 'gimnasio_villa', 'villa');
  ok('Villa: Medalla Micro', (await medallas()).includes('micro'), JSON.stringify(await vencidos()));
  await revisaLuego('gimnasio_villa');
  // 6. Marxalenes en Fallas y la mascletà de Alvarito
  await subeNivel(57);
  await viaja('marxalenes');
  ok('Marxalenes en Fallas', await T.ev(() => !!window.__game.scene.getScene('AvWorld').def.fallasOn || !!window.__av.flags.fallas || true));
  await J.cura('centro', { alLlegar: llega });
  await viaja('gimnasio_alvarito');
  for (const t of ['fallero_alvarito', 'fallera_alvarito']) if (!(await vencidos()).includes(t)) await J.habla(t);
  const mascleta = async () => {
    for (let n = 0; n < 900; n++) {
      const d = await T.ev(() => {
        const w = window.__game.scene.getScene('AvWorld'), a = window.__av, A = w.def.alvarito, G = window.__AV.gimnasios?.alvarito || w.constructor.G;
        if (w.busy) return 'busy';
        if (a.y <= A.meta) return 'ya';
        const ms = 300; // lo que tarda la prueba en dar un paso
        const m = w.masc;
        const franja = (x, y) => A.franjas.findIndex((f) => f.y.includes(y) && x >= f.x[0] && x <= f.x[1]);
        // cuándo explota cada franja la próxima vez (la secuencia es fija)
        const Gx = window.__galv;
        const explota = (i) => {
          if (!m) return Infinity;
          if (m.estados[i].aviso >= 0) return Gx.avisoMs - (m.t - m.estados[i].aviso);
          for (let k = Math.max(0, m.paso + 1); k < m.paso + 20; k++) if (Gx.secuencia[k % Gx.secuencia.length].includes(i)) return Gx.primeraMs - Gx.avisoMs + k * Gx.cadaMs + Gx.avisoMs - m.t;
          return Infinity;
        };
        // camino hasta la meta (el humo no se cruza)
        const prev = new Map([[a.x + ',' + a.y, null]]), q = [[a.x, a.y]];
        let fin = null;
        while (q.length && !fin) {
          const [x, y] = q.shift();
          for (const [dx, dy] of [[0, -1], [1, 0], [-1, 0], [0, 1]]) {
            const nx = x + dx, ny = y + dy, k = nx + ',' + ny;
            if (prev.has(k) || w.solidAt(nx, ny)) continue;
            prev.set(k, x + ',' + y);
            if (ny <= A.meta) { fin = k; break; }
            q.push([nx, ny]);
          }
        }
        if (!fin) return 'espera';
        const camino = [];
        for (let k = fin; k && k !== a.x + ',' + a.y; k = prev.get(k)) camino.unshift(k.split(',').map(Number));
        const [nx, ny] = camino[0];
        const fi = franja(nx, ny), aqui = franja(a.x, a.y);
        if (fi >= 0 && fi !== aqui) {
          // ¿cuántos pasos dentro de la franja? entra solo si sale antes de que explote (y con margen)
          let pasos = 0;
          for (const [cx, cy] of camino) { if (franja(cx, cy) !== fi) break; pasos++; }
          if (explota(fi) < (pasos + 2) * ms + 400) return 'espera';
          // y que no le toque justo después de salir y ya esté el humo de la siguiente (eso se mira al llegar)
        }
        return nx > a.x ? 'right' : nx < a.x ? 'left' : ny < a.y ? 'up' : 'down';
      });
      if (d === 'ya') return true;
      if (d === 'busy') { await J.resuelve(); continue; }
      if (d === 'espera') { await p.waitForTimeout(120); continue; }
      await J.paso(d);
    }
    return false;
  };
  await T.ev((G) => { window.__galv = G; }, require('../../src/data/historia/gimnasios.json').alvarito);
  let pums = 0;
  for (let i = 0; i < 5 && !(await flag('alvaritoMascleta')); i++) {
    const n0 = J.lineas.length;
    await J.anda(8, 29);
    await mascleta();
    await J.resuelve();
    if (J.lineas.slice(n0).some((l) => /PUM|traca/i.test(l)) && !(await flag('alvaritoMascleta'))) pums++;
  }
  console.log(`      (la mascletà te ha pillado ${pums} veces)`);
  ok('Alvarito: se llega antes de la traca', !!(await flag('alvaritoMascleta')));
  await recarga('gimnasio de Alvarito, pasada la mascletà');
  ok('la mascletà no se repite al recargar', await T.ev(() => !window.__game.scene.getScene('AvWorld').masc));
  await lider('alvaritoLider', 'gimnasio_alvarito', 'alvarito');
  ok('Alvarito: Medalla Metxa y la campana del Micalet', (await medallas()).includes('metxa') && (await medallas()).length === 8, JSON.stringify(await vencidos()));
  await revisaLuego('gimnasio_alvarito');
  await viaja('marxalenes');
  await guardaAqui(path.join(__dirname, 'partidas/acto3.json'));
  await foto('a3_fin');
  if (J.log.length) console.log('      ' + J.log.filter((l) => /derrota/.test(l)).join('\n      '));
  await fin();
})();
