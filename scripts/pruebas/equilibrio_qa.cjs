// QA final, bloque 2 (docs/aventura-qa-final.md): equilibrio con el motor del juego, sin navegador.
// Uso: node scripts/pruebas/equilibrio_qa.cjs
const { readFileSync } = require('node:fs');
const path = require('node:path');
const RAIZ = path.join(__dirname, '../../');
const load = (f) => JSON.parse(readFileSync(path.join(RAIZ, `src/data/historia/${f}.json`)));
let fallos = 0;
const ok = (c, txt, extra = '') => { console.log(`${c ? 'OK   ' : 'FALLA'} ${txt} ${extra}`); if (!c) fallos++; };

(async () => {
  const B = await import(path.join(RAIZ, 'src/systems/bichos.js'));
  const D = { bichos: load('bichos'), ataques: load('ataques_bichos'), tipos: load('tipos_bichos'), reglas: load('reglas_aventura'), habilidades: load('habilidades') };
  B.initBichos(D);
  const ENT = load('entrenadores_aventura'), E = ENT.entrenadores, R = D.reglas;
  const rivalDe = (id, inicial) => {
    const e = E[id];
    let eq = e.equipo.slice();
    if (e.segun_inicial) { const S = e.segun_inicial, suyo = ENT.ventaja[inicial]; const v = typeof S === 'object' ? S[suyo] ?? S.otro : S; eq = [Array.isArray(v) ? [suyo, ...v] : [suyo, v], ...eq]; }
    return eq;
  };
  const mejor = (b) => { const f = b.f.yo, o = b.f.el; let best = 0, bv = -1; f.m.ataques.forEach((a, i) => { if (a.pp <= 0) return; const at = B.ataque(a.id); const v = at.potencia > 0 ? B.calcDano(f, o, a.id, null).dano * at.precision / 100 : 0; if (v > bv) { bv = v; best = i; } }); return best; };
  const duelo = (id, inicial, nivel, n = 3000) => {
    let gana = 0;
    for (let k = 0; k < n; k++) {
      const equipo = [B.crearBicho(inicial, nivel)];
      const b = B.crearCombate({ equipo, rival: rivalDe(id, inicial).map((x) => B.bichoDeEntrenador(x, 0)), tipo: 'entrenador', ia: E[id].ia, expMult: 0 });
      B.inicio(b);
      let t = 0;
      while (!b.fin && t++ < 200) B.turno(b, { tipo: 'ataque', i: mejor(b) });
      if (b.fin === 'victoria') gana++;
    }
    return gana / n;
  };

  // 8. Hacer pesas: como mucho +2 y lo dice
  {
    const yo = B.crearBicho('pilotari', 27); yo.ataques = [{ id: 'corpulencia', pp: 20 }];
    const el = B.crearBicho('ninotet', 27); el.ataques = [{ id: 'mueca', pp: 40 }].filter((a) => D.ataques.ataques[a.id]).concat([{ id: 'placaje', pp: 40 }]);
    const b = B.crearCombate({ equipo: [yo], rival: [el], tipo: 'entrenador', ia: 0, expMult: 0 });
    const msgs = [];
    for (let i = 0; i < 5 && !b.fin; i++) B.turno(b, { tipo: 'ataque', i: 0 }).forEach((e) => e.k && msgs.push(e.k));
    ok(b.f.yo.etapas.ataque === 2, 'Hacer pesas sube el ataque como mucho +2', `(etapa ${b.f.yo.etapas.ataque})`);
    ok(msgs.includes('noSubeMas'), 'al tope dice «¡Ya no puede subir más!»');
    ok(/ya no puede subir más/i.test(load('ui_aventura').combate.noSubeMas), 'el texto está en ui_aventura.json');
  }
  // 9. Fredy 1 con cada inicial a nivel 5, sin objetos (objetivo ~70 %)
  for (const ini of ['brasilla', 'anguileta', 'xufeta']) {
    const p = duelo('fredy1', ini, R.inicio.nivelInicial);
    ok(p >= 0.65, `Fredy 1 contra ${ini} Nv5 sin objetos: gana el jugador ≥65 %`, `(${Math.round(p * 100)} %)`);
  }
  {
    const lvl = (id) => Math.max(...E[id].equipo.map((x) => x[1]));
    const f4 = Object.values(E.fredy4.segun_inicial).map((v) => (Array.isArray(v) ? v[0] : v));
    ok(Math.max(...f4) <= lvl('ra') + 2, 'Fredy tras Ra: como mucho el nivel de Ra +2', `(${Math.max(...f4)} vs Ra ${lvl('ra')})`);
    const f5 = Object.values(E.fredy5.segun_inicial).map((v) => (Array.isArray(v) ? v[0] : v));
    ok(Math.max(...f5) <= lvl('gregor') + 2, 'Fredy en la playa: como mucho el nivel de Gregor +2', `(${Math.max(...f5)} vs Gregor ${lvl('gregor')})`);
    ok(D.ataques.ataques.tijera_x.potencia <= 65, 'Mordisco con potencia ≤65', `(${D.ataques.ataques.tijera_x.potencia})`);
    ok(E.musico_r8b.equipo[0][1] <= 32 && !(E.musico_r8b.equipo[0][2] || []).includes('estruendo'), 'el Dolçainot de la Ruta 8: Nv32 y sin Dulzainazo');
    ok(E.javi_albufera.equipo[0][1] <= 32, 'Tirantàs de Javi en la Albufera: Nv32', `(${E.javi_albufera.equipo[0][1]})`);
    ok(load('ui_aventura').albufera.curaGregor?.length > 0, 'Gregor te cura antes de Javi (texto en ui_aventura.json)');
  }
  // 12. respiro: tras despertarse no le vuelven a dormir en 2 turnos
  {
    const yo = B.crearBicho('brasilla', 20), el = B.crearBicho('garrofo', 20);
    el.ataques = [{ id: 'somnifero', pp: 40 }];
    yo.ataques = [{ id: 'placaje', pp: 40 }];
    const b = B.crearCombate({ equipo: [yo], rival: [el], tipo: 'entrenador', ia: 0, expMult: 0 });
    let despierta = -1, reDuerme = -1, t = 0, siempre = () => 0; // rng = 0: todo acierta y el sueño dura lo mínimo
    while (!b.fin && t < 30) {
      t++;
      const ev = B.turno(b, { tipo: 'ataque', i: 0 }, siempre);
      if (ev.some((e) => e.k === 'despierta')) despierta = t;
      if (despierta > 0 && t > despierta && ev.some((e) => e.t === 'estado' && e.k === 'dormido') && reDuerme < 0) reDuerme = t;
      if (reDuerme > 0) break;
    }
    ok(despierta > 0 && (reDuerme < 0 || reDuerme - despierta > 2), 'tras despertarse, 2 turnos sin poder volver a dormirle', `(despierta ${despierta}, vuelve a dormir ${reDuerme})`);
  }
  // 13. legendario en rojo con Llimona ≈ 30 %
  {
    const m = B.crearBicho('micalet', 50); m.ps = Math.ceil(B.maxPs(m) * 0.15);
    const b = B.crearCombate({ equipo: [B.crearBicho('orxatot', 50)], rival: [m], tipo: 'salvaje' });
    const p = B.probCaptura(b, 'llimona');
    ok(p >= 0.25 && p <= 0.36, 'legendario en rojo con Llimona: ~30 %', `(${Math.round(p * 100)} %)`);
  }
  // revanchas: la primera, al nivel de la Liga repetida (≤47)
  {
    const menos = R.revancha.menosPorVez[0];
    const max = Math.max(...Object.keys(E).filter((k) => k.startsWith('rev_')).flatMap((k) => E[k].equipo.map((x) => x[1] - menos)));
    ok(max <= 47, 'primera revancha de los líderes: nivel ≤ 47', `(${max})`);
    ok(R.revancha.menosPorVez[1] < menos, 'la segunda revancha sube');
    ok(/mitad/.test(JSON.stringify(load('ui_aventura').revancha.aviso)), 'la oferta avisa de que pierdes la mitad de la plata');
  }
  // mochilas de tramo: Agua de Valencia y Llimonas en el 5
  for (let t = 2; t <= 5; t++) {
    const s = JSON.parse(readFileSync(path.join(RAIZ, `public/aventura/tramos/tramo${t}.json`)));
    ok((s.bolsa.agua_valencia || 0) >= 4, `tramo ${t}: lleva Agua de Valencia`, `(${s.bolsa.agua_valencia || 0})`);
    if (t === 5) ok((s.bolsa.llimona || 0) >= 10, 'tramo 5: Llimonas de sobra', `(${s.bolsa.llimona})`);
  }
  console.log(fallos ? `EQUILIBRIO QA: ${fallos} FALLOS` : 'EQUILIBRIO QA OK');
  process.exit(fallos ? 1 : 0);
})();
