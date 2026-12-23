import { av, guardar, flag, setFlag, vencido, addObjeto, recibir, capturado } from '../../systems/aventura.js';
import { crearBicho, especie } from '../../systems/bichos.js';
import { avSfx } from '../../systems/avaudio.js';
import { U, say, say1, tx, jingle } from './avui.js';
import { escena } from './escenas.js';
import { AV } from '../../data/aventura.js';
import { W, H } from '../../systems/dialog.js';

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

  // al llegar: la frase del narrador
  llegadaViaje() {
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
    av.centro = av.flags.centroAntesViaje || { mapa: 'centro' };
    av.flags.centroAntesViaje = null;
    Object.assign(av, { mapa: p.a, x: p.ax, y: p.ay, dir: p.dirLlegada || 'up' });
    guardar();
    this.game.registry.set('vueltaViaje', id);
    avSfx(id === 'baleares' ? 'puerta' : 'avion');
    this.cameras.main.fadeOut(700, 0, 0, 0);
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
    if (n.accion === 'viajeHabla') { await say(this, textoViaje(`${this.def.viaje}.${n.habla}`)); this.busy = false; return true; }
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
    if (tras.id === 'guia_breslavia' && tras.resultado === 'victoria') {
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

  // el centro de un viaje: sus textos (la enfermera de Breslavia; el sofá de Fran y Sara en Palma)
  textosCentro(mapa = av.mapa) {
    const k = AV.mapas.mapas[mapa]?.centroTextos;
    return k ? V()[k] : U.centro;
  },
};
