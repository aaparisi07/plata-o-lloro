// El kit de los retos de preguntas (Ra, Alex, Villa, Juan y Cis): el dibujo arriba, el tiempo, la pregunta y los
// botones. Se contesta tocando el botón o con la cruceta y A. Cada juego pone genera() y lo que quiera en
// decora(), alPreguntar(q) y alResponder(q, bien, k) (devuelve lo que dice el otro).
import { input } from '../../systems/input.js';
import { sfx } from '../../systems/sfx.js';
import { fmt } from '../../systems/battle.js';
import { W, H, fitText } from '../../systems/dialog.js';
import { mk, fitPic } from '../../systems/minigfx.js';
import { uno } from '../../systems/rajarse.js';
import { Reto, Marco, P, tinta } from './Reto.js';

export class Preguntas extends Reto {
  // cuántos botones y en cuántas columnas
  get forma() { return { n: 3, cols: 1 }; }

  get total() { return this.J.preguntas; }

  pinta() {
    const { n, cols } = this.forma, filas = Math.ceil(n / cols), g = H > 330 ? 6 : 3;
    const bh = Math.min(38, Math.max(24, Math.floor((H - 200) / 5.5) + (cols > 1 ? 8 : 0)));
    this.ph = H > 330 ? 66 : 58;
    const abajo = filas * (bh + g) + 4;
    this.py = H - abajo - this.ph - 2;
    this.ty = this.py - 18;
    this.arte = { x: 0, y: 0, w: W, h: this.ty - 3 };
    this.decora(this.arte);
    this.add.graphics().fillStyle(0x22173f).fillRect(0, this.arte.h, W, H).fillStyle(0xffcf3f).fillRect(0, this.arte.h, W, 1);
    this.ponTiempo = this.barraTiempo(8, this.ty, W - 26 - this.total * 18);
    this.puntos = Array.from({ length: this.total }, (_, i) => this.add.image(W - 14 - (this.total - 1 - i) * 18, this.ty + 7, mk(P('kit/punto_vacio'))));
    new Marco(this, 'kit/panel_pregunta', 6, this.py, W - 12, this.ph);
    this.texto = tinta(this, W / 2, this.py + this.ph / 2, '', W - 48).setOrigin(0.5).setAlign('center');
    const bw = (W - 12 - (cols - 1) * 6) / cols;
    this.botones = Array.from({ length: n }, (_, i) => {
      const x = 6 + (i % cols) * (bw + 6), y = H - abajo + 2 + Math.floor(i / cols) * (bh + g);
      return { x, y, w: bw, h: bh, marco: new Marco(this, 'kit/boton_azul', x, y, bw, bh), t: tinta(this, x + bw / 2, y + bh / 2, '', 0, '#ffffff').setOrigin(0.5) };
    });
    this.enseña(false);
  }

  decora() {}

  enseña(v) { this.botones.forEach((b) => { b.marco.setVisible(v); b.t.setVisible(v); }); this.texto.setVisible(v); }

  empieza() {
    this.lista = this.genera();
    this.i = -1;
    this.bien = 0;
    this.siguiente();
  }

  siguiente() {
    this.sinGlobo();
    const q = this.lista[++this.i];
    // se hacen siempre todas las que dice la tarjeta, aunque ya no se pueda ganar
    if (!q) { this.acaba(this.bien >= this.J.aciertos, [fmt(this.T.aciertos, { n: this.bien, t: Math.min(this.i, this.total) })]); return; }
    this.q = q;
    this.paso = 'pregunta';
    this.t = this.J.segundos;
    this.ponTiempo(1);
    this.enseña(true);
    this.texto.setText(q.texto);
    this.botones.forEach((b, k) => { b.t.setText(q.opciones[k]); fitText(b.t, b.w - 24); });
    this.sel = 0;
    this.pintaBotones();
    this.alPreguntar(q);
    input.quieta();
  }

  alPreguntar() {}

  // el marco amarillo del botón elegido
  pintaCursor(b) {
    this.cursor ||= this.add.graphics().setDepth(250);
    this.cursor.clear();
    if (b) this.cursor.lineStyle(2, 0xffcf3f).strokeRoundedRect(b.x - 1, b.y - 1, b.w + 2, b.h + 2, 6).fillStyle(0xffcf3f).fillTriangle(b.x + 5, b.y + b.h / 2 - 5, b.x + 5, b.y + b.h / 2 + 5, b.x + 11, b.y + b.h / 2);
  }

  botonEn() { return this.botones.findIndex((b) => input.tocado(b.x, b.y - 1, b.w, b.h + 2)); }

  pintaBotones() { this.pintaCursor(this.botones[this.sel]); this.botones.forEach((b, k) => { b.marco.pon(k === this.sel ? 'kit/boton_naranja' : 'kit/boton_azul'); b.t.setColor(k === this.sel ? '#2a1a10' : '#ffffff'); }); }

  responde(k) {
    const { q } = this, bien = k === q.ok;
    this.paso = 'respuesta';
    this.pintaCursor(null);
    if (bien) this.bien++;
    this.puntos[this.i].setTexture(mk(P(bien ? 'kit/punto_oro' : 'kit/fallo'))).setDisplaySize(16, 16);
    this.botones.forEach((b, j) => { b.marco.pon(j === q.ok ? 'kit/boton_verde' : j === k ? 'kit/boton_rojo' : 'kit/boton_pulsado'); b.t.setColor('#ffffff'); });
    const b = this.botones[bien ? k : k < 0 ? q.ok : k];
    this.marca = fitPic(this, b.x + b.w - 14, b.y + b.h / 2, P(bien ? 'kit/acierto' : 'kit/fallo'), 22, 22).setDepth(300);
    if (bien) sfx.confirm(); else sfx.bump();
    const dice = this.alResponder(q, bien, k);
    if (dice) this.habla(k < 0 ? `${this.T.tiempo} ${dice}` : dice);
    this.espera = this.T.respuestaS; // mientras sale el acierto o el fallo, el reloj está parado
    input.quieta(500);
  }

  alResponder(q, bien) { return fmt(uno(this.J[bien ? 'bien' : 'mal']), { ok: q.opciones[q.ok] }); }

  habla(txt) { this.globo(txt, { x: this.boca[0], y: this.boca[1], w: 200 }); }

  sigue() { this.marca?.destroy(); this.siguiente(); }

  juega(dt) {
    if (this.paso === 'respuesta') {
      this.espera -= dt;
      if (this.espera <= 0 || input.a) { input.consume(); this.sigue(); }
      return;
    }
    if (this.paso !== 'pregunta') { this.otro?.(dt); return; }
    const d = input.dir, n = this.botones.length;
    // en fila, ◀ es siempre el de la izquierda y ▶ el de la derecha
    if (d) { this.sel = this.forma.cols > 1 ? (d === 'left' || d === 'up' ? 0 : n - 1) : (this.sel + (d === 'down' || d === 'right' ? 1 : n - 1)) % n; sfx.cursor(); this.pintaBotones(); }
    if (input.aTap) {
      const k = this.botonEn();
      input.consume();
      if (k >= 0) this.responde(k);
      return;
    }
    if (input.a) { input.consume(); this.responde(this.sel); return; }
    this.t -= dt;
    this.ponTiempo(this.t / this.J.segundos);
    this.alTiempo?.(this.t / this.J.segundos);
    if (this.t <= 0) this.responde(-1);
  }
}
