// Ningún cuadro de "falta textura" con la red lenta y la caché vacía (QA Muse, tramo 3: cuadrados negros con una
// diagonal verde en continuar, en menús y en el icono de la Horchata). En el iPhone 13 simulado, detrás del proxy
// de red_lenta.cjs (3G rápido, también para el service worker) y sin nada en la caché: se abre el título de la
// Aventura con una partida (continuar) en cuanto sale, se entra al mapa en cuanto se puede y se abren a la vez,
// sin esperar a que acabe lo que baja por detrás, el móvil y todas sus pantallas, la mochila con todos los objetos
// y la pantalla de equipo. Se mira en cada una nada más abrirla y otra vez cuando ya ha bajado todo (un gráfico
// creado sin su textura se queda en negro aunque la textura llegue luego).
// node scripts/pruebas/texturas_lentas.cjs   (con el preview en 5181; levanta su propio proxy lento en 5183)
const { chromium, devices } = require('playwright');
const { spawn } = require('child_process');
const path = require('path');
const fallos = [];
const ok = (c, m) => { console.log(c ? '  ok ' : '  MAL', m); if (!c) fallos.push(m); };
const PUERTO = 5183;
const URL = `http://localhost:${PUERTO}/plata-o-lloro/historia/`;
(async () => {
  const proxy = spawn('node', [path.join(__dirname, 'red_lenta.cjs'), String(PUERTO), process.env.DESTINO || '5181'], { stdio: 'ignore' });
  await new Promise((r) => setTimeout(r, 800));
  const b = await chromium.launch();
  const ctx = await b.newContext({ ...devices['iPhone 13'], serviceWorkers: 'allow' });
  await ctx.addInitScript(() => {
    if (!localStorage.getItem('pol-historia-aventura')) {
      localStorage.setItem('pol-historia-aventura', JSON.stringify({ v: 1, prota: { sexo: 'chico', nombre: 'Prota' }, mapa: 'marxalenes', x: 23, y: 12, dir: 'down', equipo: [], trastero: [], bolsa: {}, plata: 300, medallas: ['careta'], flags: { inicial: true, fredy1: true, bitxodex: true, tupper: true }, vencidos: [], vistos: ['brasilla'], capturados: ['brasilla'], lugares: [], recibidos: [], centro: { mapa: 'centro' }, gimnasio: 1, segundos: 600 }));
    }
    localStorage.setItem('pol-historia-aventura-instalar', '1'); localStorage.setItem('pol-modo', '2');
    // las claves que se piden sin que exista la textura (y en qué pantallas): el gráfico se crea en negro
    window.__faltan = {};
    const t = setInterval(() => {
      const tm = window.__game?.textures;
      if (!tm) return;
      clearInterval(t);
      const get = tm.get.bind(tm);
      tm.get = (key) => {
        if (typeof key === 'string' && !tm.list[key] && key !== '__DEFAULT') {
          const sc = window.__game.scene.getScenes(true).map((x) => x.scene.key).filter((x) => x !== 'AvFondo').join('+');
          (window.__faltan[key] ||= new Set()).add(sc);
        }
        return get(key);
      };
    }, 5);
  });
  const p = await ctx.newPage();
  const errs = [];
  p.on('pageerror', (e) => errs.push(e.message));
  const esc = () => p.evaluate(() => (window.__game ? window.__game.scene.getScenes(true).map((x) => x.scene.key).join(',') : '')).catch(() => '');
  const espera = async (fn, max = 300000) => { const t = Date.now(); while (Date.now() - t < max) { if (await fn().catch(() => false)) return true; await p.waitForTimeout(100); } return false; };
  const k = async (key) => { await p.keyboard.down(key); await p.waitForTimeout(50); await p.keyboard.up(key); await p.waitForTimeout(150); };
  // los objetos de todas las escenas abiertas con la textura de "falta" (__MISSING) o sin textura
  const negros = () => p.evaluate(() => {
    const malos = [];
    const mira = (o, sc) => {
      if (!o) return;
      if (o.list) o.list.forEach((x) => mira(x, sc));
      if (o.texture && ['__MISSING', '__DEFAULT'].includes(o.texture.key) && o.visible !== false && o.type !== 'Graphics') malos.push(`${sc}:${o.__clave || o.type}`);
    };
    for (const s of window.__game.scene.getScenes(true)) s.children.list.forEach((o) => mira(o, s.scene.key));
    return malos;
  });
  const mira = async (donde) => { const r = await negros(); ok(r.length === 0, `${donde}: sin cuadros negros ${[...new Set(r)].slice(0, 8).join(' ')}`); };
  // las claves que se pidieron sin existir (se apuntan desde el juego con ?texturas en... no: se mira el aviso de Phaser)
  const pedidas = [];
  p.on('console', (m) => { if (/Texture.*(missing|not found)|missing texture/i.test(m.text())) pedidas.push(m.text()); });
  // (SIN_HOJAS=1: solo la parte 2)
  if (!process.env.SIN_HOJAS) {
  await p.goto(URL);
  await espera(async () => /(^|,)(Title|Mode)(,|$)/.test(await esc()));
  await k('Enter');
  await espera(async () => (await esc()).includes('Mode'));
  await p.waitForTimeout(300);
  for (let i = 0; i < 4 && (await p.evaluate(() => window.__game.scene.getScene('Mode').sel)) !== 2; i++) await k('ArrowDown');
  await k('Enter');
  await espera(() => p.evaluate(() => { const s = window.__game.scene.getScene('AvTitle'); return !!(s && s.scene.isActive() && s.items?.length); }));
  await mira('título con partida (continuar), nada más salir');
  await p.screenshot({ path: '/tmp/pruebas-aventura/lenta_titulo.png' });
  await k('Enter'); // continuar
  await espera(() => p.evaluate(() => { const w = window.__game.scene.getScene('AvWorld'); return !!(w && w.scene.isActive() && w.player); }));
  for (let i = 0; i < 10 && (await esc()).includes('Dialog'); i++) await k('Enter');
  await mira('mapa, nada más entrar');
  // un equipo y la mochila con todos los objetos
  await p.evaluate(() => {
    const av = window.__av, crear = window.__avCrear;
    av.equipo = ['brasilla', 'anguileta', 'xufeta', 'petardet', 'colomet', 'ratpenat'].map((id, i) => crear(id, 20 + i));
    for (const kk of Object.keys(window.__AV.reglas.objetos)) av.bolsa[kk] = 3;
  });
  const abiertas = {};
  const abre = async (key, d = {}) => {
    await p.evaluate(([key, d]) => { const w = window.__game.scene.getScene('AvWorld'); w.busy = false; w.overlay(key, d); }, [key, d]);
    await espera(async () => (await esc()).includes(key), 120000);
    await p.waitForTimeout(400);
    // espera a que acabe su barra de carga, si la hay
    await espera(() => p.evaluate((key) => window.__game.scene.getScene(key).sys.settings.status >= 5 /* RUNNING */, key), 300000);
    await p.waitForTimeout(500);
    await mira(`${key}, nada más abrirla`);
    abiertas[key] = await negros();
    if (key === 'AvBag') await p.screenshot({ path: '/tmp/pruebas-aventura/lenta_mochila.png' });
    await p.evaluate((key) => { window.__game.scene.getScene(key).scene.stop(); window.__game.scene.getScene('AvWorld').busy = false; }, key);
    await p.waitForTimeout(200);
  };
  for (const kk of ['AvPause', 'AvParty', 'AvBag', 'AvCarnet', 'AvMapa', 'AvGrupo', 'AvTipos', 'AvTrastero', 'AvDex', 'AvShop']) await abre(kk, { modo: 'mapa' });
  // la mochila de los objetos de un tipo cada vez (cada pestaña)
  // y, ya con todo bajado, otra vez el título y la mochila: lo creado sin textura seguiría en negro
  await espera(() => p.evaluate(() => performance.getEntriesByType('resource').some((e) => /atlas\/brillante_/.test(e.name) && e.responseEnd > 0)), 600000);
  await p.waitForTimeout(1500);
  await abre('AvBag', { modo: 'mapa' });
  await abre('AvParty', { modo: 'mapa' });
  await p.evaluate(() => { const w = window.__game.scene.getScene('AvWorld'); w.scene.stop(); window.__game.scene.start('AvTitle'); });
  await espera(() => p.evaluate(() => { const s = window.__game.scene.getScene('AvTitle'); return !!(s && s.scene.isActive() && s.items?.length); }));
  await p.waitForTimeout(800);
  await mira('título con todo bajado');
  const faltan = process.env.SIN_HOJAS ? [] : await p.evaluate(() => Object.entries(window.__faltan).map(([k, v]) => `${k} (${[...v].join(', ')})`));
  ok(faltan.length === 0, `ninguna textura pedida antes de tenerla: ${faltan.slice(0, 30).join(' · ')}`);
  }
  // 2. las hojas no llegan (sin red un momento, una página vieja de la caché que pide las hojas de la versión
  // anterior, o el móvil sin memoria para recortarlas): cada gráfico sale de su PNG suelto
  {
    const c2 = await b.newContext({ ...devices['iPhone 13'], serviceWorkers: 'block' });
    await c2.addInitScript((s) => { localStorage.setItem('pol-historia-aventura', s); localStorage.setItem('pol-historia-aventura-instalar', '1'); localStorage.setItem('pol-modo', '2'); }, await p.evaluate(() => localStorage.getItem('pol-historia-aventura')).catch(() => null) || JSON.stringify({ v: 1, prota: { sexo: 'chico', nombre: 'Prota' }, mapa: 'marxalenes', x: 23, y: 12, dir: 'down', equipo: [], trastero: [], bolsa: { horchata: 3 }, plata: 300, medallas: [], flags: { inicial: true, fredy1: true, bitxodex: true }, vencidos: [], vistos: [], capturados: [], lugares: [], recibidos: [], centro: { mapa: 'centro' }, gimnasio: 1, segundos: 60 }));
    await c2.route(/\/atlas\/[^/]+\.png$/, (r) => r.abort());
    const p2 = await c2.newPage();
    p2.on('pageerror', (e) => errs.push(e.message));
    await p2.goto(`http://localhost:${process.env.DESTINO || '5181'}/plata-o-lloro/historia/`);
    const esc2 = () => p2.evaluate(() => (window.__game ? window.__game.scene.getScenes(true).map((x) => x.scene.key).join(',') : '')).catch(() => '');
    const esp2 = async (fn, max = 120000) => { const t = Date.now(); while (Date.now() - t < max) { if (await fn().catch(() => false)) return true; await p2.waitForTimeout(100); } return false; };
    const k2 = async (key) => { await p2.keyboard.down(key); await p2.waitForTimeout(50); await p2.keyboard.up(key); await p2.waitForTimeout(150); };
    await esp2(async () => /(^|,)(Title|Mode)(,|$)/.test(await esc2()));
    await k2('Enter'); await esp2(async () => (await esc2()).includes('Mode')); await p2.waitForTimeout(300);
    for (let i = 0; i < 4 && (await p2.evaluate(() => window.__game.scene.getScene('Mode').sel)) !== 2; i++) await k2('ArrowDown');
    await k2('Enter');
    await esp2(() => p2.evaluate(() => { const s = window.__game.scene.getScene('AvTitle'); return !!(s && s.scene.isActive() && s.items?.length); }));
    const neg2 = () => p2.evaluate(() => { const m = []; const v = (o, sc) => { if (o.list) o.list.forEach((x) => v(x, sc)); if (o.texture && ['__MISSING', '__DEFAULT'].includes(o.texture.key) && o.visible !== false && o.type !== 'Graphics') m.push(`${sc}:${o.type}`); }; for (const s of window.__game.scene.getScenes(true)) s.children.list.forEach((o) => v(o, s.scene.key)); return m; });
    ok((await neg2()).length === 0, `sin hojas de atlas: título sin cuadros negros ${(await neg2()).slice(0, 5).join(' ')}`);
    await k2('Enter');
    await esp2(() => p2.evaluate(() => { const w = window.__game.scene.getScene('AvWorld'); return !!(w && w.scene.isActive() && w.player); }));
    for (let i = 0; i < 10 && (await esc2()).includes('Dialog'); i++) await k2('Enter');
    ok((await neg2()).length === 0, `sin hojas de atlas: mapa sin cuadros negros ${(await neg2()).slice(0, 5).join(' ')}`);
    for (const kk of ['AvBag', 'AvParty', 'AvPause']) {
      await p2.evaluate((kk) => { const w = window.__game.scene.getScene('AvWorld'); w.busy = false; w.overlay(kk, { modo: 'mapa' }); }, kk);
      await esp2(() => p2.evaluate((kk) => window.__game.scene.getScene(kk).sys.settings.status >= 5, kk));
      await p2.waitForTimeout(800);
      ok((await neg2()).length === 0, `sin hojas de atlas: ${kk} sin cuadros negros ${(await neg2()).slice(0, 5).join(' ')}`);
      await p2.evaluate((kk) => { window.__game.scene.getScene(kk).scene.stop(); window.__game.scene.getScene('AvWorld').busy = false; }, kk);
    }
    ok(await p2.evaluate(() => window.__game.textures.exists('objetos/items/horchata') && window.__game.textures.exists('b_frente_brasilla')), 'sin hojas de atlas: la Horchata y los iniciales salen de sus PNG sueltos');
    await c2.close();
  }
  ok(pedidas.length === 0, `sin avisos de texturas que no existen: ${pedidas.slice(0, 3).join(' | ')}`);
  ok(errs.length === 0, `sin errores: ${errs.slice(0, 3).join(' | ')}`);
  console.log(fallos.length ? `FALLOS (${fallos.length})` : 'TEXTURAS LENTAS OK');
  await b.close(); proxy.kill();
  process.exit(fallos.length ? 1 : 0);
})();
