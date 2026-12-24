import Phaser from 'phaser';
import { data, charName } from '../../data/index.js';
import { input } from '../../systems/input.js';
import { sfx } from '../../systems/sfx.js';
import { fmt } from '../../systems/battle.js';
import { W, H, addText, COLORS } from '../../systems/dialog.js';
import { openDialog } from '../DialogScene.js';
import { historia, capDef, everyone, stars } from '../../systems/historia.js';
import { MINIS } from './minis.js';

// Plantilla de un capítulo del modo HISTORIA (docs/historia.md, 1.1): va por días y, en cada día, por pasos
// (chat, dialog, map, coches, vote, pick, mini, pay, if, cuentas, final), todo sacado del JSON del capítulo.
// La partida se guarda al empezar cada día: al salir y volver, se sigue desde ese día.
// init({ run }) con la partida de systems/historia.js.
// los minijuegos con pausa; usaB: B ya hace algo en el juego (frenar, el historial del truc), la pausa va con el botón
const MINI_PAUSA = { Caravana: {}, Sella: {}, Sidra: {}, Alpacas: {}, Museo: {}, Cocina: {}, Futbolin: {}, Kart: { usaB: true }, Truc: { usaB: true } };
// lo que devuelve un minijuego que dejas a medias: no conseguido
const SALIDA = { ok: false, salir: true, win: false, pos: 99, tier: 'mal', score: 0, tareas: [], foto: null, lines: [] };

export default class ChapterScene extends Phaser.Scene {
  constructor() { super('Chapter'); }

  init({ run }) {
    this.run = run;
    this.def = capDef(run.cap);
  }

  create() {
    this.cameras.main.setBackgroundColor('#140e24');
    this.U = data.historia.ui;
    this.flow().catch((e) => {
      if (e && e.message === 'fin') return; // el final ya ha vuelto al mapa de España
      if (e && e.message === 'salir') { this.scene.start('Hub'); return; }
      console.error(e);
      this.scene.start('Hub');
    });
  }

  // ---------- utilidades para los pasos ----------

  ask(pages, choices) {
    return new Promise((resolve) => openDialog(this, this.fill(pages), (ci) => { input.consume(); resolve(ci); }, choices));
  }

  // lanza una escena encima y espera a que llame a onEnd. Los minijuegos llevan además su pausa (HPausaMiniScene):
  // si lo dejas a medias, cuenta como no conseguido (SALIDA) y el capítulo sigue.
  play(key, params = {}) {
    return new Promise((resolve) => {
      const mini = MINI_PAUSA[key];
      const fin = (r) => { if (mini) this.scene.stop('HPausaMini'); resolve(r); };
      this.scene.launch(key, { ...params, onEnd: fin });
      this.scene.bringToTop(key);
      if (mini) {
        this.scene.launch('HPausaMini', { mini: key, usaB: mini.usaB, salir: () => resolve({ ...SALIDA }) });
        this.scene.bringToTop('HPausaMini');
      }
    });
  }

  // {cacao} y demás: los resultados de las votaciones; [cerdo] se queda para el chat
  fill(pages) {
    const f = this.run.flags;
    const vars = Object.fromEntries(Object.entries(f).filter(([k]) => k.endsWith('Txt')).map(([k, v]) => [k.slice(0, -3), v]));
    return pages.map(([n, t]) => [n === '' ? '' : n, fmt(t, vars)]);
  }

  mark(id) { if (id) this.run.hechas[id] = true; }

  logro(id, ok) { if (id && ok) this.run.logros[id] = true; }

  async foto(id) {
    if (!id || this.run.fotos.includes(id)) return;
    this.run.fotos.push(id);
    sfx.fanfare();
    await this.ask([['', fmt(this.U.fotoNueva, { x: this.def.fotos[id] })]]);
  }

  pay(p) {
    const run = this.run;
    const entre = p.entre && p.entre !== 'todos' ? p.entre : everyone(run);
    run.pagos.push({ who: p.who, concepto: p.concepto, total: p.total, entre });
  }

  // ---------- el capítulo ----------

  async flow() {
    const run = this.run;
    while (run.day < this.def.dias.length) {
      const dia = this.def.dias[run.day];
      historia.saveRun(run);
      await this.play('HDay', { dia });
      for (const paso of dia.pasos) await this.step(paso, dia);
      run.day++;
    }
  }

  async step(p, dia) {
    const run = this.run;
    switch (p.t) {
      case 'chat': await this.play('HChat', { titulo: p.titulo, msgs: p.msgs }); break;
      case 'dialog': await this.ask(p.pages); break;
      case 'pay': this.pay(p); sfx.cursor(); await this.ask([['', fmt(this.U.pago, { who: charName(p.who), concepto: p.concepto, n: euros(p.total) })], ['', this.U.pagoTodos]]); break;
      case 'vote': await this.vote(p); break;
      case 'pick': {
        const id = await new Promise((resolve) => {
          this.scene.launch('Pick', { title: p.titulo, only: run.team.filter((x) => x !== run.me), onDone: resolve, onBack: () => resolve(null) });
          this.scene.bringToTop('Pick');
        });
        run.flags[p.id] = id || run.team.find((x) => x !== run.me);
        break;
      }
      case 'if': {
        const list = run.flags[p.flag] === p.eq ? p.then : p.else;
        for (const q of list || []) await this.step(q, dia);
        break;
      }
      case 'map': await this.map(p, dia); break;
      case 'coches': {
        await this.ask(p.intro);
        const ci = await this.ask(p.cis, p.opciones);
        await this.ask(ci === 0 ? p.sorteo : p.picado);
        const res = await this.play('HCoches', { cfg: p, run, sorteo: ci === 0 });
        run.flags.coches = res.coches;
        run.flags.miCoche = res.mio;
        await this.ask(p.sonia);
        break;
      }
      case 'mini': {
        const fn = MINIS[p.game];
        const res = fn ? await fn(this, p) : { ok: true };
        this.mark(p.tarea);
        this.logro(p.logro, res.ok);
        if (res.foto) await this.foto(res.foto === true ? p.foto : res.foto);
        break;
      }
      case 'cuentas': {
        const res = await this.play('HCuentas', { run });
        this.mark(p.tarea);
        this.logro(p.logro, res.ok);
        break;
      }
      case 'final': {
        const n = stars(run);
        await this.play('HFinal', { run, stars: n });
        historia.finishCap(run.cap, n, run.fotos);
        this.scene.start('Hub');
        throw new Error('fin');
      }
      default: break;
    }
    if (p.tarea && p.t !== 'mini' && p.t !== 'cuentas' && p.t !== 'map') this.mark(p.tarea);
  }

  // un minijuego lanzado desde un sitio del mapa (la sidrería de Gijón, el futbolín de la casa…)
  async spotMini(s) {
    const fn = MINIS[s.mini];
    const res = fn ? await fn(this, s) : { ok: true };
    this.logro(s.logro, res.ok);
    if (res.foto) await this.foto(res.foto === true ? s.foto : res.foto);
    return res;
  }

  async vote(p) {
    const run = this.run;
    const U = this.U.voto;
    const mine = await this.ask([[U.titulo, p.titulo]], p.opciones);
    const votes = p.opciones.map(() => 0);
    everyone(run).forEach((id) => {
      const v = id === run.me ? mine : p.fijos?.[id] ?? Math.floor(Math.random() * p.opciones.length);
      votes[v]++;
    });
    const max = Math.max(...votes);
    const tops = votes.map((v, i) => (v === max ? i : -1)).filter((i) => i >= 0);
    const win = tops.length > 1 ? mine : tops[0];
    run.flags[p.id] = win;
    run.flags[`${p.id}Txt`] = p.opciones[win];
    const tally = p.opciones.map((o, i) => `${o}: ${votes[i]}`).join('   ');
    const res = tops.length > 1 ? fmt(U.empate, { x: p.opciones[win] }) : fmt(U.resultado, { x: p.opciones[win], a: max, b: everyone(run).length - max });
    await this.ask([[U.titulo, tally], ['', res], ...(p.despues || [])]);
    this.mark(p.tarea);
  }

  async map(p, dia) {
    const run = this.run;
    if (p.intro) await this.ask(p.intro);
    const res = await this.play('HMap', { cfg: p, mapDef: this.def.mapas[p.map], run, dia, chapter: this });
    if (res.salir) throw new Error('salir');
    const ok = res.ok;
    if (ok && p.fin) await this.ask(p.fin);
    if (!ok && res.lost && p.pierdes) await this.ask(p.pierdes);
    else if (!ok && p.tarde) await this.ask(p.tarde);
    this.mark(p.tarea);
    this.logro(p.logro, ok);
    if (ok && p.foto) await this.foto(p.foto);
  }
}

export const euros = (n) => n.toFixed(2).replace('.', ',').replace(',00', '');
