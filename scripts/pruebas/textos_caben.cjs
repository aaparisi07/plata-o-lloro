// Bug 2: todos los textos de src/data/historia/*.json, paginados, caben en su caja
const fs = require('fs'), path = require('path');
const { partida } = require('./lib.cjs');
const DATA = require('path').join(__dirname, '../../src/data/historia/');
const strs = [];
const walk = (v, p) => {
  if (typeof v === 'string') { if (/\s/.test(v) && v.length > 3 && !/^[\w./-]+$/.test(v)) strs.push([p, v]); return; }
  if (Array.isArray(v)) v.forEach((x, i) => walk(x, p + '[' + i + ']'));
  else if (v && typeof v === 'object') for (const k of Object.keys(v)) walk(v[k], p + '.' + k);
};
for (const f of fs.readdirSync(DATA).filter((f) => f.endsWith('.json'))) walk(JSON.parse(fs.readFileSync(DATA + f)), f);
const U = JSON.parse(fs.readFileSync(DATA + 'ui_aventura.json'));
const HAB = JSON.parse(fs.readFileSync(DATA + 'habilidades.json'));
const BI = JSON.parse(fs.readFileSync(DATA + 'bichos.json'));
// cajas con sitio fijo (menús): [nombre, texto, ancho, líneas que caben]
const fijas = [];
for (const [k, o] of Object.entries(U.objetos || {})) if (o.texto) { fijas.push(['mochila ' + k, o.texto, 320 - 44, 7]); fijas.push(['tienda ' + k, o.texto, 320 - 36, 2]); }
for (const [k, h] of Object.entries(HAB.habilidades || {})) if (h.texto) fijas.push(['habilidad ' + k, h.texto, 320 - 36, 3]);
const clave = U.mochila?.clave || U.bolsa?.clave || {};
for (const [k, c] of Object.entries(clave)) if (Array.isArray(c) && c[1]) fijas.push(['clave ' + k, c[1], 320 - 44, 7]);
(async () => {
  const T = await partida({}, 20);
  const r = await T.ev(([strs, fijas]) => {
    const s = window.__game.scene.getScene('AvWorld');
    const font = s.children.list.find((o) => o.type === 'Text')?.style.fontFamily || 'monospace';
    const t = s.add.text(0, 0, '', { fontFamily: font, fontSize: '8px', lineSpacing: 4 }), m = s.add.text(0, 0, '', { fontFamily: font, fontSize: '8px' });
    const H = s.scale.height;
    const lines = (str, w) => { t.setWordWrapWidth(w, true); return t.getWrappedText(str).map((l) => l.replace(/\s+$/, '')); };
    const ancho = (l) => { m.setText(l); return m.width; };
    const malos = [];
    let pags = 0, largos = 0;
    // diálogos y combates: caja de 252 px (W - 68) y 3 líneas por página
    for (const [p, str] of strs) {
      const L = lines(str.replace(/\{[a-z]+\}/g, 'MMMMMMMMMM'), 252);
      const pg = Math.ceil(L.length / 3); pags += pg; if (pg > 1) largos++;
      for (const l of L) if (ancho(l) > 252) malos.push(['línea ancha', p, l, ancho(l)]);
    }
    for (const [n, str, w, max] of fijas) { const L = lines(str, w); if (L.length > max) malos.push(['no cabe en el menú', n, str, L.length + '>' + max]); }
    t.destroy(); m.destroy();
    return { n: strs.length, pags, largos, malos, H };
  }, [strs, fijas]);
  console.log('textos', r.n, 'páginas', r.pags, 'textos de más de una página', r.largos, 'alto', r.H);
  for (const x of r.malos) console.log(JSON.stringify(x));
  console.log(r.malos.length ? 'BUG2 FALLA' : 'BUG2 OK');
  process.exit(0);
})();
