// Ayudas para las pruebas de navegador de la Aventura (Playwright con el iPhone 13).
// Antes: npm run build && npx vite preview --port 5181 --strictPort
// Las capturas van a $CAPTURAS (por defecto /tmp/pruebas-aventura/).
const { chromium, devices } = require('playwright');
const fs = require('fs');
const DIR = (process.env.CAPTURAS || '/tmp/pruebas-aventura') + '/';
fs.mkdirSync(DIR, { recursive: true });
const URL = process.env.URL || 'http://localhost:5181/plata-o-lloro/historia/';
const SAVE = { v: 1, prota: { sexo: 'chico', nombre: 'Prota' }, mapa: 'marxalenes', x: 23, y: 12, dir: 'down', equipo: [], trastero: [], bolsa: { taronja: 5, horchata: 3 }, plata: 300, medallas: [], flags: { inicial: true, fredyPorta: false, fredyEligio: 'anguileta', fredy1: true, bitxodex: true }, vencidos: [], vistos: ['brasilla', 'anguileta'], capturados: ['brasilla'], centro: { mapa: 'centro' }, gimnasio: 0, segundos: 20 };

// del título a HISTORIA: el título recuerda la última modalidad, así que se baja hasta que esté marcada
async function aHistoria(T) {
  await T.k('Enter');
  for (let i = 0; i < 30 && !(await T.scenes()).includes('Mode'); i++) await T.p.waitForTimeout(100);
  await T.p.waitForTimeout(300);
  for (let i = 0; i < 4 && (await T.ev(() => window.__game.scene.getScene('Mode').sel)) !== 2; i++) await T.k('ArrowDown');
  await T.k('Enter');
}

async function open() {
  const b = await chromium.launch();
  // MOVIL=360: un Android de 360 × 740 en vez del iPhone 13 (para mirar los textos y las pantallas a 360 px)
  // VENTANA=1920x960 (o 1280x720): el navegador del ordenador, con la ventana panorámica
  const [vw, vh] = (process.env.VENTANA || '').split('x').map(Number);
  const dev = vw ? { viewport: { width: vw, height: vh } } : process.env.MOVIL === '360' ? { viewport: { width: 360, height: 740 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true, userAgent: devices['Pixel 5'].userAgent } : devices['iPhone 13'];
  const ctx = await b.newContext({ ...dev });
  const p = await ctx.newPage();
  const errs = [];
  p.on('console', (m) => { if (m.type() === 'error') errs.push(m.text()); });
  p.on('pageerror', (e) => errs.push('PAGEERR ' + e.message));
  await p.goto(URL);
  await p.waitForTimeout(2000);
  // los menús de combate (LUCHAR…, ataques, bichos) solo aceptan una A que llega 350 ms después de la anterior
  // (input.aCalma, QA final): si uno está abierto y la última A fue hace menos, se espera lo que falte. Así las
  // pruebas que pasan textos a 220 ms siguen eligiendo. La prueba a_machacada pasa CALMA=0 para machacar de verdad.
  let ultA = 0;
  const esA = (key) => ['Enter', 'Space', 'z', 'KeyZ', 'NumpadEnter'].includes(key);
  const enMenuCalma = () => p.evaluate(() => {
    const g = window.__game; if (!g) return false;
    const b = g.scene.getScene('AvBattle'), pa = g.scene.getScene('AvParty');
    if (pa?.sys.isActive() && pa.d?.modo === 'cambio' && !pa.busy) return true;
    return !!(b?.sys.isActive() && !b.busy && !b.msgDone && (b.mode === 'root' || b.mode === 'moves'));
  }).catch(() => false);
  const k = async (key, n = 1, wait = 140, calma = true) => {
    for (let i = 0; i < n; i++) {
      if (calma && esA(key) && performance.now() - ultA < 380 && (await enMenuCalma())) await p.waitForTimeout(380 - (performance.now() - ultA));
      await p.keyboard.down(key);
      if (esA(key)) ultA = performance.now();
      await p.waitForTimeout(50); await p.keyboard.up(key); await p.waitForTimeout(wait);
    }
  };
  const scenes = () => p.evaluate(() => window.__game.scene.getScenes(true).map((s) => s.scene.key).join(','));
  const ev = (fn, a) => p.evaluate(fn, a);
  const skipDialog = async (max = 40) => { for (let i = 0; i < max; i++) { const s = await scenes(); if (!s.includes('Dialog')) return; await k('Enter', 1, 250); } };
  return { b, p, errs, k, scenes, ev, skipDialog };
}

// partida guardada con lo que haga falta (medallas, flags...) y un equipo de nivel n
async function partida(extra = {}, nivel = 20) {
  const T = await open();
  const s = { ...SAVE, medallas: ['careta', 'coixi'], plata: 3000, bolsa: { taronja: 10, horchata: 5, farto: 3 },
    flags: { inicial: true, fredyPorta: false, fredyEligio: 'anguileta', fredy1: true, bitxodex: true, tupper: true, tupperOn: true, valenbisi: true, fredy3: true, visto_burjassot: true, felixDespierto: true, repelente: 99999 },
    vencidos: ['iaia', 'marz', 'felix', 'fredy2', 'fredy3'], gimnasio: 3, mapa: 'paterna', x: 5, y: 23, dir: 'down', ...extra };
  await T.ev((x) => { localStorage.setItem('pol-historia-aventura', x); localStorage.setItem('pol-historia-aventura-instalar', '1'); }, JSON.stringify(s));
  await T.p.reload(); await T.p.waitForTimeout(1500);
  await aHistoria(T);
  for (let i = 0; i < 40; i++) { const sc = await T.scenes(); if (sc.startsWith('AvWorld')) break; if (i % 5 === 4) await T.k('Enter', 1, 300); await T.p.waitForTimeout(300); }
  await T.skipDialog(); await T.p.waitForTimeout(800); await T.skipDialog();
  await T.ev((n) => { const crear = window.__avCrear; window.__av.equipo = [['brasilla', n], ['petardet', n - 2], ['colomet', n - 3]].map(([id, l]) => crear(id, l)); }, nivel);
  T.ir = async (mapa, x, y, dir = 'down') => {
    await T.ev(([mapa, x, y, dir]) => { Object.assign(window.__av, { mapa, x, y, dir }); window.__game.scene.getScene('AvWorld').scene.restart({}); }, [mapa, x, y, dir]);
    await T.p.waitForTimeout(900); await T.skipDialog();
  };
  return T;
}
module.exports = { open, partida, DIR, aHistoria };
