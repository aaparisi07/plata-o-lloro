// La app instalable de la Aventura (docs/aventura-app-instalable.md). Con un servidor propio que hace de GitHub Pages:
// la Noche en /plata-o-lloro/ y la Aventura en /plata-o-lloro/historia/ (las dos con su service worker).
//   1. el manifiesto es instalable (Chrome no pone pegas), con su id, su scope y sus iconos
//   2. sin red, tras la primera carga: continuar, combate, otro mapa y guardar
//   3. la Noche de la raíz sigue con lo suyo: sus cachés no se tocan y sin red carga la suya
//   4. exportar y luego importar en un perfil limpio: la misma partida y la misma posición; un código malo no toca nada
//   5. con una versión nueva: a mitad de partida no pasa nada; en el título sale el aviso y al aceptarlo se actualiza
// Antes: npm run build. Uso: node scripts/pruebas/app_aventura.cjs [noche=<dist de main>] [solo=1,3]
// Sin noche=, la Noche es una de mentira con su propio service worker y su caché noche-app-….
const { chromium, devices } = require('playwright');
const http = require('http');
const fs = require('fs');
const path = require('path');
const os = require('os');

const args = Object.fromEntries(process.argv.slice(2).map((a) => a.split('=')));
const solo = args.solo ? args.solo.split(',').map(Number) : null;
const RAIZ = path.resolve(__dirname, '../..');
const DIST = path.join(RAIZ, 'dist');
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'app-aventura-'));
const V1 = path.join(tmp, 'v1'), V2 = path.join(tmp, 'v2');
const DIR = (process.env.CAPTURAS || '/tmp/pruebas-aventura') + '/';
fs.mkdirSync(DIR, { recursive: true });
let fallos = 0;
const ok = (n, c, x = '') => { console.log((c ? 'OK    ' : 'FALLA ') + n + (c ? '' : ' ' + x)); if (!c) fallos++; };

// v1: el build tal cual; v2: el mismo con el JS cambiado de nombre (otra versión de verdad, con otro sw.js)
fs.cpSync(DIST, V1, { recursive: true });
fs.cpSync(DIST, V2, { recursive: true });
const js = fs.readdirSync(path.join(V2, 'assets')).find((f) => /^index-[\w-]+\.js$/.test(f));
const js2 = js.replace('.js', 'v2.js');
fs.renameSync(path.join(V2, 'assets', js), path.join(V2, 'assets', js2));
fs.appendFileSync(path.join(V2, 'assets', js2), '\n// versión 2 de prueba\n');
fs.writeFileSync(path.join(V2, 'index.html'), fs.readFileSync(path.join(V2, 'index.html'), 'utf8').replace(js, js2));

// la Noche: la de verdad (noche=dist de main) o una de mentira
let NOCHE = args.noche ? path.resolve(args.noche) : path.join(tmp, 'noche');
if (!args.noche) {
  fs.mkdirSync(NOCHE, { recursive: true });
  fs.writeFileSync(`${NOCHE}/index.html`, '<!doctype html><h1>NOCHE</h1><script>navigator.serviceWorker.register("sw.js")</script>');
  fs.writeFileSync(`${NOCHE}/sw.js`, 'self.addEventListener("install",(e)=>{self.skipWaiting();e.waitUntil(caches.open("noche-app-prueba").then((c)=>c.add("./")))});self.addEventListener("activate",(e)=>e.waitUntil(clients.claim()));self.addEventListener("fetch",(e)=>{if(new URL(e.request.url).pathname.includes("/historia"))return;e.respondWith(caches.match(e.request).then((r)=>r||fetch(e.request)))});');
}

const TIPOS = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.webmanifest': 'application/manifest+json', '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.ogg': 'audio/ogg', '.mp3': 'audio/mpeg', '.woff2': 'font/woff2', '.woff': 'font/woff', '.txt': 'text/plain' };
let AV = V1;
const servidor = http.createServer((req, res) => {
  const u = decodeURIComponent(new URL(req.url, 'http://x').pathname);
  if (!u.startsWith('/plata-o-lloro/')) { res.writeHead(404); res.end(); return; }
  let rel = u.slice('/plata-o-lloro/'.length), base = NOCHE;
  if (rel === 'historia') { res.writeHead(301, { Location: '/plata-o-lloro/historia/' }); res.end(); return; }
  if (rel.startsWith('historia/')) { base = AV; rel = rel.slice('historia/'.length); }
  let f = path.join(base, rel || 'index.html');
  if (fs.existsSync(f) && fs.statSync(f).isDirectory()) f = path.join(f, 'index.html');
  if (!f.startsWith(base) || !fs.existsSync(f)) { res.writeHead(404); res.end(); return; }
  // como GitHub Pages: el sw.js sin caché del navegador de por medio (lo demás, con su caché corta)
  res.writeHead(200, { 'Content-Type': TIPOS[path.extname(f)] || 'application/octet-stream', 'Cache-Control': 'max-age=600' });
  fs.createReadStream(f).pipe(res);
});

const tramo = JSON.parse(fs.readFileSync(path.join(RAIZ, 'public/aventura/tramos/tramo2.json'), 'utf8'));

(async () => {
  // la v2, con su propio sw.js (otra lista y otra versión), como la haría el build
  const { hazSW } = await import(path.join(RAIZ, 'scripts/haz_sw.mjs'));
  console.log(`      (v2 de prueba: versión ${hazSW(V2).version})`);
  await new Promise((r) => servidor.listen(0, r));
  const URL_ = `http://localhost:${servidor.address().port}/plata-o-lloro/`;
  const HIST = `${URL_}historia/`;
  const b = await chromium.launch();
  const nuevo = async (op = {}) => {
    const ctx = await b.newContext({ ...devices['Pixel 5'], ...op });
    // sin el aviso de instalar (sale una vez y taparía el título)
    await ctx.addInitScript(() => { try { localStorage.setItem('pol-historia-aventura-instalar', '1'); localStorage.setItem('pol-modo', '2'); } catch { /* */ } });
    const p = await ctx.newPage();
    const errs = [];
    p.on('pageerror', (e) => errs.push(e.message));
    p.on('console', (m) => { if (m.type() === 'error') errs.push(m.text()); });
    const ev = (fn, a) => p.evaluate(fn, a);
    const k = async (key, n = 1, wait = 200) => { for (let i = 0; i < n; i++) { await p.keyboard.down(key); await p.waitForTimeout(50); await p.keyboard.up(key); await p.waitForTimeout(wait); } };
    const scenes = () => ev(() => window.__game?.scene.getScenes(true).map((s) => s.sys.settings.key) || []).catch(() => []);
    const espera = async (fn, ms = 20000, paso = 200) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { const v = await fn().catch(() => null); if (v) return v; await p.waitForTimeout(paso); } return null; };
    // del título del juego al de la Aventura (HISTORIA queda marcada: pol-modo = 2)
    const aTitulo = async () => {
      await espera(async () => (await scenes()).includes('Title'));
      await p.waitForTimeout(500);
      await k('Enter');
      await espera(async () => (await scenes()).includes('Mode'));
      await p.waitForTimeout(300);
      for (let i = 0; i < 4 && (await ev(() => window.__game.scene.getScene('Mode').sel)) !== 2; i++) await k('ArrowDown');
      await k('Enter');
      return espera(async () => { return (await scenes()).includes('AvTitle') && (await ev(() => !!window.__game.scene.getScene('AvTitle').items)); }, 30000);
    };
    const lista = () => espera(() => ev(() => window.__avApp?.lista), 90000, 300);
    const dialogo = () => ev(() => window.__game.scene.isActive('Dialog'));
    const pasaDialogos = async (max = 30) => { for (let i = 0; i < max && (await dialogo()); i++) await k('Enter', 1, 300); };
    return { ctx, p, errs, ev, k, scenes, espera, aTitulo, lista, dialogo, pasaDialogos };
  };
  const cachesDe = (p) => p.evaluate(async () => { const o = {}; for (const k of await caches.keys()) o[k] = (await (await caches.open(k)).keys()).map((r) => new URL(r.url).pathname); return o; });
  const toca = (n) => !solo || solo.includes(n);

  // ---------- 1. el manifiesto es instalable ----------
  if (toca(1)) {
    const T = await nuevo();
    await T.p.goto(HIST);
    await T.lista();
    const cdp = await T.ctx.newCDPSession(T.p);
    const inst = await cdp.send('Page.getInstallabilityErrors').catch((e) => ({ error: e.message }));
    ok('1 Chrome la puede instalar (sin errores de instalabilidad)', Array.isArray(inst.installabilityErrors) && inst.installabilityErrors.length === 0, JSON.stringify(inst));
    const m = await T.ev(async () => {
      const l = document.querySelector('link[rel=manifest]');
      const r = await fetch(l.href); const j = await r.json();
      const abs = (u) => new URL(u, l.href).href;
      const iconos = [];
      for (const i of j.icons) { const im = new Image(); im.src = abs(i.src); await im.decode().catch(() => {}); iconos.push({ ...i, w: im.naturalWidth, h: im.naturalHeight }); }
      const apple = document.querySelector('link[rel=apple-touch-icon]');
      const ai = new Image(); ai.src = apple.href; await ai.decode().catch(() => {});
      return { ...j, start: abs(j.start_url), scope: abs(j.scope), id: new URL(j.id, abs(j.start_url)).href, iconos, apple: [ai.naturalWidth, ai.naturalHeight],
        meta: ['apple-mobile-web-app-capable', 'apple-mobile-web-app-status-bar-style', 'theme-color'].map((n) => document.querySelector(`meta[name="${n}"]`)?.content) };
    });
    const noche = await (await fetch(`${URL_}manifest.webmanifest`).catch(() => null))?.json?.().catch(() => null);
    ok('1 nombre «Plata o lloro: la Aventura» y corto «La Aventura»', m.name === 'Plata o lloro: la Aventura' && m.short_name === 'La Aventura', `${m.name} / ${m.short_name}`);
    ok('1 scope y start_url en /plata-o-lloro/historia/', m.start === HIST && m.scope === HIST, `${m.start} ${m.scope}`);
    ok('1 id propio, distinto del de la Noche', m.id.endsWith('/historia/aventura') && (!noche || new URL(noche.id, URL_).href !== m.id), `${m.id} · noche ${noche?.id}`);
    ok('1 standalone y en vertical', m.display === 'standalone' && m.orientation === 'portrait');
    const tam = (s, pur = 'any') => m.iconos.find((i) => i.sizes === s && (i.purpose || 'any').includes(pur));
    ok('1 iconos de 192, 512 y maskable de 512 (y los PNG miden eso)', ['192x192', '512x512'].every((s) => tam(s) && `${tam(s).w}x${tam(s).h}` === s) && tam('512x512', 'maskable')?.w === 512, JSON.stringify(m.iconos));
    ok('1 apple-touch-icon de 180 y las etiquetas de iOS', m.apple[0] === 180 && m.apple[1] === 180 && m.meta.every(Boolean), JSON.stringify([m.apple, m.meta]));
    const sw = await T.ev(async () => (await navigator.serviceWorker.getRegistration())?.scope);
    ok('1 su service worker es el de /historia/', sw === HIST, sw);
    await T.ctx.close();
  }

  // ---------- 2. sin red, tras la primera carga ----------
  if (toca(2)) {
    const T = await nuevo();
    await T.ctx.addInitScript((s) => { if (!localStorage.getItem('pol-historia-aventura')) localStorage.setItem('pol-historia-aventura', s); }, JSON.stringify(tramo));
    await T.p.goto(HIST);
    const t0 = Date.now();
    const progreso = [];
    for (let i = 0; i < 300 && !(await T.ev(() => window.__avApp?.lista)); i++) { progreso.push(await T.ev(() => window.__avApp?.progreso || 0)); await T.p.waitForTimeout(300); }
    ok(`2 se guarda todo para jugar sin conexión (${((Date.now() - t0) / 1000).toFixed(1)} s)`, await T.ev(() => window.__avApp.lista));
    const c = await cachesDe(T.p);
    const mias = Object.keys(c).filter((k) => k.startsWith('aventura-'));
    ok('2 una sola caché de la Aventura (aventura-<versión>)', mias.length === 1, JSON.stringify(Object.keys(c)));
    const listaSW = await T.ev(async () => { const r = await (await caches.open((await caches.keys()).find((k) => k.startsWith('aventura-')))).match('__lista'); return Object.keys(await r.json()); });
    ok('2 con la lista del build: página, JS, atlas, mapas, datos, sonido y sprites', ['', 'manifest.webmanifest', 'icons/aventura-192.png'].every((f) => listaSW.includes(f)) && ['assets/index-', 'atlas/', 'assets/maps/', 'aventura/tramos/', 'assets/audio/', 'assets/escenas/'].every((pre) => listaSW.some((f) => f.startsWith(pre))), listaSW.slice(0, 8).join(' '));
    ok('2 solo un formato de audio (el que suena aquí)', !(listaSW.some((f) => f.endsWith('.ogg')) && listaSW.some((f) => f.endsWith('.mp3'))));
    // sin red
    await T.ctx.setOffline(true);
    const fallidas = [];
    T.p.on('requestfailed', (r) => fallidas.push(r.url()));
    await T.p.reload();
    ok('2 sin red: el título de la Aventura', await T.aTitulo());
    await T.ev(() => { const s = window.__game.scene.getScene('AvTitle'); s.sel = s.opts.indexOf('continuar'); s.refresh(); });
    await T.k('Enter');
    ok('2 sin red: continuar la partida', await T.espera(async () => (await T.scenes()).includes('AvWorld')));
    await T.p.waitForTimeout(1500); await T.pasaDialogos();
    const mapa0 = await T.ev(() => window.__av.mapa);
    // combate
    await T.ev(() => { const crear = window.__avCrear, w = window.__game.scene.getScene('AvWorld'); w.battle({ tipo: 'salvaje', rival: [crear('gatet', 3)] }); });
    let root = await T.espera(async () => { if (await T.dialogo()) await T.k('Enter', 1, 250); return T.ev(() => { const b = window.__game.scene.getScene('AvBattle'); return b?.sys.isActive() && b.mode === 'root' && !b.busy; }); }, 30000, 300);
    ok('2 sin red: entra en combate', !!root);
    await T.p.waitForTimeout(400); await T.k('Enter', 1, 450); await T.k('Enter', 1, 450);
    const fuera = await T.espera(async () => { await T.k('Enter', 1, 300); return (await T.scenes()).includes('AvWorld') && !(await T.scenes()).includes('AvBattle'); }, 60000, 200);
    await T.p.screenshot({ path: DIR + 'app_sinred_combate.png' });
    ok('2 sin red: el combate se juega hasta el final', !!fuera);
    await T.pasaDialogos();
    // otro mapa (por la puerta de verdad: el primer edificio del mapa con puerta)
    const otro = await T.ev(() => {
      const w = window.__game.scene.getScene('AvWorld');
      const d = (w.def.puertas || []).find((x) => !x.cerrada && !x.viaje && !x.cerrada_hasta && !w.puertaBloqueada?.(x)) || null;
      if (d && w.useDoor) { try { w.useDoor(d); return 'puerta'; } catch { /* */ } }
      Object.assign(window.__av, { mapa: 'torrent', x: 20, y: 20 }); w.scene.restart({}); return 'restart';
    });
    await T.espera(async () => (await T.ev(() => window.__av.mapa)) !== mapa0, 15000);
    await T.p.waitForTimeout(2500); await T.pasaDialogos();
    const mapa1 = await T.ev(() => window.__av.mapa);
    const sinTextura = await T.ev(() => window.__game.scene.getScene('AvWorld').children.list.filter((o) => o.texture?.key === '__MISSING').length);
    await T.p.screenshot({ path: DIR + 'app_sinred_mapa.png' });
    ok(`2 sin red: cambia de mapa (${mapa0} → ${mapa1}, ${otro}) y se ve entero`, mapa1 !== mapa0 && sinTextura === 0, `${sinTextura} sin textura`);
    // guardar
    const guardado = await T.ev(() => { const g = window.__avGuardar(); const s = JSON.parse(localStorage.getItem('pol-historia-aventura')); return g && s.mapa === window.__av.mapa; });
    ok('2 sin red: guarda', guardado);
    const propias = fallidas.filter((u) => u.includes('/historia/') && !u.includes('sw.js'));
    ok('2 sin red: ninguna petición del juego falla', propias.length === 0, propias.slice(0, 5).join(' '));
    ok('2 sin errores', T.errs.filter((e) => !/net::ERR_INTERNET_DISCONNECTED|Failed to fetch|sw\.js/.test(e)).length === 0, T.errs.slice(0, 3).join(' | '));
    await T.ctx.close();
  }

  // ---------- 3. la Noche sigue con lo suyo ----------
  if (toca(3)) {
    const T = await nuevo();
    await T.p.goto(URL_);
    // (hasta que la Noche haya acabado de guardarlo todo: su service worker activo y nada instalándose)
    const nochePrimero = await T.espera(async () => {
      const r = await T.ev(async () => { const g = await navigator.serviceWorker.getRegistration(location.href); return !!g?.active && !g.installing && !g.waiting; });
      const c = await cachesDe(T.p); const k = Object.keys(c).find((x) => x.startsWith('noche-app-'));
      return r && k && c[k].length ? c : null;
    }, 120000, 500);
    ok('3 la Noche guarda lo suyo (noche-app-…)', !!nochePrimero, JSON.stringify(Object.keys(await cachesDe(T.p))));
    // las viejas de la Aventura (del service worker de la carga) sí se borran; lo de la Noche, no
    await T.ev(async () => { const c = await caches.open('pol-fija'); await c.put('/plata-o-lloro/historia/vieja', new Response('vieja')); });
    const antes = await cachesDe(T.p);
    await T.p.goto(HIST);
    await T.lista();
    // una versión nueva de la Aventura (que borra su caché de antes) tampoco toca la de la Noche
    AV = V2;
    await T.ev(() => window.__avReg.update());
    await T.espera(() => T.ev(() => window.__avApp.nueva || !!window.__avReg.waiting), 90000, 500);
    await T.ev(() => window.__avReg.waiting?.postMessage('activar'));
    await T.p.waitForTimeout(3000);
    AV = V1;
    const despues = await cachesDe(T.p);
    const nk = Object.keys(antes).filter((k) => k.startsWith('noche-app-'));
    ok('3 las cachés de la Noche siguen igual (nombre y contenido)', nk.length > 0 && nk.every((k) => JSON.stringify((despues[k] || []).slice().sort()) === JSON.stringify(antes[k].slice().sort())), JSON.stringify(nk.map((k) => [k, antes[k].length, despues[k]?.length])));
    const av = Object.keys(despues).filter((k) => k.startsWith('aventura-'));
    ok('3 las de la Aventura solo llevan cosas de /historia/ (y queda una, la nueva)', av.length === 1 && despues[av[0]].every((u) => u.startsWith('/plata-o-lloro/historia/')), JSON.stringify(av));
    ok('3 las de la Noche no llevan nada de /historia/', nk.every((k) => despues[k].every((u) => !u.includes('/historia/'))));
    ok('3 la caché vieja de la Aventura (pol-fija) se ha borrado', !despues['pol-fija'], JSON.stringify(Object.keys(despues)));
    const regs = await T.ev(async () => (await navigator.serviceWorker.getRegistrations()).map((r) => r.scope).sort());
    ok('3 dos service workers: el de la Noche en la raíz y el de la Aventura en /historia/', regs.length === 2 && regs.includes(URL_) && regs.includes(HIST), JSON.stringify(regs));
    // sin red, la Noche carga la suya
    await T.ctx.setOffline(true);
    await T.p.goto(URL_);
    await T.p.waitForTimeout(4000);
    const nocheSinRed = await T.ev(() => ({ t: document.title, h: document.querySelector('h1')?.textContent || '', juego: !!window.__game, ruta: location.pathname }));
    ok('3 sin red, la Noche de la raíz carga la suya', nocheSinRed.ruta === '/plata-o-lloro/' && (nocheSinRed.juego || nocheSinRed.h === 'NOCHE') && !/Aventura/.test(nocheSinRed.t), JSON.stringify(nocheSinRed));
    await T.p.goto(HIST);
    await T.p.waitForTimeout(3000);
    ok('3 y sin red la Aventura carga la suya', /Aventura/.test(await T.p.title()), await T.p.title());
    await T.ctx.close();
  }

  // ---------- 4. exportar e importar en un perfil limpio ----------
  if (toca(4)) {
    const A = await nuevo({ permissions: ['clipboard-read', 'clipboard-write'] });
    await A.ctx.addInitScript((s) => { if (!localStorage.getItem('pol-historia-aventura')) { localStorage.setItem('pol-historia-aventura', s); localStorage.setItem('pol-historia-aventura-volumen', JSON.stringify({ musica: 0.3, efectos: 0.8 })); } }, JSON.stringify({ ...tramo, fama: [{ fecha: '2026-12-01', equipo: [{ id: 'brasilla', nivel: 50 }] }] }));
    await A.p.goto(HIST);
    await A.aTitulo();
    await A.ev(() => { const s = window.__game.scene.getScene('AvTitle'); s.sel = s.opts.indexOf('exportar'); s.refresh(); });
    await A.k('Enter');
    await A.p.waitForSelector('textarea', { timeout: 10000 });
    const codigo = await A.p.inputValue('textarea');
    await A.p.click('button:has-text("COPIAR")');
    await A.p.waitForTimeout(300);
    const copiado = await A.ev(() => navigator.clipboard.readText()).catch(() => '');
    await A.p.screenshot({ path: DIR + 'app_exportar.png' });
    ok('4 exportar: un código POLA2 que se copia con un toque', /^POLA2[zj]\.[A-Za-z0-9+-]+\.[0-9a-z]+$/.test(codigo) && copiado === codigo, `${codigo.slice(0, 30)}… (${codigo.length})`);
    ok('4 el código no lleva _ * ~ (WhatsApp los cambia)', !/[_*~]/.test(codigo));
    const original = await A.ev(() => ({ s: localStorage.getItem('pol-historia-aventura'), v: localStorage.getItem('pol-historia-aventura-volumen') }));
    await A.ctx.close();

    const B = await nuevo();
    await B.p.goto(HIST);
    await B.aTitulo();
    const importa = async (txt) => {
      await B.ev(() => { const s = window.__game.scene.getScene('AvTitle'); s.sel = s.opts.indexOf('importar'); s.refresh(); });
      await B.k('Enter');
      await B.p.waitForSelector('textarea', { timeout: 10000 });
      await B.p.fill('textarea', txt);
      await B.p.click('button:has-text("IMPORTAR")');
      await B.p.waitForTimeout(500);
    };
    // primero, códigos malos: se dice por qué y no se toca nada
    const msgs = [];
    for (const [n, malo] of [['cortado', codigo.slice(0, -12)], ['otra cosa', 'hola qué tal'], ['de la Noche', 'POL1z:abcd:0123abcd'], ['de una versión más nueva', codigo.replace('POLA2', 'POLA9')]]) {
      await importa(malo);
      const t = await B.espera(async () => (await B.dialogo()) && B.ev(() => JSON.stringify(window.__game.scene.getScene('Dialog').pages)), 5000);
      msgs.push([n, String(t).slice(0, 60)]);
      await B.pasaDialogos();
    }
    const tocado = await B.ev(() => localStorage.getItem('pol-historia-aventura'));
    ok('4 un código malo se explica y no toca nada', tocado === null && msgs.every(([, t]) => t && t !== 'null'), JSON.stringify(msgs));
    await importa(codigo);
    await B.pasaDialogos();
    const enMundo = await B.espera(async () => { await B.pasaDialogos(); return (await B.scenes()).includes('AvWorld'); }, 30000);
    await B.p.waitForTimeout(1500);
    const importado = await B.ev(() => ({ s: localStorage.getItem('pol-historia-aventura'), v: localStorage.getItem('pol-historia-aventura-volumen'), av: { mapa: window.__av.mapa, x: window.__av.x, y: window.__av.y } }));
    const o = JSON.parse(original.s), i = JSON.parse(importado.s);
    const igual = (k) => JSON.stringify(o[k]) === JSON.stringify(i[k]);
    const campos = ['prota', 'equipo', 'trastero', 'bolsa', 'plata', 'medallas', 'capturados', 'vistos', 'fama', 'opciones', 'flags', 'vencidos'];
    ok('4 importar en un perfil limpio: entra en la partida', !!enMundo);
    ok('4 la misma partida (equipo, Trastero, mochila, medallas, Bichodex, Sala de la fama, opciones)', campos.every(igual), campos.filter((k) => !igual(k)).join(' '));
    ok('4 la misma posición', o.mapa === importado.av.mapa && o.x === importado.av.x && o.y === importado.av.y, `${o.mapa} ${o.x},${o.y} → ${JSON.stringify(importado.av)}`);
    ok('4 y el mismo volumen (ajustes)', JSON.stringify(JSON.parse(importado.v || '{}')) === JSON.stringify(JSON.parse(original.v || '{}')) || Object.entries(JSON.parse(original.v)).every(([k, v]) => JSON.parse(importado.v)[k] === v), `${original.v} → ${importado.v}`);
    // con partida ya hecha: pregunta y la de antes queda como copia
    await B.p.reload();
    await B.aTitulo();
    await B.ev(() => { const a = JSON.parse(localStorage.getItem('pol-historia-aventura')); a.prota.nombre = 'Otro'; localStorage.setItem('pol-historia-aventura', JSON.stringify(a)); });
    await B.p.reload();
    await B.aTitulo();
    await importa(codigo);
    let pregunta = '';
    for (let n = 0; n < 6; n++) { const t = await B.ev(() => { const d = window.__game.scene.getScene('Dialog'); return d.sys.isActive() ? JSON.stringify(d.pages) + (d.choices?.length ? ' [opciones]' : '') : ''; }); if (/Seguro/.test(t)) { pregunta = t; break; } await B.k('Enter', 1, 400); }
    ok('4 si ya hay partida, pregunta antes de sustituirla', /Otro/.test(pregunta) && /copia/.test(pregunta), pregunta.slice(0, 120));
    await B.k('Enter', 1, 400); await B.pasaDialogos();
    const copia = await B.ev(() => JSON.parse(localStorage.getItem('pol-historia-aventura-copia') || 'null')?.prota?.nombre);
    ok('4 y la partida de antes queda como copia', copia === 'Otro', String(copia));
    ok('4 sin errores', B.errs.length === 0, B.errs.slice(0, 3).join(' | '));
    await B.ctx.close();
  }

  // ---------- 5. versión nueva ----------
  if (toca(5)) {
    AV = V1;
    const T = await nuevo();
    await T.ctx.addInitScript((s) => { if (!localStorage.getItem('pol-historia-aventura')) localStorage.setItem('pol-historia-aventura', s); }, JSON.stringify(tramo));
    await T.p.goto(HIST);
    await T.lista();
    const v1 = await T.ev(() => window.__avApp.version);
    await T.aTitulo();
    await T.ev(() => { const s = window.__game.scene.getScene('AvTitle'); s.sel = s.opts.indexOf('continuar'); s.refresh(); });
    await T.k('Enter');
    await T.espera(async () => (await T.scenes()).includes('AvWorld'));
    await T.p.waitForTimeout(1500); await T.pasaDialogos();
    // se publica la v2 mientras juegas
    AV = V2;
    let recargas = 0;
    T.p.on('framenavigated', (f) => { if (f === T.p.mainFrame()) recargas++; });
    await T.ev(() => window.__avReg.update());
    const nueva = await T.espera(() => T.ev(() => window.__avApp.nueva), 90000, 500);
    await T.p.waitForTimeout(2000);
    const sc = await T.scenes();
    ok('5 la versión nueva se baja mientras juegas, pero no se pregunta ni se recarga', nueva && sc.includes('AvWorld') && !(await T.dialogo()) && recargas === 0, JSON.stringify({ nueva, sc, recargas }));
    // y en el título, sí
    await T.ev(() => { const g = window.__game; g.scene.stop('AvWorld'); g.scene.start('AvTitle'); });
    const pregunta = await T.espera(async () => (await T.dialogo()) && T.ev(() => { const d = window.__game.scene.getScene('Dialog'); return JSON.stringify(d.pages); }), 15000);
    await T.p.screenshot({ path: DIR + 'app_version_nueva.png' });
    ok('5 en el título: «Hay versión nueva. A: actualizar»', /versión nueva/i.test(String(pregunta)), String(pregunta));
    // A (la opción marcada es «Actualizar»): se pasa el texto y se elige
    for (let i = 0; i < 10 && recargas === 0 && (await T.dialogo().catch(() => false)); i++) await T.k('Enter', 1, 400);
    const v2 = await T.espera(async () => { const v = await T.ev(() => window.__avApp?.lista && window.__avApp.version); return v && v !== v1 ? v : null; }, 30000, 500);
    const usa = await T.ev(() => [...document.scripts].map((s) => s.src).join(' '));
    ok('5 al aceptarlo se actualiza (recarga con la v2)', !!v2 && recargas >= 1 && usa.includes('v2.js'), JSON.stringify({ v1, v2, recargas, usa: usa.slice(-60) }));
    const c = Object.keys(await cachesDe(T.p)).filter((k) => k.startsWith('aventura-'));
    ok('5 solo queda la caché de la versión nueva', c.length === 1 && c[0] === `aventura-${v2}`, JSON.stringify(c));
    ok('5 la partida sigue ahí', await T.ev(() => !!JSON.parse(localStorage.getItem('pol-historia-aventura'))?.prota));
    await T.ctx.close();
  }

  await b.close();
  servidor.close();
  fs.rmSync(tmp, { recursive: true, force: true });
  console.log(fallos ? `APP AVENTURA: ${fallos} FALLOS` : 'APP AVENTURA OK');
  process.exit(fallos ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
