import { AV } from '../../data/aventura.js';
import { sfx } from '../../systems/sfx.js';
import { standFrame } from '../BootScene.js';
import { av, guardar, flag, setFlag, vencido, tieneMedalla, addObjeto } from '../../systems/aventura.js';
import { U, say, say1, tx, jingle } from './avui.js';
import { music, temaDeMapa, avSfx } from '../../systems/avaudio.js';

// Lo nuevo del acto 2 (docs/aventura-fase3.md y aventura-fase4.md), como métodos de AvWorldScene:
// puertas con cerrojo (gimnasio de Juan), preguntas por el altavoz, mangueras, aviones que pasan, el gimnasio de Ra
// (benjamines + penaltis), Fredy 4, Marta, puertas que piden medallas y el Antimosquits.
const T = 16;
const footX = (x) => x * T + T / 2;
const footY = (y) => y * T + T - 2;
const DELTA = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] };

// premio de un líder: medalla, objetos y textos (U[id].medalla, U[id].premio)
export async function premioLider(scene, id, textos) {
  const E = AV.entrenadores.entrenadores[id];
  if (tieneMedalla(E.premio.medalla)) return false;
  scene.retrato(E.retrato);
  av.medallas.push(E.premio.medalla);
  jingle(scene, 'jingle_medalla');
  await say1(scene, textos.medalla);
  Object.entries(E.premio.objetos || {}).forEach(([k, n]) => addObjeto(k, n));
  if (textos.premio) { jingle(scene, 'jingle_objeto'); await say1(scene, textos.premio); }
  guardar();
  return true;
}

export const acto2 = {
  // ---------- al crear el mapa ----------
  setupActo2() {
    const d = this.def;
    this.avion = null; // la escena se reutiliza al cambiar de mapa: nada del mapa anterior
    this.vueltaDeViaje();

    // puertas del invernadero: la imagen se quita cuando ya has contestado bien
    this.cerrojoImg = {};
    for (const c of d.cerrojos || []) {
      const o = (d.objetos || []).find((q) => q.col === c.x && q.fila === c.y && q.img.endsWith('_puerta'));
      if (o) this.cerrojoImg[`${c.x},${c.y}`] = o;
    }
    this.children.list.filter((im) => im.texture?.key === 'interiores/juan_puerta').forEach((im) => {
      const c = (d.cerrojos || []).find((q) => Math.abs(q.x * T - im.x) < T && (q.y + 1) * T === im.y);
      if (c) { im.cerrojo = c; im.setVisible(!flag(c.flag)); }
    });
    // mangueras (aspersores en la pared que riegan una fila entera)
    this.mangueras = (d.mangueras || []).map((m) => {
      const img = this.add.image(footX(m.x), (m.fila + 1) * T, 'interiores/juan_aspersor').setOrigin(0.5, 1).setDepth((m.fila + 1) * T);
      if (m.dir === 'left') img.setFlipX(true);
      const agua = this.add.graphics().setDepth((m.fila + 1) * T + 1);
      return { ...m, img, agua };
    });
    this.mangT = 0;
    // aviones que pasan de fondo (Ruta 5): el de encima del aeropuerto, recortado de edificios/historia/aeropuerto
    if (d.aviones) {
      const tex = this.textures.get('edificios/historia/aeropuerto');
      if (!tex.has('avion')) tex.add('avion', 0, 0, 0, 104, 52);
      this.avion = this.add.image(-200, d.aviones.y * T, 'edificios/historia/aeropuerto', 'avion').setDepth(9400).setAlpha(0.9).setVisible(false);
      this.avionT = d.aviones.cada * 0.4;
    }
  },

  // ---------- cada frame ----------
  updateActo2(time, delta) {
    // mangueras: ritmo fijo (ms de ciclo, 'on' ms regando, 'fase' de desfase)
    if (this.mangueras.length) {
      this.mangT += delta;
      for (const m of this.mangueras) {
        const on = (this.mangT + m.fase) % m.ms < m.on;
        if (on !== m.on2) {
          m.on2 = on;
          m.img.setTexture(on ? 'interiores/juan_aspersor_on' : 'interiores/juan_aspersor');
          if (on && Math.abs(m.fila - av.y) < 6) avSfx('manguera', 0.7);
        }
        const g = m.agua.clear();
        if (on) {
          const cells = this.celdasManguera(m);
          for (const [x] of cells) {
            for (let i = 0; i < 3; i++) {
              const px = x * T + ((time / 3 + i * 5 + x * 7) % T), py = m.fila * T + 4 + ((time / 40 + i * 4 + x) % 9);
              g.fillStyle(i % 2 ? 0x9fd8ff : 0x4aa8f0, 0.85).fillRect(px, py, 2, 2);
            }
          }
          const x0 = Math.min(...cells.map(([x]) => x));
          if (cells.length) g.fillStyle(0x6cc0ff, 0.35).fillRect(x0 * T, m.fila * T + 3, cells.length * T, T - 6);
          // ¿te pilla? (también si estás entrando en la casilla)
          if (!this.busy && cells.some(([x]) => x === av.x) && m.fila === av.y) this.mojado();
        }
      }
    }
    // avión de fondo
    if (this.avion) {
      this.avionT += delta;
      if (this.avionT > this.def.aviones.cada && !this.avion.visible) {
        this.avionT = 0;
        const cam = this.cameras.main;
        this.avion.setVisible(true).setPosition(cam.scrollX + 320 + 120, this.def.aviones.y * T + 10).setScale(1);
        avSfx('avion');
        this.tweens.add({ targets: this.avion, x: cam.scrollX - 140, y: this.def.aviones.y * T - 20, duration: 5200, onComplete: () => this.avion.setVisible(false) });
      }
    }
  },

  celdasManguera(m) {
    const out = [];
    const [dx] = DELTA[m.dir];
    for (let x = m.x + dx; x > 0 && x < this.M.W - 1; x += dx) {
      if (this.M.solid[m.fila * this.M.W + x]) break;
      out.push([x, m.fila]);
    }
    return out;
  },

  // te moja la manguera: al principio de la sala
  async mojado() {
    this.busy = true;
    this.walk = null;
    const sala = (this.def.salas || []).find((s) => av.y >= s.desde && av.y <= s.hasta);
    this.player.stop().setFrame(standFrame(av.dir));
    this.cameras.main.flash(120, 120, 190, 255);
    await say1(this, U.juan.mojado);
    if (sala) {
      const [x, y, dir] = sala.inicio;
      Object.assign(av, { x, y, dir });
      this.player.setPosition(footX(x), footY(y)).setFrame(standFrame(dir));
      this.sortDepths();
    }
    this.busy = false;
  },

  // casillas con cerrojo (puertas de las salas de Juan): sólidas hasta tener su flag
  cerrojoEn(x, y) { return (this.def.cerrojos || []).find((c) => c.x === x && c.y === y && !flag(c.flag)); },

  // ---------- después de cada paso ----------
  pasoActo2() {
    if (this.pasoFlecha()) return true;
    // Antimosquits: cuenta los pasos
    if (this.walked && av.flags.repelente > 0) {
      av.flags.repelente--;
      if (av.flags.repelente === 0) { this.talk([['', U.mochila.repelenteFin]]); return true; }
    }
    // preguntas del altavoz (delante de cada puerta del invernadero)
    const q = (this.def.preguntas || []).find((p) => p.x === av.x && p.y === av.y);
    if (q && !flag(`juan_p${q.sala}`) && this.walked) { this.preguntaJuan(q); return true; }
    return false;
  },

  async preguntaJuan(q) {
    this.busy = true;
    this.player.stop().setFrame(standFrame('up'));
    av.dir = 'up';
    const J = U.juan;
    const lista = J.preguntas[String(q.sala)];
    const k = av.flags[`juan_q${q.sala}`] || 0;
    const P = lista[k % lista.length];
    this.retrato('lider_juan');
    await say(this, [[J.altavoz, J.pregunta]]);
    // QA final: la primera vez se explica la pizarra antes de preguntar
    if (!flag('juanPizarra')) { setFlag('juanPizarra'); await say(this, [[J.altavoz, J.pizarraAviso]]); }
    // B cancela la pregunta: das un paso atrás y puedes ir a leer la pizarra antes de contestar
    const r = await say1(this, P.p, {}, Object.assign([...P.o], { conB: true }), J.altavoz);
    if (r === -1) {
      this.quitarRetrato();
      if (!this.solidAt(av.x, av.y + 1)) { av.y += 1; this.player.setPosition(footX(av.x), footY(av.y)); this.sortDepths(); }
      av.dir = 'down'; this.player.setFrame(standFrame('down'));
      this.busy = false;
      return;
    }
    if (r === P.ok) {
      await say(this, J.bien);
      setFlag(`juan_p${q.sala}`);
      avSfx('puerta');
      this.children.list.filter((im) => im.cerrojo && flag(im.cerrojo.flag)).forEach((im) => this.tweens.add({ targets: im, alpha: 0, duration: 300, onComplete: () => im.setVisible(false) }));
      guardar();
      this.quitarRetrato();
      this.busy = false;
      return;
    }
    // falla: combate con el vecino y la pregunta cambia
    await say(this, J.mal);
    av.flags[`juan_q${q.sala}`] = k + 1;
    this.retrato('clase_labrador', true);
    // el vecino no da experiencia ni plata (QA final: fallar servía para farmear); juan_vecinoN solo cambia lo que dice
    const yaGanado = flag(`juan_vecino${q.sala}`);
    this.salaVecino = q.sala;
    await say(this, [[AV.entrenadores.entrenadores.vecino_juan.nombre.toUpperCase(), yaGanado ? J.vecinoOtra : U.entrenadores.vecino_juan.reto]]);
    this.battle({ tipo: 'entrenador', id: 'vecino_juan', sinPremio: true }); // QA final: fallar nunca da experiencia ni plata
  },

  // ---------- hablar ----------
  async hablarActo2(a) {
    const n = a.def;
    if (await this.hablarActo2b(a)) return true;
    if (n.accion === 'juanLider') {
      const E = AV.entrenadores.entrenadores.juan;
      if (vencido('juan')) { await this.talk([['JUAN', U.entrenadores.juan.despues]]); return true; }
      await say(this, U.juan.lider);
      this.retrato(E.retrato, true);
      await say(this, [['JUAN', U.entrenadores.juan.reto]]);
      this.battle({ tipo: 'entrenador', id: 'juan' });
      return true;
    }
    if (n.accion === 'raLider') {
      if (vencido('ra')) { await this.talk([['RA', U.entrenadores.ra.despues]]); return true; }
      const benj = ['benjamin_delantero', 'benjamin_defensa', 'benjamin_portero'];
      if (!benj.every((b) => vencido(b))) { await this.talk(U.ra.noBenjamines); return true; }
      if (!flag('raPenaltis')) {
        await say(this, U.ra.penaltis);
        this.quitarRetrato();
        for (;;) {
          const r = await new Promise((res) => { this.scene.launch('AvPenaltis', { onClose: res }); this.scene.bringToTop('AvPenaltis'); });
          if (r.salir) { this.retrato('lider_ra'); await this.talk(U.ra.luego); return true; } // lo has dejado: la tanda, otra vez cuando le hables
          if (r.goles >= 2) break;
          this.retrato('lider_ra');
          await say(this, U.ra.repite);
          this.quitarRetrato();
        }
        setFlag('raPenaltis');
        guardar();
        this.retrato('lider_ra');
        await say(this, U.ra.superado);
      }
      this.retrato('lider_ra', true);
      await say(this, [['RA', U.entrenadores.ra.reto]]);
      this.battle({ tipo: 'entrenador', id: 'ra' });
      return true;
    }
    if (n.accion === 'marta') {
      if (vencido('ra') && !flag('martaLlimona')) {
        await say(this, U.marta.regalo);
        addObjeto('llimona', 1);
        setFlag('martaLlimona');
        jingle(this, 'jingle_objeto');
        await say1(this, U.marta.regaloObj);
        guardar();
        this.busy = false;
        return true;
      }
      await this.talk(flag('martaLlimona') ? U.marta.despues : U.marta.antes);
      return true;
    }
    return false;
  },

  // ---------- después de un combate ----------
  async afterActo2(tras) {
    const gana = tras.resultado === 'victoria';
    if (await this.afterActo2b(tras)) return true;
    if (tras.id === 'vecino_juan') {
      // vuelves a la casilla de antes de la puerta: al pisarla otra vez, otra pregunta
      if (!this.solidAt(av.x, av.y + 1)) { av.y += 1; this.player.setPosition(footX(av.x), footY(av.y)); this.sortDepths(); }
      if (gana && this.salaVecino) { setFlag(`juan_vecino${this.salaVecino}`); guardar(); }
      if (gana) { this.retrato('lider_juan'); await say(this, U.juan.otra); }
      return true;
    }
    if (tras.id === 'juan' && gana) { await premioLider(this, 'juan', U.juan); return true; }
    if (tras.id === 'ra' && gana) { await premioLider(this, 'ra', U.ra); return true; }
    if (tras.id === 'fredy4' && gana) {
      this.retrato('fredy');
      setFlag('fredy4');
      await say(this, U.fredy4.despues);
      guardar();
      return true;
    }
    return false;
  },

  // puertas que piden medallas (el aeropuerto de Manises)
  puertaBloqueada(p) { return p.medallas && av.medallas.length < p.medallas; },
  // puertas que piden algo más (fase 9): un flag (Borja y el Micalet, Fredy en la Liga) o haber ganado a alguien (salas de la Liga)
  puertaFalta(p) { return (p.flag && !flag(p.flag)) || (p.vencido && !vencido(p.vencido)); },
};
