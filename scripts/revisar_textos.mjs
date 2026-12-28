// Todo se pasa tres veces: en el iPhone 13, en un móvil estrecho de 360 px y en un ordenador apaisado de 1920×960. La parte «Frases» mete todas las frases de los
// JSON en su cuadro (combate, diálogos, avisos, chat, estanco, truc) y falla si alguna no se lee entera.
// Prueba automática de los textos: recorre las pantallas principales del modo noche y de los minijuegos en tamaño
// iPhone 13 y comprueba que ningún texto se sale del lienzo ni de su caja y que no hay dos textos pisándose.
// Uso: npm run revisar:textos            (compila, levanta una vista previa y la recorre)
//      npm run revisar:textos -- url=http://localhost:5199/plata-o-lloro/   (contra una ya levantada)
//      ... solo=Truc   (solo las pantallas cuyo nombre contiene "Truc")     ... fotos=carpeta (guarda capturas)   ... ancho=360 alto=640 (solo ese tamaño)
// Necesita Playwright con Chromium (npm i -g playwright && npx playwright install chromium).
// Sale con código 1 si encuentra algo.
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { abrir, cerrar, args, direccion } from './navegador.mjs';

const { page, fin } = await abrir({ dispositivo: args.dispositivo || 'iPhone 13' });
// la otra pasada, a la vez: un móvil de 360 de ancho
let estrecho = null, dicho = '';
if (!args.ancho && !args.alto && !args.dispositivo) {
  const p = spawn(process.execPath, [fileURLToPath(import.meta.url), ...process.argv.slice(2).filter((a) => !/^(url|fotos)=/.test(a)), `url=${direccion()}`, 'ancho=360', 'alto=640']);
  p.stdout.on('data', (d) => { dicho += d; }); p.stderr.on('data', (d) => { dicho += d; });
  // y otra, en un ordenador apaisado
  const q = spawn(process.execPath, [fileURLToPath(import.meta.url), ...process.argv.slice(2).filter((a) => !/^(url|fotos)=/.test(a)), `url=${direccion()}`, 'dispositivo=ordenador', 'ancho=1920', 'alto=960']);
  let dq = '';
  q.stdout.on('data', (d) => { dq += d; }); q.stderr.on('data', (d) => { dq += d; });
  estrecho = Promise.all([new Promise((ok) => p.on('close', ok)), new Promise((ok) => q.on('close', ok))]).then(([a, b]) => { dicho += `\n--- en un ordenador de 1920×960 ---\n${dq}`; return a || b; });
}

// ---------- dentro de la página: buscar textos que se salen ----------
await page.evaluate(() => {
  const g = window.__game;
  const W = 320;
  const T = 1.5; // margen en píxeles del juego
  // órdenes de los Graphics de Phaser y cuántos números lleva detrás cada una
  const FILL_RECT = 3, FILL_STYLE = 7;
  const NARGS = { 0: 7, 1: 0, 2: 0, 3: 4, 4: 2, 5: 2, 6: 3, 7: 2, 8: 0, 9: 0, 10: 6, 11: 6, 14: 0, 15: 0, 16: 2, 17: 2, 18: 1, 21: 6, 22: 5 };
  const inkOf = (t, m) => { // lo que ocupa de verdad la letra (la fuente deja 1 px vacío a la derecha y abajo)
    const s = t.style, p = t.padding;
    const w = t.width - p.left - p.right - 1, h = t.height - p.top - p.bottom - 1;
    const x0 = -t.displayOriginX + p.left, y0 = -t.displayOriginY + p.top;
    const a = m.transformPoint(x0, y0), b = m.transformPoint(x0 + w, y0 + h);
    void s;
    return { x: Math.min(a.x, b.x), y: Math.min(a.y, b.y), w: Math.abs(b.x - a.x), h: Math.abs(b.y - a.y) };
  };
  window.revisar = () => {
    const out = [];
    const H = Math.round(g.scale.gameSize.height / (g.scale.gameSize.width / W));
    for (const sc of g.scene.getScenes(true)) {
      if (!sc.sys.isVisible()) continue;
      const cam = sc.cameras.main;
      const texts = [], rects = [];
      let n = 0;
      const walk = (list, alpha, masked) => list.forEach((o) => {
        const al = alpha * (o.alpha ?? 1);
        if (!o.visible || al < 0.15) return;
        n++;
        const mk = masked || !!o.mask;
        if (o.type === 'Container') { walk(o.list, al, mk); return; }
        const m = o.getWorldTransformMatrix?.();
        const sx = cam.scrollX * (o.scrollFactorX ?? 1), sy = cam.scrollY * (o.scrollFactorY ?? 1);
        if (o.type === 'Text' && String(o.text).trim()) {
          const r = inkOf(o, m); r.x -= sx; r.y -= sy;
          texts.push({ ...r, text: String(o.text), n, mk, libre: o.enImagen, fugaz: o.fugaz, fixed: o.scrollFactorX === 0 || !(cam.scrollX || cam.scrollY) });
        }
        if (o.type === 'Graphics') {
          const c = o.commandBuffer;
          let fa = 1;
          for (let i = 0; i < c.length; i += 1 + (NARGS[c[i]] ?? 0)) {
            if (c[i] === FILL_STYLE) fa = c[i + 2];
            else if (c[i] === FILL_RECT) {
              const [x, y, w, h] = c.slice(i + 1, i + 5);
              if (fa * al < 0.5 || w < 18 || h < 6) continue;
              const a = m.transformPoint(x, y);
              rects.push({ x: a.x - sx, y: a.y - sy, w: w * o.scaleX, h: h * o.scaleY, n, mk });
            }
          }
        }
      });
      const list = [...sc.children.list].sort((a, b) => a.depth - b.depth); // estable: el orden en que se pinta
      walk(list, 1, false);
      const key = sc.sys.settings.key;
      const has = (r, x, y) => x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h;
      const live = texts.filter((t) => !rects.some((r) => r.n > t.n && has(r, t.x + t.w / 2, t.y + t.h / 2)));
      for (const t of live) {
        const id = `${key} · "${t.text.replace(/\n/g, ' / ').slice(0, 60)}"`;
        if (t.fixed && (t.x < -T || t.x + t.w > W + T || (!t.mk && (t.y < -T || t.y + t.h > H + T)))) out.push(`${id} se sale del lienzo`);
        // su caja: el rectángulo más pequeño pintado debajo que contiene su centro
        // (lo que queda tapado por otra caja que sí contiene el texto entero, no cuenta: un cartel del mapa bajo el marcador)
        const cabe = (r) => t.x >= r.x && t.y >= r.y && t.x + t.w <= r.x + r.w && t.y + t.h <= r.y + r.h;
        const debajo = rects.filter((r) => r.n < t.n && r.mk === t.mk && has(r, t.x + t.w / 2, t.y + t.h / 2));
        const box = debajo.filter((r) => !debajo.some((q) => q.n > r.n && cabe(q))).sort((a, b) => a.w * a.h - b.w * b.h)[0];
        if (box && !t.libre && (t.x < box.x || t.x + t.w > box.x + box.w || t.y < box.y || t.y + t.h > box.y + box.h)) {
          out.push(`${id} se sale de su caja (${Math.round(t.x - box.x)}, ${Math.round(t.y - box.y)}, ${Math.round(box.x + box.w - t.x - t.w)}, ${Math.round(box.y + box.h - t.y - t.h)})`);
        }
      }
      for (let i = 0; i < live.length; i++) for (let j = i + 1; j < live.length; j++) {
        const a = live[i], b = live[j];
        const ox = Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x), oy = Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y);
        if (a.mk !== b.mk || a.fugaz || b.fugaz) continue; // el chat del móvil va recortado y pasa por debajo de la cabecera
        if (ox > 2 && oy > 2) out.push(`${key} · "${a.text.slice(0, 40)}" y "${b.text.slice(0, 40)}" se pisan`);
      }
    }
    return out;
  };
  // atajos para llegar a cada pantalla. El juego avanza a mano y sin pintar (mucho más rápido que en tiempo real)
  window.__data.balance.sinAMs = 0; // aquí el tiempo es simulado: la A cuenta siempre
  let ahora = g.loop.time || performance.now();
  g.loop.sleep();
  window.paso = (n = 1) => { for (let i = 0; i < n; i++) { ahora += 16.667; g.headlessStep(ahora, 16.667); } };
  window.pintar = () => { ahora += 16.667; g.step(ahora, 16.667); };
  window.tecla = (c, n = 3) => {
    dispatchEvent(new KeyboardEvent('keydown', { code: c, bubbles: true }));
    window.paso();
    dispatchEvent(new KeyboardEvent('keyup', { code: c, bubbles: true }));
    window.paso(n);
  };
  window.ir = async (key, params) => {
    g.scene.getScenes(true).forEach((s) => g.scene.stop(s.sys.settings.key));
    window.fin = null;
    g.scene.start(key, { onEnd: (o) => { window.fin = o; }, ...params });
    for (let i = 0; i < 1500; i++) {
      window.paso();
      if (g.scene.isActive(key)) break;
      await new Promise((ok) => setTimeout(ok, 5)); // cargando dibujos
    }
    window.paso(8);
  };
  window.esc = (key) => g.scene.getScene(key);
});

const vistos = new Map();
let pantallas = 0;
async function mirar(donde) {
  pantallas++;
  const r = await page.evaluate(() => window.revisar());
  for (const x of r) if (!vistos.has(x)) vistos.set(x, donde);
  if (args.fotos) { await page.evaluate(() => window.pintar()); await page.screenshot({ path: `${args.fotos}/${String(pantallas).padStart(3, '0')}-${donde.replace(/[^\w]+/g, '_')}.png` }); }
}
const espera = (ms) => page.evaluate((n) => window.paso(n), Math.ceil(ms / 16.667)); // ms de juego
const tecla = (k, ms = 60) => page.evaluate(([c, n]) => window.tecla(c, n), [k, Math.ceil(ms / 16.667)]);
const ir = (k, p) => page.evaluate(([a, b]) => window.ir(a, b), [k, p]);
const dentro = (fn, arg) => page.evaluate(fn, arg);
// una partida de noche a medias, con equipo y mochila
const noche = (me = 'alvarito', rec = ['juan', 'joseja'], extra = {}) => dentro(([m, r, x]) => {
  const st = window.__state, d = window.__data;
  window.__reset('noche');
  window.__startAs(m);
  r.forEach((id) => { st.rec.push(id); st.done[id] = true; st.team.push({ id, hp: 60 }); });
  d.estanco.items.forEach((i) => { if (i.id !== 'quiniela') st.bag[i.id] = 2; });
  Object.assign(st, { plata: 60, ...x });
}, [me, rec, extra]);

const P = {
  async Titulo() { await ir('Title'); await mirar('Título'); },
  async Modo() { await ir('Mode'); await mirar('Modo'); },
  async Como_se_juega() {
    await ir('Como');
    const n = await dentro(() => window.__data.ayuda.paginas.length);
    for (let i = 0; i < n; i++) { await mirar(`Cómo se juega ${i + 1}`); await tecla('ArrowRight'); }
  },
  async Seleccion() {
    await ir('Select');
    for (let i = 0; i < 10; i++) { await mirar(`Selección ${i + 1}`); await tecla('ArrowRight'); }
  },
  async Menu_minijuegos() { await ir('Minis'); await mirar('Menú de minijuegos'); },
  async Elegir() {
    await ir('Pick', { title: 'Segundo rival', exclude: ['alex'], extra: ['marz'] }); await mirar('Elegir uno');
    await ir('Pick', { title: '¿Quién más juega?', exclude: ['alex'], multi: { min: 2, max: 9 } });
    await tecla('Enter'); await mirar('Elegir varios');
    // Gran Premi: la ficha de cada piloto y la dificultad
    await ir('Piloto', { extra: ['marz'] });
    for (let i = 0; i < 11; i++) { await dentro((k) => { const s = window.esc('Piloto'); s.sel = k; s.refresh(); }, i); await mirar(`Elegir piloto ${i + 1}`); }
    await tecla('Enter'); await mirar('Elegir dificultad');
  },
  async Mapa() {
    for (const [zone, x, y] of [['bares', 28, 14], ['bares', 17, 11], ['bares', 40, 10], ['chalet', 10, 18], ['falla', 10, 16], ['falla', 18, 18], ['cedro', 30, 18]]) {
      await noche('alex', ['juan'], { zone, x, y, time: 22 * 60 + 5 });
      await ir('World', {});
      await espera(300);
      await mirar(`Mapa ${zone} ${x},${y}`);
    }
  },
  async Dialogos() {
    // todos los textos del juego que salen en la caja de diálogo: que se paginen y no se salgan
    await noche('alex', ['juan'], { zone: 'bares', x: 28, y: 14 });
    await ir('World', {});
    const n = await dentro(async () => {
      const d = window.__data, out = [];
      const walk = (v) => {
        if (Array.isArray(v) && v.length === 2 && v.every((s) => typeof s === 'string') && v[0] === v[0].toUpperCase()) { out.push(v); return; }
        if (v && typeof v === 'object') Object.values(v).forEach(walk);
      };
      [d.npcs, d.missions, d.rivals, d.falla, d.modos].forEach(walk);
      window.paginas = out;
      return out.length;
    });
    for (let i = 0; i < n; i += 12) {
      await dentro((k) => {
        window.__game.scene.stop('Dialog');
        window.__game.scene.start('Dialog', { pages: window.paginas.slice(k, k + 12), onEnd: () => {} });
      }, i);
      await espera(80);
      const paginas = await dentro(() => window.esc('Dialog').pages.length);
      for (let k = 0; k < paginas; k++) {
        await dentro((j) => { const s = window.esc('Dialog'); s.i = j; s.showPage(); s.tw.skip(); }, k);
        await mirar('Diálogos');
      }
    }
    await dentro(() => window.__game.scene.stop('Dialog'));
  },
  // cada frase de los JSON, en su cuadro: lo que se ve (juntando las páginas) tiene que ser la frase entera
  async Frases() {
    await dentro(() => {
      const VARS = { n: 3, p: 12, t: 9, x: 'Valencia', item: 'los chicles', h: '22:00', hora: '22:00' };
      const limpia = (s) => s.replace(/\{n\|([^|}]*)\|([^}]*)\}/g, '$2').replace(/\{(\w+)\}/g, (_, k) => VARS[k] ?? 'ALVARITO');
      window.frases = (...raices) => {
        const out = new Set();
        const walk = (v, k) => {
          if (typeof v === 'string') { if (v.length > 2 && !/^_/.test(k || '')) out.add(limpia(v)); return; }
          if (v && typeof v === 'object') Object.entries(v).forEach(([q, x]) => { if (!String(q).startsWith('_')) walk(x, q); });
        };
        raices.forEach((r) => walk(r));
        return [...out];
      };
      const junto = (s) => s.replace(/[\s▼]/g, '');
      // enseña(str) pone la frase y devuelve lo que se lee en cada página; tras cada una se miran los bordes
      window.pasa = (donde, lista, ensena) => {
        const mal = [];
        window.cuantas = (window.cuantas || 0) + lista.length;
        for (const f of lista) {
          const leido = ensena(f, () => { for (const x of window.revisar()) mal.push(`${x} [${donde}]`); });
          if (junto(leido.join('')) !== junto(f)) mal.push(`${donde}: "${f}" se corta: se lee "${leido.join(' | ')}"`);
        }
        return [...new Set(mal)];
      };
    });
    // la propia prueba tiene que pillar un corte
    if (!(await dentro(() => window.pasa('prueba', ['una frase que no cabe'], () => ['una frase que'])).then((l) => l.length))) throw new Error('No se detectan los cortes');
    const apunta = (l) => l.forEach((x) => { if (!vistos.has(x)) vistos.set(x, 'Frases'); });
    await noche('alvarito', ['juan', 'joseja'], { zone: 'bares', x: 28, y: 14 });
    await ir('Battle', { rivalId: 'alex', opts: {} });
    apunta(await dentro(() => {
      const d = window.__data, s = window.esc('Battle');
      s.tweens.killAll();
      const l = window.frases(Object.entries(d.duels).filter(([k]) => k.includes('|')).flatMap(([, v]) => Object.values(v).flat().flatMap((m) => [m.say, m.why])), Object.values(d.rivals).map((r) => [r.appear, (r.ai || []).map((a) => [a.msg, a.failMsg])]), d.especiales.personajes, d.especiales.efectos, d.texts.battle, d.modos.objeto);
      return window.pasa('mensaje de combate', l, (f, mira) => {
        s.say([f], 'menu');
        return s.queue.map((q) => { s.tw.set(q); s.tw.skip(); mira(); return s.tw.text.text; });
      });
    }));
    apunta(await dentro(() => {
      const d = window.__data, s = window.esc('Battle');
      s.mode = 'moves'; s.showMenus();
      const l = window.frases(Object.values(d.moves).filter(Array.isArray).flat().map((m) => m.desc), ['breatheDesc', 'medida'].map((k) => d.texts.battle[k] || ''), d.estanco.items.map((i) => i.info));
      return window.pasa('explicación en combate', l, (f, mira) => { const P = s.menuPager; P.set(f); return P.parts.map((q) => { P.t.setText(q); mira(); return q; }); });
    }));
    // los avisos del chat encima del mapa
    await ir('World', { after: 'intro' });
    apunta(await dentro(() => {
      const d = window.__data, s = window.esc('World');
      s.scene.stop('Dialog'); window.paso(5);
      const { ui, ...msgs } = d.chat; void ui;
      return window.pasa('aviso del chat', window.frases(msgs, d.vida.frases.filter((x) => /^chat:/.test(x.cuando)).map((x) => x.texto)), (f) => {
        if (s.toast) { s.toast.timer?.remove(); s.tweens.killAll(); s.toast.items.forEach((o) => o.destroy()); s.toast = null; }
        window.__toasts.length = 0; window.__toasts.push({ from: 'alvarito', text: f });
        s.nextToast();
        const caja = s.toast.items[2];
        const alto = s.toast.partes.map((q) => { caja.setText(q); return caja.y + caja.height; });
        if (Math.max(...alto) - caja.y > 60) return ['(caja demasiado alta)'];
        return s.toast.partes;
      });
    }));
    // diálogos: cada frase que se dice en ellos, por la caja de tres líneas
    apunta(await dentro(() => {
      const d = window.__data, g = window.__game;
      const l = window.frases(d.vida.frases.map((x) => x.texto || (x.lineas || []).map((l) => l[1])), d.vida.carteles.map((c) => (c.lineas || c.segun.flatMap((q) => q.lineas)).map((l) => l[1])), d.vida.eventos.gato, d.npcs, d.missions, d.falla, d.banter, d.modos.mochila, d.modos.estanco, d.estanco.items.map((i) => [i.say, i.alex, i.juan]), Object.values(d.rivals).map((r) => [r.intro, r.win]));
      g.scene.start('Dialog', { pages: l.map((t) => ['ALVARITO', t]), onEnd: () => {} });
      window.paso(5);
      const s = window.esc('Dialog');
      const todo = s.pages.map((_, k) => { s.i = k; s.showPage(); s.tw.skip(); return s.tw.text.text; }).join('').replace(/\s/g, '');
      const falta = l.filter((t) => !todo.includes(t.replace(/\s/g, ''))).map((t) => `diálogo: "${t}" se corta`);
      g.scene.stop('Dialog');
      return falta;
    }));
    // el chat del móvil: todos los mensajes, y ninguno cortado arriba al moverse
    apunta(await dentro(() => {
      const d = window.__data, st = window.__state, s0 = window.esc('World');
      const { ui, ...msgs } = d.chat; void ui;
      const l = window.frases(msgs);
      st.chat = l.map((t, i) => ({ from: ['juan', 'alvarito', 'cis'][i % 3], text: t, time: 1300 }));
      st.unread = 0;
      s0.openPhone(); window.paso(10);
      const s = window.esc('Phone');
      const todo = []; const walk = (o) => { if (o.type === 'Text') todo.push(o.text.replace(/\s/g, '')); (o.list || []).forEach(walk); };
      walk(s.content);
      return l.filter((t) => !todo.some((q) => q.includes(t.replace(/\s/g, '')))).map((t) => `chat: "${t}" se corta`);
    }));
    // el truc: la frase del último que habla, el registro y los globos de los lados
    for (const seats of [['alvarito', 'joseja', 'gregor', 'villa']]) {
      await ir('Truc', { mode: 'game', seats });
      apunta(await dentro(() => {
        const d = window.__data, s = window.esc('Truc');
        const l = window.frases(d.truc.lines, Object.values(d.truc.ai).filter((v) => v && typeof v === "object"), d.truc.ui.says, d.truc.ui.plays);
        const mal = window.pasa('caja del truc', l, (f, mira) => {
          s.layer.removeAll(true);
          s.caja(s.L.logY, f);
          const t = s.layer.list.filter((o) => o.type === 'Text').pop();
          mira();
          return [t.text];
        });
        s.refresh?.();
        for (const quien of [0, 1, 2, 3]) mal.push(...window.pasa(`globo del truc ${quien}`, l, (f, mira) => {
          s.bubbles.clear(); s.bubbles.say(quien, f, { wait: 'sticky' }); s.bubbles.update(s.time.now);
          mira();
          return [f];
        }));
        s.bubbles.clear();
        return [...new Set(mal)];
      }));
    }
    console.log(`  ${await dentro(() => window.cuantas)} frases pasadas por su cuadro`);
  },
  async Movil() {
    await noche('alvarito', ['juan', 'joseja', 'villa', 'ra'], { zone: 'bares', x: 28, y: 14, time: 21 * 60 + 20 });
    await ir('World', { after: 'intro' });
    await dentro(() => { const s = window.esc('World'); s.scene.stop('Dialog'); s.openPhone(); });
    await espera(250);
    const tabs = await dentro(() => window.esc('Phone').tabs.length);
    for (let i = 0; i < tabs; i++) {
      await dentro((k) => { const s = window.esc('Phone'); s.tab = k; s.scroll = 0; s.render(); }, i);
      await mirar(`Móvil pestaña ${i + 1}`);
      const bag = await dentro(() => { const s = window.esc('Phone'); return s.tabIds[s.tab] === 'bag' ? s.bagIds().length : 0; });
      for (let k = 0; k < bag; k++) { await dentro((j) => { const s = window.esc('Phone'); s.bagSel = j; s.bagMsg = null; s.render(); }, k); await mirar(`Mochila ${k + 1}`); }
    }
  },
  async Estanco() {
    await noche('alex', ['juan'], { zone: 'falla', x: 18, y: 10 });
    await ir('World', {});
    await dentro(() => { window.__game.scene.start('Shop', { onClose: () => {} }); });
    await espera(200);
    const n = await dentro(() => window.esc('Shop').items.length);
    for (let i = 0; i < n; i++) {
      await mirar(`Estanco ${i + 1}`);
      await tecla('Enter', 120); await tecla('Enter', 120); await mirar(`Estanco comprar ${i + 1}`);
      await dentro(() => window.__game.scene.stop('Dialog')); await espera(60);
      await tecla('ArrowDown');
    }
  },
  async Combates() {
    const ids = await dentro(() => window.__data.characters.order);
    for (const me of ids) {
      for (const riv of ids.filter((x) => x !== me)) {
        await noche(me, ids.filter((x) => x !== me && x !== riv).slice(0, 4), { zone: 'bares', x: 28, y: 14 });
        await ir('Battle', { rivalId: riv, opts: {} });
        await mirar(`Combate ${me}-${riv}`);
        const probar = (modo) => dentro((m) => { const s = window.esc('Battle'); s.tweens.killAll(); s.mode = m; s.showMenus(); }, modo);
        await probar('moves');
        for (let k = 0; k < 3; k++) {
          await dentro((j) => { const s = window.esc('Battle'); s.moveSel = j; s.showMenus(); }, k);
          await mirar(`Combate ${me}-${riv} ataque ${k + 1}`);
        }
        if (riv === ids[0] || riv === ids[1]) {
          await probar('root'); await mirar('Combate menú'); await probar('team'); await mirar('Combate equipo');
          await probar('items'); await mirar('Combate objetos');
        }
        // las frases que pueden salir: los tres ataques, unas cuantas veces
        for (let k = 0; k < 3; k++) {
          await dentro((j) => { const s = window.esc('Battle'); s.mode = 'moves'; s.moveSel = j; s.showMenus(); }, k);
          await tecla('Enter', 30);
          for (let q = 0; q < 14; q++) {
            const m = await dentro(() => { const s = window.esc('Battle'); if (s.mode !== 'msg') return s.mode; s.tw.skip(); return 'msg'; });
            if (m !== 'msg') break;
            await mirar(`Combate ${me}-${riv} frase`);
            await dentro(() => { const s = window.esc('Battle'); s.queue.shift(); if (s.queue.length) s.tw.set(s.queue[0]); else if (['win', 'lose'].includes(s.after)) { s.mode = 'fin'; } else s.next(); });
          }
          if (await dentro(() => window.esc('Battle').mode === 'fin' || window.esc('Battle').mode === 'forced')) break;
        }
      }
    }
  },
  async Truc() {
    for (const seats of [['alvarito', 'joseja', 'gregor', 'villa'], ['gregor', 'cis', 'ra', 'juan'], ['ra', 'alex', 'alvarito', 'javi'], ['felix', 'villa', 'joseja', 'cis'], ['villa', 'alvarito', 'alex', 'gregor']]) {
      await ir('Truc', { mode: 'game', seats });
      await jugarTruc(70, `Truc ${seats[0]}`);
    }
    await ir('Truc', { mode: 'cis', seats: ['alvarito', 'cis'] });
    await jugarTruc(25, 'Truc Cis');
  },
  async Rondas() {
    const ids = await dentro(() => window.__data.characters.order);
    for (const n of [3, 5, 10]) {
      await ir('Rondas', { chars: ids.slice(0, n) });
      for (let k = 0; k < 90; k++) {
        const f = await dentro(() => {
          const s = window.esc('Rondas');
          if (!s.sys.isActive()) return true;
          s.bubbles.update(s.time.now);
          if (Math.random() < 0.5) s.bubbles.clear();
          return s.phase === 'end';
        });
        await mirar(`Rondas de ${n}`);
        if (f) break;
        await tecla(Math.random() < 0.3 ? 'ArrowRight' : 'Enter', 15);
      }
    }
  },
  async Futbolin() {
    await ir('Futbolin', { teams: [{ fwd: 'alvarito', gk: 'joseja' }, { fwd: 'gregor', gk: 'villa' }], role: 'fwd' });
    await espera(400); await mirar('Futbolín entrada'); await tecla('Enter', 300); await mirar('Futbolín jugando');
    await dentro(() => { const s = window.esc('Futbolin'); s.g.goals = [3, 2]; s.g.winner = 0; s.refresh(); s.finish(); });
    await espera(200); await mirar('Futbolín final');
  },
  async Pasapalabra() {
    await ir('Pasapalabra', { me: 'alvarito' });
    await mirar('Pasapalabra instrucciones');
    await tecla('Enter', 200);
    const total = await dentro(() => { window.pistas = window.__data.pasapalabra.letras.flatMap((l) => l.preguntas.map((q) => ({ ...q, letra: l.letra, estado: 'pendiente' }))); return window.pistas.length; });
    for (let i = 0; i < total; i++) {
      await dentro((k) => { const s = window.esc('Pasapalabra'); s.left = 150; s.rosco[s.cur] = window.pistas[k]; s.showQuestion(); s.msg.setText(''); }, i);
      await mirar(`Pasapalabra pista ${i + 1}`);
    }
    await dentro(() => { const s = window.esc('Pasapalabra'); s.end(true); }); await mirar('Pasapalabra final');
  },
  async Otros_minijuegos() {
    for (const [k, p] of [['Carrera', { me: 'alvarito' }], ['I20', {}], ['Maraton', { me: 'alvarito' }], ['Cocina', {}], ['Mezcla', {}]]) {
      await noche('alex', ['juan'], { zone: 'falla', x: 10, y: 14 });
      await ir(k, p);
      await espera(500);
      await mirar(`${k} entrada`);
      for (let i = 0; i < 5; i++) { await tecla('Enter', 500); await mirar(`${k} ${i + 1}`); }
      if (k !== 'Carrera') continue;
      // los avisos de cada suceso y el piedra, papel o tijera
      const n = await dentro(() => { const s = window.esc('Carrera'); s.modo = 'corre'; s.sem.forEach((x) => x.setVisible(false)); s.aviso(' ', 1); window.avisos = [s.T.embragueAviso, s.T.balonAyuda, ...Object.values(s.T.sucesos).flatMap((x) => [x.otro, x.tuyo, x.aTi]).filter(Boolean)]; return window.avisos.length; });
      for (let i = 0; i < n; i++) {
        await dentro((j) => { const s = window.esc('Carrera'); s.notHasta = 0; s.noticias = [{ txt: window.avisos[j].replace('{a}', 'ALVARITO').replace('{b}', 'GREGOR'), ms: 9000 }]; s.pintaAvisos(); }, i);
        await mirar(`Carrera aviso ${i + 1}`);
      }
      await dentro(() => { const s = window.esc('Carrera'), el = s.R.cars[1]; s.noticias = []; s.R.ppt = { yo: s.R.player, el }; s.abrePpt(el.id); });
      await mirar('Carrera piedra, papel o tijera');
      for (const r of ['ganas', 'pierdes', 'empate', 'otra']) { await dentro((q) => { const s = window.esc('Carrera'); s.ppt.msg.setText(s.T.ppt[q].replace('{b}', 'ALVARITO')); }, r); await mirar(`Carrera ppt ${r}`); }
    }
    const ids = await dentro(() => window.__data.characters.order);
    await noche('alex', ids.filter((x) => x !== 'alex'), { mode: 'bus' });
    await ir('Bus', { aboard: ids });
    for (let i = 0; i < 6; i++) { await espera(500); await mirar(`Bus ${i + 1}`); await tecla('Enter'); }
  },
  async Resultado() {
    const juegos = await dentro(() => window.__data.modos.minis.juegos.map((x) => x.id));
    for (const game of juegos) {
      const result = game === 'carrera' ? { kind: 'carrera', time: 92.4, pos: 2, lines: ['Llegas 2º en 1:32.4.'] } : { kind: 'max', value: 0, noRecord: true, win: true, lines: ['La línea de un resultado de los largos, que tiene que caber en la caja sin salirse por ningún lado.'] };
      await ir('MiniHost', { game, result }); await mirar(`Resultado ${game}`);
    }
  },
  async Rajarse() {
    await ir('Rajarse', {}); await mirar('Rajarse menú');
    const ids = await dentro(() => Object.keys(window.__data.rajarse.juegos));
    for (const id of ids) {
      const k = `Reto_${id}`;
      for (const noche of [true, false]) {
        await ir(k, { me: 'alvarito', noche }); await mirar(`${k} tarjeta`);
        for (const win of [true, false]) {
          await ir(k, { me: 'alvarito', noche });
          await dentro(([q, w]) => { const s = window.esc(q); s.alEmpezar(); s.tarjeta.destroy(); s.acaba(w, ['5 de 5']); window.paso(3); }, [k, win]);
          await mirar(`${k} final`);
        }
      }
      await ir(k, { me: 'alvarito' });
      await tecla('Enter', 300); await mirar(`${k} empieza`);
      // todas las preguntas posibles, con lo que dicen al acertar y al fallar
      const n = await dentro((q) => {
        const s = window.esc(q), J = s.J;
        if (!s.genera) return 0;
        if (s.perg) { s.perg.destroy(); s.siguiente(); }
        const L = [];
        for (let i = 0; i < 40; i++) L.push(...s.genera());
        window.preg = [...new Map(L.map((x) => [x.texto + x.opciones.join(), x])).values()].slice(0, q === 'Reto_juan' ? 24 : 36);
        return window.preg.length;
      }, k);
      for (let i = 0; i < n; i++) {
        await dentro(([q, j]) => { const s = window.esc(q); s.marca?.destroy(); s.lista = [window.preg[j]]; s.i = -1; s.bien = 0; s.J.aciertos = 1; s.siguiente(); window.paso(3); }, [k, i]);
        await mirar(`${k} pregunta`);
        await dentro(([q, j]) => { const s = window.esc(q); s.responde(j % 3 ? s.q.ok : (s.q.ok + 1) % s.botones.length); window.paso(3); }, [k, i]);
        await mirar(`${k} respuesta`);
      }
      if (id === 'cis') for (let i = 0; i < 3; i++) { await dentro((j) => { const s = window.esc('Reto_cis'); s.chiste = j - 1; s.paso = 'chiste'; s.otraFrase(); window.paso(3); }, i); await mirar('Reto_cis chiste'); }
      if (id === 'juan') for (let i = 0; i < 25; i++) { await dentro(() => { const s = window.esc('Reto_juan'); s.sinGlobo(); s.enseña(false); s.empieza(); window.paso(2); }); await mirar('Reto_juan historia'); await dentro(() => { window.esc('Reto_juan').perg.destroy(); }); }
      if (id === 'felix') for (let i = 0; i < 12; i++) { await ir(k, { me: 'alex' }); await tecla('Enter', 200); await mirar(`${k} objetos`); await tecla('Enter', 700); await mirar(`${k} uno`); }
      if (id === 'alvarito') { await tecla('Enter', 900); await mirar(`${k} cuenta`); await espera(2500); await mirar(`${k} bebe`); }
      if (id === 'gregor' || id === 'joseja') for (let i = 0; i < 4; i++) { await espera(1200); await mirar(`${k} jugando`); }
    }
  },
  async Final() {
    for (const ending of ['plata', 'lloro', 'solo']) {
      await noche('alvarito', ['juan', 'joseja', 'villa'], { ending, winner: 'joseja', final: { bar: 'rioja', name: 'Mini Rioja', zone: 'bares' }, endChatFrom: 0 });
      await ir('End', {}); await espera(300); await mirar(`Final ${ending}`);
    }
  },
};

// el truc jugado por la propia IA (también en tu sitio), mirando la mesa después de cada jugada
async function jugarTruc(n, nombre) {
  for (let k = 0; k < n; k++) {
    const f = await dentro(() => {
      const s = window.esc('Truc');
      if (!s.sys.isActive()) return true;
      s.bubbles.update(s.time.now);
      return false;
    });
    if (f) return;
    await mirar(nombre);
    await tecla(['Enter', 'Enter', 'Enter', 'ArrowUp', 'ArrowDown'][Math.floor(Math.random() * 5)], 25);
  }
}

const solo = (args.solo || '').toLowerCase();
for (const [k, fn] of Object.entries(P)) {
  if (solo && !k.toLowerCase().includes(solo)) continue;
  const antes = vistos.size;
  await fn();
  console.log(`${k.replace(/_/g, ' ')}: ${vistos.size - antes ? `${vistos.size - antes} avisos` : 'bien'}`);
}
console.log(`\n${pantallas} pantallas revisadas.`);
for (const [t, d] of vistos) console.log(`  [${d}] ${t}`);
if (fin.errores.length) console.log('Errores de la página:', [...new Set(fin.errores)]);
const mal2 = estrecho ? await estrecho : 0;
if (estrecho) console.log(`\n--- en 360 px ---\n${dicho}`);
await cerrar();
process.exit(vistos.size || fin.errores.length || mal2 ? 1 : 0);
