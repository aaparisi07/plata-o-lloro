// Las salas con puzle (los 8 gimnasios y las dos salas del talaiot), como métodos de AvWorldScene: B abre una pausa
// con Seguir / Reiniciar la sala (con ¿seguro?) / Abrir el móvil mientras el puzle no esté resuelto, para que nunca te
// quedes atascado. Reiniciar te deja en la entrada con lo que se mueve del puzle en su sitio (las piedras del
// talaiot, las palancas de Gregor, la mascletà de Alvarito). Lo ya conseguido (entrenadores ganados, puertas
// abiertas, antorchas encendidas) se queda. Qué gimnasio es cada mapa: gimnasios.json > salas.
import gimnasios from '../../data/historia/gimnasios.json';
import { av, guardar, flag, vencido } from '../../systems/aventura.js';
import { AV } from '../../data/aventura.js';
import { U } from './avui.js';
import { AvPausa } from './avPausa.js';

export const salas = {
  // antes de montar el mapa: el talaiot vuelve a empezar si llegas por una puerta y no lo has resuelto. Al cargar la
  // partida (o tras un combate) las piedras siguen donde las dejaste.
  prepararSala() {
    if (this.params.porPuerta) this.reiniciarSala(av.mapa);
    const d = AV.mapas.mapas[av.mapa];
    this.pausaSala = d?.rocasReinicio || gimnasios.salas[av.mapa] ? new AvPausa(this, { opciones: [
      [U.pausa.reiniciar, () => this.reiniciarYVolver(), d?.rocasReinicio ? U.pausa.seguroReiniciar : U.pausa.seguroReiniciarGym],
      [U.pausa.movil, () => this.time.delayedCall(10, () => this.overlay('AvPause', {}))],
    ], alCambiar: (on) => { this.busyPausa = on; if (!on) this.quieto = 0; } }) : null; // (Félix: al cerrar no te duermes de golpe)
  },

  // ¿está resuelto el puzle de esta sala? (el talaiot: tapados los hoyos; un gimnasio: ganado el líder)
  salaResuelta() {
    const lider = gimnasios.salas[av.mapa];
    return lider ? vencido(lider) : flag(`resuelto_${av.mapa}`);
  },

  // las piedras del talaiot, a su sitio (también al entrar por la puerta)
  reiniciarSala(mapa) {
    const d = AV.mapas.mapas[mapa];
    if (d?.rocasReinicio && !flag(`resuelto_${mapa}`)) {
      for (const r of d.rocas || []) delete av.flags[`roca_${r.id}`];
      (d.hoyos || []).forEach((_, i) => delete av.flags[`hoyo_${mapa}_${i}`]);
    }
  },

  // "Reiniciar la sala": lo del puzle a su sitio y tú en la entrada
  reiniciarYVolver() {
    this.reiniciarSala(av.mapa);
    if (this.def.gregor) delete av.flags.gregorPal; // las pasarelas como al principio (al entrar por la puerta se quedan)
    this.pararMascleta?.();
    const [x, y, dir] = this.def.inicio;
    Object.assign(av, { x, y, dir });
    guardar();
    this.scene.restart({ sinBanner: true });
  },

  // B en una sala sin resolver: la pausa en vez del móvil (true si se ha abierto)
  pausaPuzle() {
    if (!this.pausaSala || this.salaResuelta()) return false;
    this.pausaSala.open();
    return true;
  },
};
