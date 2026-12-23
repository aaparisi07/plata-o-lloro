// Fase 11: el grupo entero (docs/aventura-jefe-secreto.md). Post-juego: con el título y las 8 revanchas de los
// líderes, Alex os cita en la terraza del bar de Fu. Diez combates seguidos, sin curar entre medias (los objetos
// sí valen), uno con cada uno del grupo y su bicho favorito; Javi llega el último, a las 23:30. Al ganar: la cremà
// con otro texto, la Sudadera Rinoseronte (la ropa del prota en verde) y una entrada "Del grupo" en la Sala de la fama.
// Se puede repetir una vez al día. Textos: ui_aventura.json → grupoEntero y entrenadores.grupo_*; reglas: grupoEntero.
import { av, guardar, flag, setFlag } from '../../systems/aventura.js';
import { AV } from '../../data/aventura.js';
import { U, say, say1, jingle } from './avui.js';
import { avSfx } from '../../systems/avaudio.js';
import { escena } from './escenas.js';
import { W } from '../../systems/dialog.js';

const R = () => AV.reglas.grupoEntero;
const T = () => U.grupoEntero;
const hoy = () => new Date().toDateString();
const id = (k) => `grupo_${k}`;
const E = (k) => AV.entrenadores.entrenadores[id(k)];

export default {
  // al entrar en un mapa: se abre la terraza (y suena el chat) cuando tienes el título y las 8 revanchas
  setupGrupo() {
    if (!flag('grupoReto') && R().requiere.every((k) => flag(k))) { setFlag('grupoReto'); guardar(); }
    // si ya lo has hecho hoy, el grupo se ha ido a casa (Fu se queda)
    if (av.flags.grupoEntero === hoy()) setFlag('grupoHoy'); else delete av.flags.grupoHoy;
    // una tanda a medias (cerraste el juego en medio) no sigue: se empieza otra vez hablando con Fu
    if (av.flags.grupoTurno != null && !this.params.tras) this.finGrupo();
    if (this.def.nombre === 'terraza_fu' && av.flags.grupoTurno != null) {
      this.relojGrupo = this.add.text(W - 30, 30, T().reloj, { fontFamily: 'monospace', fontSize: '8px', color: '#ffef7a', backgroundColor: '#14101ecc', padding: { x: 3, y: 2 } })
        .setOrigin(1, 0).setScrollFactor(0).setDepth(9905).setVisible(av.flags.grupoTurno >= 9);
    }
  },

  async hablarGrupo(a) {
    if (a.def.accion !== 'grupoEntero') return false;
    this.busy = true;
    if (flag('grupoHoy')) { this.retrato('cameo_fu'); await say(this, T().hoy); this.quitarRetrato(); this.busy = false; return true; }
    if (a.def.id !== 'fu') {
      const k = a.def.id.slice(6);
      this.retrato(E(k)?.retrato);
      await say(this, [[E(k).nombre.toUpperCase(), U.entrenadores[id(k)].reto]]);
      this.quitarRetrato();
      await say(this, T().esperaFu);
      this.busy = false;
      return true;
    }
    this.retrato('cameo_fu');
    await say(this, T().fu);
    const r = await say1(this, T().pregunta, {}, [T().si, T().no], T().nombre);
    if (r !== 0) { await say(this, T().no_); this.quitarRetrato(); this.busy = false; return true; }
    this.quitarRetrato();
    av.flags.grupoTurno = 0;
    guardar();
    await this.retoGrupo();
    return true;
  },

  // el siguiente del grupo: su frase y al combate
  async retoGrupo() {
    const n = av.flags.grupoTurno, k = R().orden[n];
    if (k === 'javi') {
      // Javi, a las 23:30 y sin avisar
      this.cameras.main.flash(300, 255, 239, 122);
      this.relojGrupo?.setVisible(true);
      setFlag('grupoJavi');
      await say(this, T().javiLlega);
    }
    this.retrato(E(k).retrato, true);
    await say(this, [[E(k).nombre.toUpperCase(), U.entrenadores[id(k)].reto]]);
    this.battle({ tipo: 'entrenador', id: id(k) });
  },

  // después de cada combate del grupo (true si se ha encargado)
  async afterGrupo(tras) {
    if (!tras.id?.startsWith('grupo_')) return false;
    av.vencidos = av.vencidos.filter((v) => !v.startsWith('grupo_')); // se puede repetir otro día
    if (tras.resultado !== 'victoria') { this.finGrupo(); guardar(); return false; }
    const k = tras.id.slice(6);
    this.retrato(E(k).retrato);
    await say(this, [[E(k).nombre.toUpperCase(), U.entrenadores[tras.id].gana]]);
    this.quitarRetrato();
    av.flags.grupoTurno += 1;
    guardar();
    if (av.flags.grupoTurno < R().orden.length) { await this.retoGrupo(); return true; }
    await this.ganaGrupo();
    return true;
  },

  finGrupo() {
    delete av.flags.grupoTurno;
    delete av.flags.grupoJavi;
  },

  // los diez brindan: la cremà con otro texto, Alex, la sudadera y la Sala de la fama
  async ganaGrupo() {
    this.busy = true;
    const primera = !flag('sudadera');
    this.finGrupo();
    av.flags.grupoEntero = hoy();
    avSfx('traca');
    await escena(this, 'crema', T().crema);
    this.retrato('campeon_alex');
    await say(this, T().alex);
    this.quitarRetrato();
    if (primera) {
      setFlag('sudadera');
      jingle(this, 'jingle_objeto');
      await say1(this, T().sudadera);
      await say(this, T().sudaderaInfo);
    }
    (av.fama ||= []).push({
      fecha: new Date().toLocaleDateString('es-ES'), grupo: true,
      equipo: av.equipo.map((m) => ({ id: m.id, nivel: m.nivel, mote: m.mote || null })),
    });
    guardar();
    this.scene.restart({});
  },
};
