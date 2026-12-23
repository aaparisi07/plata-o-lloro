// Comprueba el contenido y las reglas de los minijuegos de rajarse: npm run prueba:rajarse
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import * as R from '../src/systems/rajarse.js';

const lee = (p) => JSON.parse(readFileSync(new URL(p, import.meta.url)));
const D = lee('../src/data/rajarse.json'), J = D.juegos;
let mal = 0;
const prueba = (n, f) => { try { f(); console.log(`bien  ${n}`); } catch (e) { mal++; console.log(`MAL   ${n}\n      ${e.message.split('\n').slice(0, 6).join('\n      ')}`); } };

// ---------- la rima: lo que suena desde la última vocal tónica ----------
const FUERTE = 'aeoáéóíú';
export function rima(palabra) {
  let s = palabra.toLowerCase().replace(/qu(?=[eiéí])/g, 'k').replace(/gu(?=[eiéí])/g, 'G').replace(/ch/g, 'C').replace(/ll/g, 'y').replace(/rr/g, 'R')
    .replace(/h/g, '').replace(/v/g, 'b').replace(/c(?=[eiéí])/g, 'z').replace(/g(?=[eiéí])/g, 'j').replace(/c/g, 'k').replace(/y$/, 'i').replace(/x/g, 'C');
  // núcleos de sílaba: una vocal fuerte se lleva las débiles de al lado (ue, ia, ie...)
  const nuc = [];
  for (let i = 0; i < s.length; i++) {
    if (!/[aeiouáéíóúü]/.test(s[i])) continue;
    let j = i;
    while (j + 1 < s.length && /[aeiouáéíóúü]/.test(s[j + 1]) && !(FUERTE.includes(s[j]) && FUERTE.includes(s[j + 1]))) j++;
    const grupo = s.slice(i, j + 1), k = [...grupo].findIndex((c) => FUERTE.includes(c));
    nuc.push({ i: i + (k < 0 ? grupo.length - 1 : k), tilde: /[áéíóú]/.test(grupo) });
    i = j;
  }
  const t = nuc.find((x) => x.tilde) || nuc[Math.max(0, nuc.length - (/[aeiouns]$/.test(s) ? 2 : 1))];
  const pos = nuc.indexOf(t), llana = (x) => x.normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  return { consonante: llana(s.slice(t.i)), asonante: nuc.slice(pos).map((x) => llana(s[x.i])).join('') };
}

prueba('la rima se calcula bien', () => {
  const son = [['casa', 'pasa', 'c'], ['huerta', 'puerta', 'c'], ['noche', 'goce', 'a'], ['balón', 'amor', 'a'], ['Valencia', 'tienda', 'a'], ['gol', 'casa', ''], ['árbol', 'gol', ''], ['botella', 'mesa', 'a'], ['bar', 'mal', 'a'], ['paciencia', 'Valencia', 'c'], ['colega', 'bodega', 'c']];
  son.forEach(([a, b, q]) => { const x = rima(a), y = rima(b); assert.equal(x.consonante === y.consonante ? 'c' : x.asonante === y.asonante ? 'a' : '', q, `${a} / ${b}: ${JSON.stringify([x, y])}`); });
});
prueba(`Villa: en las ${J.villa.rimas.length} rondas, la buena rima en consonante, la trampa solo en asonante y la otra en nada`, () => {
  const no = [];
  J.villa.rimas.forEach(([p, ok, aso, nada]) => {
    const r = rima(p);
    if (rima(ok).consonante !== r.consonante) no.push(`${p}/${ok} no rima`);
    if (rima(aso).consonante === r.consonante) no.push(`${p}/${aso} rima en consonante`);
    if (rima(aso).asonante !== r.asonante) no.push(`${p}/${aso} no rima en asonante`);
    if (rima(nada).asonante === r.asonante) no.push(`${p}/${nada} rima en asonante`);
  });
  assert.deepEqual(no, []);
});
prueba('Ra: 20000 partidas, 2 fáciles (el doble o más) y 3 difíciles (10-25 %), sin repetir bicho', () => {
  const vistos = new Set();
  for (let n = 0; n < 20000; n++) {
    const q = R.preguntasRa(J.ra), ids = q.flatMap((x) => x.par.map((a) => a.id));
    assert.equal(new Set(ids).size, 10);
    assert.equal(q.filter((x) => x.tipo === 'facil').length, 2);
    q.forEach((x) => {
      const [a, b] = x.par, r = Math.max(a.km, b.km) / Math.min(a.km, b.km);
      assert.equal(x.par[x.ok].km, Math.max(a.km, b.km));
      if (x.tipo === 'facil') assert(r >= 2); else assert(r >= 1.0999 && r <= 1.2501 && !a.discutido && !b.discutido && !a.picado && !b.picado, `${a.id}/${b.id} ${r}`);
      ids.forEach((i) => vistos.add(i));
    });
  }
  assert.equal(vistos.size, J.ra.animales.length, 'hay animales que no salen nunca');
});
prueba('Ra: los en picado llevan su nota', () => J.ra.animales.filter((a) => a.picado).forEach((a) => assert.equal(a.nota, 'en picado')));
prueba('Alex: 4 preguntas distintas con 3 respuestas', () => { for (let n = 0; n < 2000; n++) { const q = R.preguntasAlex(J.alex); assert.equal(new Set(q.map((x) => x.texto)).size, 4); q.forEach((x) => assert.equal(new Set(x.opciones).size, 3)); } });
prueba('Cis: una sola correcta, sin repetir nombres y el Permatrago una vez por partida', () => {
  assert(!J.cis.reales.some((x) => J.cis.inventados.includes(x)));
  for (let n = 0; n < 5000; n++) {
    const q = R.preguntasCis(J.cis), todos = q.flatMap((x) => x.opciones);
    assert.equal(new Set(todos).size, 12); assert.equal(todos.filter((x) => x === 'Permatrago').length, 1);
    q.forEach((x) => { const re = x.opciones.filter((o) => J.cis.reales.includes(o)).length; assert.equal(re, x.tipo === 'real' ? 1 : 2); assert.equal(J.cis.reales.includes(x.opciones[x.ok]), x.tipo === 'real'); });
    assert(q.findIndex((x) => x.tipo === 'permatrago') < 2); assert(q.some((x) => x.tipo === 'real'));
  }
});
prueba('Juan: salen 4 de los 6 datos en la historia, y cada pregunta tiene su respuesta', () => {
  for (let n = 0; n < 5000; n++) {
    const h = R.historiaJuan(J.juan);
    assert.equal(h.dichos.length, 4); assert.equal(h.preguntas.length, 3);
    R.DATOS.forEach((k) => assert.equal(h.texto.toLowerCase().replace(/\bal (?=primo|camarero|presidente)/, 'a el ').includes(h.datos[k].toLowerCase()), h.dichos.includes(k), `${k}: ${h.texto}`));
    h.preguntas.forEach((q) => assert.equal(q.ok, h.dichos.includes(q.dato) ? 0 : 1));
  }
});
prueba('Félix: siempre hay 3 que llegan a 12', () => { for (let n = 0; n < 20000; n++) { const s = R.sacaFelix(J.felix); assert.equal(new Set(s).size, 7); assert(R.mejorSuma(s, J.felix) >= 12); } });
prueba('las reglas: 30 % por persona, una vez como mucho, uno por tramo y nunca Javi ni Marz (Javi solo lo dice)', () => {
  const rec = ['gregor', 'ra', 'alex', 'villa', 'javi', 'marz'], cuenta = {};
  const N = 20000;
  for (let n = 0; n < N; n++) {
    const st = R.nuevoRajarse(), ya = [];
    for (let tramo = 0; tramo < 12; tramo++) {
      R.nuevoTramo(st);
      let k = 0;
      for (let p = 1; p <= 30; p++) { const id = R.pasoRajarse(st, rec, D); if (!id) continue; k++; assert(p >= D.reglas.pasos[0]); assert(!ya.includes(id)); ya.push(id); }
      assert(k <= 1);
    }
    ya.forEach((id) => { cuenta[id] = (cuenta[id] || 0) + 1; });
  }
  assert(!cuenta.marz);
  ['gregor', 'ra', 'alex', 'villa', 'javi'].forEach((id) => assert(Math.abs(cuenta[id] / N - 0.3) < 0.02, `${id} ${cuenta[id] / N}`));
});
prueba('todos tienen sus frases y sus dibujos', () => {
  const p = (x) => assert(existsSync(new URL(`../public/assets/minis/rajarse/${x}.png`, import.meta.url)), `falta ${x}`);
  Object.keys(J).forEach((id) => ['aviso', 'gana', 'pierde'].forEach((k) => assert(D.frases[id][k].length, `${id} ${k}`)));
  J.ra.animales.forEach((a) => p(`animales/${a.id}`)); J.alvarito.latas.forEach((a) => p(`monster/${a}`)); J.joseja.botones.forEach((a) => p(`bebe/${a}`));
  Object.keys(J.felix.objetos).forEach((a) => p(`felix/${a}`)); Object.keys(J.gregor.peces).filter((k) => k !== '_info').forEach((a) => p(`pesca/${a}`)); J.alex.lista.forEach((a) => p(`alex/${a.deco}`));
});
console.log(mal ? `\n${mal} mal` : '\nTodo bien');
process.exit(mal ? 1 : 0);
