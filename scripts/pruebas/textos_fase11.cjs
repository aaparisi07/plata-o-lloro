// Repaso de la fase 11: todos los textos nuevos o cambiados desde antes de la fase (Breslavia, Baleares, el grupo
// entero y la Orxata), paginados con la caja de diálogo de verdad, en el iPhone 13 y en un móvil de 360 px.
// Mira: que cada página tenga como mucho 3 líneas y quepa a lo ancho, que al paginar no se pierda ninguna palabra,
// que las opciones quepan, los nombres de los mapas en el cartel, las descripciones de los objetos en la mochila y la
// tienda, el reloj de Ibiza y la ayuda del minijuego de la mochila. Uso: node scripts/pruebas/textos_fase11.cjs
const fs = require('fs'), path = require('path'), { execSync } = require('child_process');
const { chromium, devices } = require('playwright');
const BASE = process.env.BASE || '969433c'; // el último commit antes de la fase 11
const DATA = path.join(__dirname, '../../src/data/historia/');
const ROOT = path.join(__dirname, '../..');
const URL = process.env.URL || 'http://localhost:5181/plata-o-lloro/historia/';
const DIR = (process.env.CAPTURAS || '/tmp/pruebas-aventura') + '/';
const walk = (v, p, out) => {
  if (typeof v === 'string') { if (/\s/.test(v) && v.length > 3 && !/^[\w./-]+$/.test(v)) out.set(p, v); return out; }
  if (Array.isArray(v)) v.forEach((x, i) => walk(x, p + '[' + i + ']', out));
  else if (v && typeof v === 'object') for (const k of Object.keys(v)) { if (!k.startsWith('_')) walk(v[k], p + '.' + k, out); } // _info: notas para quien edita, no salen en el juego
  return out;
};
const nuevos = [];
for (const f of fs.readdirSync(DATA).filter((f) => f.endsWith('.json') && f !== 'mapas_aventura.json')) {
  const ahora = walk(JSON.parse(fs.readFileSync(DATA + f)), f, new Map());
  let antes = new Map();
  try { antes = walk(JSON.parse(execSync(`git show ${BASE}:src/data/historia/${f}`, { cwd: ROOT, maxBuffer: 1 << 26 }).toString()), f, new Map()); } catch { /* fichero nuevo */ }
  // TODOS=1 (textos_aventura.cjs): todos los textos, no solo los de la fase 11
  if (process.env.TODOS) antes = new Map();
  const viejos = new Set(antes.values());
  for (const [p, v] of ahora) if (!viejos.has(v)) nuevos.push([p, v]);
}
const U = JSON.parse(fs.readFileSync(DATA + 'ui_aventura.json'));
const R = JSON.parse(fs.readFileSync(DATA + 'reglas_aventura.json'));
const MAPAS = JSON.parse(fs.readFileSync(DATA + 'mapas_aventura.json')).mapas;
const f11 = Object.keys(MAPAS).filter((k) => MAPAS[k].fase11);
// textos cortos que van en sitios fijos
const fijos = {
  mapas: f11.map((k) => [k, U.mapas[k]]).filter(([, v]) => v),
  objetos: Object.entries(U.objetos).filter(([k]) => nuevos.some(([p]) => p.startsWith(`ui_aventura.json.objetos.${k}.`))).map(([k, o]) => [k, o.texto, o.nombre]),
  reloj: Object.values(U.viajes?.noche?.reloj || {}),
  mochila: [U.viajes?.mochila?.ayuda, U.viajes?.mochila?.ayudaBotones, U.viajes?.mochila?.titulo].filter(Boolean),
  // los botones de la mochila (GIRAR en 92 px, la bolsa en 156) y la pausa y el final de los minijuegos
  botones: [[U.viajes.mochila.girar, 92], [U.viajes.mochila.bolsa.replace('{n}', '2'), 156], [U.viajes.mochila.sinBolsas, 156]],
  pausaOpc: [U.pausa.seguir, U.pausa.rendirse, U.pausa.reiniciar, U.pausa.movil, U.pausa.si, U.pausa.no],
  pausaTit: [U.pausa.titulo, U.pausa.seguroMochila, U.pausa.seguroReiniciar],
  finTit: [U.viajes.mochila.finOk, U.viajes.mochila.finMal, U.viajes.baleares.salaResuelta],
  finTxt: [U.viajes.mochila.finTiempo.replace('{n}', '99'), U.viajes.baleares.salaResueltaLinea, U.pausa.finalA],
  opciones: [...Object.keys(R.viajes.baleares.islas).map((k) => U.mapas[MAPAS[R.viajes.baleares.islas[k].mapa] ? R.viajes.baleares.islas[k].mapa : k] || k)],
};
const VARS = { x: 'Sargantanot', a: 'Sol de la huerta', b: 'Sol de la huerta', p: 'Prota', n: '12', m: '12', nom: 'Alvarito', t: '99', f: '23/12/2026' };
const relleno = (s) => s.replace(/\{([a-z]+)\}/g, (_, k) => VARS[k] || 'MMMMMMMMMM');

(async () => {
  let malos = 0;
  console.log(process.env.TODOS ? "textos de la Aventura:" : "textos nuevos o cambiados en la fase 11:", nuevos.length);
  const pantallas = [['iPhone 13', devices['iPhone 13']], ['360 px', { viewport: { width: 360, height: 740 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true, userAgent: devices['Pixel 5'].userAgent }],
    // en el ordenador, con la ventana panorámica (el juego queda más bajo: entre 240 y 300 de alto)
    ['1920×960', { viewport: { width: 1920, height: 960 } }], ['1280×720', { viewport: { width: 1280, height: 720 } }]];
  for (const [nombre, dev] of pantallas) {
    const b = await chromium.launch();
    const p = await (await b.newContext(dev)).newPage();
    await p.goto(URL); await p.waitForTimeout(2500);
    // una caja de diálogo de verdad (la del kit, la de la Aventura), para usar su paginado y su letra
    const r = await p.evaluate(async ([strs, fijos]) => {
      const g = window.__game;
      const s = g.scene.getScenes(true)[0];
      g.scene.start('Dialog', { pages: [['', 'hola']], kit: true, choices: null, desde: s.scene.key, onEnd: () => {} });
      await new Promise((r) => setTimeout(r, 600));
      const d = g.scene.getScene('Dialog');
      const tw = d.tw, t = tw.text;
      const H = d.scale.height, W = 320, ANCHO = W - 68;
      const out = { H, malos: [], paginas: 0, largos: 0 };
      const mide = (str) => { t.setText(str); return { w: t.width, h: t.height }; };
      const solo = (str) => str.replace(/\s+/g, ' ').trim();
      for (const [ruta, str] of strs) {
        const pags = tw.trozos(str);
        out.paginas += pags.length; if (pags.length > 1) out.largos++;
        for (const pg of pags) {
          const lineas = pg.split('\n');
          if (lineas.length > 3) out.malos.push(['más de 3 líneas en una página', ruta, pg]);
          for (const l of lineas) { const w = mide(l).w; if (w > ANCHO) out.malos.push(['línea más ancha que la caja', ruta, l, w]); }
          if (mide(pg).h > 63 - 14 - 4) out.malos.push(['página más alta que la caja', ruta, pg, mide(pg).h]);
        }
        if (solo(pags.join(' ')) !== solo(str)) out.malos.push(['al paginar se pierde texto', ruta, str, pags]);
      }
      // nombres de los mapas: el cartel de arriba a la izquierda, sin tapar el móvil (x = W - 24)
      for (const [k, n] of fijos.mapas) { const w = mide(n).w; if (8 + w + 6 > W - 44) out.malos.push(['nombre del mapa tapa los iconos', k, n, w]); }
      // objetos nuevos: mochila (7 líneas a W - 44) y tienda (2 líneas a W - 36); el nombre en la lista (W - 100)
      const lineas = (str, w) => { t.setWordWrapWidth(w, true); const n = t.getWrappedText(str).length; t.setWordWrapWidth(ANCHO, true); return n; };
      for (const [k, txt, nom] of fijos.objetos) {
        if (txt && lineas(txt, W - 44) > 7) out.malos.push(['objeto no cabe en la mochila', k, txt]);
        if (txt && lineas(txt, W - 36) > 2) out.malos.push(['objeto no cabe en la tienda', k, txt]);
        if (nom && mide(nom).w > W - 110) out.malos.push(['nombre de objeto largo para la lista', k, nom]);
      }
      // el reloj de Ibiza (arriba a la derecha, hasta W - 30, sin pasar de la mitad)
      for (const r of fijos.reloj) if (mide(r).w > W / 2) out.malos.push(['reloj demasiado ancho', r]);
      // la ayuda del minijuego de la mochila: 3 líneas como mucho a W - 20
      for (const a of fijos.mochila) if (lineas(a, W - 20) > 3) out.malos.push(['ayuda de la mochila larga', a]);
      // opciones del llaüt: caben en su caja (opciones largas a W - 48)
      for (const o of fijos.opciones) if (mide(o).w > W - 48) out.malos.push(['opción del llaüt larga', o]);
      // botones de la mochila: el texto, con 4 px a cada lado
      for (const [b, w] of fijos.botones) if (mide(b).w > w - 8) out.malos.push(['botón de la mochila', b, mide(b).w, w]);
      // la pausa (caja de 236): opciones desde x + 30, hasta 8 px del borde; títulos en 2 líneas como mucho a 204
      for (const o of fijos.pausaOpc) if (mide(o).w > 236 - 38) out.malos.push(['opción de la pausa larga', o]);
      for (const o of fijos.pausaTit) { t.setWordWrapWidth(204, true); const h = mide(o).h; t.setWordWrapWidth(null); if (h > 2 * 12 + 4) out.malos.push(['título de la pausa en más de 2 líneas', o, h]); }
      // la pantalla del final (caja de 260): el título a 1,25 en una línea; el texto en 2 líneas como mucho a 228
      for (const o of fijos.finTit) if (mide(o).w * 1.25 > 228) out.malos.push(['título del final largo', o]);
      for (const o of fijos.finTxt) { t.setWordWrapWidth(228, true); const h = mide(o).h; t.setWordWrapWidth(null); if (h > 2 * 12 + 4) out.malos.push(['texto del final en más de 2 líneas', o, h]); }
      return out;
    }, [nuevos.map(([pth, v]) => [pth, relleno(v)]), fijos]);
    console.log(`${nombre} (alto ${r.H}): ${nuevos.length} textos, ${r.paginas} páginas, ${r.largos} de más de una página`);
    for (const m of r.malos) console.log('  ' + JSON.stringify(m));
    malos += r.malos.length;
    await b.close();
  }
  console.log(malos ? `TEXTOS ${process.env.TODOS ? 'AVENTURA' : 'F11'} FALLA` : `TEXTOS ${process.env.TODOS ? 'AVENTURA' : 'F11'} OK`); process.exit(0);
})();
