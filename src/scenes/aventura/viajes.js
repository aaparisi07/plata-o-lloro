import { av, guardar, flag, setFlag, vencido, addObjeto, recibir, capturado } from '../../systems/aventura.js';
import { crearBicho, especie } from '../../systems/bichos.js';
import { avSfx } from '../../systems/avaudio.js';
import { U, say, say1, tx, jingle } from './avui.js';
import { escena } from './escenas.js';
import { AV } from '../../data/aventura.js';
import { W, H } from '../../systems/dialog.js';
import { AvPausa, finalAv } from './avPausa.js';
import { KC } from './kit.js';

// Los viajes del post-medallas (docs/aventura-viajes.md), como métodos de AvWorldScene. Fase 11: Breslavia (avión,
// tras la 5ª medalla) y Baleares (barco, tras la 6ª). Los dos son opcionales: se va y se vuelve cuando quieras.
// Lo común: la escena de llegada, el centro del viaje (con su enfermera, guarda y cura), el grupo de viaje con sus
// frases (primera vez / las demás) y la vuelta. Breslavia: nieve, tranvía, enanitos, la guía y la mochila del avión.
const T = 16;
const V = () => U.viajes;
const espera = (s, ms) => new Promise((r) => s.time.delayedCall(ms, r));
// "breslavia.tienda" → U.viajes.breslavia.tienda
export const textoViaje = (ruta) => ruta.split('.').reduce((o, k) => o?.[k], V());
export const enanitos = () => Array.from({ length: 12 }, (_, i) => flag(`enano_${i + 1}`)).filter(Boolean).length;

export const viajes = {
  setupViajes() {
    const d = this.def;
    if (d.nieve) {
      // copos del kit (ui/kit/copo_1..3), por encima de todo menos los diálogos
      this.copos = Array.from({ length: 46 }, (_, i) => {
        const c = this.add.image(Math.random() * W, Math.random() * H, `kit_copo_${1 + (i % 3)}`).setScrollFactor(0).setDepth(9000).setAlpha(0.85);
        c.setScale(0.5 + Math.random() * 0.5);
        c.vy = 14 + Math.random() * 22; c.fase = Math.random() * 6.28;
        return c;
      });
    }
    // el talaiot: hoyos (abiertos o tapados con su piedra)
    if (d.hoyos) { this.hoyoG = this.add.graphics().setDepth(-7); this.pintaHoyos(); }
    // la noche entera de Ibiza: el reloj arriba, por tramos
    if (d.reloj && !flag('pulseraOblit')) {
      this.reloj = this.add.text(W - 30, 30, '', { fontFamily: 'monospace', fontSize: '8px', color: '#ffef7a', backgroundColor: '#14101ecc', padding: { x: 3, y: 2 } }).setOrigin(1, 0).setScrollFactor(0).setDepth(9905);
      this.reloj.setText(V().noche.reloj[this.tramo()]);
    }
    // L'Oblit: luces de colores que cambian
    if (d.lucesColor) {
      const cols = [0xff3aa0, 0x3ad0ff, 0xffe03a, 0x7aff5a, 0xb05aff];
      this.focos = (d.luces || []).map(([x, y], i) => this.add.circle(x * T + 8, y * T + 4, 26, cols[i % cols.length], 0.35).setBlendMode('ADD').setDepth(9001));
      this.time.addEvent({ delay: 420, loop: true, callback: () => this.focos?.forEach((f, i) => f.setFillStyle(cols[(i + Math.floor(this.time.now / 420)) % cols.length], 0.35)) });
    }
    // si pierdes durante un tramo de la noche, vuelves al principio de ese tramo (Pingüino, L'Oblit)
    if (d.centroTextos === 'tramo') av.centro = { mapa: av.mapa };
    // el amanecer en la playa: luz naranja que se va
    if (this.params.amanecer) {
      const f = this.add.rectangle(0, 0, W, H, 0xff8a3a, 0.45).setOrigin(0).setScrollFactor(0).setDepth(8999);
      this.tweens.add({ targets: f, alpha: 0.12, duration: 6000 });
    }
    if (d.tranvia) {
      const t = d.tranvia;
      this.tranvia = this.add.image(t.x0 * T, (t.y + 1) * T, 'exterior/tranvia').setOrigin(0, 1).setVisible(false);
      this.tranviaT = t.cada * 0.4;
    }
  },

  updateViajes(time, delta) {
    if (this.copos) {
      for (const c of this.copos) {
        c.y += (c.vy * delta) / 1000;
        c.x += Math.sin(time / 900 + c.fase) * 0.25;
        if (c.y > H + 6) { c.y = -6; c.x = Math.random() * W; }
      }
    }
    const t = this.def.tranvia;
    if (this.tranvia && t) {
      const tr = this.tranvia;
      if (!tr.visible) {
        this.tranviaT -= delta;
        // si estás en el paso, espera a que cruces
        const enPaso = av.y >= t.y - 1 && av.y <= t.y && t.cruces.includes(av.x);
        if (this.tranviaT <= 0 && !enPaso) { tr.setVisible(true).setX(t.x0 * T); this.tranviaDir = 1; }
      } else {
        tr.x += (55 * delta) / 1000;
        tr.setDepth((t.y + 1) * T - 1);
        if (tr.x > t.x1 * T) { tr.setVisible(false); this.tranviaT = t.cada; }
      }
    }
  },

  // ¿en qué tramo de la noche estás?
  tramo() { return flag('nocheAmanecer') ? 'amanecer' : flag('nocheNoche') ? 'noche' : flag('nocheTarde') ? 'tarde' : 'manana'; },

  // antes de montar el mapa: el talaiot vuelve a empezar si llegas por una puerta y no lo has resuelto. Al cargar la
  // partida (o tras un combate) las piedras siguen donde las dejaste.
  prepararViaje() {
    if (this.params.porPuerta) this.reiniciarSala(av.mapa);
    // B en una sala del talaiot sin resolver: la pausa, con reiniciar la sala (por si una piedra se queda atascada)
    this.pausaSala = AV.mapas.mapas[av.mapa]?.rocasReinicio ? new AvPausa(this, { opciones: [
      [U.pausa.reiniciar, () => this.reiniciarYVolver(), U.pausa.seguroReiniciar],
      [U.pausa.movil, () => this.time.delayedCall(10, () => this.overlay('AvPause', {}))],
    ], alCambiar: (on) => { this.busyPausa = on; } }) : null;
  },
  reiniciarSala(mapa) {
    const d = AV.mapas.mapas[mapa];
    if (!d?.rocasReinicio || flag(`resuelto_${mapa}`)) return;
    for (const r of d.rocas || []) delete av.flags[`roca_${r.id}`];
    (d.hoyos || []).forEach((_, i) => delete av.flags[`hoyo_${mapa}_${i}`]);
  },
  // "Reiniciar la sala": las piedras a su sitio y tú en la entrada
  reiniciarYVolver() {
    this.reiniciarSala(av.mapa);
    const [x, y, dir] = this.def.inicio;
    Object.assign(av, { x, y, dir });
    guardar();
    this.scene.restart({ sinBanner: true });
  },
  // B en el talaiot: la pausa en vez del móvil (mientras no esté resuelto)
  pausaTalaiot() {
    if (!this.pausaSala || flag(`resuelto_${av.mapa}`)) return false;
    this.pausaSala.open();
    return true;
  },
  hoyoAbierto(x, y) {
    const i = (this.def.hoyos || []).findIndex(([hx, hy]) => hx === x && hy === y);
    return i >= 0 && !flag(`hoyo_${av.mapa}_${i}`);
  },
  pintaHoyos() {
    const g = this.hoyoG.clear();
    this.def.hoyos.forEach(([x, y], i) => {
      if (flag(`hoyo_${av.mapa}_${i}`)) { g.fillStyle(0x6a5a48).fillRect(x * T + 1, y * T + 1, T - 2, T - 2); g.fillStyle(0x8a7a62).fillRect(x * T + 3, y * T + 3, T - 6, T - 7); return; }
      g.fillStyle(0x0a0608).fillEllipse(x * T + 8, y * T + 8, T - 1, T - 3);
      g.fillStyle(0x2a1e18).fillEllipse(x * T + 8, y * T + 6, T - 5, T - 9);
    });
  },
  // una piedra que cae en un hoyo lo tapa (y desaparece)
  taparHoyo(r, tx, ty) {
    const i = this.def.hoyos.findIndex(([hx, hy]) => hx === tx && hy === ty);
    setFlag(`hoyo_${av.mapa}_${i}`);
    av.flags[`roca_${r.def.id}`] = [-1, -1];
    this.actors = this.actors.filter((a) => a !== r);
    this.busy = true;
    avSfx('choque');
    this.tweens.add({ targets: r.sprite, x: tx * T + 8, y: (ty + 1) * T, scale: 0.7, alpha: 0.4, duration: 300, onComplete: async () => {
      r.sprite.destroy(); this.pintaHoyos();
      const resuelta = this.def.hoyos.every((_, k) => flag(`hoyo_${av.mapa}_${k}`));
      if (resuelta) setFlag(`resuelto_${av.mapa}`);
      guardar();
      await say1(this, V().baleares.hoyo);
      // la sala resuelta: pantalla del final, que ignora la A durante 1 s
      if (resuelta) { jingle(this, 'jingle_objeto'); await finalAv(this, V().baleares.salaResuelta, [V().baleares.salaResueltaLinea], KC.green); }
      this.busy = false;
    } });
  },

  // ---------- ida ----------
  // desde el mostrador del aeropuerto (o la taquilla del puerto): escena de llegada y al mapa del viaje
  async irDeViaje(id) {
    const R = AV.reglas.viajes[id];
    this.busy = true;
    guardar();
    avSfx(R.transporte === 'barco' ? 'puerta' : 'avion');
    await escena(this, R.escena, textoViaje(`${id}.llegada`), { queda: true });
    if (!flag(`viaje_${id}`)) { setFlag(`viaje_${id}`, new Date().toISOString().slice(0, 10)); }
    // el centro del viaje: si pierdes aquí, apareces en él (y se recupera el de Valencia al volver)
    if (!av.flags.centroAntesViaje) av.flags.centroAntesViaje = av.centro || { mapa: 'centro' };
    av.centro = { mapa: R.centro };
    Object.assign(av, { mapa: R.mapa, x: R.x, y: R.y, dir: R.dir });
    guardar();
    this.scene.restart({ llegaViaje: id });
  },

  // al llegar: la frase del narrador (o el amanecer en la playa)
  llegadaViaje() {
    if (this.params.amanecer) { this.busy = true; this.time.delayedCall(1200, async () => { await say(this, V().noche.amanecer); this.busy = false; }); return true; }
    const id = this.params.llegaViaje;
    if (!id) return false;
    this.busy = true;
    this.time.delayedCall(500, async () => { await say(this, textoViaje(`${id}.llega`)); this.busy = false; });
    return true;
  },

  // ---------- vuelta ----------
  async salirViaje(p) {
    const id = p.viaje, B = textoViaje(id);
    this.busy = true;
    const r = await say1(this, B.volver, {}, [B.volverSi, B.volverNo]);
    if (r !== 0) { this.busy = false; return; } // te quedas en la salida
    // Breslavia: la mochila del avión ("que no te cobren la maleta")
    if (id === 'breslavia') {
      const M = V().mochila;
      await say(this, M.intro);
      const res = await new Promise((res) => { this.scene.launch('AvMochila', { bolsas: flag('bolsasVacio') ? 2 : 0, onClose: res }); this.scene.bringToTop('AvMochila'); });
      if (res?.ok) {
        await say(this, M.ok);
        if (!flag('mochilaPremio')) { setFlag('mochilaPremio'); addObjeto('chocolate_caliente', 2); jingle(this, 'jingle_objeto'); await say1(this, M.premio); }
      } else await say(this, M.mal);
    }
    this.volverViaje(id, { mapa: p.a, x: p.ax, y: p.ay, dir: p.dirLlegada || 'up' });
  },

  // de vuelta a Valencia (Manises o el puerto): otra vez el centro de antes del viaje
  volverViaje(id, a) {
    this.busy = true;
    av.centro = av.flags.centroAntesViaje || { mapa: 'centro' };
    av.flags.centroAntesViaje = null;
    Object.assign(av, a);
    guardar();
    this.game.registry.set('vueltaViaje', id);
    avSfx(id === 'baleares' ? 'puerta' : 'avion');
    this.cameras.main.fadeOut(700, 0, 0, 0);
    this.cameras.main.once('camerafadeoutcomplete', () => this.scene.restart({}));
  },

  // de una isla a otra en el llaüt (o al barco grande de vuelta a València)
  async llaut() {
    const B = V().baleares, R = AV.reglas.viajes.baleares;
    const ids = Object.keys(R.islas).filter((k) => k !== av.mapa);
    const r = await say1(this, B.pescador[0][1], {}, [...ids.map((k) => B.destinos[k]), B.nada], 'PESCADOR');
    const id = ids[r];
    if (!id) { this.busy = false; return; }
    if (id === 'valencia') { await say(this, B.volverValencia); this.quitarRetrato(); this.volverViaje('baleares', R.islas.valencia); return; }
    await say(this, B.zarpa);
    this.quitarRetrato();
    avSfx('puerta');
    // si te vas de Ibiza a mitad de la noche, el centro deja de ser el Pingüino o L'Oblit (si no, al perder en otra
    // isla aparecerías allí)
    if (AV.mapas.mapas[av.centro?.mapa]?.centroTextos === 'tramo') av.centro = { mapa: R.centro };
    Object.assign(av, R.islas[id]);
    this.cameras.main.fadeOut(600, 0, 0, 0);
    this.cameras.main.once('camerafadeoutcomplete', () => this.scene.restart({}));
  },

  // ---------- hablar ----------
  async hablarViajes(a) {
    const n = a.def;
    if (n.accion === 'grupoViaje') {
      const F = V().grupo[n.id];
      const ya = flag(`hablado_${n.id}`);
      await say(this, ya && F[1] ? F[1] : F[0]);
      if (!ya) {
        setFlag(`hablado_${n.id}`);
        // Alvarito: las bolsas de vacío para la mochila del avión
        if (n.id === 'alvaritoBres' && !flag('bolsasVacio')) { setFlag('bolsasVacio'); jingle(this, 'jingle_objeto'); await say1(this, V().bolsas); }
        guardar();
      }
      this.busy = false;
      return true;
    }
    if (n.accion === 'viajeHabla') {
      // el texto, en ui_aventura.json > viajes.<viaje del mapa>.<habla> (si faltara, no se queda colgado)
      const t = textoViaje(`${this.def.viaje}.${n.habla}`);
      if (t) await say(this, t);
      this.busy = false;
      return true;
    }
    if (n.accion === 'abueloBreslavia') {
      const B = V().breslavia;
      if (flag('guantes')) { await say(this, B.abueloDespues); this.busy = false; return true; }
      await say(this, B.abuelo);
      setFlag('guantes'); jingle(this, 'jingle_objeto');
      await say1(this, B.guantes);
      guardar();
      this.busy = false;
      return true;
    }
    if (n.accion === 'enanito') {
      const B = V().breslavia;
      if (flag(`enano_${n.n}`)) { await say1(this, B.enanoYa); this.busy = false; return true; }
      setFlag(`enano_${n.n}`);
      jingle(this, 'jingle_objeto');
      this.tweens.add({ targets: a.sprite, y: a.sprite.y - 6, duration: 140, yoyo: true });
      await say1(this, tx(B.enano, { n: enanitos() }));
      guardar();
      this.busy = false;
      return true;
    }
    if (n.accion === 'guiaBreslavia') { await this.guiaBreslavia(a); return true; }
    if (n.accion === 'llaut') { await this.llaut(); return true; }
    if (n.accion === 'sofa') { await this.cis(); return true; }
    if (n.accion === 'pisoHabla') {
      const P = V().piso, F = P[n.id], ya = flag(`hablado_${n.id}`);
      await say(this, ya && F[1] ? F[1] : F[0]);
      if (!ya) {
        setFlag(`hablado_${n.id}`);
        if (n.id === 'saraPiso' && !flag('cajaEnsaimadas')) { setFlag('cajaEnsaimadas'); jingle(this, 'jingle_objeto'); await say1(this, P.caja); }
        guardar();
      }
      this.busy = false;
      return true;
    }
    if (n.accion === 'nocheManana') {
      const N = V().noche;
      await say(this, N.manana);
      setFlag('nocheTarde');
      guardar();
      this.quitarRetrato();
      this.cameras.main.fadeOut(500, 0, 0, 0);
      this.cameras.main.once('camerafadeoutcomplete', () => this.scene.restart({}));
      return true;
    }
    if (n.accion === 'nochePinguino') {
      this.retrato('lider_ra', true);
      await say(this, [['RA', U.entrenadores.ra_pinguino.reto]]);
      this.battle({ tipo: 'entrenador', id: 'ra_pinguino' });
      return true;
    }
    if (n.accion === 'nocheDJ') {
      this.retrato('clase_dj', true);
      await say(this, [["DJ DE L'OBLIT", U.entrenadores.dj_oblit.reto]]);
      this.battle({ tipo: 'entrenador', id: 'dj_oblit' });
      return true;
    }
    if (n.accion === 'nocheAmanecer') { await this.finNoche(); return true; }
    return false;
  },

  async guiaBreslavia(a) {
    const B = V().breslavia, n = enanitos();
    if (vencido('guia_breslavia')) { await say(this, B.guiaDespues); this.busy = false; return; }
    // con 6: un Nanet de regalo (si no tienes ninguno)
    if (n >= 6 && !flag('guiaNanet')) {
      setFlag('guiaNanet');
      const tiene = [...av.equipo, ...av.trastero].some((m) => ['nanet', 'nan_de_bronze'].includes(m.id));
      if (tiene) await say(this, B.guiaNanetYa);
      else {
        await say(this, B.guiaNanet);
        const m = crearBicho('nanet', 32);
        const donde = recibir(m, AV.reglas.inicio.equipoMax);
        jingle(this, 'jingle_objeto');
        await say1(this, B.nanetRecibe);
        if (donde === 'trastero') await say1(this, B.nanetTrastero);
      }
      guardar();
    }
    if (n >= 12) {
      await say(this, B.guiaDoce);
      this.retrato('clase_guia_breslavia', true);
      await say(this, [['AGNIESZKA', U.entrenadores.guia_breslavia.reto]]);
      this.battle({ tipo: 'entrenador', id: 'guia_breslavia' });
      return;
    }
    await say(this, B.guiaHola);
    await say1(this, tx(B.guiaLleva, { n }));
    this.busy = false;
  },

  // ---------- después de un combate ----------
  async afterViajes(tras) {
    const gana = tras.resultado === 'victoria';
    // el Pingüino: Ra y, sin curar, Cis
    if (tras.id === 'ra_pinguino' && gana) {
      this.retrato('enfermero_cis', true);
      await say(this, [['CIS', U.entrenadores.cis_pinguino.reto]]);
      this.battle({ tipo: 'entrenador', id: 'cis_pinguino' });
      return true;
    }
    if (tras.id === 'cis_pinguino' && gana) {
      await say(this, V().noche.pinguinoFin);
      setFlag('nocheNoche');
      av.centro = { mapa: AV.reglas.viajes.baleares.centro };
      Object.assign(av, { mapa: 'ibiza', x: 25, y: 9, dir: 'down' });
      guardar();
      this.quitarRetrato();
      this.cameras.main.fadeOut(900, 0, 0, 0);
      this.cameras.main.once('camerafadeoutcomplete', () => this.scene.restart({}));
      return true;
    }
    // L'Oblit: el DJ, Alvarito y el amanecer en la playa
    if (tras.id === 'dj_oblit' && gana) {
      this.retrato('clase_dj');
      await say(this, [["DJ DE L'OBLIT", U.entrenadores.dj_oblit.gana]]);
      await say(this, V().noche.oblitFin);
      setFlag('nocheAmanecer');
      av.centro = { mapa: AV.reglas.viajes.baleares.centro };
      Object.assign(av, { mapa: 'ibiza', x: 21, y: 13, dir: 'right' });
      guardar();
      this.quitarRetrato();
      this.cameras.main.fadeOut(1600, 0, 0, 0);
      this.cameras.main.once('camerafadeoutcomplete', () => this.scene.restart({ amanecer: true }));
      return true;
    }
    if (tras.id === 'guia_breslavia' && gana) {
      const B = V().breslavia;
      this.retrato('clase_guia_breslavia');
      await say(this, B.guiaVence);
      addObjeto('paella', 2); jingle(this, 'jingle_objeto');
      await say1(this, B.regalo);
      await say(this, B.guiaSecreto);
      setFlag('guiaSecreto');
      guardar();
      this.quitarRetrato();
      this.busy = false;
      this.scene.restart({}); // para que aparezca el Nan de Bronze en el parque
      return true;
    }
    return false;
  },

  // el amanecer: Alex, la pulsera y de vuelta a Palma
  async finNoche() {
    const N = V().noche, R = AV.reglas.viajes.baleares;
    await say(this, N.alex);
    setFlag('pulseraOblit'); jingle(this, 'jingle_objeto');
    await say1(this, N.pulsera);
    await say(this, N.vuelta);
    this.quitarRetrato();
    av.centro = { mapa: R.centro };
    Object.assign(av, R.islas.palma);
    guardar();
    this.cameras.main.fadeOut(700, 0, 0, 0);
    this.cameras.main.once('camerafadeoutcomplete', () => this.scene.restart({}));
  },

  // el centro de un viaje: sus textos (la enfermera de Breslavia; el sofá de Fran y Sara en Palma)
  textosCentro(mapa = av.mapa) {
    const k = AV.mapas.mapas[mapa]?.centroTextos;
    return k ? V()[k] : U.centro;
  },
};
