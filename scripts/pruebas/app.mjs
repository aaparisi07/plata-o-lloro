// Pruebas de la app instalable (docs/app-instalable.md): npm run prueba:app
//   solo=3,5         solo esas     dist=carpeta   un build ya hecho     historia=carpeta   el build de verdad de la Aventura
// Sirve el juego en /plata-o-lloro/ como GitHub Pages, y «cortar la red» es apagar el servidor.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { tmpdir } from 'node:os';
import { createRequire } from 'node:module';
import { execSync } from 'node:child_process';
import { build } from 'vite';
import { hazSW } from '../haz_sw.mjs';

const args = Object.fromEntries(process.argv.slice(2).map((a) => { const i = a.indexOf('='); return [a.slice(0, i), a.slice(i + 1)]; }));
const req = createRequire(import.meta.url);
let pw; try { pw = req('playwright'); } catch { pw = req(path.join(execSync('npm root -g').toString().trim(), 'playwright')); }
const { chromium, devices } = pw;

// ---------- el sitio ----------
const tmp = fs.mkdtempSync(path.join(tmpdir(), 'plata-app-'));
const V1 = path.join(tmp, 'v1'), V2 = path.join(tmp, 'v2'), AV = args.historia ? path.resolve(args.historia) : path.join(tmp, 'historia');
if (args.dist) fs.cpSync(args.dist, V1, { recursive: true }); else await build({ logLevel: 'error', build: { outDir: V1, emptyOutDir: true } });
// la versión nueva: el mismo juego con otro JS y un gráfico cambiado
fs.cpSync(V1, V2, { recursive: true });
const js = fs.readdirSync(`${V2}/assets`).find((f) => /^index-.*\.js$/.test(f));
fs.writeFileSync(`${V2}/assets/index-NUEVA123.js`, `window.__v2 = true;\n${fs.readFileSync(`${V2}/assets/${js}`, 'utf8')}`);
fs.rmSync(`${V2}/assets/${js}`);
fs.writeFileSync(`${V2}/index.html`, fs.readFileSync(`${V2}/index.html`, 'utf8').replace(js, 'index-NUEVA123.js'));
const version = { [V1]: hazSW(V1), [V2]: hazSW(V2) };
if (!args.historia) { // una Aventura de mentira, con su propio service worker
  fs.mkdirSync(AV);
  fs.writeFileSync(`${AV}/index.html`, '<!doctype html><title>Aventura</title><h1>AVENTURA</h1><img src="cosa.svg"><script>navigator.serviceWorker.register("sw.js")</script>');
  fs.writeFileSync(`${AV}/cosa.svg`, '<svg xmlns="http://www.w3.org/2000/svg" width="4" height="4"/>');
  fs.writeFileSync(`${AV}/sw.js`, 'self.addEventListener("install",(e)=>{self.skipWaiting();e.waitUntil(caches.open("pol-pagina").then((c)=>c.add("./")))});self.addEventListener("activate",(e)=>e.waitUntil(clients.claim()));self.addEventListener("fetch",(e)=>e.respondWith(caches.match(e.request).then((r)=>r||fetch(e.request))));');
}
const MIME = { html: 'text/html', js: 'text/javascript', css: 'text/css', json: 'application/json', webmanifest: 'application/manifest+json', png: 'image/png', jpeg: 'image/jpeg', svg: 'image/svg+xml', ogg: 'audio/ogg', mp3: 'audio/mpeg', woff2: 'font/woff2', woff: 'font/woff' };
let raiz = V1, pedidas = [], srv = null, puerto = 0;
const sirve = () => new Promise((ok) => {
  srv = http.createServer((q, r) => {
    let p = decodeURIComponent(new URL(q.url, 'http://x').pathname);
    pedidas.push(q.url);
    if (!p.startsWith('/plata-o-lloro/')) { r.writeHead(404).end(); return; }
    p = p.slice(15);
    const f = p.startsWith('historia/') ? path.join(AV, p.slice(9) || 'index.html') : path.join(raiz, p || 'index.html');
    const cual = fs.existsSync(f) && fs.statSync(f).isDirectory() ? path.join(f, 'index.html') : f;
    if (!fs.existsSync(cual)) { r.writeHead(404).end(); return; }
    r.writeHead(200, { 'Content-Type': MIME[path.extname(cual).slice(1)] || 'application/octet-stream', 'Cache-Control': 'max-age=600' }).end(fs.readFileSync(cual));
  }).listen(puerto, () => { puerto = srv.address().port; ok(); });
});
const corta = () => new Promise((ok) => { srv.close(ok); srv.closeAllConnections(); });
await sirve();
const URL_ = `http://localhost:${puerto}/plata-o-lloro/`;

// ---------- el navegador ----------
const nav = await chromium.launch({ channel: 'chromium', args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--autoplay-policy=document-user-activation-required'] });
let ctx = null, page = null, errores = [];
async function perfil({ disp = 'Pixel 7', avisos = false } = {}) {
  await ctx?.close();
  ctx = await nav.newContext({ ...devices[disp], serviceWorkers: 'allow' });
  await ctx.grantPermissions(['clipboard-read', 'clipboard-write'], { origin: `http://localhost:${puerto}` });
  if (!avisos) await ctx.addInitScript(() => { window.__sinAvisos = true; });
  return abre();
}
async function abre(url = URL_) {
  page = await ctx.newPage(); errores = [];
  page.on('pageerror', (e) => errores.push(e.message));
  await page.goto(url);
  if (url === URL_) await titulo();
  return page;
}
const espera = (ms) => page.waitForTimeout(ms);
const hasta = (f, a, ms = 40000) => page.waitForFunction(f, a, { timeout: ms });
const titulo = () => hasta(() => window.__game?.scene.isActive('Title'));
const lista = () => hasta(() => __app.lista && navigator.serviceWorker.controller, null, 90000);
const A = async (n = 1, ms = 480) => { for (let i = 0; i < n; i++) { await page.keyboard.press('Enter'); await espera(ms); } };
const alMenu = async () => { for (let i = 0; i < 12 && !await activa('Mode'); i++) await A(1, 500); assert(await activa('Mode')); };
const activa = (k) => page.evaluate((x) => __game.scene.isActive(x), k);
const escena = async (k, p = {}) => {
  await page.evaluate(([x, y]) => { __game.scene.getScenes(true).forEach((s) => __game.scene.stop(s.sys.settings.key)); __game.scene.start(x, y); }, [k, p]);
  await hasta((x) => __game.scene.getScene(x).sys.settings.status === 5, k, 20000);
};
const cierra = async (n = 25) => { for (let i = 0; i < n && await activa('Dialog'); i++) await A(1, 300); };
const boton = (t) => page.locator('.panel button', { hasText: t });
const cachesDe = () => page.evaluate(async () => Object.fromEntries(await Promise.all((await caches.keys()).map(async (k) => [k, (await (await caches.open(k)).keys()).map((r) => new URL(r.url).pathname)]))));
// una partida con de todo
const conPartida = () => page.evaluate(() => {
  __reset('noche'); __startAs('ra');
  Object.assign(__state, { zone: 'falla', x: 20, y: 13, time: 22 * 60 + 15, plata: 57, rec: ['villa', 'juan'], bag: { mechero: 1 } });
  __state.team.push({ id: 'villa', hp: 80 }, { id: 'juan', hp: 64 }); __state.done.villa = __state.done.juan = true;
  __state.trail = [{ x: 21, y: 13, dir: 'left' }, { x: 22, y: 13, dir: 'left' }];
  localStorage.setItem('plata-o-lloro:noche', JSON.stringify({ v: 1, state: __state }));
  __save.addCromo('sam'); __save.addCromo('sam'); __save.addCromo('fran'); __save.record('maraton', 88, 'max'); __save.recordCarrera(92.5, 29.1, 2);
  __save.pref('comoVisto', true); __save.pref('rapido', true); __save.addEff('ra>villa>Prueba', 2);
  localStorage.setItem('pol-volumen', JSON.stringify({ musica: 0.3, efectos: 0.6 })); localStorage.setItem('pol-combates', 'dibujos');
});
const CLAVES = ['plata-o-lloro:v1', 'plata-o-lloro:noche', 'pol-volumen', 'pol-combates'];
const guardado = () => page.evaluate((k) => k.map((x) => { const v = localStorage.getItem(x); try { return JSON.parse(v); } catch { return v; } }), CLAVES);
const ajustes = async () => { await escena('Mode'); await page.keyboard.press('ArrowUp'); await espera(120); await page.keyboard.press('ArrowRight'); await espera(500); await A(1, 200); await boton('Cerrar').waitFor(); };

const pruebas = {
  async '1 Manifiesto: válido e instalable, con sus iconos'() {
    await perfil(); await lista();
    const cdp = await ctx.newCDPSession(page);
    const m = await cdp.send('Page.getAppManifest');
    assert.deepEqual(m.errors, []);
    const d = JSON.parse(m.data);
    assert.equal(new URL(d.start_url, m.url).pathname, '/plata-o-lloro/'); assert.equal(new URL(d.scope, m.url).pathname, '/plata-o-lloro/');
    assert.equal(d.id, '/plata-o-lloro/noche'); assert.equal(d.display, 'standalone'); assert.equal(d.orientation, 'portrait');
    const { installabilityErrors: e } = await cdp.send('Page.getInstallabilityErrors');
    // (las ventanas de prueba son de incógnito, y ahí Chrome no deja instalar nada: es lo único que puede salir)
    assert.deepEqual(e.map((x) => x.errorId).filter((x) => x !== 'in-incognito'), []);
    const tam = await page.evaluate((l) => Promise.all(l.map((s) => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(`${i.width}x${i.height}`); i.onerror = no; i.src = s; }))), [...d.icons.map((i) => i.src), 'icons/noche-180.png']);
    assert.deepEqual(tam, ['192x192', '512x512', '512x512', '180x180']);
  },
  async '2a Sin conexión: arranca, se empieza una noche, se va a las cuatro zonas y se gana un combate'() {
    await perfil(); await lista(); await corta();
    try {
      await page.close(); await abre();
      const rotas = []; page.on('requestfailed', (r) => rotas.push(r.url()));
      await alMenu();
      await page.evaluate(() => __save.pref('comoVisto', true)); await A(1, 900); assert(await activa('Select'));
      await A(1, 700); for (let i = 0; i < 25 && !await activa('World'); i++) await A(1, 400);
      await hasta(() => __game.scene.isActive('World')); await cierra();
      const otros = await page.evaluate(() => __data.characters.order.filter((x) => x !== __state.me));
      for (const z of ['chalet', 'falla', 'cedro', 'bares']) { await page.evaluate((k) => { Object.assign(__state, { zone: k, x: null, y: null }); __game.scene.getScene('World').scene.restart({}); }, z).catch(() => {}); await espera(700); await cierra(); }
      // un combate jugado de verdad, hasta el final
      await page.evaluate((id) => { __game.scene.getScene('World').scene.start('Battle', { rivalId: id, opts: {} }); }, otros[0]);
      await hasta(() => __game.scene.isActive('Battle')); await page.evaluate(() => { __save.pref('marcas', true); });
      await espera(1500);
      for (let i = 0; i < 90 && await activa('Battle'); i++) {
        await page.evaluate(() => { const b = __game.scene.getScene('Battle').b; if (b) { b.foe.hp = Math.min(b.foe.hp, 5); b.team.forEach((m) => { m.hp = 100; }); } }); // aquí no se mira quién gana
        await A(1, 420);
      }
      await hasta(() => __game.scene.isActive('World')); await cierra();
      assert(await page.evaluate((id) => __state.rec.includes(id), otros[0]), 'no ha bajado');
      assert.deepEqual(errores, []); assert.deepEqual(rotas, []);
    } finally { await sirve(); }
  },
  async '2b Sin conexión: se sigue la noche, y a las dos la votación, Las Rondas y el final'() {
    await perfil(); await conPartida(); await lista(); await corta();
    try {
      await page.close(); await abre();
      const rotas = []; page.on('requestfailed', (r) => rotas.push(r.url()));
      for (let i = 0; i < 20 && !await activa('World'); i++) await A(1, 500);
      await hasta(() => __game.scene.isActive('World')); await cierra();
      assert.equal(await page.evaluate(() => __state.plata), 57);
      await page.evaluate(() => { Object.assign(__state, { time: 26 * 60, zone: 'bares', x: 20, y: 12, trail: __state.rec.map((_, i) => ({ x: 20 - i, y: 12, dir: 'right' })) }); __game.scene.getScene('World').scene.restart({}); });
      for (let i = 0; i < 90 && !await activa('Rondas'); i++) await A(1, 450);
      assert(await activa('Rondas'), 'no llega a Las Rondas');
      // jugada de verdad, a la carta que salga (con pocas vidas, para que no dure un cuarto de hora)
      await page.evaluate(() => { const g = __game.scene.getScene('Rondas').g; g.lives = g.lives.map(() => 1); });
      await page.evaluate(() => { window.__m = setInterval(() => ['keydown', 'keyup'].forEach((k) => dispatchEvent(new KeyboardEvent(k, { code: 'Enter', key: 'Enter' }))), 460); });
      await hasta(() => __game.scene.getScene('Rondas').phase === 'end', null, 80000); await page.evaluate(() => clearInterval(window.__m));
      await espera(2500); await A(1, 900); await hasta(() => __game.scene.isActive('End')); // el final pide soltar y volver a dar
      await espera(1200);
      assert.deepEqual(errores, []); assert.deepEqual(rotas, []);
    } finally { await sirve(); }
  },
  async '3 Sin conexión: todos los minijuegos se abren con sus gráficos, y uno se juega'() {
    await perfil(); await lista(); await corta();
    try {
      await page.close(); await abre();
      const rotas = []; page.on('requestfailed', (r) => rotas.push(r.url()));
      const sin = await page.evaluate(() => { window.__mal = []; const T = __game.textures, get = T.get; T.get = function (k) { const t = get.call(this, k); if (typeof k === 'string' && t.key === '__MISSING') window.__mal.push(k); return t; }; return window.__mal; }); assert.deepEqual(sin, []);
      for (const [k, p] of [['Truc', { mode: 'game', seats: ['ra', 'juan', 'villa', 'alvarito'] }], ['Futbolin', { teams: [{ fwd: 'ra', gk: 'juan' }, { fwd: 'cis', gk: 'villa' }], role: 'fwd' }], ['Rondas', { chars: ['ra', 'juan', 'villa'] }], ['Carrera', { me: 'cis' }], ['I20', {}], ['Maraton', { me: 'ra' }], ['Cocina', {}], ['Mezcla', {}], ['Bus', { aboard: ['ra', 'juan', 'cis'] }], ['Pasapalabra', { me: 'ra' }], ['Reto_gregor', { me: 'ra' }], ['Reto_joseja', { me: 'ra' }]]) { await escena(k, p); await espera(500); }
      assert.deepEqual(rotas, []); assert.deepEqual(await page.evaluate(() => window.__mal), []);
      await escena('Reto_villa', { me: 'ra' }); // la batalla de rimas, entera
      const fase = () => page.evaluate(() => __game.scene.getScene('Reto_villa').fase);
      for (let i = 0; i < 90 && await fase() !== 'fin'; i++) await A(1, 500);
      assert.equal(await fase(), 'fin', 'no se acaba'); assert.deepEqual(errores, []);
    } finally { await sirve(); }
  },
  async '4 La Aventura: va directa a la red, con lo suyo, y nada suyo acaba en nuestra caché'() {
    await perfil(); await lista();
    await page.evaluate(async () => { const c = await caches.open('pol-fija'); await c.put('/plata-o-lloro/historia/prueba', new Response('suya')); });
    pedidas = [];
    const noche = page, av = await ctx.newPage(), deSW = [];
    av.on('response', (r) => { if (r.url().includes('/historia/') && r.fromServiceWorker()) deSW.push(r.url()); });
    await av.goto(`${URL_}historia/`); await av.waitForTimeout(args.historia ? 9000 : 1500);
    assert(pedidas.some((u) => u === '/plata-o-lloro/historia/'), 'no ha ido a la red');
    assert.notEqual(await av.title(), ''); assert.equal(await av.evaluate(() => !!window.__app), false, 'ha salido la Noche');
    if (!args.historia) assert.equal(await av.textContent('h1'), 'AVENTURA');
    const suyo = await av.evaluate(async () => (await navigator.serviceWorker.getRegistration())?.scope); assert(suyo.endsWith('/historia/'), `la lleva ${suyo}`);
    page = noche;
    const c = await cachesDe();
    for (const [k, l] of Object.entries(c)) assert(k.startsWith('noche-app-') ? !l.some((u) => u.includes('/historia')) : l.every((u) => u.includes('/historia')), k);
    // sin red, la nuestra no responde por ella aunque esté al mando
    const r = await page.evaluate(() => fetch('/plata-o-lloro/historia/no-existe').then((x) => x.status)); assert.equal(r, 404);
    // y al cambiar de versión, sus cachés siguen
    raiz = V2;
    try {
      await page.reload(); await titulo(); await hasta(async (v) => (await caches.keys()).filter((k) => k.startsWith('noche-app-')).join() === `noche-app-${v}`, version[V2], 90000);
      assert((await cachesDe())['pol-fija'], 'ha borrado las de la Aventura');
    } finally { raiz = V1; }
  },
  async '5 Partida: exportar y cargar en un móvil limpio deja lo mismo'() {
    await perfil(); await conPartida(); const antes = await guardado();
    await ajustes(); await boton('Exportar').tap(); await boton('Copiar').tap();
    await page.getByText('¡Copiado!').waitFor();
    const codigo = await page.evaluate(() => navigator.clipboard.readText());
    assert.match(codigo, /^POL1z:[A-Za-z0-9+-]+:[0-9a-f]{8}$/); assert.equal(codigo, await page.inputValue('.panel textarea'));
    await perfil({ disp: 'iPhone 13' });
    assert.equal((await guardado())[1], null);
    await ajustes(); await boton('Importar').tap();
    // pegado desde WhatsApp: con texto alrededor y cortado en líneas
    await page.fill('.panel textarea', `toma nano:\n${codigo.replace(/(.{40})/g, '$1\n')}\n`); await boton('Cargar').tap();
    await page.getByText(/noche de RA a las 22:15, con 2 bajados, 2 cromos y 2 récords/).waitFor();
    assert.equal((await guardado())[1], null, 'ha cargado sin confirmar');
    await Promise.all([page.waitForEvent('load'), boton('Sí, cargar').tap()]); await titulo();
    assert.deepEqual(await guardado(), antes);
    await A(1, 900); await page.evaluate(() => __game.registry.set('modeSel', 0)); await escena('Mode'); await espera(500);
    for (let i = 0; i < 14 && !await activa('World'); i++) await A(1, 500);
    await hasta(() => __game.scene.isActive('World'));
    assert.deepEqual(await page.evaluate(() => [__state.me, __state.plata, __state.rec, __state.zone]), ['ra', 57, ['villa', 'juan'], 'falla']);
    assert.deepEqual(errores, []);
  },
  async '6 Partida: con un código malo lo dice y no toca nada; y se puede decir que no'() {
    await perfil(); await conPartida(); const antes = await guardado();
    await ajustes(); await boton('Exportar').tap(); const codigo = await page.inputValue('.panel textarea');
    await boton('Volver').tap(); await boton('Importar').tap();
    for (const [t, dice] of [['', /no hay nada/], ['hola, ¿bajas?', /no es un código/], [codigo.slice(0, -30), /cortado/], [codigo.replace(/:(.{9})./, (m, a) => `:${a}${m.endsWith('A') ? 'B' : 'A'}`), /cortado/], [codigo.replace('POL1', 'POL7'), /otra versión/]]) {
      await page.fill('.panel textarea', t); await boton('Cargar').tap(); await page.locator('.panel .dice', { hasText: dice }).waitFor({ timeout: 4000 });
      assert.deepEqual(await guardado(), antes, t);
    }
    await page.fill('.panel textarea', codigo); await boton('Cargar').tap(); await boton('No, déjalo').tap(); await espera(300);
    assert.deepEqual(await guardado(), antes);
    await page.keyboard.press('Escape'); await espera(200); assert.equal(await page.locator('.panel').count(), 0); assert(await activa('Mode'));
  },
  async '7 Versión nueva: avisa en el título, no a mitad de la noche, y al aceptar se actualiza'() {
    raiz = V1;
    await perfil(); await lista();
    try {
      await page.evaluate(() => { __save.pref('comoVisto', true); });
      await conPartida(); await escena('World');
      raiz = V2;
      const nadie = page.waitForEvent('load', { timeout: 6000 }).then(() => 'recarga', () => 'nada');
      await page.evaluate(() => navigator.serviceWorker.getRegistration().then((r) => r.update()));
      await hasta(() => __app.nueva, null, 60000);
      assert.equal(await nadie, 'nada', 'se ha recargado a mitad de la noche'); assert(await activa('World'));
      await escena('Title'); await espera(600);
      const t = () => page.evaluate(() => __game.scene.getScene('Title').children.list.filter((o) => o.type === 'Text' && o.visible).map((o) => o.text).join('|'));
      assert.match(await t(), /A: actualizar[^]*Hay versión nueva/);
      // B: luego, y se puede jugar; al volver al título, otra vez
      await page.keyboard.press('Escape'); await espera(500); assert.doesNotMatch(await t(), /versión nueva/); await A(1, 700); assert(await activa('Mode'));
      await escena('Title'); await espera(600); assert.match(await t(), /versión nueva/);
      await Promise.all([page.waitForEvent('load'), page.keyboard.press('Enter')]); await titulo();
      assert.equal(await page.evaluate(() => window.__v2), true); await espera(1500);
      assert.deepEqual(Object.keys(await cachesDe()).filter((k) => k.startsWith('noche-app-')), [`noche-app-${version[V2]}`], 'quedan cachés viejas');
      assert.equal((await guardado())[1].state.plata, 57); assert.equal(await page.evaluate(() => __app.nueva), false);
    } finally { raiz = V1; }
  },
  async '8 Versión nueva: solo se baja lo que ha cambiado'() {
    raiz = V1; await perfil(); await lista(); raiz = V2; pedidas = [];
    try {
      await page.evaluate(() => navigator.serviceWorker.getRegistration().then((r) => r.update()));
      await hasta(() => __app.nueva, null, 60000);
      const l = pedidas.filter((u) => !u.includes('sw.js')); assert(l.length < 12 && l.some((u) => u.includes('NUEVA123')), `${l.length}: ${l.slice(0, 9)}`);
    } finally { raiz = V1; }
  },
  async '9 Aviso de instalar: una vez en iPhone, con los pasos; en Android, con botón; y nunca si ya está instalada'() {
    await perfil({ disp: 'iPhone 13', avisos: true });
    await alMenu(); await page.getByText('Añadir a pantalla de inicio').waitFor(); await boton('Vale').tap(); await espera(400);
    assert.equal(await page.locator('.panel').count(), 0);
    await page.reload(); await titulo(); await alMenu(); await espera(500); assert.equal(await page.locator('.panel').count(), 0, 'sale dos veces');
    await perfil({ avisos: true });
    await page.evaluate(() => { const e = new Event('beforeinstallprompt', { cancelable: true }); e.prompt = async () => { window.__pide = true; }; e.userChoice = Promise.resolve({ outcome: 'accepted' }); window.dispatchEvent(e); window.__parado = e.defaultPrevented; });
    await alMenu(); await boton('Instalar').tap(); assert.deepEqual(await page.evaluate(() => [window.__pide, window.__parado]), [true, true]);
    await ctx.close(); ctx = null;
    ctx = await nav.newContext({ ...devices['iPhone 13'] }); await ctx.addInitScript(() => { Object.defineProperty(navigator, 'standalone', { value: true }); });
    await abre(); await alMenu(); await espera(500); assert.equal(await page.locator('.panel').count(), 0, 'sale ya instalada');
  },
  async '10 A pantalla completa: con notch y barra de gestos los mandos se ven, funcionan y no hay zoom; y suena al primer toque'() {
    await perfil({ disp: 'iPhone 13' });
    const cdp = await ctx.newCDPSession(page);
    await page.setViewportSize({ width: 390, height: 844 });
    await cdp.send('Emulation.setSafeAreaInsetsOverride', { insets: { top: 47, bottom: 34, left: 0, right: 0 } });
    await page.reload(); await titulo(); await espera(500);
    const r = await page.evaluate(() => { const b = (s) => { const x = document.querySelector(s).getBoundingClientRect(); return [x.left, x.top, x.right, x.bottom].map(Math.round); }; return { c: b('#game canvas'), d: b('.dpad'), bajo: b('.dpad .d'), a: b('.ab .a'), alto: document.documentElement.scrollHeight, H: innerHeight }; });
    assert(r.c[1] >= 47, `el juego se mete en el notch: ${JSON.stringify(r)}`); assert(r.d[1] >= r.c[3] && r.bajo[3] <= 844 - 34 && r.a[3] <= 844 - 34, `mandos: ${JSON.stringify(r)}`); assert(r.alto <= r.H);
    assert.equal(await page.evaluate(() => __game.sound.context.state), 'suspended');
    await page.touchscreen.tap(195, 300); await hasta(() => __game.sound.context.state === 'running', null, 5000);
    await hasta(() => __game.scene.isActive('Mode')); await espera(600);
    const sel = () => page.evaluate(() => __game.scene.getScene('Mode').sel);
    const cent = (s) => page.evaluate((x) => { const b = document.querySelector(x).getBoundingClientRect(); return [b.left + b.width / 2, b.top + b.height / 2]; }, s);
    const s0 = await sel(); await page.touchscreen.tap(...await cent('.dpad .d')); await espera(200); assert.equal(await sel(), (s0 + 1) % 3);
    await page.touchscreen.tap(...await cent('.ab .b')); await hasta(() => __game.scene.isActive('Title'));
    const [x, y] = await cent('#game canvas');
    await cdp.send('Input.synthesizePinchGesture', { x, y, scaleFactor: 2, gestureSourceType: 'touch' }).catch(() => {});
    assert.equal(await page.evaluate(() => visualViewport.scale), 1);
  },
};

let malas = 0;
const solo = args.solo?.split(',');
for (const [n, f] of Object.entries(pruebas)) {
  if (solo && !solo.includes(n.split(' ')[0])) continue;
  const t0 = Date.now();
  try { await f(); console.log(`bien  ${n} (${Math.round((Date.now() - t0) / 1000)} s)`); } catch (e) {
    malas++; console.log('     ', await page.evaluate(() => __game.scene.getScenes(true).map((s) => s.sys.settings.key).join(' ')).catch(() => ''), e.stack.match(/app\.mjs:\d+/)?.[0]);
    console.log(`MAL   ${n}\n      ${String(e.message).split('\n').slice(0, 12).join('\n      ')}`);
    if (args.fotos) await page?.screenshot({ path: path.join(args.fotos, `app_${n.split(' ')[0]}.png`) }).catch(() => {});
  }
}
console.log(malas ? `\n${malas} mal` : '\nTodo bien');
await nav.close(); await corta(); fs.rmSync(tmp, { recursive: true, force: true });
process.exit(malas ? 1 : 0);
