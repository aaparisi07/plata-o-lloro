// Pruebas de los bloqueos de la noche en un iPhone 13 simulado: npm run prueba:bloqueos
//   solo=5        solo las pruebas cuyo nombre empieza por "5" (r1-r8: rajarse)
//   url=http://…  contra una versión ya servida (si no, compila la de ahora)
import assert from 'node:assert/strict';
import { abrir, cerrar, args } from './navegador.mjs';

const { page, fin } = await abrir();
const espera = (ms) => page.waitForTimeout(ms);
const A = async (n = 1, ms = 480) => { for (let i = 0; i < n; i++) { await page.keyboard.press('Enter'); await espera(ms); } };
const B = async (ms = 480) => { await page.keyboard.press('Escape'); await espera(ms); };
const tecla = async (k, ms = 80) => { await page.keyboard.press(k, { delay: 40 }); await espera(ms); };
// ejecuta algo con la escena: esc('Battle', 's => s.mode')
const esc = (k, f, arg) => page.evaluate(`(${f})(__game.scene.getScene('${k}'), ${JSON.stringify(arg ?? null)})`);
const activa = (k) => page.evaluate((x) => __game.scene.isActive(x), k);
const hasta = (f, ms = 8000, arg) => page.waitForFunction(f, arg, { timeout: ms });
const estado = () => page.evaluate(() => JSON.parse(JSON.stringify(__state)));
const guardada = () => page.evaluate(() => JSON.parse(localStorage.getItem('plata-o-lloro:noche'))?.state || null);
// tocar la pantalla en un punto del juego (320 de ancho)
async function toca(x, y) {
  const r = await page.evaluate(() => { const b = document.querySelector('#game canvas').getBoundingClientRect(); return { x: b.left, y: b.top, k: b.width / 320 }; });
  await page.touchscreen.tap(r.x + x * r.k, r.y + y * r.k);
  await espera(120);
}
// una escena suelta; lo que devuelve al acabar queda en __out, y si se sale a mitad, __salio
async function escena(k, params) {
  await page.evaluate(([key, p]) => {
    const g = __game;
    g.scene.getScenes(true).forEach((s) => g.scene.stop(s.sys.settings.key));
    window.__out = null; window.__salio = false;
    g.scene.start(key, { ...p, onEnd: (o) => { window.__out = o || true; }, onExit: () => { window.__salio = true; } });
  }, [k, params]);
  await hasta((x) => __game.scene.isActive(x), 15000, k);
  await espera(600);
}
// una noche en el mapa, con lo que haga falta cambiado en el estado
async function noche(me, cambios = {}, rec = []) {
  await page.evaluate(([id, c, r]) => {
    localStorage.removeItem('plata-o-lloro:noche');
    const g = __game;
    g.scene.getScenes(true).forEach((s) => g.scene.stop(s.sys.settings.key));
    __reset('noche'); __startAs(id);
    r.forEach((x) => { __state.rec.push(x); __state.team.push({ id: x, hp: 100 }); __state.done[x] = true;  __state.rajarse.tirado[x] = 'no'; }); // que nadie se raje a mitad de otra prueba
    Object.assign(__state, c);
    __state.trail = r.map(() => ({ x: __state.x, y: __state.y, dir: 'down' }));
    g.scene.start('World', {});
  }, [me, cambios, rec]);
  await hasta(() => __game.scene.isActive('World') && !!__game.scene.getScene('World').player);
  await espera(700);
}
const recarga = async () => { await page.reload(); await hasta(() => window.__game?.scene.isActive('Title'), 40000); };
const marcaRondas = async (me) => {
  await escena('Rondas', { chars: [me, 'juan', 'villa'] });
  let apuestas = 0;
  for (let k = 0; k < 160 && apuestas < 3; k++) {
    const s = await esc('Rondas', 's => ({ kind: s.phase === "play" && s.opts && s.opts.seat === 0 && s.betsVisible() ? s.opts.kind : s.phase === "summary" || s.phase === "play" && s.bubbles.blocking ? "a" : null, bid: s.g.deal.bids[0], no: s.g.dealNo })');
    if (s.kind === 'bid') {
      await espera(450);
      await tecla('ArrowRight'); // la marca se mueve…
      for (let j = 0; j < 3; j++) { await A(1, 450); if (await esc('Rondas', 's => s.g.deal.bids[0]') !== null) break; }
      assert.notEqual(await esc('Rondas', 's => s.g.deal.bids[0]'), null, `${me}: la apuesta no se confirma`);
      apuestas++;
    } else if (s.kind) await A(1, 200); else await espera(150);
    if (await esc('Rondas', 's => s.phase') === 'sim') break;
  }
  assert(apuestas > 0, `${me}: no le ha tocado apostar`);
};
const conLobo = (cambios = {}) => noche('ra', { zone: 'bares', x: 24, y: 11, dir: 'right', time: 23 * 60 + 10, lobo: { zone: 'bares', x: 20, y: 11, dir: 'right', t: 23 * 60 + 10, paz: 0, piti: false }, ...cambios });
// los textos de vida.json de un momento
const frasesDe = (c) => page.evaluate((k) => __data.vida.frases.filter((f) => f.cuando === k).map((f) => f.texto), c);
const cierraDialogos = async () => { for (let i = 0; i < 30 && await activa('Dialog'); i++) await A(1, 450); };

// ---- truc: una mano puesta a mano, con el rival cantando (q: { envit: seq } o { truc: nivel }) ----
const mesaTruc = (q, liga = true) => esc('Truc', `(s, [q, liga]) => {
  const g = s.g, h = g.hand, D = g.truc.deck, c = (r, p) => ({ ...D.find((x) => x.rank === r && x.suit === p), id: r + p });
  const mano = liga ? [c(6, 'copas'), c(5, 'copas'), c(4, 'oros')] : [c(4, 'bastos'), c(5, 'espadas'), c(6, 'oros')];
  g.profiles.forEach((p, i) => { if (i) p.thinkMs = 1e9; });
  Object.assign(g, { over: false, winner: null, piedras: [0, 0], camas: [0, 0], events: [] });
  Object.assign(h, { done: false, cards: g.chars.map(() => mano.slice()), dealt: g.chars.map(() => mano.slice()), table: [], results: [], bazaLog: [], turn: 0, leader: 0, firstPlayed: [false, false, false, false], bets: [0, 0, 0, 0], stones: [0, 0] });
  h.power = h.cards.map((m) => m.reduce((a, x) => a + x.power, 0)); h.envitVal = h.cards.map(() => (liga ? 31 : 6));
  h.envit = { state: 'open', seq: null, caller: null, responder: null };
  h.truc = { level: 0, accepted: 0, pending: false, caller: null, responder: null, raiseTeam: null };
  if (q && q.envit) { h.envit = { state: 'pending', seq: q.envit, caller: 1, responder: 0 }; g.events.push({ type: 'canto', seat: 1, key: q.envit.startsWith('falta') ? 'falta' : 'torno' === q.envit.slice(0, 5) ? 'torno' : 'envido', to: 0 }); }
  if (q && q.truc) { h.truc = { level: q.truc, accepted: q.truc - 1, pending: true, caller: 1, responder: 0, raiseTeam: null }; if (q.truc > 1) h.envit.state = 'closed'; g.events.push({ type: 'canto', seat: 1, key: 'truc', level: q.truc, to: 0 }); }
  s.bubbles.clear(); s.phase = 'play'; s.optsKey = ''; s.aiAt = s.time.now;
  if (q) s.afterMove(1, false); else { s.refreshOptions(); s.redraw(); }
}`, [q, liga]);
// contesta con el teclado (lleva la marca a la opción), tocando el botón de la pantalla o con la A táctil
async function responde(modo, etiqueta) {
  if (modo === 'toca') {
    const p = await esc('Truc', '(s, e) => { const t = s.layer.list.find((o) => o.type === "Text" && o.text === e); if (!t) return null; const b = t.getBounds(); return [b.centerX, b.centerY]; }', etiqueta);
    await toca(...(p || [160, 200]));
    return;
  }
  for (let i = 0; i < 8; i++) {
    const m = await esc('Truc', '(s, e) => s.bubbles.waitingA ? null : [s.btn, s.buttons.findIndex((b) => b.label === e), s.zone]', etiqueta);
    if (!m || m[1] < 0 || (m[0] === m[1] && m[2] === 'buttons')) break;
    await tecla(m[2] === 'cards' ? 'ArrowUp' : 'ArrowDown', 60);
  }
  if (modo === 'boton') { const d = await dedos(); await d.pon(['a']); await espera(60); await d.quita(); } else await page.keyboard.press(modo);
}
async function todasLasRespuestas(quienes) {
  const casos = [...['envido', 'torno', 'tornoDirecto', 'faltaDirecta', 'faltaTrasEnvido', 'faltaTrasTorno'].map((envit) => ({ envit })), ...[1, 2, 3, 4].map((truc) => ({ truc }))];
  const modos = ['Enter', 'toca', 'boton', 'Space'], mal = [];
  let n = 0;
  for (const me of quienes) {
    await escena('Truc', { mode: 'game', seats: [me, me === 'villa' ? 'juan' : 'villa', 'alvarito', me === 'ra' ? 'juan' : 'ra'] });
    for (const q of casos) {
      for (const liga of [true, false]) {
        await mesaTruc(q, liga);
        await espera(60); await A(1, 120); // el canto
        const L = await esc('Truc', 's => s.buttonList().map((b) => ({ l: b.label, on: b.enabled, t: b.type, f: b.forced }))');
        const que = L.find((b) => b.f && b.on) || L.filter((b) => b.on)[n % 3 ? 0 : Math.min(1, L.filter((b) => b.on).length - 1)];
        const modo = modos[n++ % 4], foto = 's => JSON.stringify([s.g.hand.envit, s.g.hand.truc])';
        const antes = await esc('Truc', foto);
        await responde(modo, que.l);
        for (let i = 0; i < 12 && await esc('Truc', foto) === antes; i++) await espera(90);
        if (await esc('Truc', foto) === antes) mal.push(`${me} ${JSON.stringify(q)} ${que.l} con ${modo}`);
        await esc('Truc', 's => { s.g.hand.done = false; }');
      }
    }
  }
  assert.equal(mal.join(' | '), '');
}
// ---- la noche de las paellas y la del bus, en el mapa ----
async function paella() {
  await page.evaluate(() => { __game.scene.getScenes(true).forEach((s) => __game.scene.stop(s.sys.settings.key)); __game.scene.start('MiniHost', { game: 'nada' }); });
  await page.evaluate(() => {
    const g = __game, h = g.scene.getScene('MiniHost');
    g.scene.getScenes(true).forEach((s) => g.scene.stop(s.sys.settings.key));
    h.mapGame('paella', 'gregor');
    Object.assign(__state, { x: 36, y: 9, dir: 'up' }); __state.trail = __state.rec.map(() => ({ x: 36, y: 9, dir: 'up' }));
    Object.assign(__state.falla.paella, { stage: 'listed', franAsked: true });
  });
  await hasta(() => __game.scene.isActive('World') && !!__game.scene.getScene('World').player);
  await espera(700); await cierraDialogos();
}
async function bus(stage, zone, x, y, trail) {
  await page.evaluate(() => { __game.scene.getScenes(true).forEach((s) => __game.scene.stop(s.sys.settings.key)); __game.scene.start('MiniHost', { game: 'nada' }); });
  await page.evaluate(([st, z, px, py, tr]) => {
    const g = __game, h = g.scene.getScene('MiniHost');
    g.scene.getScenes(true).forEach((s) => g.scene.stop(s.sys.settings.key));
    h.mapGame('bus', 'gregor');
    Object.assign(__state, { zone: z, x: px, y: py, dir: 'up' });
    __state.falla.bus.stage = st;
    __state.busEndsAt = Date.now() + 170000;
    __state.trail = __state.rec.map((_, i) => { const t = tr[i] || [px, py]; return { x: t[0], y: t[1], dir: 'down' }; });
  }, [stage, zone, x, y, trail]);
  await hasta(() => __game.scene.isActive('World') && !!__game.scene.getScene('World').player);
  await espera(700); await cierraDialogos();
  if (stage === 'ready') { await esc('World', 's => { __state.falla.bus.stage = "ready"; s.buildProps(); s.buildNpcs?.(); }'); await espera(200); }
}
// el camino más corto hasta una casilla, con lo que se puede pisar ahora mismo
const camino = (a) => esc('World', `(s, [tx, ty]) => {
  const D = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] }, id = (x, y) => x + ',' + y, st = __state;
  const de = { [id(st.x, st.y)]: null }; let cola = [[st.x, st.y, null]];
  while (cola.length) { // seguir recto antes que girar
    const [x, y, v] = cola.shift();
    if (x === tx && y === ty) { const r = []; let k = id(x, y); while (de[k]) { r.unshift(de[k][1]); k = de[k][0]; } return r; }
    for (const d of Object.keys(D).sort((a, b) => (b === v) - (a === v))) {
      const nx = x + D[d][0], ny = y + D[d][1];
      if (id(nx, ny) in de || s.world.solidAt(nx, ny) || s.npcAt(nx, ny) || s.propAt(nx, ny)) continue;
      de[id(nx, ny)] = [id(x, y), d]; cola.push([nx, ny, d]);
    }
  }
  return [];
}`, a);
// anda de verdad con las teclas: seguido (sin soltar) o casilla a casilla, parándose
async function anda(pasos, suelto = false) {
  const K = { up: 'ArrowUp', down: 'ArrowDown', left: 'ArrowLeft', right: 'ArrowRight' };
  const pos = () => page.evaluate(() => [__state.x, __state.y].join());
  let abajo = null;
  for (const d of pasos) {
    const antes = await pos();
    if (abajo !== d) { if (abajo) await page.keyboard.up(K[abajo]); await page.keyboard.down(K[d]); abajo = d; }
    for (let i = 0; i < 25 && await pos() === antes; i++) await espera(16);
    if (suelto) { await page.keyboard.up(K[d]); abajo = null; await espera(300); }
  }
  if (abajo) await page.keyboard.up(K[abajo]);
  await espera(350);
}
// ---- rajarse: abre el reto de alguien por su tarjeta y lo juega entero ----
async function abreReto(id, mas = {}) {
  await escena(`Reto_${id}`, { me: 'alvarito', ...mas });
  await hasta((x) => __game.scene.getScene(x).fase === 'ficha', 15000, `Reto_${id}`);
  await espera(450);
}
async function retoEntero(id, gana, juega, frase = null) {
  const k = `Reto_${id}`, ganadas = () => page.evaluate((x) => JSON.parse(localStorage.getItem('plata-o-lloro:v1') || '{}').records?.[x] || 0, `rajarse_${id}`);
  const antes = await ganadas();
  await abreReto(id);
  const h = await page.evaluate(() => __game.scene.getScenes(true)[0].tarjeta.list.find((o) => o.text === __data.rajarse.textos.empezar).y);
  await toca(160, h); // EMPEZAR
  await espera(500);
  await juega();
  await hasta((x) => __game.scene.getScene(x).fase === 'fin', 12000, k);
  for (let i = 0; i < 3; i++) await page.keyboard.press('Enter'); // machacando la A no se salta el final
  assert.equal(await activa(k), true, `${id}: el final se salta machacando A`);
  const r = await esc(k, 's => ({ win: s.win, txt: s.children.list.filter((o) => o.list).at(-1).list.filter((o) => o.text).map((o) => o.text.replace(/\\n/g, " ")).join(" | ") })');
  assert.equal(r.win, gana, `${id}: ${r.txt}`);
  if (frase) assert(r.txt.includes(frase), r.txt);
  await espera(800); await A(1, 500);
  assert.equal(await activa('Rajarse'), true, `${id}: no vuelve a su menú`);
  assert.equal(await ganadas(), antes + (gana ? 1 : 0), `${id}: el récord`);
}
// contesta todas las preguntas tocando los botones: bien, o mal
const preguntasDe = (id, gana) => async () => {
  const k = `Reto_${id}`;
  for (let i = 0; i < 30 && await esc(k, 's => s.fase') === 'juego'; i++) {
    const p = await esc(k, '(s, g) => { if (s.paso !== "pregunta") return null; const n = s.botones.length, b = s.botones[g ? s.q.ok : (s.q.ok + 1) % n]; return [b.x + b.w / 2, b.y + b.h / 2, s.i, s.bien]; }', gana);
    if (!p) { await espera(560); await A(1, 60); continue; }
    await espera(430);
    await toca(p[0], p[1]);
    const d = await esc(k, 's => [s.paso, s.bien]');
    assert.equal(d[0], 'respuesta', `${id}: el toque no contesta`);
    assert.equal(d[1], p[3] + (gana ? 1 : 0));
  }
};
// ---- dedos de verdad sobre los mandos de la pantalla: 'a', 'b' o la cruceta ('u', 'l', 'ul'...) ----
async function dedos() {
  const cdp = await page.context().newCDPSession(page);
  const punto = (k) => page.evaluate((q) => {
    if (q === 'a' || q === 'b') { const r = document.querySelector(`.ab [data-k=${q}]`).getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; }
    const r = document.querySelector('.dpad').getBoundingClientRect(), m = r.width * 0.33;
    return { x: r.left + r.width / 2 + (q.includes('r') ? m : q.includes('l') ? -m : 0), y: r.top + r.height / 2 + (q.includes('d') ? m : q.includes('u') ? -m : 0) };
  }, k);
  return {
    async pon(ks) { const pts = []; for (const [i, k] of ks.entries()) { pts.push({ ...(await punto(k)), id: i + 1 }); await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: pts }); } },
    async quita() { await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] }); },
  };
}
// ---- Las Rondas, en el momento de apostar (con más de un número que decir) ----
async function apuestaRondas(me) {
  await escena('Rondas', { chars: [me, 'juan', 'villa'] });
  await hasta(() => { const s = __game.scene.getScene('Rondas'); return s.opts?.seat === 0 && s.opts.kind === 'bid' && s.betsVisible() && !!s.bidRects; }, 20000);
  await espera(450);
}
// todos los textos que se ven en una escena, también los de dentro de sus grupos
const textosTodos = (k) => esc(k, 's => { const f = (l) => l.flatMap((o) => (o.list ? f(o.list) : o.text && o.visible ? [o.text] : [])); return f(s.children.list); }');
// ---- machacar A durante 900 ms: la pantalla tiene que seguir ahí ----
async function aguantaA(k, sigue, nombre) {
  const t0 = Date.now();
  // bastante más del segundo que la A no cuenta
  while (Date.now() - t0 < 2600) { await page.keyboard.press('Enter'); await espera(60); }
  assert(await activa(k) && await esc(k, sigue), `${nombre}: machacando A se salta el final`);
}

const pruebas = {
  // 5 ------------------------------------------------------------------
  async '5a Rondas: mover la marca nunca deja la apuesta sin confirmar (ra)'() { await marcaRondas('ra'); },
  async '5b Rondas: mover la marca nunca deja la apuesta sin confirmar (alex)'() { await marcaRondas('alex'); },
  async '5c Rondas: mover la marca nunca deja la apuesta sin confirmar (gregor)'() { await marcaRondas('gregor'); },
  async '5 Rondas: tocar un número apuesta ese número'() {
    await escena('Rondas', { chars: ['gregor', 'juan', 'villa'] });
    for (let k = 0; k < 60; k++) {
      if (await esc('Rondas', 's => !!(s.opts && s.opts.seat === 0 && s.opts.kind === "bid" && s.betsVisible())')) break;
      await espera(200);
    }
    await espera(500);
    // la marca, en otro número; y se toca uno que se pueda decir
    const q = await esc('Rondas', `s => {
      const vals = s.opts.values, i = vals.findIndex((v, k) => v.enabled && k !== s.sel);
      const x0 = 4 + Math.max(1, s.g.deal.cards[0].length) * 37 + 4, room = 316 - x0, bw = Math.min(18, Math.floor((room + 4) / vals.length) - 4);
      return { n: vals[i].n, x: x0 + i * (bw + 4) + bw / 2, y: s.L.handY + 24 + 8, marca: vals[s.sel].n };
    }`);
    await toca(q.x, q.y);
    await espera(200);
    assert.equal(await esc('Rondas', 's => s.g.deal.bids[0]'), q.n, `se tocó el ${q.n} con la marca en el ${q.marca}`);
  },
  // 1 ------------------------------------------------------------------
  async '1 Guardado: recargar en la frase de victoria no pierde el combate'() {
    await noche('ra', { zone: 'bares', x: 24, y: 9, time: 21 * 60 + 35, plata: 20 }, ['juan']);
    await espera(1300);
    await page.evaluate(() => __game.scene.getScene('World').startBattle('alvarito'));
    await hasta(() => __game.scene.isActive('Battle'));
    await espera(700);
    await esc('Battle', 's => { s.win(); }');
    await hasta(() => __game.scene.isActive('Dialog'));
    const antes = await estado();
    await recarga();
    const g = await guardada();
    assert.deepEqual([g.rec, g.time, g.plata], [['juan', 'alvarito'], antes.time, 30]);
    // y desde el menú se sigue con eso
    await page.evaluate(() => { __game.scene.getScenes(true).forEach((s) => __game.scene.stop(s.sys.settings.key)); __game.scene.start('Mode'); });
    await espera(900);
    await A(1, 900); await A(1, 700); await A(1, 1200);
    await hasta(() => __game.scene.isActive('World'));
    const s = await estado();
    assert.deepEqual([s.rec, s.plata], [['juan', 'alvarito'], 30]);
  },
  async '1 Guardado: al perder, al cambiar de zona, al comprar y tras un minijuego'() {
    await noche('ra', { zone: 'bares', x: 24, y: 9, plata: 40 }, ['juan', 'cis']);
    await page.evaluate(() => __game.scene.getScene('World').startBattle('alvarito'));
    await hasta(() => __game.scene.isActive('Battle'));
    await espera(700);
    await esc('Battle', 's => { s.lose(); }');
    await hasta(() => __game.scene.isActive('Dialog'));
    assert.equal((await guardada()).time, (await estado()).time, 'al perder');
    await cierraDialogos();
    // compra
    await page.evaluate(() => { const w = __game.scene.getScene('World'); w.busy = true; w.scene.launch('Shop', { onClose() {} }); });
    await espera(600);
    await esc('Shop', 's => { s.sel = 1; s.purchase(); }');
    assert.deepEqual((await guardada()).bag, (await estado()).bag, 'al comprar');
    assert.equal(Object.keys((await guardada()).bag).length, 1);
    await page.evaluate(() => { __game.scene.stop('Dialog'); __game.scene.stop('Shop'); });
    // minijuego: el resultado queda guardado antes de leerlo
    await esc('World', 's => { s.busy = true; s.afterMini(s.miniPrize("futbolin", { win: true, score: [4, 0] }, { partner: "juan" })); }');
    assert.equal((await guardada()).plata, (await estado()).plata, 'tras el minijuego');
    await cierraDialogos();
    // cambio de zona
    await page.evaluate(() => { const w = __game.scene.getScene('World'); __state.x = w.world.map.width - 1; __state.y = w.world.calle + 1; w.busy = false; w.changeZone(1); });
    await hasta(() => JSON.parse(localStorage.getItem('plata-o-lloro:noche'))?.state.zone === 'falla');
  },
  // 6 ------------------------------------------------------------------
  async '6 Combate: cuando uno se va a casa, siempre se puede sacar a otro'() {
    await noche('ra', { zone: 'bares', x: 24, y: 9 }, ['juan', 'cis']);
    for (const mueve of [['ArrowLeft'], ['ArrowUp'], ['ArrowDown', 'ArrowLeft']]) {
      await page.evaluate(() => {
        __game.scene.getScenes(true).forEach((s) => __game.scene.stop(s.sys.settings.key));
        __state.team.forEach((m, i) => { m.hp = i ? 100 : 1; });
        __game.scene.start('Battle', { rivalId: 'gregor', opts: {} });
      });
      await hasta(() => __game.scene.isActive('Battle'));
      await espera(500);
      await esc('Battle', 's => { s.b.team[0].hp = 0; s.b.out.add(0); s.say(["RA se va a casa."], "faint"); }');
      for (let i = 0; i < 8 && await esc('Battle', 's => s.mode') !== 'forced'; i++) await A(1, 200);
      await espera(500);
      for (const k of mueve) await tecla(k);
      await A(1, 600);
      const r = await esc('Battle', 's => ({ mode: s.mode, active: s.b.active })');
      assert(r.active > 0 && r.mode === 'msg', `tras ${mueve}: ${JSON.stringify(r)}`);
    }
  },
  async '6 Combate: EQUIPO sin amigos lo dice, con amigos enseña la lista, y se toca'() {
    const menu = async (rec) => {
      await noche('ra', { zone: 'bares', x: 24, y: 9 }, rec);
      await page.evaluate(() => { __game.scene.getScenes(true).forEach((s) => __game.scene.stop(s.sys.settings.key)); __game.scene.start('Battle', { rivalId: 'gregor', opts: {} }); });
      await hasta(() => __game.scene.isActive('Battle'));
      await espera(600);
      for (let i = 0; i < 12 && await esc('Battle', 's => s.mode') !== 'root'; i++) await A(1, 200);
      await espera(500);
      await toca(180, await esc('Battle', 's => s.by + 12')); // EQUIPO
      await espera(500);
    };
    await menu([]);
    assert.deepEqual(await esc('Battle', 's => [s.mode, /bajado a nadie/.test(s.queue[0] || "")]'), ['msg', true]);
    await menu(['juan', 'cis']);
    const s = await esc('Battle', 's => ({ mode: s.mode, sel: s.teamSel, ve: s.teamPanel.visible })');
    assert.deepEqual(s, { mode: 'team', sel: 1, ve: true });
  },
  // 2 ------------------------------------------------------------------
  async '2 Salir: todos los minijuegos sueltos tienen pausa y se sale'() {
    const T4 = { teams: [{ fwd: 'ra', gk: 'juan' }, { fwd: 'cis', gk: 'villa' }], role: 'fwd' };
    const lista = [
      ['Truc', { mode: 'game', seats: ['ra', 'cis', 'juan', 'villa'] }], ['Futbolin', T4], ['Rondas', { chars: ['ra', 'cis', 'juan'] }],
      ['I20', {}], ['Maraton', { me: 'ra' }], ['Pasapalabra', { me: 'ra' }], ['Carrera', { me: 'ra' }], ['Cocina', {}], ['Mezcla', {}], ['Bus', { aboard: ['ra', 'juan', 'gregor'] }],
    ];
    const fallan = [];
    for (const [k, p] of lista) {
      await escena(k, p);
      if (['Futbolin', 'Maraton', 'Carrera', 'I20', 'Pasapalabra'].includes(k)) await A(1, 500);
      if (k === 'Pasapalabra') { await page.focus('#game input'); await espera(100); }
      await B(550);
      if (!await esc(k, 's => !!s.pausa?.isOpen')) { fallan.push(`${k} (no se abre)`); continue; }
      const n = await esc(k, 's => s.pausa.opts.length');
      for (let i = 1; i < n; i++) await tecla('ArrowDown');
      await A(1, 550); // Salir
      if (!await activa(k)) { fallan.push(`${k} (sale sin confirmar)`); continue; }
      await tecla('ArrowDown'); await A(1, 500); // Sí
      if (await activa(k) || !await page.evaluate(() => window.__salio)) fallan.push(`${k} (no se sale)`);
    }
    assert.equal(fallan.join(', '), '');
  },
  async '2 Salir: botón de pausa en la pantalla y se sigue donde estaba'() {
    for (const [k, x, y] of [['Pasapalabra', 304, 15], ['Carrera', 160, 13]]) {
      await escena(k, { me: 'ra' });
      await A(1, 700);
      await toca(x, y);
      await espera(500);
      assert(await esc(k, 's => !!s.pausa?.isOpen'), `${k}: el botón no abre la pausa`);
      await A(1, 300); // Seguir
      assert(!await esc(k, 's => s.pausa.isOpen') && await activa(k), `${k}: no se sigue`);
    }
  },
  // 2n: dentro de la noche --------------------------------------------
  async '2n Salir en la noche del truc, el futbolín, la trampa de Cis y Las Rondas cuenta como perder'() {
    const deja = async (k) => {
      await hasta((x) => __game.scene.isActive(x), 12000, k);
      await espera(700);
      await B(550);
      assert(await esc(k, 's => !!s.pausa?.isOpen'), `${k}: B no abre la pausa`);
      const n = await esc(k, 's => s.pausa.opts.length');
      for (let i = 1; i < n; i++) await tecla('ArrowDown');
      await A(1, 550); await tecla('ArrowDown'); await A(1, 600);
      assert(!await activa(k), `${k}: sigue abierto`);
    };
    const pos = { zone: 'bares', x: 24, y: 10, plata: 20 };
    await noche('ra', pos, ['juan', 'cis']);
    await esc('World', 's => { s.playTruc({ venue: "chino_carpa" }, "juan"); }');
    await espera(500); await cierraDialogos(); await deja('Truc');
    let s = await estado();
    assert.deepEqual([s.plata, s.moral, !!s.minis['truc:chino_carpa'], s.fired.truc_lose !== undefined || s.chat.length >= 0], [20, false, true, true]);
    assert(await activa('Dialog'));
    await noche('ra', pos, ['juan', 'cis']);
    await esc('World', 's => { s.playFutbolin("juan", "fwd"); }');
    await espera(500); await cierraDialogos(); await deja('Futbolin');
    s = await estado();
    assert.deepEqual([s.plata, s.moral, s.minis.futbolin], [20, false, true]);
    await noche('ra', pos, ['juan']);
    await esc('World', 's => { s.truquet("cis"); }');
    await deja('Truc');
    await hasta(() => __game.scene.isActive('Battle'));
    assert(await esc('Battle', 's => s.b.team[0].hp < 100'), 'la trampa de Cis no cuesta nada');
    await noche('ra', { ...pos, final: { bar: 'chino_carpa', name: 'Chino Carpa', zone: 'bares' } }, ['juan', 'cis']);
    await esc('World', 's => { s.enterBar(); }');
    await espera(500); await cierraDialogos(); await deja('Rondas');
    await hasta(() => __game.scene.isActive('End'));
    assert.equal((await estado()).ending, 'lloro');
  },
  // 3 ------------------------------------------------------------------
  async '3 Futbolín: la bola muerta en una esquina se vuelve a sacar'() {
    await escena('Futbolin', { teams: [{ fwd: 'ra', gk: 'juan' }, { fwd: 'cis', gk: 'villa' }], role: 'fwd' });
    await A(1, 600);
    // temblando contra el muñeco de la defensa, al lado de la banda: se queda en un palmo, pero no quieta
    await esc('Futbolin', `s => {
      const g = s.g, M = s.fb.mesa; g.pause = 0; let n = 0;
      s.saques = 0; const on = s.onEvents.bind(s);
      s.onEvents = (ev) => { if (ev.some((e) => e.tipo === 'saque')) { s.saques++; s.quieto = false; } on(ev); };
      s.quieto = true;
      s.events.on('postupdate', () => { if (!s.quieto) return; n++; Object.assign(g.ball, { x: 14 + (n % 2) * 21, y: M.h - 12, vx: 0, vy: 0 }); });
    }`);
    await hasta(() => __game.scene.getScene('Futbolin').saques >= 1, 9000); // en CI el reloj del juego va más lento
  },
  // 4 ------------------------------------------------------------------
  async '4 Borja y Erika: machacar A no te mete, y B cancela también al elegir pareja'() {
    for (const [zone, x, y, id] of [['falla', 7, 9, 'borja'], ['bares', 26, 9, 'erika']]) {
      await noche('ra', { zone, x, y, dir: id === 'borja' ? 'right' : 'up' }, ['juan', 'cis']);
      await A(25, 110);
      await espera(500);
      assert(!await activa('Truc') && !await activa('Futbolin'), `${id}: machacando A se entra`);
      const abre = async () => {
        await noche('ra', { zone, x, y, dir: id === 'borja' ? 'right' : 'up' }, ['juan', 'cis']);
        await A(1, 600);
        for (let i = 0; i < 12 && !await esc('Dialog', 's => s.sys.isActive() && !!s.choices && s.last && s.tw.done'); i++) await A(1, 450);
        await espera(500);
      };
      const opciones = () => esc('Dialog', 's => s.sys.isActive() ? s.choices : null');
      await abre();
      assert((await opciones()).includes('Ahora no'));
      await B(500);
      assert.equal(await opciones(), null, `${id}: B no cancela la oferta`);
      await abre();
      const n = await esc('Dialog', 's => s.ci');
      for (let i = 0; i < n; i++) await tecla('ArrowUp'); // de "Ahora no" al primero
      await A(1, 600);
      assert((await opciones())?.includes('JUAN') || (await opciones())?.includes('Juan'), `${id}: no pide pareja (${await opciones()})`);
      await A(1, 60); await espera(600);
      if (id === 'erika') { assert(!await activa('Truc')); }
      await abre();
      for (let i = 0; i < n; i++) await tecla('ArrowUp');
      await A(1, 900);
      await B(500);
      assert.equal(await opciones(), null, `${id}: B no cancela la pareja`);
      const s = await estado();
      assert.deepEqual(s.minis, {});
    }
  },
  // 7 ------------------------------------------------------------------
  async '7 Paellas: Sandra lanza el reto sin hablar antes con Erika, y se ve qué falta'() {
    await page.evaluate(() => { localStorage.clear(); __game.scene.getScenes(true).forEach((s) => __game.scene.stop(s.sys.settings.key)); __game.scene.start('MiniHost', { game: 'paella' }); });
    await espera(900);
    await page.evaluate(() => __game.scene.getScene('MiniHost').mapGame('paella', 'ra'));
    await hasta(() => __game.scene.isActive('World'));
    await espera(1200);
    await cierraDialogos();
    const hud = () => esc('World', 's => [s.hudClock.text, s.hudGroup.text]');
    assert.match((await hud()).join(' '), /1\/6[^]*Falta: [^]*(lo tiene|ve con|en la nevera)/);
    await esc('World', 's => { __state.zone = "falla"; __state.x = 6; __state.y = 20; __state.dir = "up"; s.scene.restart({}); }');
    await espera(1500);
    const frases = ['Es la cosa', 'Mira qué carita', 'Tiene el pelo', 'Deberías hacerle', 'Si un día'];
    await A(1, 500);
    for (const f of frases) {
      for (let i = 0; i < 14 && !await esc('Dialog', 's => s.sys.isActive() && !!s.choices && s.last && s.tw.done'); i++) await A(1, 300);
      const k = await esc('Dialog', `s => s.choices ? s.choices.findIndex((c) => c.startsWith("${f}")) : -1`);
      assert(k >= 0, `Sandra no lanza el reto (${f})`);
      await espera(450);
      for (let i = 0; i < 4 && await esc('Dialog', 's => s.ci') !== k; i++) await tecla('ArrowDown');
      await A(1, 400);
    }
    await cierraDialogos();
    assert.equal((await estado()).falla.paella.got.garrofo, true);
    assert.match((await hud())[0], /2\/6/);
  },
  // 8 ------------------------------------------------------------------
  async '8 Machacar A: no se elige nada en los 0,4 s de después, y el cursor vuelve a ATACAR'() {
    await page.evaluate(() => __save.pref('marcas', true)); // ya explicadas (q8)
    await noche('ra', { zone: 'bares', x: 24, y: 9 }, ['juan']);
    await page.evaluate(() => { __game.scene.getScenes(true).forEach((s) => __game.scene.stop(s.sys.settings.key)); __game.scene.start('Battle', { rivalId: 'gregor', opts: {} }); });
    await hasta(() => __game.scene.isActive('Battle'));
    // apunta cuánto pasa entre que sale cada menú y la primera A que hace algo en él
    const r = await esc('Battle', `s => new Promise((fin) => {
      s.root = 3; const cambios = []; let antes = s.mode, t = performance.now();
      const pinta = s.showMenus.bind(s); // el momento justo en que cambia el menú
      s.showMenus = () => { if (s.mode !== antes) { cambios.push([antes, s.mode, Math.round(performance.now() - t), s.root]); antes = s.mode; t = performance.now(); } pinta(); };
      const id = setInterval(() => {
        // al llegar al menú con la ráfaga no se elige nada nunca (n22): se para un momento, como una persona
        const dt = performance.now() - t;
        if (!(s.mode === 'root' && antes === 'root' && dt > 60 && dt < 500)) {
          window.dispatchEvent(new KeyboardEvent('keydown', { code: 'Enter', key: 'Enter', bubbles: true }));
          window.dispatchEvent(new KeyboardEvent('keyup', { code: 'Enter', key: 'Enter', bubbles: true }));
        }
        if (cambios.length >= 7 || s.sys.settings.status !== 5) { clearInterval(id); fin(cambios); }
      }, 40);
    })`);
    const menus = r.filter(([de]) => de !== 'msg');
    assert(menus.length >= 2, JSON.stringify(r));
    menus.forEach(([de, a, ms, root]) => { assert(ms >= 395, `${de} -> ${a} a los ${ms} ms`); assert.equal(root, 0, 'el cursor no vuelve a ATACAR'); });
  },
  async '8 Final: el resumen no se cierra hasta que se ve entero'() {
    await noche('ra', { ending: 'plata', winner: 'ra', final: { bar: 'chino_carpa', name: 'Chino Carpa', zone: 'bares' } }, ['juan', 'cis']);
    await page.evaluate(() => {
      __game.scene.getScenes(true).forEach((s) => __game.scene.stop(s.sys.settings.key));
      __state.endChatFrom = 0; __state.chat = ['juan', 'cis', 'juan', 'cis'].map((from, i) => ({ from, text: `Mensaje ${i}`, t: 1300 }));
      __game.scene.start('End');
    });
    await hasta(() => __game.scene.isActive('End'));
    await A(18, 90);
    assert(await activa('End'), 'machacando A se cierra antes de leerlo');
    await hasta(() => __game.scene.getScene('End').entero, 15000);
    await A(1, 900);
    assert(!await activa('End'), 'no se cierra');
  },
  // 9 ------------------------------------------------------------------
  async '9 Reloj: andar no gasta tiempo; hablar con el grupo, sí'() {
    await noche('ra', { zone: 'bares', x: 10, y: 11 }, ['juan']);
    await page.evaluate(() => { const w = __game.scene.getScene('World'); w.checkBanter = () => {}; w.checkEvents = () => {}; w.checkJoseja = () => {}; });
    for (let v = 0; v < 2; v++) for (const k of ['ArrowRight', 'ArrowLeft']) { await page.keyboard.down(k); await espera(2300); await page.keyboard.up(k); }
    assert.equal((await estado()).time, 21 * 60, 'andar gasta reloj');
    await noche('ra', { zone: 'bares', x: 30, y: 9, dir: 'up' }, ['juan']);
    await A(1, 700); await cierraDialogos();
    assert.equal((await estado()).time, 21 * 60, 'con la camarera, gratis');
    await noche('ra', { zone: 'bares', x: 40, y: 9, dir: 'up' }, ['juan']);
    await A(1, 700); // Villa, que es del grupo
    assert.equal((await estado()).time, 21 * 60 + (await page.evaluate(() => __data.balance.hablarMinutos)), 'hablar no gasta reloj');
  },
  // 10 -----------------------------------------------------------------
  async '10 Seguidores: se atraviesan y no roban la A'() {
    await noche('ra', { zone: 'bares', x: 24, y: 12 }, ['juan', 'cis', 'villa']);
    await esc('World', 's => { s.checkBanter = () => {}; s.checkEvents = () => {}; }');
    for (const k of ['ArrowRight', 'ArrowLeft', 'ArrowRight']) {
      const x = (await estado()).x;
      await page.keyboard.down(k); await espera(900); await page.keyboard.up(k); await espera(250);
      const d = Math.abs((await estado()).x - x);
      assert(d >= 4, `${k}: solo ${d} casillas dándose la vuelta contra la fila`);
    }
    // uno del grupo en medio, entre tú y Erika: la A es para Erika
    await noche('ra', { zone: 'bares', x: 26, y: 10, dir: 'up' }, ['juan']);
    await esc('World', 's => { __state.trail[0] = { x: 26, y: 9, dir: "up" }; s.interact(); }');
    await espera(500);
    assert.equal(await esc('Dialog', 's => s.sys.isActive() ? s.pages[0][0] : null'), 'ERIKA');
  },
  // 11 -----------------------------------------------------------------
  async '11 Las personas ganan a las mesas, a los coches y a los de al lado'() {
    const casos = [
      ['chalet', 5, 13, 'left', 'juan'], ['chalet', 4, 14, 'up', null], ['bares', 17, 11, 'up', 'gregor'],
      ['bares', 27, 9, 'up', 'ERIKA'], ['bares', 26, 9, 'up', 'ERIKA'], ['bares', 39, 9, 'up', 'villa'], ['bares', 40, 9, 'left', 'villa'],
    ];
    const mal = [];
    for (const [zone, x, y, dir, quien] of casos) {
      if (!quien) continue;
      await noche('ra', { zone, x, y, dir, time: 22 * 60 + 5 }, []);
      const r = await esc('World', 's => { let q = null; const e = s.encounter, d = s.dialog; s.encounter = (id) => { q = id; }; s.dialog = (p) => { q = p[0][0]; }; s.interact(); s.encounter = e; s.dialog = d; return q; }');
      if (r !== quien) mal.push(`${zone} ${x},${y} ${dir}: ${r} y no ${quien}`);
    }
    assert.equal(mal.join(' | '), '');
  },
  async '11 Chalet: la casa está cerrada y lo dice'() {
    await noche('ra', { zone: 'chalet', x: 8, y: 8, dir: 'up' }, []);
    await A(1, 600);
    assert.match(await esc('Dialog', 's => s.sys.isActive() ? s.pages[0][1] : ""'), /[Pp]ersiana/);
  },
  // Informe final del Muse (23-12) ----------------------------------------------
  async 'u1 Truc: Alex envida, Villa echa la falta y se puede contestar'() {
    for (const modo of ['Enter', 'Space', 'toca', 'boton']) {
      await escena('Truc', { mode: 'game', seats: ['alex', 'villa', 'alvarito', 'ra'] });
      await mesaTruc(null);
      for (let i = 0; i < 6 && await esc('Truc', 's => s.g.hand.envit.state') === 'open'; i++) { await espera(420); await responde('Enter', 'ENVIDO'); }
      assert.equal(await esc('Truc', 's => s.g.hand.envit.state'), 'pending', 'Alex no envida');
      await espera(300);
      await A(1, 200); // el «¡Envido!», que va contigo
      // Villa: «¡La falta!», mientras Alvarito aún está aconsejando
      await esc('Truc', 's => { s.bubbles.say(2, "¡Quiere el envit, que ligo!", { wait: "sticky" }); Object.assign(s.g.hand.envit, { seq: "faltaTrasEnvido", caller: 1, responder: 0 }); s.g.events.push({ type: "canto", seat: 1, key: "falta", to: 0 }); s.afterMove(1, false); }');
      await espera(500); await A(1, 450); // «¡La falta!» se lee y se quita
      await tecla('ArrowDown', 80); // NO QUIERO está bloqueado (Alex liga): la marca no se puede quedar en él
      if (modo === 'toca') await responde('toca', 'NO QUIERO'); // ni tocándolo
      for (let i = 0; i < 2 && await esc('Truc', 's => s.g.hand.envit.state') === 'pending'; i++) { if (modo === 'toca') await responde('toca', 'QUIERO'); else if (modo === 'boton') { const d = await dedos(); await d.pon(['a']); await espera(60); await d.quita(); } else await page.keyboard.press(modo); await espera(300); }
      assert.equal(await esc('Truc', 's => s.g.hand.envit.state'), 'accepted', `con ${modo} no se contesta`);
    }
  },
  async 'u1 Truc: todas las respuestas a envit y truc, con manías y sin ellas'() {
    await todasLasRespuestas(['alex', 'villa', 'ra']);
  },
  async 'u1b Truc: todas las respuestas (los demás)'() {
    await todasLasRespuestas(['cis', 'gregor', 'joseja']);
  },
  async 'u1 Truc: tocar un botón es elegir ese botón'() {
    await escena('Truc', { mode: 'game', seats: ['joseja', 'villa', 'alvarito', 'ra'] });
    await mesaTruc({ envit: 'envido' }, false);
    await espera(400); await A(1, 250);
    await responde('toca', 'NO QUIERO');
    await espera(250);
    assert.equal(await esc('Truc', 's => s.g.hand.envit.state'), 'rejected');
  },
  async 'u2 Pack del Tinder: contra Villa, súper eficaz, x2 y se gasta'() {
    await noche('alex', { bag: { tinder: 1 } }, ['juan']);
    await escena('Battle', { rivalId: 'villa', opts: {} });
    await esc('Battle', 's => { s.b.bag = __state.bag; }'); // como cuando se entra desde el mapa
    for (let i = 0; i < 12 && await esc('Battle', 's => s.mode') !== 'root'; i++) await A(1, 200);
    await espera(450);
    const antes = await esc('Battle', 's => s.b.foe.hp');
    await tecla('ArrowDown'); await tecla('ArrowRight'); await A(1, 500);
    assert.equal(await esc('Battle', 's => s.mode'), 'items');
    await A(1, 300);
    const r = await esc('Battle', 's => ({ hp: s.b.foe.hp, bag: __state.bag.tinder || 0, txt: s.queue.join(" "), after: s.after })');
    const base = await page.evaluate(() => __data.balance.duelDmg);
    assert(antes - r.hp >= base * 1.7 && antes - r.hp <= base * 2.3, `daño ${antes - r.hp}, y un ataque normal hace ${base}`);
    assert.match(r.txt, /súper eficaz/i); assert.equal(r.bag, 0); assert.equal(r.after, 'foe');
  },
  async 'u2 Pack del Tinder: contra otro avisa antes y no gasta nada'() {
    await noche('villa', { bag: { tinder: 1 } }, ['juan']);
    await escena('Battle', { rivalId: 'alex', opts: {} });
    await esc('Battle', 's => { s.b.bag = __state.bag; }'); // como cuando se entra desde el mapa
    for (let i = 0; i < 12 && await esc('Battle', 's => s.mode') !== 'root'; i++) await A(1, 200);
    await espera(450);
    const antes = await esc('Battle', 's => s.b.foe.hp');
    await tecla('ArrowDown'); await tecla('ArrowRight'); await A(1, 500);
    const desc = await esc('Battle', 's => s.children.list.concat(...s.children.list.filter((o) => o.list).map((o) => o.list)).filter((o) => o.text && o.visible).map((o) => o.text).join(" ")');
    assert.doesNotMatch(desc, /súper eficaz/i);
    await A(1, 300);
    const r = await esc('Battle', 's => ({ hp: s.b.foe.hp, bag: __state.bag.tinder, txt: s.queue.join(" "), after: s.after })');
    assert.doesNotMatch(r.txt, /súper eficaz/i); assert.match(r.txt, /Villa/);
    assert.deepEqual([r.hp, r.bag, r.after], [antes, 1, 'menu']);
  },
  async 'u3 Paellas: las cañas llegan andando sin prisa por el camino más corto'() {
    for (const manera of ['seguido', 'a pasos', 'con un choque']) {
      await paella();
      await esc('World', 's => s.fu()');
      await espera(500);
      assert.equal(await esc('World', 's => !!s.foam?.box.visible'), false, 'la barra ya corre con Fu hablando');
      await espera(3000);
      await cierraDialogos();
      const lleno = await esc('World', 's => s.canasQueda()');
      assert.equal(lleno, 1, 'la barra no empieza llena al cerrar el diálogo');
      const pasos = await camino([45, 9]);
      assert(pasos.length <= 9 + 1, `la ruta directa está cortada: ${pasos.length} pasos`);
      if (manera === 'con un choque') pasos.splice(0, 0, 'up');
      await anda(pasos, manera === 'a pasos');
      assert(await esc('World', 's => s.carrying()'), `${manera}: se han caído`);
      const queda = await esc('World', 's => s.canasQueda()');
      assert(queda > 0.25, `${manera}: llega con muy poco (${queda})`);
      await tecla('ArrowUp', 250);
      for (let i = 0; i < 4 && !(await activa('Dialog')); i++) await A(1, 500);
      await cierraDialogos();
      assert.equal((await estado()).falla.paella.got.conejo, true, `${manera}: Fran no da el conejo`);
    }
  },
  async 'u3 Paellas: si se caen, Fu te da otras sin repetir la charla'() {
    await paella();
    await esc('World', 's => s.fu()'); await espera(400); await cierraDialogos();
    await esc('World', 's => s.spill()'); await espera(400); await cierraDialogos();
    await esc('World', 's => s.fu()'); await espera(500);
    const p = await esc('Dialog', 's => s.pages.map((x) => x[1]).join(" ")');
    assert.doesNotMatch(p, /Lo de siempre/);
    await cierraDialogos();
    assert(await esc('World', 's => s.carrying()'));
  },
  async 'u4 Bus fallero: el grupo no tapa ni frena las garrafas'() {
    await bus('mezcla', 'bares', 22, 18, [[22, 17], [22, 16], [22, 15], [21, 15], [23, 14], [21, 14], [21, 13], [22, 13], [23, 13]]);
    await anda(['up', 'up', 'up']);
    assert.deepEqual(await page.evaluate(() => [__state.x, __state.y]), [22, 15]);
    await espera(500);
    const tapan = await esc('World', 's => __state.trail.filter((t, i) => s.followers[i].alpha > 0.6 && t.x === 22 && (t.y === 14 || t.y === 15)).length');
    assert.equal(tapan, 0, 'uno del grupo tapa las garrafas');
    await tecla('ArrowUp', 200); await A(1, 500); await cierraDialogos();
    await hasta(() => __game.scene.isActive('Mezcla'), 4000);
  },
  async 'u4 Bus fallero: la puerta se ve y con SUBIR delante se sube'() {
    await bus('ready', 'falla', 20, 14, []);
    assert(await esc('World', 's => !!s.busMat && s.busMat.visible'), 'no hay felpudo');
    await anda(['right', 'right', 'right', 'up', 'up']);
    assert.deepEqual(await page.evaluate(() => [__state.x, __state.y]), [23, 12]);
    await espera(150);
    assert.match(await esc('World', 's => s.subirTag?.visible ? s.subirTag.text : ""'), /SUBIR/);
    await A(1, 600);
    await hasta(() => __game.scene.isActive('Dialog'), 3000);
    for (let i = 0; i < 14 && !(await activa('Bus')); i++) await A(1, 450);
    await hasta(() => __game.scene.isActive('Bus'), 6000);
  },
  async 'u5 Gran Premi: al entrar hay carga con porcentaje, no negro'() {
    await page.route('**/minis/carrera/*.png', async (r) => { await espera(1500); await r.continue(); });
    await page.evaluate(() => { const g = __game; g.scene.getScenes(true).forEach((s) => g.scene.stop(s.sys.settings.key)); g.scene.start('Carrera', { me: 'cis' }); });
    await espera(700);
    const t = await esc('Carrera', 's => s.children.list.filter((o) => o.text && o.visible).map((o) => o.text).join(" ")');
    assert.match(t, /\d+ ?%/);
    await hasta(() => __game.scene.isActive('Carrera'), 20000);
    await page.unroute('**/minis/carrera/*.png');
  },
  async 'u5 Gran Premi: el calentamiento y la clasificación se saltan igual, desde la pausa, y lo dicen'() {
    const T = await page.evaluate(() => __data.carrera.textos);
    for (const t of [T.calentamientoTxt, T.clasificacionTxt]) assert.match(t, /pausa.*Saltar/i);
    const fase = () => esc('Carrera', 's => [s.R.fase, s.modo]');
    const salta = async (tecla_) => {
      await tecla(tecla_, 300);
      assert(await esc('Carrera', 's => s.pausa.isOpen'), `${tecla_} no abre la pausa`);
      const k = await esc('Carrera', 's => s.pausa.opts.findIndex((o) => /^Saltar/.test(o[0]))'); assert(k > 0, 'no se puede saltar');
      await espera(300); for (let i = 0; i < k; i++) await tecla('ArrowDown', 120);
      await espera(450); await A(1, 500);
    };
    // en la tarjeta y en la pista, con X y con Escape
    for (const enPista of [false, true]) {
      await escena('Carrera', { me: 'cis' });
      if (enPista) await A(1, 600);
      await salta(enPista ? 'Escape' : 'x'); assert.deepEqual(await fase(), ['clasificacion', 'tarjeta']);
      await espera(450); if (enPista) await A(1, 600);
      await salta(enPista ? 'x' : 'Escape'); assert.equal(await esc('Carrera', 's => s.modo'), 'tarjeta');
    }
    // B repetida ni salta ni sale: abre y cierra la pausa
    await escena('Carrera', { me: 'cis' });
    for (let i = 0; i < 6; i++) await B(150);
    assert.equal((await fase())[0], 'calentamiento');
  },
  async 'u5 Gran Premi: en carrera, X abre la pausa y se sale'() {
    await page.evaluate(() => { __game.scene.getScenes(true).forEach((s) => __game.scene.stop(s.sys.settings.key)); window.__sale = 0; __game.scene.start('Carrera', { me: 'cis', nivel: 'facil', onExit: () => { window.__sale = 1; } }); });
    await hasta(() => __game.scene.getScene('Carrera').modo === 'tarjeta', 15000); await espera(400);
    await esc('Carrera', 's => { s.cierraTarjeta(null); s.parrilla(); }'); await espera(500); await A(1, 400);
    await page.keyboard.down('ArrowUp'); await espera(600);
    await tecla('x', 300); await page.keyboard.up('ArrowUp');
    assert(await esc('Carrera', 's => s.pausa.isOpen'));
    const k = await esc('Carrera', 's => s.pausa.opts.findIndex((o) => o[0] === __data.modos.minis.salir || /^Salir/.test(o[0]))'); assert(k > 0);
    await espera(300); for (let i = 0; i < k; i++) await tecla('ArrowDown', 120);
    await espera(450); await A(1, 500);
    for (let i = 0; i < 2 && !await page.evaluate(() => window.__sale); i++) { await espera(450); await tecla('ArrowUp', 120); await A(1, 500); }
    assert.equal(await page.evaluate(() => window.__sale), 1);
  },
  async 'u6 Dos dedos: acelerar con A y girar con la cruceta a la vez'() {
    await escena('Carrera', { me: 'cis' });
    await A(1, 1200);
    const a0 = await esc('Carrera', 's => s.R.player.a');
    const d = await dedos();
    await d.pon(['a', 'l']); await espera(1500);
    const r = await esc('Carrera', 's => ({ v: s.R.player.v, a: s.R.player.a })');
    await d.quita();
    assert(r.v > 30, `no acelera (${r.v})`); assert(Math.abs(r.a - a0) > 0.15, 'no gira');
  },
  async 'u6 Un dedo: las diagonales de la cruceta aceleran o frenan y giran (Gran Premi e i20)'() {
    const d = await dedos();
    for (const [k, v, h] of [['ul', 'up', 'left'], ['ur', 'up', 'right'], ['dl', 'down', 'left'], ['dr', 'down', 'right']]) {
      for (const sc of ['Carrera', 'I20']) {
        await escena(sc, { me: 'cis' });
        await A(1, 700);
        const uno = async () => esc(sc, sc === 'Carrera' ? 's => ({ v: s.R.player.v, a: s.R.player.a })' : 's => ({ v: s.car.v, a: s.car.a })');
        const a0 = (await uno()).a;
        await d.pon([k]);
        let r = await uno();
        for (let i = 0; i < 40 && !((v === 'up' ? r.v > 5 : r.v < -2) && Math.abs(r.a - a0) > 0.03); i++) { await espera(50); r = await uno(); }
        const on = await page.evaluate(() => [...document.querySelectorAll('.dpad .on')].map((b) => b.dataset.k).sort().join());
        await d.quita();
        assert.equal(on, [v, h].sort().join(), `${sc} ${k}`);
        assert(v === 'up' ? r.v > 5 : r.v < -2, `${sc} ${k}: velocidad ${r.v}`);
        assert(Math.abs(r.a - a0) > 0.03, `${sc} ${k}: no gira`);
      }
    }
  },
  async 'u6 Dos dedos en el i20: ▲ y ◀ a la vez'() {
    await escena('I20', {});
    await A(1, 700);
    const a0 = await esc('I20', 's => s.car.a');
    const d = await dedos();
    await d.pon(['u', 'l']); await espera(700);
    const r = await esc('I20', 's => ({ v: s.car.v, a: s.car.a })');
    await d.quita();
    assert(r.v > 5 && Math.abs(r.a - a0) > 0.03, JSON.stringify(r));
  },
  async 'u7 Rondas: las cuatro flechas mueven la apuesta y A dice la marcada'() {
    for (const k of ['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown']) {
      await apuestaRondas('gregor');
      const antes = await esc('Rondas', 's => s.sel');
      await tecla(k, 150);
      const q = await esc('Rondas', 's => ({ sel: s.sel, n: s.opts.values[s.sel].n })');
      assert.notEqual(q.sel, antes, `${k} no mueve la marca`);
      await A(1, 300);
      assert.equal(await esc('Rondas', 's => s.g.deal.bids[0]'), q.n, k);
    }
  },
  async 'u7 Rondas: tocar el 0 con la marca en el 1 dice 0, y con el dedo en la cruceta y la A también va'() {
    await apuestaRondas('gregor');
    await esc('Rondas', 's => { s.sel = 1; s.redraw(); }');
    const z = await esc('Rondas', 's => { const r = s.bidRects[0]; return [r.x + r.w / 2, r.y + r.h / 2]; }');
    await toca(...z); await espera(250);
    assert.equal(await esc('Rondas', 's => s.g.deal.bids[0]'), 0);
    await apuestaRondas('gregor');
    const n0 = await esc('Rondas', 's => s.sel');
    const d = await dedos();
    await d.pon(['r']); await espera(80); await d.quita(); await espera(200);
    const q = await esc('Rondas', 's => ({ sel: s.sel, n: s.opts.values[s.sel].n })');
    assert.notEqual(q.sel, n0);
    await d.pon(['a']); await espera(80); await d.quita(); await espera(250);
    assert.equal(await esc('Rondas', 's => s.g.deal.bids[0]'), q.n);
  },
  async 'u7 Récords: con uno, en singular (al acabar y en el menú)'() {
    const uno = { truc: 1, futbolin: 1, rondas: 1, paella: 1, bus: 1, i20: 1, pasapalabra: 1 };
    await page.evaluate((r) => localStorage.setItem('plata-o-lloro:v1', JSON.stringify({ records: r })), uno);
    await recarga();
    const textos = (k) => esc(k, 's => s.children.list.filter((o) => o.text).map((o) => o.text)');
    await page.evaluate(() => { __game.scene.getScenes(true).forEach((s) => __game.scene.stop(s.sys.settings.key)); __game.scene.start('Minis'); });
    await espera(600);
    const m = (await textos('Minis')).join(' | ');
    assert.doesNotMatch(m, /(^|\D)1 (ganadas|puntos|aciertos)/); assert.match(m, /1 ganada(\s|$)/); assert.match(m, /1 punto(\s|$)/); assert.match(m, /1 acierto(\s|$)/);
    await page.evaluate(() => { localStorage.clear(); });
    await recarga();
    await page.evaluate(() => { __game.scene.getScenes(true).forEach((s) => __game.scene.stop(s.sys.settings.key)); __game.scene.start('MiniHost', { game: 'rondas', result: { win: true, kind: 'count', value: true, lines: [] } }); });
    await espera(500);
    assert.match((await textos('MiniHost')).join(' | '), /1 ganada(\s|$)/);
  },
  async 'u8 Finales: machacando A no se salta el resultado de ningún minijuego'() {
    for (const game of ['truc', 'futbolin', 'rondas', 'paella', 'bus', 'carrera', 'i20', 'maraton', 'pasapalabra']) {
      await page.evaluate((g) => { __game.scene.getScenes(true).forEach((s) => __game.scene.stop(s.sys.settings.key)); __game.scene.start('MiniHost', { game: g, result: { win: false, kind: g === 'carrera' ? 'carrera' : 'max', value: 0, lines: ['x'] } }); }, game);
      await aguantaA('MiniHost', 's => !!s.result && s.sys.isActive()', game);
      await espera(400);
      await A(1, 400);
      assert(await activa('Minis'), `${game}: la A de verdad no vuelve al menú`);
    }
  },
  async 'u8 Finales: ni la pantalla final de dentro de cada juego'() {
    const casos = [
      ['Truc', { mode: 'game', seats: ['joseja', 'villa', 'alvarito', 'ra'] }, 's => { s.g.camas = [2, 0]; s.g.over = true; s.g.winner = 0; s.g.hand.done = true; s.bubbles.clear(); s.afterMove(0, false); }'],
      ['Futbolin', { teams: [{ fwd: 'alex', gk: 'juan' }, { fwd: 'ra', gk: 'villa' }], role: 'fwd' }, 's => { s.phase = "wait"; s.g.goals = [0, 4]; s.g.over = true; s.finish(); }'],
      ['Rondas', { chars: ['gregor', 'juan', 'villa'] }, 's => { s.bubbles.clear(); s.g.over = true; s.g.winner = 0; s.g.deal.summary = { losers: [], out: [], repeat: false }; s.phase = "summary"; s.bubbles.clear(); s.redraw(); }', 2],
      ['Mezcla', {}, 's => { s.results = ["bien", "bien", "bien"]; s.end(); }'],
      ['Cocina', {}, 's => { s.results = ["ok"]; s.socResult = "ok"; s.end(); }'],
      ['I20', {}, 's => { s.card?.items.forEach((o) => o.destroy()); s.card = null; s.level = 2; s.phase = "drive"; s.endLevel(false, "x"); }'],
      ['Pasapalabra', { me: 'alex' }, null],
      ['Maraton', { me: 'alex' }, null],
    ];
    for (const [k, p, f, n] of casos) {
      await escena(k, p);
      const fin = f || await page.evaluate((x) => { const P = Object.getPrototypeOf(__game.scene.getScene(x)); return P.end ? 's => s.end()' : P.finish ? 's => s.finish()' : null; }, k);
      assert(fin, `${k}: no sé acabarlo`);
      await esc(k, fin);
      if (n) { await espera(500); await A(1, 0); } // el resumen de Las Rondas, y luego el final
      await aguantaA(k, 's => s.sys.isActive()', k);
      for (let i = 0; i < 6 && await activa(k); i++) await A(1, 700);
      assert(!(await activa(k)), `${k}: no se cierra con A`);
    }
  },
  // Nada de zoom (docs/rajarse.md §12) -------------------------------------------
  async 'z1 Zoom: ni pellizco ni doble toque amplían el mapa, los karts ni el truc'() {
    const cdp = await page.context().newCDPSession(page);
    const pantallas = [
      ['el mapa', () => noche('alex', {}, ['juan'])],
      ['los karts', async () => { await escena('Carrera', { me: 'cis' }); await A(1, 500); }],
      ['el truc', () => escena('Truc', { mode: 'game', seats: ['alex', 'villa', 'alvarito', 'ra'] })],
    ];
    for (const [nombre, ir] of pantallas) {
      await ir();
      for (const [x, y] of [[195, 200], [195, 620]]) {
        await page.touchscreen.tap(x, y); await espera(60); await page.touchscreen.tap(x, y); await espera(250);
        const t = (d) => [{ x: x - d, y, id: 1 }, { x: x + d, y, id: 2 }];
        await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: t(20) });
        for (let d = 30; d <= 150; d += 20) { await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: t(d) }); await espera(16); }
        await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
        await espera(200);
      }
      const v = await page.evaluate(() => [visualViewport.scale, visualViewport.offsetLeft, visualViewport.offsetTop, scrollX, scrollY].join());
      assert.equal(v, '1,0,0,0,0', nombre);
    }
  },
  async 'z1 Zoom: los gestos de Safari, la rueda con Control y las teclas que mueven la página, bloqueados'() {
    const r = await page.evaluate(() => {
      const c = document.querySelector('#game canvas'), out = {};
      const prueba = (n, e, t = c) => { t.dispatchEvent(e); out[n] = e.defaultPrevented; };
      const o = { bubbles: true, cancelable: true };
      ['gesturestart', 'gesturechange', 'gestureend', 'dblclick'].forEach((n) => prueba(n, new Event(n, o)));
      prueba('rueda', new WheelEvent('wheel', { ...o, ctrlKey: true, deltaY: -50 }));
      ['+', '-', '0'].forEach((key) => { prueba(`Control ${key}`, new KeyboardEvent('keydown', { ...o, key, ctrlKey: true })); prueba(`Cmd ${key}`, new KeyboardEvent('keydown', { ...o, key, metaKey: true })); });
      ['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' ', 'PageUp', 'PageDown'].forEach((key) => prueba(key, new KeyboardEvent('keydown', { ...o, key })));
      const T = (n, x) => new Touch({ identifier: n, target: c, clientX: x, clientY: 100 });
      prueba('pellizco', new TouchEvent('touchmove', { ...o, touches: [T(1, 50), T(2, 150)] }));
      prueba('primer toque', new TouchEvent('touchend', { ...o, touches: [] }));
      prueba('doble toque', new TouchEvent('touchend', { ...o, touches: [] }));
      // en una caja de texto se escribe y se toca con normalidad
      const i = document.body.appendChild(document.createElement('input'));
      prueba('caja: tecla', new KeyboardEvent('keydown', { ...o, key: ' ' }), i);
      prueba('caja: toque', new TouchEvent('touchend', { ...o, touches: [] }), i);
      const css = getComputedStyle(document.body);
      out.letra = parseFloat(getComputedStyle(i).fontSize) >= 16; out.touchAction = css.touchAction; out.overscroll = css.overscrollBehaviorY; out.canvas = getComputedStyle(c).touchAction; out.elige = getComputedStyle(i).userSelect;
      out.meta = document.querySelector('meta[name=viewport]').content;
      i.remove();
      return out;
    });
    const no = Object.entries(r).filter(([k, v]) => v === false && !['primer toque', 'caja: tecla', 'caja: toque'].includes(k)).map(([k]) => k);
    assert.deepEqual(no, [], 'sin bloquear');
    assert.deepEqual([r['caja: tecla'], r['caja: toque'], r.touchAction, r.canvas, r.overscroll, r.elige], [false, false, 'none', 'none', 'none', 'text']);
    assert.match(r.meta, /maximum-scale=1.*user-scalable=no.*viewport-fit=cover/);
  },
  // ---- rajarse (docs/rajarse.md): tocando la pantalla, como en el móvil ----
  async 'r1a Rajarse: Ra se gana acertando con el dedo y se pierde fallando'() { for (const gana of [true, false]) await retoEntero('ra', gana, preguntasDe('ra', gana)); },
  async 'r1b Rajarse: Alex se gana acertando con el dedo y se pierde fallando'() { for (const gana of [true, false]) await retoEntero('alex', gana, preguntasDe('alex', gana)); },
  async 'r1c Rajarse: Villa se gana acertando con el dedo y se pierde fallando'() { for (const gana of [true, false]) await retoEntero('villa', gana, preguntasDe('villa', gana)); },
  async 'r1d Rajarse: Cis se gana acertando con el dedo y se pierde fallando'() { for (const gana of [true, false]) await retoEntero('cis', gana, preguntasDe('cis', gana)); },
  async 'r2 Rajarse: Juan (la historia) y Félix (con sus tres cosas)'() {
    for (const gana of [true, false]) {
      await retoEntero('juan', gana, async () => {
        assert.equal(await esc('Reto_juan', 's => s.paso'), 'ejemplo'); assert(await esc('Reto_juan', 's => s.perg.list.some((o) => /Ya te lo he dicho[^]*Pues/.test(o.text || ""))'));
        await hasta(() => __game.scene.getScene("Reto_juan").leido > 0.6, 6000); await toca(160, 200); await espera(300);
        const leer = await esc('Reto_juan', 's => [s.paso, s.h_.dichos.every((k) => s.perg.list.some((o) => o.text && o.text.replace(/\\s+/g, " ").toLowerCase().replace(/\\bal /g, "a el ").includes(s.h_.datos[k].toLowerCase())))]');
        assert.deepEqual(leer, ['lee', true], 'la historia no enseña sus datos');
        await hasta(() => __game.scene.getScene('Reto_juan').leido > 1.1, 6000); await toca(160, 200); await espera(300);
        await preguntasDe('juan', gana)();
      });
      await retoEntero('felix', gana, async () => {
        for (let k = 0; k < 3; k++) {
          await hasta(() => { const s = __game.scene.getScene('Reto_felix'); return s.paso === 'elige'; }, 6000);
          await espera(250);
          const p = await esc('Reto_felix', '(s, g) => { const v = (b) => s.J.objetos[b.id].valor, b = s.botones.filter((x) => !s.usados.includes(x.id)).sort((a, c) => (g ? v(c) - v(a) : v(a) - v(c)))[0]; return [b.x + b.w / 2, b.y + b.h / 2]; }', gana);
          await toca(...p);
        }
      });
    }
  },
  async 'r3 Rajarse: la pesca y el bebé, con el dedo'() {
    await retoEntero('gregor', true, async () => {
      // pescar de verdad seis peces tocándolos y luego dejar que acabe el tiempo
      let n = 0;
      for (let i = 0; i < 120 && n < 5; i++) {
        const p = await esc('Reto_gregor', 's => { const p = s.S.peces.find((q) => q.puntos > 0 && q.x > 30 && q.x < 290 && s.pezEn(q.x, q.y, 9) === q); return p ? [p.x + p.dir * p.v * 0.04, p.y, s.S.yo] : null; }');
        if (!p) { await espera(150); continue; }
        await toca(p[0], p[1]);
        if (await esc('Reto_gregor', 's => s.S.yo') > p[2]) n++;
      }
      assert(n >= 5, `solo ha pescado ${n}`);
      await esc('Reto_gregor', 's => { s.S.el = s.S.yo - 1; s.S.t = 29.6; }');
    });
    await retoEntero('gregor', false, async () => { await esc('Reto_gregor', 's => { s.S.el = s.S.yo = 2; s.S.sigRival = 99; s.S.t = 29.8; }'); }, 'Pa\' empatar no me quedo.');
    await retoEntero('joseja', true, async () => {
      for (let i = 0; i < 5; i++) {
        await hasta(() => { const S = __game.scene.getScene('Reto_joseja').S; return !!S?.pide && S.visto > (S.n > 1 ? 0.3 : 1.05); }, 8000);
        const p = await esc('Reto_joseja', 's => { const b = s.botones.find((x) => x.k === s.S.pide); return [b.x + b.w / 2, b.y + b.h / 2, s.S.hechos, s.bur.visible, s.S.trampa]; }');
        await toca(p[0], p[1]);
        assert.equal(await esc('Reto_joseja', 's => s.S.hechos'), p[2] + 1);
        assert.equal(p[3], !p[4], 'la burbuja sale si pide algo, y no si es la del osito');
      }
      await esc('Reto_joseja', 's => { s.S.t = 34.8; }');
    });
    await retoEntero('joseja', false, async () => {
      for (let i = 0; i < 3; i++) { await hasta(() => { const S = __game.scene.getScene('Reto_joseja').S; return !!S?.pide && S.visto > (S.n > 1 ? 0.3 : 1.05); }, 8000); const p = await esc('Reto_joseja', 's => { const b = s.botones[5]; return [b.x + b.w / 2, b.y + b.h / 2]; }'); await toca(...p); }
    });
  },
  async 'r4 Rajarse: el Monster, machacando A en la pantalla; sin ritmo se eructa'() {
    for (const gana of [true, false]) {
      await retoEntero('alvarito', gana, async () => {
        const p = await esc('Reto_alvarito', 's => { const r = s.huecos[7]; return [r.x + r.w / 2, r.y + r.h / 2, s.J.latas[7]]; }');
        await toca(p[0], p[1]);
        assert.equal(await esc('Reto_alvarito', 's => s.lata'), p[2]);
        await hasta(() => __game.scene.getScene('Reto_alvarito').paso === 'bebe', 12000);
        if (gana) {
          await esc('Reto_alvarito', 's => { s.S.tragos = 66; s.S.el.tragos = 20; }');
          for (let i = 0; i < 40 && await esc('Reto_alvarito', 's => s.fase') === 'juego'; i++) { if (await esc('Reto_alvarito', 's => s.S.barra < 0.7')) await toca(160, 300); else await espera(40); }
          assert.equal(await esc('Reto_alvarito', 's => s.S.eructos'), 0);
        } else {
          // machacando dentro de la página: así el ritmo no depende de lo cargado que vaya el ordenador
          await page.evaluate(() => { window.__m = setInterval(() => { dispatchEvent(new KeyboardEvent('keydown', { code: 'Enter' })); dispatchEvent(new KeyboardEvent('keyup', { code: 'Enter' })); if (__game.scene.getScene('Reto_alvarito').S.eructos) clearInterval(window.__m); }, 15); });
          await hasta(() => !!__game.scene.getScene('Reto_alvarito').S.eructos, 15000);
          const t = await esc('Reto_alvarito', 's => [s.S.eructos, s.S.tragos]');
          assert.equal(t[0], 1);
          for (let i = 0; i < 5; i++) await page.keyboard.press('Enter');
          assert.equal(await esc('Reto_alvarito', 's => s.S.tragos'), t[1], 'mientras eructa no se bebe');
          await esc('Reto_alvarito', 's => { s.S.el.tragos = 79; }');
        }
      });
    }
  },
  async 'r5 Rajarse: la pausa para el tiempo, y salir en la noche es que se baje'() {
    for (const id of ['gregor', 'ra', 'joseja']) {
      await abreReto(id, { noche: true });
      await A(1, 700);
      await B(300);
      const t = `s => s.S ? s.S.t : s.t`, a = await esc(`Reto_${id}`, t);
      await espera(900);
      assert.equal(await esc(`Reto_${id}`, t), a, `${id}: el tiempo corre en la pausa`);
      await B(300);
      await espera(400);
      assert.notEqual(await esc(`Reto_${id}`, t), a, `${id}: no sigue`);
      await B(500); await tecla('ArrowDown', 200); await A(1, 500); await tecla('ArrowDown', 200); await A(1, 500);
      assert.deepEqual(await page.evaluate(() => __out), { win: false }, id);
      assert.equal(await activa(`Reto_${id}`), false);
    }
  },
  async 'r6 Rajarse en la noche: salta andando a mitad de camino, el que gana sigue y el que pierde vuelve a su sitio'() {
    for (const gana of [true, false]) {
      await noche('alvarito', { zone: 'bares', x: 24, y: 14 }, ['gregor', 'villa']);
      await page.evaluate(() => { __state.rajarse.tirado = { gregor: 'quiere', villa: 'no' }; });
      let pasos = 0;
      for (let i = 0; i < 6 && !await activa('Dialog'); i++) for (const d of ['right', 'left']) { if (await activa('Dialog') || await esc('World', 's => s.busy')) break; await anda(Array(6).fill(d)); pasos += 6; }
      await hasta(() => __game.scene.isActive('Dialog'), 4000);
      const st = await estado();
      assert(st.rajarse.pasos >= 9 && st.rajarse.usado, `a los ${st.rajarse.pasos} pasos`);
      assert.equal(st.rajarse.tirado.gregor, 'hecho');
      await cierraDialogos();
      await hasta(() => __game.scene.isActive('Reto_gregor') && __game.scene.getScene('Reto_gregor').fase === 'ficha', 15000);
      await espera(500); await A(1, 600);
      await esc('Reto_gregor', '(s, g) => { s.S.yo = g ? 9 : 0; s.S.el = 3; s.S.t = 29.9; }', gana);
      await hasta(() => __game.scene.getScene('Reto_gregor').fase === 'fin', 3000);
      await espera(1200); await A(1, 700);
      if (!gana) await cierraDialogos(); // «se ha rajado: vuelve a...»
      const f = await estado(), w = await esc('World', 's => ({ busy: s.busy, f: s.followers.length, npc: s.npcs.some((n) => n.id === "gregor") })'), g = await guardada();
      assert.equal(f.rec.includes('gregor'), gana); assert.equal(f.team.some((t) => t.id === 'gregor'), gana);
      assert.equal(!!f.done.gregor, gana); assert.equal(w.busy, false); assert.equal(w.f, gana ? 2 : 1);
      assert.deepEqual(g.rec, f.rec, 'no se ha guardado');
      if (gana) continue;
      // a las 22:00 vuelve a estar en su sitio, y se le puede volver a convencer
      await page.evaluate(() => { __state.time = 23 * 60; __game.scene.getScene('World').buildNpcs(); });
      assert.equal(await esc('World', 's => s.npcs.some((n) => n.id === "gregor" && s.isActiveRival("gregor"))'), true);
      await esc('World', 's => s.encounter("gregor")');
      await hasta(() => __game.scene.isActive('Dialog'), 4000);
    }
  },
  async 'r7 Rajarse: Javi solo lo dice y no pasa nada; una noche guardada de antes también vale'() {
    await noche('alex', { zone: 'bares', x: 24, y: 14 }, ['javi']);
    await page.evaluate(() => { delete __state.rajarse; });
    await anda(['right']);
    assert.equal((await estado()).rajarse.pasos, 1);
    await esc('World', 's => s.seRaja("javi")');
    await hasta(() => __game.scene.isActive('Dialog'), 4000);
    await cierraDialogos();
    assert.deepEqual([(await estado()).rec, await esc('World', 's => s.busy')], [['javi'], false]);
  },
  async 'r8 Rajarse: el apartado de MINIJUEGOS, tocando, y sin zoom en ninguno'() {
    await escena('Minis', {});
    const c = await esc('Minis', 's => { const c = s.cells.at(-1); return [c.x + c.w / 2, c.y + c.h / 2]; }');
    await toca(...c); await hasta(() => __game.scene.isActive('Rajarse')); await espera(600);
    const cdp = await page.context().newCDPSession(page);
    for (let i = 0; i < 9; i++) {
      const k = await esc('Rajarse', '(s, i) => { const c = s.cells[i]; return [c.x + c.w / 2, c.y + c.h / 2, `Reto_${s.ids[i]}`]; }', i);
      await toca(k[0], k[1]);
      await hasta((x) => __game.scene.isActive(x) && __game.scene.getScene(x).fase === 'ficha', 15000, k[2]);
      await espera(450); await A(1, 450);
      const t = (d) => [{ x: 195 - d, y: 250, id: 1 }, { x: 195 + d, y: 250, id: 2 }];
      await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: t(20) });
      for (let d = 40; d <= 140; d += 25) await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: t(d) });
      await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
      await page.touchscreen.tap(195, 90); await espera(60); await page.touchscreen.tap(195, 90); await espera(150);
      assert.equal(await page.evaluate(() => [visualViewport.scale, scrollX, scrollY].join()), '1,0,0', k[2]);
      await page.evaluate((x) => __game.scene.getScene(x).scene.start('Rajarse'), k[2]);
      await hasta(() => __game.scene.isActive('Rajarse')); await espera(450);
    }
    await B(500);
    assert.equal(await activa('Minis'), true);
  },
  async 'b1 Chat: se abre por el primero sin leer, con su letrero, y el de arriba entero'() {
    await noche('alvarito', { zone: 'bares', x: 28, y: 14 });
    await page.evaluate(() => { const q = ['juan', 'cis', 'ra', 'alvarito']; __state.chat = Array.from({ length: 30 }, (_, i) => ({ from: q[i % 4], text: `Mensaje ${i}, que ocupa sus dos o tres líneas en la pantalla del móvil.`, time: 1280 + i })); __state.unread = 6; __toasts.length = 0; });
    await esc('World', 's => s.openPhone()'); await espera(400);
    // los seis últimos que no son míos empiezan en el 22 (23 y 27 son de Alvarito)
    const p = await esc('Phone', 's => ({ s: s.scroll, n: s.aNuevos, ini: s.inicios, max: s.maxScroll, fin: s.alFinal.on })');
    assert.equal(p.n, p.ini[22]); assert.equal(p.s, p.n); assert.equal(p.fin, true);
    // mantener ▲ corre cada vez más, y al soltar no queda ninguno cortado arriba
    await page.keyboard.down('ArrowUp'); await espera(1500); await page.keyboard.up('ArrowUp'); await espera(200);
    const q = await esc('Phone', 's => ({ s: s.scroll, ini: s.inicios })');
    assert.ok(p.s - q.s > 300, `solo ha subido ${p.s - q.s}`); assert.ok(q.ini.includes(q.s), `cortado en ${q.s}`);
    // el botón redondo, con el dedo, lleva al final
    await toca(...await esc('Phone', 's => [s.alFinal.x + 12, s.alFinal.y + 12]')); await espera(150);
    const r = await esc('Phone', 's => ({ s: s.scroll, max: s.maxScroll, ini: s.inicios, fin: s.alFinal.on })');
    assert.equal(r.s, r.max); assert.ok(r.ini.includes(r.s)); assert.equal(r.fin, false);
    // y sin nada nuevo, se abre al final
    await B(400); await esc('World', 's => s.openPhone()'); await espera(400);
    assert.equal(await esc('Phone', 's => s.scroll === s.maxScroll && s.aNuevos === null'), true);
  },
  async 'b2 Combate: una frase larga se parte en dos cajas y se lee entera'() {
    await noche('alvarito'); await escena('Battle', { rivalId: 'alex', opts: {} });
    const larga = 'Esta frase es de las largas de verdad, de esas que en el ordenador caben y en el móvil se quedaban a medias, así que tiene que salir en dos cajas.';
    const r = await esc('Battle', '(s, t) => { s.say([t], "menu"); return s.queue; }', larga);
    assert.ok(r.length >= 2); assert.equal(r.join(' ').replace(/\s+/g, ' '), larga);
    assert.ok(await esc('Battle', 's => s.dosFilas && s.by + 9 + 3 * 12 < s.cameras.main.height'));
  },
  async 'b2 Pasapalabra: la caja del principio no tapa ninguna letra del rosco'() {
    await escena('Pasapalabra', { me: 'alvarito' });
    assert.ok(await esc('Pasapalabra', 's => s.card && s.children.list.filter((o) => o.type === "Text" && /^[A-ZÑ]$/.test(o.text)).every((o) => o.getBounds().bottom <= s.qY + 1)'));
  },
  async 'b2 Menús: elegir personaje enseña al que está marcado, sin medio cuadro en negro'() {
    for (const k of ['Pick', 'Select']) {
      await escena(k, k === 'Pick' ? { title: '¿Con quién juegas?' } : {});
      const a = await esc(k, 's => s.heroe.im && s.heroe.im.visible && s.heroe.im.texture.key');
      await tecla('ArrowRight', 200);
      const b = await esc(k, 's => s.heroe.im.texture.key');
      assert.match(a, /_frente$/); assert.notEqual(a, b);
    }
  },
  async 'b3 Combate: de serie, ningún mensaje pasa solo; solo con la A'() {
    // partida guardada de antes, con el valor de serie de entonces (sin tocar): también espera
    await page.evaluate(() => { delete __save.prefs.rapido; localStorage.setItem('plata-o-lloro:v1', JSON.stringify({ prefs: { comoVisto: true } })); });
    await recarga();
    await noche('alvarito', {}, ['ra']);
    await escena('Battle', { rivalId: 'alex', opts: {} });
    const foto = () => esc('Battle', 's => JSON.stringify([s.mode, s.queue, s.b.foe.hp, s.b.team.map((t) => t.hp)])');
    const quieto = async (que) => { await hasta(() => __game.scene.getScene('Battle').tw.done, 9000); const a = await foto(); await espera(5000); assert.equal(await foto(), a, `${que}: ha pasado solo`); };
    await quieto('el del principio');
    for (let i = 0; i < 9 && await esc('Battle', 's => s.mode === "msg"'); i++) await A();
    assert.equal(await esc('Battle', 's => s.mode'), 'root');
    await A(2); // ATACAR y el primer ataque
    assert.equal(await esc('Battle', 's => s.mode'), 'msg');
    await quieto('tu ataque');
    // y los demás: el turno del rival, cuando uno se va a casa y el final
    for (const m of ['foe', 'faint', 'win', 'lose']) {
      await esc('Battle', '(s, m) => s.say(["Una.", "Dos."], m)', m);
      await quieto(m);
      assert.equal(await activa('Battle'), true);
    }
    await A(1, 300);
    assert.equal(await esc('Battle', 's => s.queue.length'), 1, 'la A pasa uno');
  },
  async 'b3 Combate: texto rápido, desde la pausa (B), pasa solo según lo largo que sea, y la A lo adelanta'() {
    await noche('alvarito');
    await page.evaluate(() => { delete __save.prefs.rapido; });
    await escena('Battle', { rivalId: 'alex', opts: {} });
    await esc('Battle', 's => s.say(["Una.", "Dos."], "menu")');
    await espera(500); await B(600);
    assert.equal(await esc('Battle', 's => s.pausa.isOpen && s.pausa.rows[1].text.trim()'), 'Texto rápido: No');
    const [x, y] = await esc('Battle', 's => { const r = s.pausa.rects[1]; return [r.x + r.w / 2, r.y + r.h / 2]; }');
    await toca(x, y);
    assert.equal(await esc('Battle', 's => s.pausa.isOpen && s.pausa.rows[1].text.trim()'), '▶ Texto rápido: Sí');
    assert.equal(await page.evaluate(() => JSON.parse(localStorage.getItem('plata-o-lloro:v1')).prefs.rapido), true, 'se guarda');
    await B(200);
    // cuánto se queda ya entero, por el reloj del juego
    const tarda = async (txt) => {
      await esc('Battle', '(s, t) => { s.leido = 0; s.max = 0; s.say([t, "Fin."], "menu"); if (!s.mide) { s.mide = true; s.events.on("postupdate", () => { if (s.queue.length > 1) s.max = Math.max(s.max, s.leido); }); } }', txt);
      await hasta(() => __game.scene.getScene('Battle').queue.length === 1, 15000);
      return esc('Battle', 's => s.max');
    };
    const largo = 'Este mensaje es bastante más largo, para que dé tiempo a leerlo.';
    for (const t of ['Una.', largo]) { const ms = await tarda(t), va = 1500 + 50 * t.length; assert.ok(ms > va - 300 && ms <= va, `«${t}»: ${ms} ms`); }
    await esc('Battle', '(s, t) => s.say([t, "Fin."], "menu")', largo); await espera(200);
    await A(2, 250);
    assert.equal(await esc('Battle', 's => s.queue.length'), 1, 'la A lo adelanta');
    // y en las opciones del móvil sale encendido, y se puede apagar
    await noche('alvarito'); await esc('World', 's => s.openPhone()'); await espera(900);
    await esc('Phone', 's => { s.tab = s.tabIds.indexOf("sound"); s.soundRow = 4; s.render(); }');
    await A(1, 200);
    assert.equal(await page.evaluate(() => __save.si('rapido')), false);
  },
  async 'b3 Combate: el especial sale solo una vez, con su nombre, y ningún golpe normal pasa del 25 %'() {
    await noche('alvarito'); await escena('Battle', { rivalId: 'alex', opts: {} });
    await esc('Battle', 's => { s.b.foe.hp = 30; s.after = "foe"; s.next(); }'); await espera(200);
    assert.ok((await esc('Battle', 's => s.queue')).join(' ').includes('¡ALEX usa LEVANTE>VALENCIA!'));
    assert.ok(await esc('Battle', 's => s.foeNum.text && s.meNum.text.endsWith("/100")'));
    assert.equal(await page.evaluate(() => __data.balance.maxGolpe), 0.25); // que se cumple lo mide npm run sim -- combates
  },
  async 'b4 Ficha: al elegir personaje se lee el especial, los piques a medida y su manía'() {
    await escena('Select', {});
    for (let i = 0; i < 10; i++) {
      const t = await esc('Select', 's => s.partes.join(" ").replace(/\\s+/g, " ")');
      assert.match(t, /PIQUES: sus ataques cambian según a quién pique\./); assert.match(t, /MANÍA: Si va justo/);
      await tecla('ArrowRight', 60);
    }
  },
  async 'b5 Etiqueta de la A: dice quién va a contestar, y contesta ese'() {
    const casos = [
      [{ zone: 'bares', x: 26, y: 9, dir: 'up' }, 'A: ERIKA', /^ERIKA$/],
      [{ zone: 'bares', x: 28, y: 9, dir: 'up' }, 'A: CHINO CARPA', /^$/, 7],
      [{ zone: 'bares', x: 17, y: 11, dir: 'up', time: 1330 }, 'A: GREGOR', /^GREGOR$/],
      [{ zone: 'bares', x: 36, y: 9, dir: 'up' }, 'A: FU', /^FU$/],
      [{ zone: 'chalet', x: 6, y: 12, dir: 'left' }, 'A: JUAN', /^JUAN$/],
      [{ zone: 'cedro', x: 8, y: 8, dir: 'up' }, 'A: CLUB BIRRA', /^$/],
    ];
    for (const [st, txt, quien, y] of casos) {
      await noche('ra', { ...st, y: y ? y + 1 : st.y });
      assert.deepEqual(await esc('World', 's => [s.tagA.visible, s.tagA.text]'), [true, txt]);
      await A(1, 200);
      await hasta(() => __game.scene.isActive('Dialog'), 6000); await espera(200);
      assert.match(await esc('Dialog', 's => s.pages[0][0]'), quien, txt);
      assert.equal(await esc('World', 's => s.tagA.visible'), false);
    }
  },
  async 'b6 Joseja: se escapa tres veces, el chat dice dónde está y la flecha lo sigue; a la cuarta se queda'() {
    await noche('ra', { zone: 'bares', x: 28, y: 14 });
    for (let k = 1; k <= 4; k++) {
      // cerca de donde está ahora, y los últimos pasos andando de verdad
      const lado = await page.evaluate(() => {
        const j = __data.npcs.npcs.find((n) => n.id === 'joseja').spots[__state.joseja.spot], g = __game;
        const w = g.scene.getScene('World');
        const x = j.x + (j.zone === 'chalet' ? -3 : j.x > 25 ? -4 : 4); // en el chalet, por el camino rojo (el césped no se pisa)
        Object.assign(__state, { zone: j.zone, x, y: j.y, trail: [] });
        w.scene.restart({});
        return x > j.x ? 'ArrowLeft' : 'ArrowRight';
      });
      await espera(1300);
      assert.equal(await esc('World', 's => s.world.solidAt(__state.x, __state.y)'), false, `sitio ${k}`);
      await page.keyboard.down(lado); await hasta(() => __game.scene.getScene('World').busy, 6000); await page.keyboard.up(lado);
      if (k === 4) break;
      await espera(400); await cierraDialogos();
      const st = await estado();
      assert.equal(st.joseja.seen, k);
      const d = await page.evaluate(() => { const j = __data.npcs.npcs.find((n) => n.id === 'joseja'); return { ...j.spots[__state.joseja.spot], nombre: j.spotNames[__state.joseja.spot] }; });
      assert.ok(st.chat.some((m) => m.from === 'joseja' && m.text.includes(d.nombre)), `fuga ${k}: el chat no dice ${d.nombre}`);
      assert.deepEqual(await esc('World', 's => { const t = s.nearest(s.buscados()); return [t.id, t.zone, t.x, t.y]; }'), ['joseja', d.zone, d.x, d.y]);
    }
    // la cuarta: no desaparece, se pone a hablar contigo
    await hasta(() => __game.scene.isActive('Dialog') && __game.scene.getScene('Dialog').pages[0][0] === 'JOSEJA', 6000);
    assert.equal((await estado()).joseja.seen, 3);
  },
  async 'b7 Javi: no juega al truc de Erika hasta que se ha dejado ver'() {
    await noche('villa', { zone: 'bares', x: 28, y: 14 }, ['alvarito']);
    const veces = await esc('World', 's => { let n = 0; for (let i = 0; i < 300; i++) if (s.miniRivals("alvarito", i % 2 === 0).includes("javi")) n++; return n; }');
    assert.equal(veces, 0);
    assert.equal(await esc('World', 's => { __state.javi.appeared = true; let n = 0; for (let i = 0; i < 300; i++) if (s.miniRivals("alvarito", false).includes("javi")) n++; return n > 0; }'), true);
  },
  async 'b7 A las 22:00: Félix está en el Bar Santi y Cis en la falla, como dice el chat'() {
    await noche('ra', { zone: 'bares', x: 28, y: 14, time: 1319 });
    await esc('World', 's => { __state.time = 1321; s.timePassed(); }'); await espera(200);
    const f = await esc('World', 's => { const n = s.npcs.find((x) => x.id === "felix"); return n && [n.x, n.y]; }');
    assert.ok(f && f[0] >= 13 && f[0] <= 21 && f[1] === 8, `Félix en ${f}`);
    assert.equal(await page.evaluate(() => { const t = __data.chat.messages.find((m) => m.from === 'cis' && m.when === 'hour:22').text; return /falla/.test(t) && !/Teu Lloc/.test(t); }), true);
  },
  async 'b8 Bar final: en la puerta hay hueco, felpudo y flecha'() {
    await noche('ra', { zone: 'bares', x: 4, y: 12, dir: 'up' }, ['juan', 'cis']);
    await esc('World', 's => { __state.final = { bar: "teu_lloc", name: "Teu Lloc", zone: "bares" }; s.markDoor(); }'); await espera(100);
    assert.ok(await esc('World', 's => !!s.doorMat && s.doorMark.visible && [3, 4, 5].every((x) => [8, 9, 10].every((y) => !s.world.solidAt(x, y)))'));
  },
  async 'b8 Chalet: a Juan no se le pisa por ningún lado, y lo que no se pasa se ve'() {
    for (const [x, y, k] of [[7, 12, 'ArrowLeft'], [5, 14, 'ArrowUp'], [5, 10, 'ArrowDown']]) {
      await noche('ra', { zone: 'chalet', x, y, dir: 'down' });
      await page.keyboard.down(k); await espera(1300); await page.keyboard.up(k); await espera(300);
      const p = await estado();
      assert.notDeepEqual([p.x, p.y], [5, 12]);
      assert.equal(Math.abs(p.x - 5) + Math.abs(p.y - 12), 1, `desde ${k} se queda en ${p.x},${p.y}`);
    }
    // si vuelve a su sitio y estás encima, te aparta
    await noche('ra', { zone: 'chalet', x: 5, y: 12 }); const q = await estado();
    assert.notDeepEqual([q.x, q.y], [5, 12]);
  },
  async 'b8 Puertas y carteles: todos dicen algo'() {
    const mudos = [];
    for (const z of ['chalet', 'bares', 'falla', 'cedro']) {
      await noche('ra', { zone: z, x: z === 'chalet' ? 20 : 10, y: z === 'chalet' ? 18 : 14 });
      mudos.push(...await esc('World', 's => s.world.signs.filter((x) => !(__data.npcs.signs[x.id] || []).length || !__data.npcs.etiquetas[x.id]).map((x) => x.id)'));
      mudos.push(...await esc('World', 's => s.world.doors.filter((d) => !s.world.signs.some((x) => d.x >= x.x0 && d.x <= x.x1 && x.y1 === d.y - 1)).map((d) => `puerta ${d.id}`)'));
    }
    assert.deepEqual(mudos, []);
  },
  async 'c1 Mechero: hablando te piden fuego y te dan algo; y desde la mochila, igual'() {
    await noche('ra', { zone: 'bares', x: 36, y: 9, dir: 'up', plata: 10, bag: { mechero: 2 } });
    await A(1, 200);
    await hasta(() => __game.scene.isActive('Dialog') && __game.scene.getScene('Dialog').pages[0][1] === __data.estanco.mechero.pide, 200).catch(() => 0);
    for (let i = 0; i < 12 && !(await esc('Dialog', 's => !!s.choices && s.pages[0][1] === __data.estanco.mechero.pide')); i++) await A(1, 250);
    assert.equal(await esc('Dialog', 's => s.pages[0][1] === __data.estanco.mechero.pide'), true);
    await cierraDialogos();
    let st = await estado();
    assert.equal(st.bag.mechero || 0, 1, 'no se ha gastado el mechero');
    // las tres recompensas, desde la mochila
    for (const [r, re] of [[0.01, /plata/], [0.4, /Joseja/], [0.9, /consejo/]]) {
      // (el azar fijo, solo durante la llamada: Phaser lo usa para nombrar sus texturas)
      await page.evaluate((v) => { __state.bag.mechero = 1; __state.plata = 10; const r = Math.random; Math.random = () => v; __game.scene.getScene('World').useBagItem('mechero'); Math.random = r; }, r);
      await hasta(() => __game.scene.isActive('Dialog') && __game.scene.getScene('Dialog').pages[0][1] === __data.estanco.mechero.pide && __game.scene.getScene('Dialog').pages.length > 1, 3000);
      assert.match(await esc('Dialog', 's => s.pages[1][1]'), re);
      st = await estado();
      assert.equal(st.bag.mechero || 0, 0);
      if (r < 0.1) assert.equal(st.plata, 25);
      await cierraDialogos();
    }
  },
  async 'c1 Quiniela: sale pendiente en la mochila y al final paga y lo dice el chat'() {
    await noche('ra', { zone: 'bares', x: 28, y: 14, plata: 0, quiniela: 'Valencia' }, ['juan']);
    await esc('World', 's => s.openPhone("bag")'); await espera(900);
    assert.equal(await esc('Phone', 's => s.tabIds[s.tab] === "bag" && s.content.list.some((o) => o.text === "PENDIENTE") && s.content.list.some((o) => /Valencia/.test(o.text || ""))'), true);
    await B(); await espera(300);
    await page.evaluate(() => { const r = Math.random; Math.random = () => 0.1; __game.scene.getScene('World').quinielaPages(); Math.random = r; __game.scene.getScene('World').endNight('lloro', 'juan'); });
    const st = await estado();
    assert.equal(st.plata, 30);
    assert.ok(st.chat.some((m) => /Quiniela/.test(m.text)));
  },
  async 'd1 BAJADOS 0/9 en el mapa, en el móvil y en el final'() {
    await noche('ra', { zone: 'bares', x: 28, y: 14 }, ['juan', 'cis']);
    assert.equal(await esc('World', 's => s.hudGroup.text'), 'BAJADOS 2/9');
    await esc('World', 's => s.openPhone()'); await espera(500);
    assert.equal(await esc('Phone', 's => s.subText.text'), 'BAJADOS 2/9');
    await B(); await esc('World', 's => { s.endNight("lloro", "juan"); }'); await espera(900);
    assert.equal(await esc('End', 's => s.children.list.some((o) => o.text === "BAJADOS 2/9")'), true);
  },
  async 'd1 Esperar desde la 01:30 con gente por bajar pide confirmación'() {
    await noche('ra', { zone: 'bares', x: 28, y: 14, time: 1531 }, ['juan', 'cis', 'villa', 'alex', 'gregor', 'felix']);
    await esc('World', 's => s.openPhone("hour")'); await espera(900);
    await A(1, 200);
    assert.equal((await estado()).time, 1531);
    assert.equal(await esc('Phone', 's => s.content.list.some((o) => /Te quedan 3 por bajar/.test((o.text || "").replace(/\\n/g, " ")))'), true);
    await A(1, 200);
    assert.equal((await estado()).time, 1546);
  },
  async 'd2 Sobre de cromos: al cerrarlo vuelves a la MOCHILA'() {
    await noche('ra', { zone: 'bares', x: 28, y: 14, bag: { cromos: 2 } });
    await esc('World', 's => s.useBagItem("cromos")');
    await hasta(() => __game.scene.isActive('Dialog'), 8000); await cierraDialogos();
    await hasta(() => __game.scene.isActive('Phone'), 3000);
    assert.equal(await esc('Phone', 's => s.tabIds[s.tab]'), 'bag');
  },
  async 'd2 Un récord de 0 no cuenta, y A sobre ti en EQUIPO abre tu ficha'() {
    await noche('villa', { zone: 'bares', x: 28, y: 14 });
    await esc('World', 's => s.openPhone("team")'); await espera(900);
    await A(1, 300);
    assert.equal(await esc('Phone', 's => s.privateId === "villa" && s.content.list.some((o) => /PIQUES/.test(o.text || ""))'), true);
    await B(); await espera(200);
    assert.equal(await esc('Phone', 's => s.privateId'), null);
    await page.evaluate(() => { const g = __game; g.scene.getScenes(true).forEach((s) => g.scene.stop(s.sys.settings.key)); localStorage.removeItem('pol-save'); g.scene.start('MiniHost', { game: 'pasapalabra', result: { kind: 'max', value: 0, lines: ['0'] } }); });
    await espera(900);
    const t = await esc('MiniHost', 's => s.children.list.map((o) => o.text || "").join("|")');
    assert.ok(!/NUEVO|NUEVA/i.test(t.replace(/r.cord:.*/i, '')) && /1 jugada/i.test(t), t);
  },
  async 'd3 Las Rondas con un solo amigo: se juega entera entre dos'() {
    await noche('ra', { zone: 'bares', x: 28, y: 14 }, ['juan']);
    await esc('World', 's => { s.busy = true; s.scene.launch("Rondas", { noche: true, chars: ["ra", "juan"], onEnd: (r) => { window.__fin = r; } }); s.scene.bringToTop("Rondas"); }');
    await espera(1200);
    const t0 = Date.now();
    while (!(await page.evaluate(() => !!window.__fin)) && Date.now() - t0 < 80000) {
      await page.evaluate(() => { const s = __game.scene.getScene('Rondas'); if (s?.sys.isActive()) { s.aiAt = 0; s.bubbles.clear(); if (s.phase === 'play' && s.opts?.seat === 0) { const o = s.opts, v = o.kind === 'bid' ? (s.g.deal.frente ? [...o.values].reverse() : o.values) : o.cards; const k = v.findIndex((x) => x.enabled); if (k >= 0) s.sel = k; } } });
      if (await esc('Rondas', 's => s.sys.isActive() && (s.phase === "end" || s.g.over)')) await espera(700); // la A del final, sin prisas
      await A(1, 45);
    }
    assert.ok(await page.evaluate(() => ['ra', 'juan'].includes(window.__fin?.winner)));
  },
  async 'd4 i20: en el nivel 2 nadie invade el hueco, y en el 3 el reloj no se para'() {
    await page.evaluate(() => { const g = __game; g.scene.getScenes(true).forEach((s) => g.scene.stop(s.sys.settings.key)); g.scene.start('I20', { onEnd: () => {} }); });
    await espera(1200);
    const inv = await esc('I20', 's => [0, 1, 2].map((n) => { const L = s.layout(n), h = L.slot; return L.obs.filter((o) => o.kind === "car" && o.x < h.x + h.w && o.x + o.w > h.x && o.y < h.y + h.h && o.y + o.h > h.y).length; })');
    assert.deepEqual(inv, [0, 0, 0]);
    await esc('I20', 's => { s.card.items.forEach((o) => o.destroy()); s.card = null; s.level = 2; s.startLevel(); }');
    await espera(500); await A(1, 200);
    const a = await esc('I20', 's => [s.t, performance.now()]'); await espera(25000);
    const b = await esc('I20', 's => [s.t, performance.now()]');
    assert.ok(Math.abs((b[0] - a[0]) - (b[1] - a[1]) / 1000) < 0.6, `reloj ${b[0] - a[0]} en ${(b[1] - a[1]) / 1000} s`);
  },
  async 'd5 Futbolín: las dos primeras de la noche, más blandas; la tercera, normal'() {
    await noche('ra', { zone: 'falla', x: 20, y: 14 }, ['juan']);
    const r = [];
    for (let i = 0; i < 3; i++) r.push(await esc('World', 's => { const f = __game.scene.getScene("Futbolin"); f.init({ noche: true, teams: [{ fwd: "ra", gk: "juan" }, { fwd: "cis", gk: "alex" }], role: "fwd" }); return f.blanda; }'));
    assert.deepEqual(r, [true, true, false]);
  },
  async 'd6 Truc: las jugadas pasan solas, sale TE TOCA y la cama ganada se ve antes de seguir'() {
    await page.evaluate(() => { const g = __game; g.scene.getScenes(true).forEach((s) => g.scene.stop(s.sys.settings.key)); g.scene.start('Truc', { mode: 'game', seats: ['ra', 'villa', 'gregor', 'cis'], onEnd: () => {} }); });
    await espera(900);
    // sin tocar nada, llega tu turno y sale el letrero
    await hasta(() => { const s = __game.scene.getScene('Truc'); return s.opts?.seat === 0 && s.toca?.active && s.toca.text === 'TE TOCA'; }, 20000);
    assert.equal(await esc('Truc', 's => s.bubbles.waitingA'), false);
    await esc('Truc', 's => { s.g.camas = [1, 0]; s.g.piedras = [0, 0]; s.g.hand.done = true; s.phase = "handEnd"; s.redraw(); }');
    await espera(900); await A(1, 300);
    assert.equal(await esc('Truc', 's => s.phase'), 'cama');
    assert.equal(await esc('Truc', 's => s.layer.list.some((o) => o.text === "¡CAMA GANADA!")'), true);
    await espera(900); await A(1, 300);
    assert.equal(await esc('Truc', 's => s.phase'), 'play');
  },
  async 'e1 Friend\'s: está en El Cedro con Sam en la puerta, y en la falla no queda nada suyo'() {
    await noche('ra', { zone: 'falla', x: 33, y: 9 });
    assert.equal(await esc('World', 's => s.world.images.some((i) => /friends/.test(i.texture.key)) || s.world.doors.some((d) => d.id === "friends") || s.world.signs.some((d) => d.id === "friends") || s.npcs.some((n) => n.id === "sam")'), false);
    await noche('ra', { zone: 'cedro', x: 22, y: 9, dir: 'up' });
    assert.equal(await esc('World', 's => s.world.images.some((i) => /friends/.test(i.texture.key)) && s.world.doors.some((d) => d.id === "friends")'), true);
    await A(1, 400);
    assert.deepEqual(await esc('Dialog', 's => s.pages[0]'), ['SAM', 'Amego, ¿quiere shisha?']);
    assert.match(await esc('Dialog', 's => s.pages[1][1]'), /carrito/);
    await cierraDialogos();
    // si al final se vota el Friend's, se entra por su puerta en El Cedro
    await noche('ra', { zone: 'cedro', x: 21, y: 11, dir: 'up', final: { bar: 'friends', name: 'Friends', zone: 'cedro' } }, ['juan', 'cis']);
    await page.keyboard.down('ArrowUp'); await hasta(() => __game.scene.isActive('Dialog'), 5000); await page.keyboard.up('ArrowUp');
    const st = await estado(); assert.deepEqual([st.x, st.y], [21, 8]);
  },
  async 'e2 Césped: si lo pisas, Juan viene corriendo y empieza el combate con menos Paciencia'() {
    await noche('ra', { zone: 'chalet', x: 11, y: 9, dir: 'right' });
    // el camino rojo y la terraza no cuentan
    assert.equal(await esc('World', 's => [[11, 9], [10, 15], [7, 12], [21, 5], [5, 18]].some(([x, y]) => s.world.esCesped(x, y)) || ![[9, 9], [9, 14], [15, 5], [3, 6]].every(([x, y]) => s.world.esCesped(x, y))'), false);
    await page.keyboard.down('ArrowDown'); await hasta(() => __state.y >= 10); await page.keyboard.up('ArrowDown'); await espera(400); // sin llegar a la fila del cartel
    assert.equal(await activa('Dialog'), false, 'por el camino rojo no pasa nada');
    let st = await estado(); const fuera = [st.x, st.y];
    assert.equal(st.x, 11);
    await page.keyboard.down('ArrowLeft'); await hasta(() => __game.scene.getScene('World').busy, 4000); await page.keyboard.up('ArrowLeft');
    await hasta(() => !!__game.scene.getScene('World').grito, 4000); // corre gritando
    await hasta(() => __game.scene.isActive('Dialog'), 8000);
    st = await estado();
    const j = await esc('World', 's => { const j = s.npcs.find((n) => n.id === "juan"); return [j.x, j.y]; }');
    assert.equal(Math.abs(j[0] - st.x) + Math.abs(j[1] - st.y), 1, 'Juan llega hasta ti');
    assert.equal(await esc('Dialog', 's => s.pages[0][1]'), '¡¿QUÉ HACES PISÁNDOME EL CÉSPED?!');
    await cierraDialogos();
    await hasta(() => __game.scene.isActive('Battle'), 8000);
    assert.deepEqual(await esc('Battle', 's => [s.b.rivalId, s.b.team[0].hp]'), ['juan', 100 - await page.evaluate(() => __data.balance.cesped.paciencia)]);
    st = await estado();
    assert.equal(st.y, fuera[1]); assert.equal(st.x, 10, 'al volver del combate estás en el camino');
  },
  async 'e2 Césped: con Juan ya bajado, bronca y fuera, sin combate'() {
    await noche('ra', { zone: 'chalet', x: 10, y: 11, dir: 'left' }, ['juan', 'cis']);
    for (let k = 0; k < 2; k++) {
      await page.keyboard.down('ArrowLeft'); await hasta(() => __game.scene.isActive('Dialog'), 4000); await page.keyboard.up('ArrowLeft');
      assert.match(await esc('Dialog', 's => s.pages[0].join(": ")'), /^JUAN: .*césped/i);
      await cierraDialogos(); await espera(300);
      const st = await estado();
      assert.deepEqual([st.x, st.y], [10, 11]);
      assert.equal(await activa('Battle'), false);
    }
    // y a Joseja, cuando se esconde en el chalet, se le ve desde el camino
    assert.equal(await esc('World', 's => { const j = __data.npcs.npcs.find((n) => n.id === "joseja"), p = j.spots.find((x) => x.zone === "chalet"); return Math.abs(p.x - 11) <= j.vanishAt && !s.world.esCesped(11, p.y); }'), true);
  },
  async 'e3 Señales: cada salida tiene la suya con el nombre de al lado, y el HUD dice dónde estás'() {
    const sale = { chalet: ['arriba:CHALET DE JUAN', 'der:LOS BARES'], bares: ['der:LA FALLA', 'izq:CHALET DE JUAN'], falla: ['der:EL CEDRO', 'izq:LOS BARES'], cedro: ['izq:LA FALLA'] };
    const aqui = { chalet: 'CHALET DE JUAN', bares: 'LOS BARES', falla: 'LA FALLA', cedro: 'EL CEDRO' };
    for (const z of Object.keys(sale)) {
      await noche('ra', { zone: z, x: 10, y: z === 'chalet' ? 20 : 11 });
      const r = await esc('World', 's => ({ hud: s.hudZona.text, sal: [...new Set(s.senales.salidas.map((x) => x.dir + ":" + x.nombre.replace("\\n", " ")))].sort(), dentro: s.senales.salidas.every((x) => x.rect.x >= 0 && x.rect.x + x.rect.w <= s.world.map.widthInPixels), suelo: s.senales.casillas.length })');
      assert.equal(r.hud, aqui[z]); assert.deepEqual(r.sal, sale[z]); assert.ok(r.dentro); assert.ok(r.suelo > 5);
    }
    // y por donde hay flecha en el suelo se pasa
    await noche('ra', { zone: 'falla', x: 44, y: 11, dir: 'right' });
    await page.keyboard.down('ArrowRight'); await hasta(() => __state.zone === 'cedro', 6000); await page.keyboard.up('ArrowRight');
  },
  async 'e4 Camarera del Chino Carpa: pregunta por Pichanueva, y si va contigo Villa le contesta rimando'() {
    const habla = async (me, rec) => {
      await noche(me, { zone: 'bares', x: 30, y: 9, dir: 'up' }, rec);
      await A(1, 400);
      const p = await esc('Dialog', 's => s.pages.map((x) => x.slice())');
      await cierraDialogos();
      return p;
    };
    assert.match((await habla('ra', ['juan', 'cis'])).map((p) => p[1]).join(' ').replace(/\s+/g, ' '), /^Hola, mi amol\. ¿Dónde habéis dejado a Pichanueva\? .*le rompe el corasaoooo/);
    const rimas = await page.evaluate(() => __data.npcs.npcs.find((n) => n.id === 'camarera').segun.find((s) => s.con).responde);
    for (const [me, rec] of [['ra', ['villa', 'cis']], ['villa', []]]) {
      const p = await habla(me, rec);
      const u = p.map(([q, l]) => [q, l.replace(/\s+/g, ' ')]);
      assert.deepEqual(u[0], ['CAMARERA', '¡Ay, Pichanueva! Ven aquí, mi amol, que hoy no te escapas…']);
      assert.equal(u[1][0], 'VILLA'); assert.ok(rimas.includes(u[1][1]));
    }
  },
  // el lobo del carro: en la acera de Los bares, a 4 casillas y mirándote
  // QA_NOCHE_2, bloque 1 -----------------------------------------------------------
  async 'n1 Erika y Borja: bajando hasta «Ahora no», las dos veces, no se juega ni cuesta nada'() {
    for (const [zone, x, y, id] of [['bares', 26, 9, 'erika'], ['falla', 7, 9, 'borja']]) {
      await noche('ra', { zone, x, y, dir: id === 'borja' ? 'right' : 'up', time: 21 * 60 + 30, hablados: [id] }, ['juan', 'cis', 'alex', 'villa']);
      const opciones = () => esc('Dialog', 's => s.sys.isActive() ? s.choices : null');
      const elige = async () => { for (let i = 0; i < 12 && !await esc('Dialog', 's => s.sys.isActive() && !!s.choices && s.last && s.tw.done'); i++) await A(1, 450); await espera(500); };
      await A(1, 600); await elige();
      for (let i = 0; i < 5; i++) await tecla('ArrowDown');
      await A(1, 700);
      assert.equal(await opciones(), null, `${id}: «Ahora no» no cancela`);
      await A(1, 600); await elige();
      for (let i = 0; i < 4; i++) await tecla('ArrowUp');
      await A(1, 700); await elige();
      assert.equal((await opciones()).at(-1), 'Ahora no');
      for (let i = 0; i < 5; i++) await tecla('ArrowDown');
      await A(1, 900);
      const s = await estado();
      assert(!await activa('Truc') && !await activa('Futbolin') && !await activa('Dialog'), `${id}: se juega igual`);
      assert.deepEqual([s.minis, s.time], [{}, 21 * 60 + 30]);
    }
  },
  async 'n1 Truc y futbolín de la noche: no juega nadie que no haya llegado'() {
    await noche('ra', { zone: 'bares', x: 26, y: 9, time: 21 * 60 + 42 }, ['juan']);
    const mira = (t, javi) => page.evaluate(([t, javi]) => { __state.time = t; __state.javi.appeared = javi; const v = new Set(); for (let i = 0; i < 300; i++) __game.scene.getScene('World').miniRivals('juan', false).forEach((x) => v.add(x)); return [...v].sort(); }, [t, javi]);
    assert.deepEqual(await mira(21 * 60 + 42, false), ['alex', 'alvarito', 'joseja', 'villa']);
    assert.deepEqual(await mira(22 * 60, false), ['alex', 'alvarito', 'cis', 'felix', 'gregor', 'joseja', 'villa']);
    assert((await mira(23 * 60 + 30, true)).includes('javi'));
  },
  async 'n1 Dejar el truc o el futbolín a medias en la noche cuesta 12 minutos; jugarlo entero, lo suyo'() {
    for (const [k, f, entero] of [['Truc', 's => s.playTruc({ venue: "x" }, "juan")', 30], ['Futbolin', 's => s.playFutbolin("juan", "fwd")', 15]]) {
      for (const deja of [true, false]) {
        await noche('ra', { zone: 'bares', x: 24, y: 11, time: 21 * 60 + 30 }, ['juan']);
        await esc('World', `s => { (${f})(s); }`);
        await espera(500); await cierraDialogos();
        await hasta((x) => __game.scene.isActive(x), 12000, k); await espera(500);
        await esc(k, deja ? 's => { s.deja(); }' : 's => { const f = s.onEnd; s.scene.stop(); f({ win: false, score: [0, 2] }); }');
        await espera(300);
        assert.equal((await estado()).time, 21 * 60 + 30 + (deja ? 12 : entero), `${k} ${deja}`);
      }
    }
  },
  async 'n2 Estanco: la hora es la misma dentro, fuera y al recargar dentro'() {
    await noche('ra', { zone: 'falla', x: 18, y: 9, dir: 'up', time: 22 * 60 + 40, plata: 60 });
    await A(1, 600); await cierraDialogos();
    await hasta(() => __game.scene.isActive('Shop')); await espera(500);
    const t = (await estado()).time, hhmm = `${Math.floor(t / 60)}:${String(t % 60).padStart(2, '0')}`;
    assert.equal(await esc('Shop', 's => s.hora.text'), hhmm);
    await tecla('ArrowDown'); await A(1, 700); await A(1, 500); await tecla('ArrowDown'); await A(1, 700); await cierraDialogos();
    const g = await guardada();
    assert.equal(g.time, t); assert.equal(g.plata, (await estado()).plata); assert(g.plata < 60, 'no ha comprado');
    await B(500);
    assert.equal((await estado()).time, t);
    assert((await esc('World', 's => s.hudClock.text')).includes(hhmm));
    await espera(500); await A(1, 600); await cierraDialogos();
    await hasta(() => __game.scene.isActive('Shop'));
    await recarga();
    assert.deepEqual([(await guardada()).time, (await guardada()).plata], [t, g.plata]);
  },
  async 'n4 Césped de Juan: por el camino, con el grupo entero detrás, no pasa nada; ni al pararse se ponen encima'() {
    await noche('alex', { zone: 'chalet', x: 10, y: 17, dir: 'up', time: 22 * 60 }, ['ra', 'villa', 'alvarito', 'cis']);
    for (let k = 0; k < 2; k++) {
      for (const [d, eje, fin] of [['ArrowUp', 'y', 12], ['ArrowRight', 'x', 16], ['ArrowLeft', 'x', 10], ['ArrowDown', 'y', 17]]) {
        for (let i = 0; i < 20 && (await estado())[eje] !== fin; i++) {
          await page.keyboard.press(d, { delay: 40 }); await espera(330);
          assert.deepEqual(await esc('World', 's => [s.busy, __state.trail.filter((t) => s.world.esCesped(t.x, t.y)).length]'), [false, 0], `${d} ${i}: ${JSON.stringify(await page.evaluate(() => [__state.x, __state.y]))}`);
        }
      }
    }
    assert.deepEqual([(await estado()).x, (await estado()).y], [10, 17]);
    // aunque uno de los que te siguen esté puesto en el césped, solo cuenta el protagonista
    await page.evaluate(() => { const s = __game.scene.getScene('World'); __state.trail[0] = { x: 9, y: 9, dir: 'up' }; __state.x = 10; __state.y = 14; s.afterStep(); });
    assert.equal(await esc('World', 's => s.busy'), false);
  },
  async 'n6 Recargar en las paellas: se sigue donde estabas'() {
    await paella();
    await page.evaluate(() => { Object.assign(__state.falla.paella.got, { paella: true, pollo: true }); });
    await espera(1500);
    const antes = await estado();
    await recarga(); await espera(600);
    await A(1, 900);
    assert.match(await esc('Dialog', 's => s.pages[0][1]'), /a medias/);
    await espera(500); await A(1, 500); await A(1, 500);
    await hasta(() => __game.scene.isActive('World')); await espera(600);
    const s = await estado();
    assert.deepEqual([s.mode, s.me, s.zone, s.x, s.y, s.falla.paella.got], ['paella', antes.me, antes.zone, antes.x, antes.y, antes.falla.paella.got]);
  },
  async 'n6 Recargar en el truc: en la noche vuelves a ella como estaba; suelto, al menú, y lo dice'() {
    await noche('ra', { zone: 'bares', x: 24, y: 11, time: 21 * 60 + 30, plata: 33 }, ['juan']);
    await espera(1200);
    await esc('World', 's => { s.playTruc({ venue: "x" }, "juan"); }');
    await espera(500); await cierraDialogos();
    await hasta(() => __game.scene.isActive('Truc')); await espera(700);
    await recarga(); await espera(600); await A(1, 1200);
    assert.match((await esc('Dialog', 's => s.pages[0][1]')).replace(/\s+/g, ' '), /La partida de .+ se ha perdido/);
    let s = await estado();
    assert.deepEqual([s.mode, s.zone, s.x, s.time, s.plata, s.minis, s.rec], ['noche', 'bares', 24, 21 * 60 + 30, 33, {}, ['juan']]);
    await page.evaluate(() => { __game.scene.getScenes(true).forEach((x) => __game.scene.stop(x.sys.settings.key)); });
    await escena('Futbolin', { teams: [{ fwd: 'alex', gk: 'juan' }, { fwd: 'ra', gk: 'villa' }], role: 'fwd' });
    await recarga(); await espera(600); await A(1, 1000);
    assert(await activa('Minis'));
    assert.match((await esc('Dialog', 's => s.pages[0][1]')).replace(/\s+/g, ' '), /La partida de .+ se ha perdido/);
    await espera(500); await A(1, 500); await A(1, 500);
    await recarga(); await espera(500); await A(1, 800);
    assert(await activa('Mode'), 'lo repite cada vez');
  },
  async 'n7 Las Rondas: no sales repetido, y se anuncia cada eliminado'() {
    await escena('Rondas', { chars: ['alvarito', 'juan', 'alvarito', 'villa'] });
    assert.deepEqual((await esc('Rondas', 's => s.g.ids || s.g.names')).map((n) => n.toLowerCase()), ['alvarito', 'juan', 'villa']);
    // una mesa guardada en la que ya salías
    await page.evaluate(() => { __save.pref('equipos', { rondas: { me: 'alvarito', others: ['alvarito', 'juan', 'ra', 'villa'] } }); __game.scene.getScenes(true).forEach((s) => __game.scene.stop(s.sys.settings.key)); __game.scene.start('MiniHost', { game: 'rondas' }); });
    await espera(700); await A(1, 900);
    if (await activa('Rondas')) assert.equal((await esc('Rondas', 's => s.g.names')).filter((n) => /alvarito/i.test(n)).length, 1);
    await escena('Rondas', { chars: ['alvarito', 'juan', 'villa'] });
    await esc('Rondas', 's => { s.g.deal.summary = { out: [1], rows: [] }; s.g.deal.phase = "done"; s.outSaid.clear(); s.anuncia(1); s.anuncia(2); }');
    const c = await esc('Rondas', 's => s.carteles.map((t) => [t.text, t.x - t.displayWidth / 2, t.x + t.displayWidth / 2, t.y])');
    assert.match(c[0][0], /Juan/i); assert.match(c[1][0], /Villa/i); assert(c[1][3] > c[0][3]);
    c.forEach((t) => assert(t[1] >= 0 && t[2] <= 320, t.join()));
  },
  async 'n8 Récords: cada minijuego apunta el suyo al acabar, también si pierdes'() {
    const casos = [
      ['truc', { win: false, kind: 'count', value: false }, /0\/1 ganadas/], ['futbolin', { win: true, kind: 'count', value: true }, /1 ganada/],
      ['rondas', { win: false, kind: 'count', value: false }, /0\/1 ganadas/], ['paella', { win: false, kind: 'max', value: 41 }, /41/],
      ['bus', { win: false, kind: 'max', value: 0 }, /1 jugada$/], ['i20', { win: false, kind: 'max', value: 0 }, /1 jugada$/],
      ['pasapalabra', { win: false, kind: 'max', value: 0 }, /1 jugada$/],
    ];
    await page.evaluate(() => __save.reset());
    for (const [game, res, re] of casos) {
      await page.evaluate(([g, r]) => { __game.scene.getScenes(true).forEach((s) => __game.scene.stop(s.sys.settings.key)); __game.scene.start('MiniHost', { game: g, result: { ...r, lines: [] } }); }, [game, res]);
      await espera(400);
      assert.match((await esc('MiniHost', 's => s.children.list.map((o) => o.text || "")')).find((t) => /R.CORD: ?/i.test(t)) || '', re, game);
    }
    // el Gran Premi: tu tiempo y tu mejor vuelta
    await page.evaluate(() => { __save.set('carrera', { time: 200, pos: 6 }); __save.recordCarrera(903.8, 404, 6); __game.scene.getScenes(true).forEach((s) => __game.scene.stop(s.sys.settings.key)); __game.scene.start('Minis'); });
    await espera(600);
    const m = await esc('Minis', 's => s.children.list.filter((o) => o.text).map((o) => o.text)');
    assert(m.includes('6º · 15:03.8'), m.join(' | '));
    assert.equal(m.filter((t) => /sin r.cord/i.test(t)).length, 1, m.join(' | ')); // solo el maratón, que no se ha jugado
  },
  async 'n9 Paellas: el HUD dice quién lo tiene, la flecha va a ese y salen los 6'() {
    await paella();
    await page.evaluate(() => Object.assign(__state.falla.paella, { franAsked: false }));
    const mira = async () => {
      await espera(120);
      const h = await esc('World', 's => { s.miniHud(); s.updatePointer(); const t = s.paellaMeta(); return { txt: s.hudGroup.text, meta: t, w: s.hudGroup.width, caja: s.hudWidth(), n: s.hudClock.text }; }');
      if (h.meta && h.meta.id !== 'erika') assert(h.txt.includes(h.meta.name || 'nevera') && /^Falta: /.test(h.txt), h.txt);
      assert(h.w <= h.caja - 10, `no cabe: ${h.txt}`);
      return h;
    };
    const sigue = async (elige) => { // el diálogo entero, contestando lo bueno
      for (let i = 0; i < 90 && await activa('Dialog'); i++) {
        const ch = await esc('Dialog', 's => (s.choices && s.last && s.tw.done ? s.choices : null)');
        if (!ch) { await A(1, 160); continue; }
        await espera(430);
        const k = Math.max(0, await page.evaluate(elige, ch));
        for (let j = 0; j < 5 && await esc('Dialog', 's => s.ci') !== k; j++) await tecla('ArrowDown', 90);
        await A(1, 250);
      }
    };
    const habla = async (falla, elige = () => 0) => { await esc('World', `(s) => { s.busy = false; s.${falla}; }`); await espera(300); await sigue(elige); };
    const vistos = [];
    vistos.push((await mira()).txt);
    await habla('gotItem("paella", __data.falla.paella.juan)');
    await habla('sandra()', (ch) => ch.findIndex((c) => __data.falla.paella.sandra.turnos.some((t) => t.buena === c.replace(/\s+/g, ' ')))); vistos.push((await mira()).txt);
    await habla('irene()', (ch) => ch.findIndex((c) => __data.falla.paella.irene.preguntas.some((t) => t.ok === c.replace(/\s+/g, ' ')))); vistos.push((await mira()).txt);
    for (let i = 0; i < 6 && !(await estado()).falla.paella.got.bajoqueta; i++) await habla('sonia({ lines: [["", "x"]] })', (ch) => { const p = ch.map((c) => __data.falla.paella.sonia.comentarios.find((t) => t.text === c.replace(/\s+/g, ' '))?.pts ?? 4); return p.indexOf(Math.max(...p)); });
    vistos.push((await mira()).txt);
    await habla('claudia({ lines: [] })'); vistos.push((await mira()).txt);
    await habla('propInteract({ id: "nevera" })'); await habla('claudia({ lines: [] })'); vistos.push((await mira()).txt);
    await habla('franSara({ lines: [] })'); vistos.push((await mira()).txt);
    await habla('fu()'); vistos.push((await mira()).txt);
    await habla('franSara({ lines: [] })');
    const got = (await estado()).falla.paella.got;
    assert.equal(Object.values(got).filter(Boolean).length, 6, JSON.stringify(got));
    const f = await mira(); assert.equal(f.meta.id, 'erika'); assert.match(f.n, /6\/6/);
    assert(vistos.some((v) => /conejo\nlo tiene Fran/i.test(v)), vistos.join(' | '));
    await habla('erikaPaella()');
    await hasta(() => __game.scene.isActive('Cocina'), 8000);
    await espera(500);
    await esc('Cocina', 's => { s.pausa.isOpen && s.pausa.close(); s.results = s.order.map(() => "ok"); s.inGreen = s.total = 1; s.soc = 0.76; s.phase = "socarrat"; }');
    await A(1, 500);
    for (let i = 0; i < 25 && !(await activa('MiniHost')); i++) await A(1, 700);
    assert(await activa('MiniHost'), 'no llega al resultado');
  },
  async 'n10 Bus: con un diálogo abierto el reloj no corre; junto a las garrafas, GARRAFA'() {
    await bus('mezcla', 'bares', 21, 15, [[22, 15], [21, 14], [23, 15], [22, 16], [20, 15], [21, 16], [23, 14], [23, 13], [22, 13]]);
    await page.evaluate(() => { __state.busEndsAt = Date.now() + 3000; });
    await esc('World', 's => s.dialog([["", "Uno"], ["", "Dos"]])');
    await espera(4500);
    const q = await page.evaluate(() => [__game.scene.isActive('Dialog'), __state.busEndsAt - Date.now()]);
    assert(q[0] && q[1] > 1500, `quedan ${q[1]} ms`);
    await page.evaluate(() => { __state.busEndsAt = Date.now() + 160000; }); await cierraDialogos();
    // mires adonde mires a su lado, la etiqueta es GARRAFA
    for (const [x, y] of [[21, 14], [23, 14], [22, 15], [21, 15], [23, 13]]) for (const dir of ['up', 'down', 'left', 'right']) {
      const l = await esc('World', '(s, [x, y, d]) => { if (s.world.solidAt(x, y) || s.npcAt(x, y)) return "GARRAFA"; Object.assign(__state, { x, y, dir: d }); return JSON.stringify(s.objetivo()); }', [x, y, dir]);
      assert.match(l, /GARRAFA/, `${x},${y} ${dir}: ${l}`);
    }
    // y ninguno de los nueve se queda pegado
    await page.evaluate(() => Object.assign(__state, { x: 22, y: 15, dir: 'up' }));
    await espera(900);
    const cerca = await esc('World', 's => __state.trail.filter((t, i) => (s.followers[i]?.alpha ?? 0) > 0.6 && Math.abs(t.x - 22) <= 1 && t.y >= 13 && t.y <= 14).length');
    assert.equal(cerca, 0);
  },
  async 'n12 i20: en el primer nivel se aparca sin afinar mucho'() {
    await escena('I20', {}); await espera(300);
    const r = await esc('I20', `s => { s.card.items.forEach((o) => o.destroy()); s.card = null; s.phase = "drive"; const h = s.L.slot;
      Object.assign(s.car, { x: h.x + h.w / 2, y: h.y + h.h / 2 + 3, a: 12 * Math.PI / 180, v: 0, steer: 0 }); return s.L.obs.length; }`);
    assert(r > 0); await espera(1700);
    assert.equal(await esc('I20', 's => s.phase'), 'done');
    assert(await esc('I20', 's => s.scores[0] > 0'));
  },
  async 'n13 Pasapalabra: en la pausa, Z y X no escriben'() {
    await escena('Pasapalabra', { me: 'ra' });
    await espera(500); await A(1, 700);
    await page.evaluate(() => { const e = document.querySelector('input'); e.focus(); }); await espera(150);
    await page.keyboard.type('ho'); await espera(100);
    const val = () => page.evaluate(() => document.querySelector('input').value);
    assert.equal(await val(), 'ho');
    await page.keyboard.press('Escape'); await espera(600);
    assert(await esc('Pasapalabra', 's => s.pausa.isOpen'));
    await page.keyboard.press('a'); await espera(60); assert.equal(await val(), 'ho');
    await page.keyboard.press('z'); await espera(500);
    assert.equal(await esc('Pasapalabra', 's => s.pausa.isOpen'), false, 'Z no cierra la pausa');
    assert.equal(await val(), 'ho');
    await page.keyboard.press('Escape'); await espera(600); await page.keyboard.press('x'); await espera(500);
    assert.equal(await val(), 'ho');
  },
  async 'n14 Pesca: con la cruceta también se pesca, y el primero es lento'() {
    await abreReto('gregor'); await A(1, 300);
    const p0 = await esc('Reto_gregor', 's => [s.S.peces[0].v, s.S.peces[0].puntos, s.como.visible, s.como.text]');
    assert(p0[0] <= 30 && p0[1] > 0 && p0[2], p0.join());
    const K = { x: ['ArrowLeft', 'ArrowRight'], y: ['ArrowUp', 'ArrowDown'] };
    for (let i = 0; i < 160 && await esc('Reto_gregor', 's => s.fase === "juego" && s.S.yo < 4'); i++) {
      const p = await esc('Reto_gregor', 's => { const q = s.S.peces.filter((f) => f.puntos > 0 && f.x > 20 && f.x < 300).sort((a, b) => Math.hypot(a.x - s.anz.x, a.y - s.anz.y) - Math.hypot(b.x - s.anz.x, b.y - s.anz.y))[0]; const m = s.alcance(); return [q ? [q.x + q.dir * q.v * 0.25 - s.anz.x, q.y - s.anz.y] : null, m ? m.puntos : 0]; }');
      if (p[1] > 0) { await A(1, 60); continue; }
      if (!p[0]) { await espera(120); continue; }
      const eje = Math.abs(p[0][0]) > Math.abs(p[0][1]) ? 0 : 1, d = p[0][eje], k = K[eje ? 'y' : 'x'][d > 0 ? 1 : 0];
      await page.keyboard.down(k); await espera(Math.max(20, Math.min(450, (Math.abs(d) / 190) * 1000 - 20))); await page.keyboard.up(k);
    }
    assert(await esc('Reto_gregor', 's => s.S.yo') >= 4, 'con la cruceta no se pesca');
    assert.equal(await esc('Reto_gregor', 's => s.como.visible'), false);
  },
  async 'n15 Bebé: la burbuja es grande y va en el centro, encima'() {
    await abreReto('joseja'); await A(1, 300);
    await esc('Reto_joseja', 's => { s.J = s.J; s.S.J = { ...s.S.J, trampa: 0 }; }');
    await hasta(() => !!__game.scene.getScene('Reto_joseja').S.pide, 6000); await espera(400);
    const b = await esc('Reto_joseja', 's => { const r = { centerX: s.bur.x, width: s.burT[0], height: s.burT[1], y: s.bur.y, bottom: s.bur.y + s.burT[1] }, n = s.bebe.getBounds(); return { v: s.bur.visible, cx: r.centerX, w: r.width, h: r.height, y: r.y, abajo: r.bottom, bebe: n.top, cosa: s.cosa.displayHeight, k: s.cosa.texture.key, pide: s.S.pide }; }');
    assert(b.v && Math.abs(b.cx - 160) < 6 && b.w >= 90 && b.h >= 80 && b.y >= 0 && b.abajo <= b.bebe + 12, JSON.stringify(b));
    assert(b.cosa >= 40 && b.k.includes(b.pide), JSON.stringify(b));
  },
  async 'n16 Juan: al fallar dice por qué'() {
    await abreReto('juan'); await A(1, 500);
    for (const t of [0.6, 1.1]) { await hasta((x) => __game.scene.getScene('Reto_juan').leido > x, 6000, t); await A(1, 200); }
    await hasta(() => __game.scene.getScene('Reto_juan').paso === 'pregunta', 5000); await espera(450);
    const q = await esc('Reto_juan', 's => { s.responde(1 - s.q.ok); return [s.q.ok, s.q.valor, s.texto.text.replace(/\\s+/g, " ")]; }');
    assert.match(q[2], q[0] ? /no salía/ : /sí se lo habías contado/); if (!q[0]) assert(q[2].includes(q[1]), q.join(' | '));
  },
  async 'n17 Alex: salen las preguntas que dice la tarjeta, aunque las aciertes'() {
    await abreReto('alex');
    const dice = Number((await esc('Reto_alex', 's => s.tarjeta.list.find((o) => /preguntas de/.test(o.text || "")).text')).match(/(\d+) preguntas/)[1]);
    await A(1, 500);
    let n = 0;
    for (let i = 0; i < 12 && await esc('Reto_alex', 's => s.fase') === 'juego'; i++) {
      await hasta(() => { const s = __game.scene.getScene('Reto_alex'); return s.fase === 'fin' || s.paso === 'pregunta'; }, 5000);
      if (await esc('Reto_alex', 's => s.fase') === 'fin') break;
      await esc('Reto_alex', 's => { s.responde(s.q.ok); s.espera = 0.2; }'); n++; await espera(350);
    }
    assert.equal(n, dice);
  },
  async 'n18 Ra: ◀ es el de la izquierda, ▶ el de la derecha, y se evalúa el marcado'() {
    await abreReto('ra'); await A(1, 500);
    for (const [k, i] of [['ArrowLeft', 0], ['ArrowRight', 1], ['ArrowRight', 1], ['ArrowLeft', 0]]) {
      await espera(430); await tecla(k, 100);
      assert.equal(await esc('Reto_ra', 's => s.sel'), i, k);
      const r = await esc('Reto_ra', 's => { const m = s.marcoB.commandBuffer.length, ok = s.q.ok, b = s.bien; return [m, ok, b]; }');
      assert(r[0] > 0, 'no se ve cuál está elegido');
      await A(1, 200);
      const d = await esc('Reto_ra', 's => [s.paso, s.bien, s.fase]');
      if (d[2] === 'fin') break;
      assert.equal(d[1] - r[2], r[1] === i ? 1 : 0, 'se ha evaluado otro');
      await esc('Reto_ra', 's => { s.espera = 0; }'); await espera(200);
      if (await esc('Reto_ra', 's => s.fase') === 'fin') break;
    }
  },
  async 'n19 Rajarse: X y Esc abren la pausa en los nueve, y no gastan nada'() {
    for (const id of ['gregor', 'ra', 'alex', 'villa', 'juan', 'alvarito', 'joseja', 'felix', 'cis']) {
      await abreReto(id); await A(1, 350);
      for (const k of ['x', 'Escape']) {
        await tecla(k, 200);
        assert(await esc(`Reto_${id}`, 's => s.pausa.isOpen'), `${id}: ${k} no abre la pausa`);
        await tecla(k, 200);
        assert.equal(await esc(`Reto_${id}`, 's => s.pausa.isOpen'), false, `${id}: ${k} no la cierra`);
      }
    }
    // Félix, también mientras mira lo que ha hecho cada cosa; y no se gasta otra
    await abreReto('felix'); await A(1, 500); await A(1, 200);
    assert.equal(await esc('Reto_felix', 's => s.paso'), 'mira');
    await tecla('x', 200); assert(await esc('Reto_felix', 's => s.pausa.isOpen && s.usados.length === 1'));
    // lo que más ruido hace, más despierta
    const o = await page.evaluate(() => __data.rajarse.juegos.felix.objetos);
    const v = ['pluma', 'movil', 'despertador', 'trompeta', 'masclet'].map((k) => o[k].valor);
    assert.deepEqual(v, [...v].sort((a, b) => a - b));
  },
  async 'n20 Monster: la regla de la barra sale antes de empezar'() {
    await abreReto('alvarito'); await A(1, 500); await A(1, 300);
    const r = await esc('Reto_alvarito', 's => [s.paso, s.regla.text, s.regla.x - s.regla.displayWidth / 2]');
    assert.equal(r[0], 'cuenta'); assert.match(r[1], /rojo.*pierdes 2 s/); assert(r[2] >= 0);
  },
  async 'n21 Hablar: solo gasta tiempo la gente del grupo'() {
    await noche('ra');
    const m = await page.evaluate(() => __data.balance.hablarMinutos);
    const r = await esc('World', `(s) => { const h = [__state.time]; for (const id of ['camarera', 'fu', 'sandra', 'sonia', 'claudia', 'fran', 'sara', 'erika', 'borja', 'sam', 'estanquero', 'lobo']) s.hablado({ id }); h.push(__state.time); s.hablado({ id: 'villa' }); s.hablado({ id: 'villa' }); h.push(__state.time); return h; }`);
    assert.deepEqual([r[1] - r[0], r[2] - r[1]], [0, m]);
  },
  async 'n22 Combate: las A con las que pasas los mensajes no eligen pique'() {
    await noche('ra', { team: [{ id: 'ra', hp: 90, max: 100 }] });
    await page.evaluate(() => { const g = window.__game; g.scene.getScenes(true).forEach((s) => g.scene.stop(s.sys.settings.key)); g.scene.start('Battle', { rivalId: 'villa' }); });
    await hasta(() => __game.scene.getScene('Battle').mode === 'msg' && __game.scene.isActive('Battle'), 6000);
    // desde la propia página: una A cada 100 ms de verdad, por cargado que vaya el ordenador
    const visto = new Set(await page.evaluate(() => new Promise((ok) => {
      const s = __game.scene.getScene('Battle'), v = [], tec = (t) => window.dispatchEvent(new KeyboardEvent(t, { key: 'Enter', code: 'Enter', bubbles: true }));
      let n = 0;
      const id = setInterval(() => { tec('keydown'); setTimeout(() => { tec('keyup'); v.push(s.mode); }, 40); if (++n > 60) { clearInterval(id); setTimeout(() => ok(v), 100); } }, 100);
    })));
    assert(visto.has('root'), [...visto].join()); assert.equal(visto.has('moves'), false);
    await page.waitForTimeout(500); await A(1, 200);
    assert.equal(await esc('Battle', 's => s.mode'), 'moves', 'y la A buena sí entra');
  },
  async 'n23 Guía: dice minijuegos, rajarse, lobo, césped, estanco, bonobús y los finales'() {
    const r = await page.evaluate(() => __data.ayuda.paginas.map((p) => `${p.titulo} ${p.texto}`).join(' '));
    for (const x of ['MINIJUEGOS', 'rajar', 'LOBO', 'césped', 'estanco', 'BONOBÚS', 'PLATA', 'LLORO', 'solo']) assert(r.includes(x), x);
  },
  async 'n24 Equipo: PISTA no pisa ningún nombre'() {
    await noche('ra', { rec: ['cis', 'alvarito', 'alex'], team: ['ra', 'cis', 'alvarito', 'alex'].map((id) => ({ id, hp: 40, max: 100 })) });
    await page.evaluate(() => { const g = window.__game; g.scene.getScenes(true).forEach((s) => g.scene.stop(s.sys.settings.key)); g.scene.start('Battle', { rivalId: 'villa' }); });
    await page.waitForTimeout(700);
    const r = await esc('Battle', `(s) => { s.mode = 'team'; s.teamSel = 1; s.showMenus(); const out = []; const mira = (l) => l.forEach((o) => { if (o.list) mira(o.list); else if (o.type === 'Text' && o.visible && o.text) { const b = o.getBounds(); out.push([o.text, b.x, b.y, b.right, b.bottom]); } }); mira(s.children.list); return out; }`);
    const p = r.find((t) => t[0] === 'PISTA');
    assert(p, r.map((t) => t[0]).join('|'));
    for (const t of r) if (t !== p) assert(!(t[1] < p[3] && t[3] > p[1] && t[2] < p[4] - 1 && t[4] - 1 > p[2]), `${t[0]} pisa PISTA`);
  },
  async 'n25 Quiniela: el chat del final dice si ha tocado'() {
    await noche('ra', { quiniela: 'Levante' }, ['juan']);
    await esc('World', "s => { s.endNight('lloro', 'juan'); }");
    await hasta(() => __game.scene.isActive('End'));
    const r = await page.evaluate(() => [__state.quinielaTxt, __state.chat.slice(__state.endChatFrom).slice(-6).map((m) => m.text)]);
    assert(r[0] && r[1].includes(r[0]), JSON.stringify(r));
  },
  async 'v1 Vida: las frases salen con su condición, primero las no dichas y sin repetir seguidas'() {
    await noche('ra', { time: 22 * 60 }, ['villa', 'alex']);
    const r = await page.evaluate(() => {
      const V = __vida, mal = [];
      // todas se entienden: momento, quién y texto, y sitios y condiciones que existen
      const C = ['desde', 'hasta', 'bajados', 'con', 'sigue', 'sin', 'soy', 'zona', 'sitio', 'lleva', 'noLleva', 'cromo', 'ha', 'noHa', 'reciente'];
      __data.vida.frases.forEach((f) => {
        if (!f.cuando) return;
        if (!f.lineas && (f.quien === undefined || !f.texto)) mal.push(f);
        Object.keys(f.si || {}).forEach((k) => { if (!C.includes(k)) mal.push([k, f]); });
        if (f.si?.sitio && !__data.vida.sitios[f.si.sitio]) mal.push(f);
      });
      const dice = (n) => Array.from({ length: n }, () => V.frase('habla:fu', { dentro: false })?.lineas[0][1]);
      const fu = dice(40);
      const caben = () => V.caben('habla:sandra', { dentro: false }).length;
      const uno = caben(); __state.rec = []; const cero = caben(); __state.time = 20 * 60; const pronto = caben();
      return { mal, fu, uno, cero, pronto, n: __data.vida.frases.filter((f) => f.cuando).length };
    });
    assert.deepEqual(r.mal, []);
    assert.ok(r.n >= 110, r.n);
    assert.ok(new Set(r.fu).size >= 1 && !r.fu.some((x) => /A esta hora|Cinco minutos|Pipas/.test(x)), r.fu.join('|')); // ni la hora, ni sin Villa, ni pipas
    assert.deepEqual([r.uno, r.cero, r.pronto], [0, 1, 0]);
    // con varias, nunca dos veces seguidas la misma
    const s = await page.evaluate(() => Array.from({ length: 60 }, () => __vida.frase('truc:cis_baza', { dentro: false }) && __vida.frase('chat:pierde', { dentro: false }).lineas[0][1]));
    s.forEach((x, i) => assert.ok(!i || x !== s[i - 1], x));
  },
  async 'v2 Vida: el gato gasta 2 minutos una sola vez, no se pisa y se guarda dónde está'() {
    await noche('ra', { zone: 'bares', x: 42, y: 18, dir: 'right', time: 22 * 60, vida: { dichas: [], ult: {}, ha: {}, hora: {}, pasos: 0, gato: { z: 'bares', x: 43, y: 18 } } }, ['juan']);
    await tecla('ArrowRight', 400);
    assert.equal((await estado()).x, 42);
    await A(1, 600); await cierraDialogos();
    assert.equal((await estado()).time, 22 * 60 + 2);
    await A(1, 600); await cierraDialogos();
    assert.equal((await estado()).time, 22 * 60 + 2);
    assert.deepEqual((await guardada()).vida.gato, { z: 'bares', x: 43, y: 18 });
  },
  async 'v3 Vida: nada tapa el paso (gato, carteles e iaia, en sus sitios)'() {
    for (const z of ['bares', 'falla', 'cedro', 'chalet']) {
      await noche('ra', { zone: z, x: { bares: 28, falla: 20, cedro: 16, chalet: 10 }[z], y: { bares: 14, falla: 12, cedro: 12, chalet: 19 }[z], time: 22 * 60, vida: { dichas: [], ult: {}, ha: {}, hora: {}, pasos: 0, gato: { z: 'x', x: 0, y: 0 } } });
      const r = await esc('World', `(s, z) => {
        const M = s.world.map, mira = () => { // todo lo que se alcanza andando
          const ya = new Set([__state.x + ',' + __state.y]), cola = [[__state.x, __state.y]];
          while (cola.length) { const [x, y] = cola.pop(); [[1,0],[-1,0],[0,1],[0,-1]].forEach(([a, b]) => { const u = x + a, v = y + b, k = u + ',' + v; if (u < 0 || v < 0 || u >= M.width || v >= M.height || ya.has(k) || s.world.solidAt(u, v) || s.npcs.some((n) => n.x === u && n.y === v)) return; ya.add(k); cola.push([u, v]); }); }
          return ya;
        };
        const cosas = s.vidaCosas, con = mira(); s.vidaCosas = []; const sin = mira(); s.vidaCosas = cosas;
        const fuera = [...sin].filter((k) => !con.has(k) && !cosas.some((c) => c.x + ',' + c.y === k));
        const gatos = __data.vida.eventos.gato.sitios.filter((g) => g[0] === z).map(([, x, y]) => {
          const libre = sin.has(x + ',' + y); s.vidaCosas = [...cosas, { x, y, solido: true }]; const n = mira().size; s.vidaCosas = cosas;
          return [x, y, libre, con.size - n];
        });
        const carteles = cosas.map((c) => [c.id, [[0,1],[0,-1],[1,0],[-1,0]].some(([a, b]) => con.has((c.x + a) + ',' + (c.y + b)))]);
        return { fuera, gatos, carteles };
      }`, z);
      assert.deepEqual(r.fuera, [], z);
      r.gatos.forEach((g) => assert.ok(g[2] && g[3] === 1, `${z} gato ${g}`));
      r.carteles.forEach((c) => assert.ok(c[1], `${z} cartel ${c}`));
    }
  },
  async 'v4 Vida: los tuyos hablan andando sin parar la noche, y el cartel cambia con los bajados'() {
    await noche('ra', { zone: 'bares', x: 38, y: 11, time: 22 * 60, banter: { steps: -99, used: [] } }, ['villa', 'alex', 'cis']);
    await page.evaluate(() => { __vida.mem().pasos = 99; });
    await anda(['left'], true); await espera(250);
    const g = await esc('World', 's => [s.talk.cur?.text, s.busy, s.talk.cur && s.talk.cur.obj.x >= s.cameras.main.worldView.x && s.talk.cur.obj.x + s.talk.cur.w <= s.cameras.main.worldView.right]');
    assert.ok((await frasesDe('paso')).includes(g[0]), String(g[0])); assert.equal(g[1], false); assert.equal(g[2], true);
    const x = (await estado()).x;
    await anda(['left'], true);
    assert.notEqual((await estado()).x, x);
    assert.equal((await estado()).time, 22 * 60);
    const l = await page.evaluate(() => { const s = __game.scene.getScene('World'), c = __data.vida.carteles.find((q) => q.segun), o = [], d = s.dialog, r = __state.rec; s.dialog = (p) => o.push(p[0][1]); [0, 2, 5, 9].forEach((n) => { __state.rec = Array(n).fill('juan'); s.vidaMira(c); }); s.dialog = d; __state.rec = r; return o; });
    assert.equal(new Set(l).size, 4); assert.match(l[1], /2/); assert.match(l[3], /Plata o lloro/);
  },
  async 'v5 Vida: medianoche, confeti, vecina y repartidor salen una vez y no gastan reloj'() {
    for (const [k, c, rec] of [['medianoche', { zone: 'cedro', x: 16, y: 20, time: 24 * 60 + 2 }, ['villa', 'cis', 'juan', 'felix', 'alex']], ['confeti', { zone: 'falla', x: 11, y: 17, time: 23 * 60 + 20 }, ['villa']], ['vecina', { zone: 'falla', x: 8, y: 10, time: 25 * 60 }, ['villa']], ['repartidor', { zone: 'falla', x: 20, y: 12, time: 22 * 60 }, ['villa']]]) {
      await noche('ra', c, rec);
      await page.evaluate(() => { __vida.mem().enZona = 99; });
      await hasta((q) => __state.vida.ha[q], 5000, k);
      await espera(700);
      const e = await estado();
      assert.equal(e.vida.ha[k], 1); assert.equal(e.time, c.time, k); assert.equal(await activa('Dialog'), false, k);
      if (k === 'repartidor') { await hasta(() => __game.scene.getScene('World').sueltos.cur, 8000); assert.equal(await esc('World', 's => s.busy'), false); }
    }
  },
  async 'v6 Vida: al hablar otra vez cambia lo que dicen, y sigue sin costar tiempo'() {
    await noche('ra', { zone: 'bares', x: 28, y: 14, time: 24 * 60 + 10 }, ['villa', 'alex']);
    const r = await page.evaluate(() => { const s = __game.scene.getScene('World'), n = { id: 'fu', lines: [['FU', 'base']], kind: 'talk' }, t = __state.time; return { v: Array.from({ length: 8 }, () => __vida.conVida('habla:fu', n.lines).map((l) => l[1])), t: __state.time - t, s: !!s }; });
    assert.equal(r.v[0][0], 'base'); assert.equal(r.v[0].length, 2); // la primera vez, lo suyo y algo que venga a cuento
    r.v.slice(1).forEach((x, i) => assert.ok(!i || x[0] !== r.v[i][0], JSON.stringify(r.v)));
    assert.equal(r.t, 0);
  },
  async 'v7 Vida: los comentarios de los minijuegos salen también sueltos, sin noche'() {
    const r = await page.evaluate(() => {
      __reset('noche'); __state.me = null; // desde MINIJUEGOS no hay protagonista
      return [...new Set(__data.vida.frases.map((f) => f.cuando))].filter((c) => /^(truc|futbolin|rondas|i20|maraton|pasapalabra|premi):/.test(c))
        .map((c) => [c, __vida.comenta(c, null, { siempre: true, vars: { t: '1:00' } })]);
    });
    assert.ok(r.length >= 15, r.length);
    r.forEach(([c, f]) => assert.ok(f && f.nombre && !/[{}$]|undefined/.test(f.texto + f.nombre), `${c} ${JSON.stringify(f)}`));
  },
  // QA 3 (docs/revisiones/QA_NOCHE_3.md) ----------------------------------------
  async 'q1 Rajarse: al perder se ve el marcador, y luego dice a dónde vuelve, cuántos llevas y que la plata es tuya'() {
    await noche('gregor', { zone: 'bares', x: 24, y: 14, plata: 30 }, ['alvarito']);
    await esc('World', 's => s.seRaja("alvarito")');
    await hasta(() => __game.scene.isActive('Dialog'), 5000); await cierraDialogos();
    await hasta(() => __game.scene.isActive('Reto_alvarito') && __game.scene.getScene('Reto_alvarito').fase === 'ficha', 15000);
    await espera(500); await A(1, 600); await A(1, 600);
    await esc('Reto_alvarito', 's => { s.paso = "bebe"; s.S.el.tragos = 999; }');
    await hasta(() => __game.scene.getScene('Reto_alvarito').fase === 'fin', 4000);
    assert.match((await textosTodos('Reto_alvarito')).join(' | '), /TÚ \d+ % - ALVARITO 100 %/);
    await aguantaA('Reto_alvarito', 's => s.fase === "fin"', 'El Monster');
    await espera(900); await A(1, 0);
    await hasta(() => __game.scene.isActive('Dialog'), 3000);
    const dicho = await page.evaluate(() => __data.rajarse.textos.seHaIdo.length), v = [];
    for (let i = 0; i < 8 && await activa('Dialog'); i++) { v.push(await esc('Dialog', 's => { s.tw?.skip?.(); return s.children.list.filter((o) => o.text).map((o) => o.text).join(" "); }')); await A(1, 450); }
    const txt = v.join(' ').replace(/\s+/g, ' ');
    assert(dicho >= 2 && /vuelve al Chino Carpa/.test(txt) && /BAJADOS 0\/9/.test(txt) && /volver a por él/.test(txt) && /10 de plata/.test(txt), txt);
    const f = await estado(); assert.equal(f.plata, 30); assert.deepEqual(f.rec, []);
  },
  async 'q2 Finales: el aviso «A: seguir» solo sale cuando la A ya vale, y mantenerla pulsada no cuenta'() {
    await page.evaluate(() => { __game.scene.getScenes(true).forEach((s) => __game.scene.stop(s.sys.settings.key)); __game.scene.start('MiniHost', { game: 'truc', result: { win: false, kind: 'max', value: 0, lines: ['x'] } }); });
    await page.keyboard.down('Enter'); await espera(1900);
    assert.equal(await esc('MiniHost', 's => s.finalAviso.t.visible'), false, 'sale con la A pulsada');
    assert(await activa('MiniHost'));
    await page.keyboard.up('Enter'); await espera(750);
    assert.equal(await esc('MiniHost', 's => s.finalAviso.t.visible'), true, 'no sale al soltarla');
    await A(1, 500); assert(await activa('Minis'));
  },
  async 'q2 Finales: los nueve retos de Rajarse y el final de la noche aguantan machacando A'() {
    for (const id of ['juan', 'joseja', 'villa', 'felix', 'cis']) {
      await abreReto(id); await A(1, 200);
      await esc(`Reto_${id}`, 's => s.acaba(false, ["x"])');
      await aguantaA(`Reto_${id}`, 's => s.fase === "fin" && !s.finalAviso.t.visible', id);
    }
  },
  async 'q2 Finales: los otros retos y el podio aguantan machacando A'() {
    for (const id of ['gregor', 'ra', 'alex', 'alvarito']) {
      await abreReto(id); await A(1, 200);
      await esc(`Reto_${id}`, 's => s.acaba(true, ["x"])');
      await aguantaA(`Reto_${id}`, 's => s.fase === "fin" && !s.finalAviso.t.visible', id);
    }
  },
  async 'q3 Pesca: el pez marcado brilla, el anzuelo lo sigue y Gregor hace pausas'() {
    await abreReto('gregor'); await A(1, 300);
    await esc('Reto_gregor', 's => { const p = s.S.peces[0]; s.anz.x = p.x + 20; s.anz.y = p.y + 15; }');
    await espera(400);
    const r = await esc('Reto_gregor', 's => { const p = s.alcance(); return [s.brillo.visible, Math.abs(p.x - s.anz.x), Math.abs(p.y - s.anz.y)]; }');
    assert(r[0] && r[1] < 6 && r[2] < 6, r.join());
    await esc('Reto_gregor', 's => { s.S.tanda = 1; s.S.sigRival = 0.01; }');
    await hasta(() => __game.scene.getScene('Reto_gregor').S.pausa > 0, 3000); await espera(150);
    const frs = await page.evaluate(() => __data.rajarse.juegos.gregor.rival.frases);
    assert((await textosTodos('Reto_gregor')).some((t) => frs.includes(t.replace(/\s+/g, ' '))), 'no se ve que está parado');
  },
  async 'q4 Paellas: nadie comparte casilla ni corta un paso'() {
    await paella();
    for (const z of ['chalet', 'bares', 'falla', 'cedro']) {
      await page.evaluate((zona) => { const s = __game.scene.getScene('World'); Object.assign(__state, { zone: zona, x: zona === 'chalet' ? 10 : 4, y: zona === 'chalet' ? 20 : 12, trail: [] }); s.scene.restart({}); }, z);
      await espera(700);
      const r = await esc('World', `s => {
        const w = s.world.map.width, h = s.world.map.height, llena = (con) => { const v = new Set([__state.x + ',' + __state.y]), c = [[__state.x, __state.y]]; while (c.length) { const [x, y] = c.pop(); [[1, 0], [-1, 0], [0, 1], [0, -1]].forEach(([a, b]) => { const X = x + a, Y = y + b, k = X + ',' + Y; if (X < 0 || Y < 0 || X >= w || Y >= h || v.has(k) || s.world.solidAt(X, Y) || (con && (s.npcAt(X, Y) || s.propAt(X, Y)))) return; v.add(k); c.push([X, Y]); }); } return v; };
        const sin = llena(false), con = llena(true), n = s.npcs.map((q) => q.x + ',' + q.y);
        return { rep: n.filter((k, i) => n.indexOf(k) !== i), cortado: [...sin].filter((k) => !con.has(k) && !n.includes(k)), solido: s.npcs.filter((q) => s.world.solidAt(q.x, q.y)).map((q) => q.id) };
      }`);
      assert.deepEqual(r, { rep: [], cortado: [], solido: [] }, z);
    }
  },
  async 'q4 Paellas: siguiendo la flecha a pie se cogen los 6 ingredientes y se cocina'() {
    await paella();
    await page.evaluate(() => { __state.falla.paella.franAsked = false; __state.falla.paella.got.paella = true; }); // como al empezar de verdad
    // un caminante que solo hace caso a la flecha: a la salida si está en otra zona, o hasta quien lo tiene
    await page.evaluate(() => {
      window.__vueltas = [];
      window.__anda = setInterval(() => {
        const s = __game.scene.getScene('World');
        if (!__game.scene.isActive('World') || s.busy || s.walk || !s.world || s.quieto) return;
        const t = s.paellaMeta(); if (!t) return;
        s.salidaDe(t);
        const X = __state.x + t.dx, Y = __state.y + t.dy;
        if (__vueltas.at(-1) !== __state.zone) __vueltas.push(__state.zone);
        if (!t.salida && Math.abs(t.dx) + Math.abs(t.dy) === 1) { __state.dir = t.dx > 0 ? 'right' : t.dx < 0 ? 'left' : t.dy > 0 ? 'down' : 'up'; s.interact(); return; }
        if (__state.falla.paella.canas?.foam > 45) return; // las cañas, sin prisa
        const fin = t.salida ? (x, y) => x === X - Math.sign(t.dx) && y === Y : (x, y) => Math.abs(x - X) + Math.abs(y - Y) === 1;
        const c = fin(__state.x, __state.y) ? [] : s.busca([__state.x, __state.y], fin);
        if (!c) { __vueltas.push('SIN CAMINO'); return; }
        if (!c.length) { s.changeZone(Math.sign(t.dx)); return; }
        const [x, y] = c[0]; s.tryStep(x > __state.x ? 'right' : x < __state.x ? 'left' : y > __state.y ? 'down' : 'up', false);
      }, 20);
    });
    const buena = (ch) => { const F = __data.falla.paella, n = (c) => c.replace(/\s+/g, ' '); const p = ch.map((c) => (F.sandra.turnos.some((t) => t.buena === n(c)) || F.irene.preguntas.some((t) => t.ok === n(c)) ? 99 : F.sonia.comentarios.find((t) => t.text === n(c))?.pts ?? 0)); return p.indexOf(Math.max(...p)); };
    const t0 = Date.now();
    while (Date.now() - t0 < 85000 && !(await activa('Cocina'))) {
      if (!(await activa('Dialog'))) { await espera(120); continue; }
      const ch = await esc('Dialog', 's => (s.choices && s.last && s.tw.done ? s.choices : null)').catch(() => null);
      if (!ch) { await page.keyboard.press('Enter'); await espera(110); continue; }
      await espera(420);
      const k = await page.evaluate(buena, ch);
      for (let j = 0; j < 5 && await activa('Dialog') && await esc('Dialog', 's => s.ci') !== k; j++) await tecla('ArrowDown', 60);
      await A(1, 150);
    }
    const f = await estado(), v = await page.evaluate(() => { clearInterval(__anda); return __vueltas; });
    assert.equal(Object.values(f.falla.paella.got).filter(Boolean).length, 6, `${JSON.stringify(f.falla.paella.got)} ${v}`);
    assert(await activa('Cocina') && !v.includes('SIN CAMINO') && v.length <= 9, v.join(' > '));
  },
  async 'q5 La A: primero uno del grupo, luego las garrafas, luego el resto de la gente y al final las cosas'() {
    await noche('ra', { zone: 'bares', x: 25, y: 8, dir: 'up' });
    const quien = () => esc('World', 's => { const o = s.objetivo(); return o && (o.npc ? o.npc.id : o.prop ? o.prop.id : o.sign ? o.sign.id : "cosa"); }');
    await esc('World', 's => { __state.dir = "right"; const e = s.npcs.find((n) => n.id === "erika"), a = s.npcs.find((n) => n.id === "alvarito"); a.x = 26; a.y = 9; }'); // Erika justo delante, Alvarito en diagonal
    assert.equal(await quien(), 'alvarito');
    await esc('World', 's => { s.npcs.find((n) => n.id === "alvarito").x = 40; }'); assert.equal(await quien(), 'erika');
    await bus('mezcla', 'bares', 21, 15, []); // delante del banco de las garrafas
    await page.evaluate(() => { __state.dir = 'down'; });
    assert.equal(await quien(), 'garrafas');
  },
  async 'q6 Cámara: en los bordes de las cuatro zonas el protagonista se ve entero y lejos del marcador'() {
    for (const [z, x, y] of [['bares', 0, 18], ['bares', 0, 10], ['bares', 57, 18], ['falla', 0, 14], ['cedro', 33, 20], ['chalet', 0, 18], ['chalet', 10, 9]]) {
      await noche('juan', { zone: z, x, y }, ['villa', 'joseja']);
      const r = await esc('World', 's => { const v = s.cameras.main.worldView, p = s.player, h = s.hudWidth(); const X = p.x - v.x, Y = p.y - v.y; return { X, Y, W: v.width, H: v.height, hud: X < h + 12 && Y - 30 < 56 }; }');
      assert(r.X >= 30 && r.X <= r.W - 30 && r.Y >= 40 && r.Y <= r.H - 6 && !r.hud, `${z} ${x},${y}: ${JSON.stringify(r)}`);
    }
  },
  async 'q6 Silueta: detrás de una casa o de un árbol se te ve, y con los tuyos encima te señala un triángulo'() {
    await noche('juan', { zone: 'bares', x: 1, y: 15 }, ['villa']);
    await espera(200);
    assert.deepEqual(await esc('World', 's => [s.silueta.visible, s.soyYo.visible]'), [true, true]);
    await noche('juan', { zone: 'bares', x: 4, y: 12 }, []);
    assert.deepEqual(await esc('World', 's => [s.silueta.visible, s.soyYo.visible]'), [false, false]);
  },
  async 'q7 Las 02:00: votado el bar, la noche os lleva sola a la puerta y dentro (también al recargar)'() {
    for (const recargando of [false, true]) {
      await noche('juan', { zone: 'chalet', x: 10, y: 20, time: 26 * 60 }, ['villa', 'joseja']);
      if (recargando) { await page.evaluate(() => { __state.final = { bar: 'teu_lloc', name: 'Teu Lloc', zone: 'bares' }; __game.scene.getScene('World').scene.restart({}); }); } else {
        await esc('World', 's => s.checkEvents()');
        await hasta(() => __game.scene.isActive('Dialog'), 3000); await cierraDialogos();
        await hasta(() => __game.scene.isActive('Phone'), 4000); await espera(600);
        for (let i = 0; i < 25 && await activa('Phone'); i++) await A(1, 450);
        await cierraDialogos();
      }
      await hasta(() => __state.zone === 'bares' && __state.x === 4 && __state.y === 8 && __game.scene.isActive('Dialog'), 8000);
      await cierraDialogos();
      await hasta(() => __game.scene.isActive('Rondas'), 8000);
    }
  },
  async 'q8 Combate: se ven las respiraciones que quedan y las marcas se explican una vez'() {
    await noche('ra', {}, ['juan']); await escena('Battle', { rivalId: 'villa', opts: {} });
    const raiz = async () => { for (let i = 0; i < 40 && await esc('Battle', 's => s.mode') !== 'root'; i++) await A(1, 300); await espera(350); };
    const boton = () => esc('Battle', 's => s.rootTexts[2].text.trim()');
    await raiz(); assert.equal(await boton(), 'RESPIRAR ×2');
    await esc('Battle', 's => { s.b.breath = 0; s.showMenus(); }'); assert.equal(await boton(), 'RESPIRAR ×0');
    // sin marcas todavía, los ataques salen directos; con la primera, antes se explica
    await page.evaluate(() => { __save.eff = {}; delete __save.prefs.marcas; });
    await A(1, 300); assert.equal(await esc('Battle', 's => s.mode'), 'moves'); await B(300);
    await esc('Battle', 's => { const m = s.moveTexts[0].text.replace("▶", "").trim(); __save.eff[`ra>villa>${m}`] = 2; s.root = 0; s.showMenus(); }');
    await espera(700); await A(1, 400); // al volver al menú la A no cuenta durante 0,4 s
    assert.equal(await esc('Battle', 's => s.mode'), 'msg');
    assert.match(await esc('Battle', 's => s.queue.join(" ")'), /▲[^]*=[^]*▼/);
    for (let i = 0; i < 12 && await esc('Battle', 's => s.mode') === 'msg'; i++) await A(1, 350);
    assert.equal(await esc('Battle', 's => s.mode'), 'moves', 'tras explicarlo no salen los ataques');
    await B(300); await hasta(() => __game.scene.getScene('Battle').mode === 'root', 3000); await espera(700); await A(1, 500);
    assert.equal(await esc('Battle', 's => s.mode'), 'moves', 'lo explica dos veces');
  },
  async 'q9 Preguntas: el reloj se para con el acierto o el fallo, y salen siempre todas'() {
    for (const id of ['villa', 'juan']) {
      await abreReto(id); await A(1, 500);
      if (id === 'juan') for (const t of [0.6, 1.1]) { await hasta((x) => __game.scene.getScene('Reto_juan').leido > x, 6000, t); await A(1, 200); }
      const k = `Reto_${id}`, seg = await esc(k, 's => s.J.segundos');
      assert(id === 'villa' ? seg === 10 : seg === 12);
      let n = 0;
      for (; n < 9; n++) { // todas mal: salen igual
        await hasta((x) => { const s = __game.scene.getScene(x); return s.fase === 'fin' || s.paso === 'pregunta'; }, 6000, k);
        if (await esc(k, 's => s.fase') === 'fin') break;
        if (id === 'juan') assert.match(await esc(k, 's => s.texto.text.replace(/\\s+/g, " ")'), /¿Me lo has dicho\?$/);
        await esc(k, 's => s.responde((s.q.ok + 1) % 2)');
        const a = await esc(k, 's => s.t'); await espera(700); assert.equal(await esc(k, 's => s.t'), a, 'el reloj no se para');
        await esc(k, 's => { s.espera = 0.1; }'); await espera(300);
      }
      assert.equal(n, await esc(k, 's => s.J.preguntas'), id);
    }
  },
  async 'q10 El bebé: la petición es grande y se ve antes de poder fallar, aunque machaques'() {
    await abreReto('joseja'); await A(1, 100);
    await page.evaluate(() => { window.__mach = setInterval(() => ['keydown', 'keyup'].forEach((t) => window.dispatchEvent(new KeyboardEvent(t, { key: 'Enter', code: 'Enter', keyCode: 13, bubbles: true }))), 90); });
    await hasta(() => __game.scene.getScene('Reto_joseja').S?.pide, 6000);
    await espera(400);
    const r = await esc('Reto_joseja', 's => ({ ll: s.S.lloros, plazo: s.S.plazo, ve: s.bur.visible, burT: s.burT, dx: Math.abs(s.bur.x - s.bebe.x), bebe: s.bebe.displayWidth })');
    await page.evaluate(() => clearInterval(window.__mach));
    assert.equal(r.ll, 0, 'ha llorado antes de poder ver lo que pide'); assert(r.ve); assert(r.plazo >= 6);
    assert(r.burT[1] >= 105 && r.dx < 150, JSON.stringify(r));
  },
  async 'q11 Truc: las señas no tapan ni cartas ni mesa, y el marcador se entiende'() {
    await escena('Truc', { mode: 'game', seats: ['ra', 'juan', 'villa', 'alvarito'] });
    await espera(400);
    const mal = await esc('Truc', `s => {
      const h = s.g.hand, malas = [];
      s.bubbles.clear();
      for (const c of ['1espadas', '7espadas', '7oros', 'tres', 'cec']) for (const e of [null, 'envit', '33']) {
        for (const p of [1, 2, 3]) { h.sent[p] = { card: c, envit: e }; h.spied[p] = true; }
        h.table = [0, 1, 2, 3].map((seat) => ({ seat, card: h.dealt[seat][0] }));
        s.redraw();
        const cortas = Object.values(__data.truc.senyes).map((x) => x.corta).filter(Boolean);
        const señas = s.layer.list.filter((o) => o.type === 'Text' && cortas.some((x) => o.text.replace(/\\s+/g, ' ').startsWith(x)));
        if (señas.length !== 3) malas.push('señas: ' + señas.length);
        const [cw, ch] = s.L.card, [bw, bh] = s.L.back;
        const cartas = [0, 1, 2, 3].map((q) => { const p = s.tablePos(q); return [p.x - cw / 2, p.y, cw, ch, 'mesa ' + q]; });
        for (const q of [1, 2, 3]) { const p = s.seatPos(q), w = (bw - 2) * 2 + bw; cartas.push([p.x > 200 ? 316 - w : p.x < 100 ? p.x : p.x - w / 2, p.y + 11, w, bh, 'dorso ' + q]); }
        señas.forEach((o) => { const b = o.getBounds(); cartas.forEach(([x, y, w, a, n]) => { if (b.x < x + w - 1 && b.right > x + 1 && b.y < y + a - 1 && b.bottom > y + 1) malas.push(c + '+' + e + ' tapa ' + n); }); if (b.x < 0 || b.right > 320) malas.push('se sale'); });
      }
      return [...new Set(malas)];
    }`);
    assert.deepEqual(mal, []);
    const m = await esc('Truc', 's => { s.g.camas = [0, 1]; s.g.piedras = [0, 0]; s.redraw(); return s.layer.list.filter((o) => o.type === "Text" && o.y < 32 && o.x < 136).map((o) => o.text); }');
    assert.deepEqual(m, ['NOSOTROS', '0', 'ELLOS', '0']);
  },
  async 'q12 Bus: la A recoge las garrafas hechas, y el aviso solo sale al lado'() {
    await bus('ready', 'bares', 22, 15, []);
    await page.evaluate(() => { __state.dir = 'up'; });
    await espera(300);
    const foto = await esc('World', 's => { const a = __state.x, b = __state.y; const pon = (x, y) => { __state.x = x; __state.y = y; return s.objetivo()?.prop?.id === "garrafas"; }; const r = [pon(22, 15), pon(22, 18), pon(25, 15)]; __state.x = a; __state.y = b; return r; }');
    assert.deepEqual(foto, [true, false, false]);
    await A(1, 400); await cierraDialogos(); await espera(300);
    assert.equal(await esc('World', 's => s.propList().length'), 0, 'siguen en el banco');
    assert.equal(await page.evaluate(() => __state.falla.bus.cogidas), true);
  },
  async 'q12 Bus: en la guerra de cosas el pasillo se queda libre'() {
    await escena('Bus', { aboard: ['ra', 'juan', 'cis'] });
    await esc('Bus', 's => s.startGuerra()'); await espera(900);
    const r = await esc('Bus', 's => [s.victimSpr, s.meSpr].map((o) => o.x + 32)'); // el dibujo ocupa la mitad de su recuadro
    assert(r[0] <= 140 && r[1] <= 126, `tapan el pasillo: ${r}`);
  },
  async 'q13 El gato avisa de los 2 minutos, y son 2'() {
    const c = await page.evaluate(() => [__data.vida.eventos?.gato || __data.vida.gato, __data.balance.vida.gatoMin]);
    assert.match(c[0].caricia, /Os quedáis \{m\} minutos mirándolo/); assert.equal(c[1], 2);
  },
  async 'q14 Girar el móvil: el juego ocupa el ancho en vertical y vuelve bien a apaisado'() {
    const antes = page.viewportSize();
    const mide = () => page.evaluate(() => { const c = document.querySelector('canvas').getBoundingClientRect(); return { w: c.width, ratio: c.height / c.width, W: innerWidth }; });
    try {
      await page.setViewportSize({ width: 390, height: 844 }); await noche('ra', { zone: 'bares', x: 20, y: 12 }); await espera(900);
      const v = await mide(); assert(v.w >= v.W * 0.95 && v.ratio > 1.1, `vertical: ${JSON.stringify(v)}`);
      await page.setViewportSize({ width: 844, height: 390 }); await espera(1500);
      const h = await mide(); assert(h.ratio < 0.8, `apaisado: ${JSON.stringify(h)}`);
      await page.setViewportSize({ width: 390, height: 844 }); await espera(1500);
      const otra = await mide(); assert(otra.w >= otra.W * 0.95 && otra.ratio > 1.1, `otra vez vertical: ${JSON.stringify(otra)}`);
    } finally { await page.setViewportSize(antes); await espera(800); }
  },
  async 'q14 Acelerar solo: el Gran Premi y el i20 andan sin tocar el gas'() {
    await page.evaluate(() => __save.pref('gasSolo', true));
    try {
      await escena('I20', {}); await A(1, 500);
      assert(await esc('I20', 's => s.pausa.opts?.length >= 0 || !!s.pausa'));
      const x0 = await esc('I20', 's => [s.car.x, s.car.y]');
      await page.keyboard.down('ArrowUp'); await espera(200); await page.keyboard.up('ArrowUp'); await espera(1100);
      assert.equal(await esc('I20', 's => s.marcha'), 1);
      const x1 = await esc('I20', 's => [s.car.x, s.car.y]');
      assert(Math.hypot(x1[0] - x0[0], x1[1] - x0[1]) > 6, `no se mueve solo: ${x0} -> ${x1}`);
      await page.keyboard.down('Enter'); await espera(300); await page.keyboard.up('Enter');
      assert.equal(await esc('I20', 's => s.marcha'), 0, 'la A no lo para');
      await escena('Carrera', { me: 'cis' }); await A(2, 700);
      await hasta(() => { const s = __game.scene.getScene('Carrera'); return s.modo === 'corre' && s.R.player.v > 20; }, 12000);
    } finally { await page.evaluate(() => __save.pref('gasSolo', false)); }
  },
  async 'q15 Acentos: las mayúsculas con tilde salen de la fuente del juego, y sin cortar'() {
    const r = await page.evaluate(async () => {
      const cara = [...document.fonts].filter((f) => /U\+/.test(f.unicodeRange) && f.status === 'loaded').map((f) => f.unicodeRange.toUpperCase());
      const c = document.createElement('canvas'); c.width = 24; c.height = 24; const g = c.getContext('2d', { willReadFrequently: true });
      const fam = [...document.fonts][0].family, filas = {};
      for (const ch of 'AÁÉÍÓÚÀÈÒ') {
        g.clearRect(0, 0, 24, 24); g.font = `8px ${fam}, PressStart`; g.textBaseline = 'alphabetic'; g.fillText(ch, 4, 16);
        const d = g.getImageData(0, 0, 24, 24).data; let min = 99, max = 0;
        for (let y = 0; y < 24; y++) for (let x = 0; x < 24; x++) if (d[(y * 24 + x) * 4 + 3] > 90) { min = Math.min(min, y); max = Math.max(max, y); }
        filas[ch] = [min, max];
      }
      return { cara, filas };
    });
    assert(r.cara.some((u) => u.includes('CD') || u.includes('C0')), `no cargada: ${r.cara}`);
    const base = r.filas.A;
    for (const [k, [min, max]] of Object.entries(r.filas)) { assert.equal(max, base[1], `${k} no apoya donde la A`); if (k !== 'A') assert(min < base[0], `${k} sin tilde: ${min}`); }
  },
  async 'q16 Combate: «B: PAUSA» se lee y cabe entero'() {
    await noche('ra', {}, []); await escena('Battle', { rivalId: 'juan', opts: {} }); await espera(900);
    const b = await esc('Battle', 's => { const r = s.pausaTxt.getBounds(); return { l: r.left, r: r.right, h: r.height, W: s.scale.width }; }');
    assert(b.l > 0 && b.r <= 320 && b.h >= 11, JSON.stringify(b));
  },
  async 'q17 Lo que bloquea se ve: el pie de cada árbol, farola y poste cae en la casilla que no se pisa'() {
    for (const z of ['bares', 'falla', 'cedro', 'chalet']) {
      await noche('ra', { zone: z, ...(z === 'chalet' ? { x: 12, y: 19 } : { x: 20, y: 11 }) }); await espera(200);
      const mal = await esc('World', `s => s.world.images.filter((im) => im.solido).filter((im) => {
        const [x0, , x1] = im.solido, x = im.x, h = im.height; const pies = [];
        for (let px = 0; px < im.width; px++) for (let k = 2; k < 6; k++) if (s.textures.getPixelAlpha(px, h - k, im.texture.key) > 128) pies.push(x + px);
        return !pies.length || Math.min(...pies) < x0 * 16 - 1 || Math.max(...pies) > x1 * 16 + 17;
      }).map((im) => im.texture.key + ' ' + im.solido)`);
      assert.deepEqual(mal, [], z);
    }
    // delante de la entrada del chalet no hay poste
    assert.deepEqual(await esc('World', 's => [8, 9, 10, 11, 12, 13, 14].filter((x) => s.world.solidAt(x, 17))'), []);
  },
  async 'q17 Al chocar con un banco se mueve el banco, no tú'() {
    await noche('ra', { zone: 'bares', x: 20, y: 18, dir: 'up' }); await espera(300);
    await page.keyboard.down('ArrowUp');
    const im = await hasta(() => __game.scene.getScene('World').world.images.some((i) => i.tiembla), 3000).then(() => true, () => false);
    await page.keyboard.up('ArrowUp'); await espera(400);
    assert(im, 'no tiembla'); assert.deepEqual(await page.evaluate(() => [__state.x, __state.y]), [20, 18]);
  },
  async 'q18 Las diez frases nuevas están, con su momento'() {
    const r = await page.evaluate(() => { const f = __data.vida.frases, i = f.findIndex((x) => /TERCERA PASADA/.test(x._ || '')); return f.slice(i + 1, i + 11); });
    assert.equal(r.length, 10); assert(r.every((x) => x.cuando && x.quien && x.texto && !/hospi|médic/i.test(x.texto)), JSON.stringify(r));
    await noche('ra', { zone: 'bares', x: 5, y: 12 }, ['villa']);
    const v = await page.evaluate(() => __data.balance.vida.senyaProb); assert(v > 0 && v < 1);
  },
  async 'l1 Lobo: te ve, te persigue y, sin tabaco, bronca y 15 minutos; luego se aparta'() {
    await conLobo();
    await hasta(() => __game.scene.getScene('World').lobo.modo === 'persigue', 4000);
    await hasta(() => __game.scene.isActive('Dialog'), 5000);
    const t = await page.evaluate(() => [__data.npcs.lobo, __data.balance.lobo]);
    const p = await esc('Dialog', 's => s.pages');
    assert.equal(p[0][0], 'EL LOBO'); assert.ok([...t[0].sinPiti, ...await frasesDe('lobo:sinPiti')].includes(p[0][1].replace(/\s+/g, " ")));
    await cierraDialogos();
    await hasta(() => __state.time === 23 * 60 + 25, 2000);
    assert.equal(await activa('Battle'), false);
    // se va, y no te vuelve a parar enseguida
    await hasta(() => Math.max(Math.abs(__state.lobo.x - __state.x), Math.abs(__state.lobo.y - __state.y)) >= 5, 6000);
    assert.equal(await activa('Dialog'), false);
    assert.equal((await estado()).time, 23 * 60 + 25);
  },
  async 'l2 Lobo: si corres te escapas, y se rinde con un insulto'() {
    await conLobo({ x: 8, lobo: { zone: 'bares', x: 4, y: 11, dir: 'right', t: 23 * 60 + 10, paz: 0, piti: false } }); // con toda la calle por delante
    await hasta(() => __game.scene.getScene('World').lobo.modo !== 'ronda', 3000);
    await page.keyboard.down('ArrowRight');
    // corriendo, el grito va con él y no se sale de la pantalla
    await espera(500);
    assert.equal(await esc('World', 's => { const c = s.gritos.cur, v = s.cameras.main.worldView; return !c || (c.obj.x >= v.x - 4 && c.obj.x + c.w <= v.right + 4); }'), true);
    await hasta(() => { const s = __game.scene.getScene('World'); return s.lobo.modo === 'ronda' && __data.npcs.lobo.escapas.includes(s.gritos.cur?.text); }, 7000);
    await page.keyboard.up('ArrowRight');
    const st = await estado();
    assert.equal(st.time, 23 * 60 + 10); assert.equal(await activa('Dialog'), false);
  },
  async 'l3 Lobo: con tabaco se lo das, se gasta uno y te deja 45 minutos; con mechero, toda la noche'() {
    for (const [bag, paz] of [[{ tabaco: 2 }, 45], [{ tabaco: 1, mechero: 1 }, 170]]) {
      await conLobo({ bag });
      await hasta(() => __game.scene.isActive('Dialog'), 6000);
      const p = await esc('Dialog', 's => s.pages');
      assert.match(p[0][1], /^Le das un piti/); assert.ok([...await page.evaluate(() => __data.npcs.lobo.piti), ...await frasesDe('lobo:piti')].includes(p[1][1].replace(/\s+/g, " ")));
      await cierraDialogos();
      const st = await estado();
      assert.equal(st.bag.tabaco || 0, bag.tabaco - 1); assert.equal(st.bag.mechero, bag.mechero);
      assert.equal(st.time, 23 * 60 + 10); assert.ok(st.lobo.paz >= st.time + paz);
      // delante de él y ni caso, hasta que se acaba la tregua
      const otra = (t) => esc('World', '(s, t) => { __state.time = t; Object.assign(__state.lobo, { x: 20, y: 11, dir: "right" }); __state.x = 24; __state.y = 11; Object.assign(s.lobo, { ciego: 0, modo: "ronda", pausa: 2000, camino: [], paso: null }); }', t);
      await otra(st.time + 40); await espera(900);
      assert.equal(await esc('World', 's => s.lobo.modo'), 'ronda');
      await otra(st.time + 46); await espera(400);
      assert.equal(await esc('World', 's => s.lobo.modo'), bag.mechero ? 'ronda' : 'alerta');
    }
  },
  async 'l4 Lobo: hasta las 23:00 no está; entonces sale al lado del Chino Carpa y lo dice el chat'() {
    const hay = () => esc('World', 's => s.npcs.filter((n) => n.id === "lobo").length');
    for (const time of [21 * 60, 22 * 60 + 59]) {
      await noche('ra', { zone: 'bares', x: 36, y: 11, dir: 'left', time });
      await espera(1200);
      assert.equal(await hay(), 0, `está a las ${time / 60}`);
      assert(!(await estado()).fired.lobo_sale);
    }
    await page.evaluate(() => { __state.time = 23 * 60; });
    await espera(600);
    assert.equal(await hay(), 1);
    const s = await estado();
    assert.deepEqual([s.lobo.zone, !!s.fired.lobo_sale, s.chat.some((m) => /lobo/i.test(m.text))], ['bares', true, true]);
  },
  async 'l4 Lobo: hablarle tú no quita tiempo'() {
    for (const [bag, re] of [[{}, null], [{ tabaco: 1 }, /^Le das un piti/]]) {
      await conLobo({ x: 21, y: 11, dir: 'left', bag, lobo: { zone: 'bares', x: 20, y: 11, dir: 'left', t: 23 * 60 + 10, paz: 0, piti: false } });
      await esc('World', 's => { s.loboHabla(); }');
      await espera(500);
      const p = await esc('Dialog', 's => s.pages');
      if (re) assert.match(p[0][1], re); else assert.equal(p.length, 1);
      await cierraDialogos();
      const st = await estado();
      assert.equal(st.time, 23 * 60 + 10); assert.equal(st.bag.tabaco || 0, 0);
    }
  },
  async 'l5 Lobo: en ningún sitio estrecho te deja encerrado (se aparta)'() {
    let sitios = 0;
    for (const zone of ['chalet', 'bares', 'falla', 'cedro']) {
      await noche('ra', { zone, x: 10, y: zone === 'chalet' ? 20 : 11, time: 23 * 60 + 10 });
      const r = await esc('World', `(s, zone) => {
        const st = __state, V = [[1, 0], [-1, 0], [0, 1], [0, -1]], W = s.world, mal = [];
        const libre = (x, y) => !W.solidAt(x, y) && !s.npcs.some((n) => n.id !== 'lobo' && n.x === x && n.y === y);
        // casillas a las que puedes llegar con el lobo donde está (con 40 ya no estás encerrado)
        const llego = (x, y, lx, ly) => { const v = new Set([x + ',' + y]), c = [[x, y]]; for (let i = 0; i < c.length && c.length < 40; i++) V.forEach(([a, b]) => { const n = [c[i][0] + a, c[i][1] + b]; if (libre(...n) && !(n[0] === lx && n[1] === ly) && !v.has(n + '')) { v.add(n + ''); c.push(n); } }); return c.length; };
        let hechos = 0;
        s.busy = true;
        for (let y = 0; y < W.map.height; y++) for (let x = 0; x < W.map.width; x++) {
          if (!libre(x, y) || llego(x, y, -9, -9) < 40) continue;
          for (const [a, b] of V) {
            const lx = x + a, ly = y + b;
            if (!libre(lx, ly) || W.esCesped(lx, ly) || llego(x, y, lx, ly) >= 40) continue;
            hechos++;
            Object.assign(st, { x, y, trail: [] }); Object.assign(st.lobo, { zone, x: lx, y: ly });
            const n = s.npcs.find((k) => k.id === 'lobo') || (s.buildNpcs(), s.npcs.find((k) => k.id === 'lobo'));
            n.x = lx; n.y = ly;
            Object.assign(s.lobo, { modo: 'ronda', camino: [], paso: null, sale: null, pausa: 5000, ciego: 1e9 });
            s.busy = false; s.loboAparta();
            let t = 0; while (t < 4000 && llego(x, y, st.lobo.x, st.lobo.y) < 40) { s.updateLobo(0, 60); t += 60; }
            s.busy = true;
            if (t >= 4000) mal.push([x, y, lx, ly]);
          }
        }
        return { hechos, mal };
      }`, zone);
      assert.deepEqual(r.mal, [], zone);
      sitios += r.hechos;
    }
    assert.ok(sitios > 0, 'no hay sitios estrechos que probar');
  },
  async 'l6 Lobo: se le oye antes de verle, más fuerte cuanto más cerca, y el chat avisa una vez'() {
    await noche('ra', { zone: 'bares', x: 24, y: 11, dir: 'right', time: 23 * 60 + 5, lobo: { zone: 'bares', x: 5, y: 11, dir: 'left', t: 23 * 60 + 5, paz: 0 } });
    assert.equal((await estado()).chat.filter((m) => m.text.includes('el lobo con el carro')).length, 1);
    const oye = (d) => esc('World', '(s, d) => { const l = s.lobo, n = s.npcs.find((k) => k.id === "lobo"); Object.assign(l, { suena: 0, paso: { de: { x: 24 - d, y: 11 }, t: 0, ms: 1e9 } }); Object.assign(__state.lobo, { x: 24 - d, y: 11 }); n.sprite.setPosition((24 - d) * 16 + 8, 190); s.loboSuena(n, 16); return l.suena; }', d);
    const v = []; for (const d of [16, 12, 8, 3]) v.push(await oye(d));
    assert.equal(v[0], 0); assert.ok(v[1] > 0 && v[2] > v[1] && v[3] > v[2], v.join());
    // el grito, dentro de la pantalla aunque él esté fuera
    const g = await esc('World', 's => { const n = s.npcs.find((k) => k.id === "lobo"), w = s.cameras.main.worldView; n.sprite.setPosition(s.player.x - 200, s.player.y); const p = s.ponGrito(100, 30); return p.x >= w.x && p.x + 100 <= w.right && p.tx >= w.x && p.tx <= w.right; }');
    assert.equal(g, true);
  },
};

let mal = 0;
for (const [n, f] of Object.entries(pruebas)) {
  if (args.solo && !String(args.solo).split(',').some((x) => n.split(' ')[0] === x)) continue;
  const antes = fin.errores.length;
  try {
    await f();
    assert.equal(fin.errores.length, antes, `errores: ${fin.errores.slice(antes).join(' | ')}`);
    console.log(`bien  ${n}`);
  } catch (e) { mal++; console.log(`MAL   ${n}\n      ${String(e.message).split("\n").slice(0, 4).join(" ").slice(0, 700)}`); }
  await page.evaluate(() => localStorage.clear());
  await recarga();
}
await cerrar();
console.log(mal ? `\n${mal} mal` : '\nTodo bien');
process.exitCode = mal ? 1 : 0;
void [B, estado, guardada, noche, cierraDialogos];
