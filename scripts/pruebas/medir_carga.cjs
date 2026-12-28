// Mide lo que tarda en abrir la Aventura con la red limitada a "3G rápido" (el de las DevTools de Chrome:
// 1,44 Mbit/s de bajada, 562 ms de latencia) en el iPhone 13 simulado: primera carga (caché vacía) y segunda.
// node scripts/pruebas/medir_carga.cjs [url]   (por defecto el preview local; también la web publicada)
const { chromium, devices } = require('playwright');
const URL = process.argv[2] || 'http://localhost:5182/plata-o-lloro/historia/'; // (antes: node scripts/pruebas/red_lenta.cjs)
const SAVE = { v: 1, prota: { sexo: 'chico', nombre: 'Prota' }, mapa: 'marxalenes', x: 23, y: 12, dir: 'down', equipo: [], trastero: [], bolsa: { taronja: 5, horchata: 3 }, plata: 300, medallas: [], flags: { inicial: true, fredy1: true, bitxodex: true }, vencidos: [], vistos: [], capturados: [], lugares: [], recibidos: [], gimnasio: 1, segundos: 60 };
(async () => {
  const proxy = /localhost/.test(URL) ? undefined : (process.env.HTTPS_PROXY ? { server: process.env.HTTPS_PROXY } : undefined);
  const b = await chromium.launch({ proxy });
  const ctx = await b.newContext({ ...devices['iPhone 13'], ignoreHTTPSErrors: true, serviceWorkers: 'allow' });
  await ctx.addInitScript((s) => {
    if (!localStorage.getItem('pol-historia-aventura')) localStorage.setItem('pol-historia-aventura', s);
    localStorage.setItem('pol-historia-aventura-instalar', '1'); localStorage.setItem('pol-modo', '2');
  }, JSON.stringify(SAVE));
  const p = await ctx.newPage();
  // la red lenta: en local, con el proxy de red_lenta.cjs (también frena al service worker); en la web, la
  // limitación de Chrome (solo la página)
  // limitación de Chrome (la página y, en cuanto aparece, también el service worker)
  if (!/localhost/.test(URL)) {
    const RED = { offline: false, latency: 562.5, downloadThroughput: 184320, uploadThroughput: 84375 };
    const cdp = await ctx.newCDPSession(p);
    await cdp.send('Network.enable');
    await cdp.send('Network.emulateNetworkConditions', RED);
    const bcdp = await b.newBrowserCDPSession();
    const atados = new Set();
    setInterval(async () => {
      const { targetInfos } = await bcdp.send('Target.getTargets').catch(() => ({ targetInfos: [] }));
      for (const t of targetInfos) {
        if (t.type !== 'service_worker' || atados.has(t.targetId)) continue;
        atados.add(t.targetId);
        const { sessionId } = await bcdp.send('Target.attachToTarget', { targetId: t.targetId, flatten: true });
        await bcdp.send('Network.enable', {}, sessionId).catch(() => {});
        await bcdp.send('Network.emulateNetworkConditions', RED, sessionId).catch(() => {});
      }
    }, 30).unref();
  }
  let pet = 0, bytes = 0;
  p.on('requestfinished', async (r) => { pet++; try { const s = await r.sizes(); bytes += s.responseBodySize; } catch { /* nada */ } });
  const esc = () => p.evaluate(() => (window.__game ? window.__game.scene.getScenes(true).map((x) => x.scene.key).join(',') : '')).catch(() => '');
  const espera = async (fn, max = 400000) => { const t = Date.now(); while (Date.now() - t < max) { if (await fn()) return true; await p.waitForTimeout(100); } return false; };
  const k = async (key) => { await p.keyboard.down(key); await p.waitForTimeout(50); await p.keyboard.up(key); };
  const una = async (nombre) => {
    pet = 0; bytes = 0;
    const t0 = Date.now();
    await p.goto(URL, { waitUntil: 'commit' });
    await espera(async () => /(^|,)(Title|Mode)(,|$)/.test(await esc()));
    const tTitulo = Date.now() - t0;
    // al título de la Aventura: el título recuerda HISTORIA
    await k('Enter');
    await espera(async () => (await esc()).includes('Mode'));
    await p.waitForTimeout(300);
    for (let i = 0; i < 4 && (await p.evaluate(() => window.__game.scene.getScene('Mode').sel)) !== 2; i++) { await k('ArrowDown'); await p.waitForTimeout(150); }
    const t1 = Date.now();
    await k('Enter');
    await espera(async () => p.evaluate(() => { const s = window.__game.scene.getScene('AvTitle'); return !!(s && s.scene.isActive() && s.items && s.items.length); }).catch(() => false));
    const tAvTitulo = Date.now() - t1;
    const t2 = Date.now();
    await k('Enter'); // continuar
    await espera(async () => p.evaluate(() => { const w = window.__game.scene.getScene('AvWorld'); return !!(w && w.scene.isActive() && w.player); }).catch(() => false));
    const tMundo = Date.now() - t2;
    await p.waitForTimeout(500);
    const r = { nombre, hastaTituloNoche: tTitulo, abrirAventura: tAvTitulo, continuarHastaMapa: tMundo, total: tTitulo + tAvTitulo + tMundo, peticiones: pet, MB: +(bytes / 1048576).toFixed(1) };
    console.log(JSON.stringify(r));
    return r;
  };
  await una('primera');
  await p.waitForTimeout(60000); // un minuto jugando: lo que se baja por detrás termina y el service worker lo guarda
  await una('segunda');
  await b.close();
})();
