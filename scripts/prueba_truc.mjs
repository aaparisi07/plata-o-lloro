// Prueba de "el envit va antes del truc" (docs/minijuegos.md, 1.4): npm run prueba:truc
import { readFileSync } from 'node:fs';
import assert from 'node:assert/strict';
import { newGame, options, apply, actor, decide, envitOf, handPower, nextHand } from '../src/systems/trucEngine.js';

const truc = JSON.parse(readFileSync(new URL('../src/data/truc.json', import.meta.url)));
const carta = (rank, suit) => { const c = truc.deck.find((x) => x.rank === rank && x.suit === suit); assert(c, `no hay ${rank} de ${suit}`); return { ...c }; };
const LIGA = [[6, 'copas'], [5, 'copas'], [4, 'oros']], NADA = [[4, 'bastos'], [5, 'espadas'], [6, 'oros']];

// una mesa con las cartas puestas a mano (el asiento 0 es el jugador)
function mesa(chars, manos, mano) {
  const g = newGame(truc, chars, { mano });
  const h = g.hand;
  h.cards = manos.map((m) => m.map(([r, s]) => carta(r, s)));
  h.dealt = h.cards.map((c) => c.slice());
  h.power = h.cards.map(handPower);
  h.envitVal = h.cards.map((c) => envitOf(c, truc));
  h.lie = h.lie.map(() => null);
  return g;
}
const activas = (g, s) => options(g, s).actions.filter((a) => a.enabled).map((a) => a.type).sort().join();
const haz = (g, s, type, extra = {}) => assert(apply(g, s, { type, ...extra }), `${type} no permitido al asiento ${s}`);

const pruebas = {
  'te trucan sin haber tirado: envidas, se resuelve y luego contestas'() {
    const g = mesa(['ra', 'villa', 'gregor', 'cis'], [NADA, NADA, NADA, NADA], 1);
    haz(g, 1, 'truc');
    assert.equal(actor(g), 0);
    assert.equal(activas(g, 0), 'envido,falta,noquiero,quiero,torno,truc');
    haz(g, 0, 'envido');
    const r = actor(g);
    assert.equal(r % 2, 1);
    haz(g, r, 'noquiero');
    assert.equal(actor(g), 0);
    assert.equal(options(g, 0).mode, 'truc');
    assert.equal(activas(g, 0), 'noquiero,quiero,truc');
    haz(g, 0, 'quiero');
    assert.equal(g.hand.truc.accepted, 1);
  },
  'te trucan cuando ya habías tirado en la primera baza: también'() {
    const g = mesa(['ra', 'villa', 'gregor', 'cis'], [NADA, NADA, NADA, NADA], 0);
    haz(g, 0, 'card', { index: 0 });
    haz(g, 1, 'truc');
    assert.equal(activas(g, 0), 'envido,falta,noquiero,quiero,torno,truc');
    haz(g, 0, 'falta');
    haz(g, actor(g), 'quiero');
    assert.equal(options(g, 0).mode, 'truc');
  },
  'TORNO de entrada: 4 si se quiere, 1 si no, y el rival puede echar la falta'() {
    const g = mesa(['ra', 'villa', 'gregor', 'cis'], [NADA, NADA, NADA, NADA], 1);
    haz(g, 1, 'truc'); haz(g, 0, 'torno');
    assert.equal(g.hand.envit.seq, 'tornoDirecto');
    assert.deepEqual(truc.rules.envit.tornoDirecto, { quiero: 4, no: 1 });
    haz(g, actor(g), 'falta');
    assert.equal(g.hand.envit.seq, 'faltaTrasTorno');
  },
  'querer o subir el truc sin envidar cierra el envit'() {
    for (const resp of ['quiero', 'truc']) {
      const g = mesa(['ra', 'villa', 'gregor', 'cis'], [NADA, NADA, NADA, NADA], 1);
      haz(g, 1, 'truc'); haz(g, 0, resp);
      assert.equal(g.hand.envit.state, 'closed');
      assert(!/envido|torno|falta/.test(activas(g, actor(g))));
    }
  },
  'en la segunda baza ya no se puede envidar'() {
    const g = mesa(['ra', 'gregor'], [[[3, 'copas'], ...NADA.slice(0, 2)], NADA], 0);
    haz(g, 0, 'card', { index: 0 }); haz(g, 1, 'card', { index: 0 });
    haz(g, 0, 'card', { index: 0 }); haz(g, 1, 'truc');
    assert.equal(activas(g, 0), 'noquiero,quiero,truc');
  },
  'Alex y Alvarito, si ligan y les trucan: solo ENVIDO (jugador)'() {
    for (const yo of ['alex', 'alvarito']) {
      const g = mesa([yo, 'villa', 'gregor', 'cis'], [LIGA, NADA, NADA, NADA], 1);
      haz(g, 1, 'truc');
      assert.equal(activas(g, 0), 'envido');
      assert(options(g, 0).actions.find((a) => a.type === 'envido').forced);
      haz(g, 0, 'envido'); haz(g, actor(g), 'quiero');
      assert.equal(activas(g, 0), 'noquiero,quiero,truc');
    }
  },
  'Alex y Alvarito, si ligan y les trucan: solo ENVIDO (máquina), aunque su compañero lleve mejor mano'() {
    for (const el of ['alex', 'alvarito']) {
      const g = mesa(['villa', el, 'gregor', 'cis'], [NADA, LIGA, NADA, [[1, 'espadas'], [1, 'bastos'], [7, 'oros']]], 0);
      haz(g, 0, 'truc');
      assert.equal(actor(g), 1);
      assert.deepEqual(decide(g, 1), { type: 'envido' });
      haz(g, 1, 'envido'); haz(g, 0, 'quiero');
      assert.equal(actor(g), 1);
      assert.equal(options(g, 1).mode, 'truc');
    }
  },
  'sin ligar, Alex contesta lo que quiera'() {
    const g = mesa(['alex', 'villa', 'gregor', 'cis'], [NADA, NADA, NADA, NADA], 1);
    haz(g, 1, 'truc');
    assert.equal(activas(g, 0), 'envido,falta,noquiero,quiero,torno,truc');
  },
  '3000 manos de máquinas: nadie contesta un truc ligando con Alex o Alvarito sin haber envidado'() {
    let antes = 0;
    const ids = [...truc.players, ...truc.noSaben];
    for (let k = 0; k < 300; k++) {
      const g = newGame(truc, ids.slice().sort(() => Math.random() - 0.5).slice(0, 4));
      for (let m = 0; m < 10 && !g.over; m++) {
        for (let i = 0; i < 200 && !g.hand.done; i++) {
          const s = actor(g), o = options(g, s), a = decide(g, s), h = g.hand;
          if (o.mode === 'truc' && h.envit.state === 'open' && h.results.length === 0 && h.truc.accepted === 0) {
            if (['alex', 'alvarito'].includes(g.chars[s]) && h.envitVal[s] >= 24) assert.equal(a.type, 'envido');
            if (['envido', 'falta'].includes(a.type)) antes++;
          }
          assert(apply(g, s, a), `la máquina pide algo no permitido: ${JSON.stringify(a)}`);
        }
        assert(g.hand.done, 'mano sin acabar');
        nextHand(g);
      }
    }
    assert(antes > 20, `la máquina casi nunca envida antes de contestar (${antes})`);
  },
};
let mal = 0;
for (const [n, f] of Object.entries(pruebas)) { try { f(); console.log(`bien  ${n}`); } catch (e) { mal++; console.log(`MAL   ${n}\n      ${e.message}`); } }
process.exit(mal ? 1 : 0);
