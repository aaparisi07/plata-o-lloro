import gimnasios from '../../data/historia/gimnasios.json';
import { input } from '../../systems/input.js';
import { W, addText } from '../../systems/dialog.js';
import { crearBicho } from '../../systems/bichos.js';
import { av, guardar, flag, setFlag, vencido, addObjeto, recibir, capturado } from '../../systems/aventura.js';
import { U, say, jingle } from './avui.js';
import { avSfx, music, musicPos, musicRate } from '../../systems/avaudio.js';
import { premioLider } from './acto2.js';

// Fase 6 del acto 3 (docs/aventura-fase6.md), como métodos de AvWorldScene: el club de Villa ("Pon el flow": puertas
// que se abren pulsando A al ritmo de villa_ritmo), la horchatería de Alboraya y Borja en la Ciudad de las Artes.
const T = 16;
const footY = (y) => y * T + T - 2;
const DELTA = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] };
const V = gimnasios.villa;

export const acto3b = {
  setupActo3b() {
    this.ritmo = null;
    // las baldosas que se encienden al compás delante de cada puerta del club
    this.baldosas = [];
    if (this.def.villa) {
      this.def.villa.puertas.forEach((p, i) => {
        if (flag(`villaPuerta${i + 1}`)) return;
        for (let dy = 1; dy <= 2; dy++) for (let x = 5; x <= 9; x++) {
          const im = this.add.image(x * T, (p.y + dy) * T, (x + dy) % 2 ? 'interiores/villa_suelo_cian' : 'interiores/villa_suelo_morado').setOrigin(0).setDepth(-8).setAlpha(0);
          im.par = (x + dy) % 2;
          this.baldosas.push(im);
        }
      });
      this.ultimoGolpe = -1;
    }
  },

  // ---------- el reloj del ritmo: la posición real del tema (o un reloj propio si no suena) ----------
  posTema() {
    const r = musicRate() || 1;
    const p = musicPos(); // ms del tema, ya descontado el retraso de salida del audio
    if (p != null) return { ms: p, rate: r, real: true };
    // sin música (sin audio o el tema aún no ha llegado): reloj propio y el metrónomo marca los golpes
    if (this.relojSin == null) this.relojSin = performance.now();
    return { ms: (performance.now() - this.relojSin) * r, rate: r, real: false };
  },
  golpeAhora() {
    const { ms, rate, real } = this.posTema();
    const largo = 60000 / V.bpm;
    const b = (ms - V.desfaseMs) / largo;
    return { b, n: Math.round(b), errReal: ((b - Math.round(b)) * largo) / rate, real };
  },

  updateActo3b() {
    if (!this.def.villa) return;
    const { b, n, real } = this.golpeAhora();
    // el suelo parpadea en cada golpe (más fuerte justo en el golpe)
    const f = Math.max(0, 1 - Math.abs(b - n) * 3.2);
    for (const im of this.baldosas) im.setAlpha((n % 2 === im.par ? 0.85 : 0.25) * (0.35 + 0.65 * f));
    if (n !== this.ultimoGolpe && b - n > -0.02) {
      this.ultimoGolpe = n;
      if (!real && this.ritmo) avSfx('metronomo', 0.6);
    }
    this.updateRitmo(b, n);
  },

  // ---------- una puerta del club ----------
  puertaVillaDelante() {
    if (!this.def.villa) return -1;
    const [dx, dy] = DELTA[av.dir];
    const x = av.x + dx, y = av.y + dy;
    return this.def.villa.puertas.findIndex((p) => p.y === y && p.x.includes(x));
  },

  async puertaVilla(i) {
    const k = `villaPuerta${i + 1}`;
    if (flag(k)) { await this.talk(U.villa.abierta); return; }
    if (i > 0 && !flag(`villaPuerta${i}`)) return;
    this.busy = true;
    this.walk = null;
    music('villa_ritmo');
    musicRate(V.velocidad[i] || 1);
    const margen = av.opciones?.ritmoAmplio ? V.margenAmplioMs : V.margenMs;
    // el aviso, arriba y fijo en la pantalla (en el móvil no cabe al lado del prota)
    const cartel = addText(this, W / 2, 34, i > 0 ? U.villa.empiezaRapida : U.villa.empieza, '#ffffff').setOrigin(0.5, 0).setDepth(9700).setScrollFactor(0);
    cartel.setWordWrapWidth?.(W - 40, true);
    cartel.setBackgroundColor?.('#5a2a8a');
    cartel.setPadding?.(6, 4, 6, 4);
    // el golpe, a la vista (sin sonido también): un círculo que se cierra sobre el prota y destella en cada golpe
    const aro = this.add.graphics().setDepth(9650).setScrollFactor(0);
    const res = await new Promise((resolve) => { this.ritmo = { i, golpes: 0, ultimo: null, margen, resolve, cartel, aro, inicio: this.golpeAhora().n }; });
    this.ritmo = null;
    cartel.destroy();
    aro.destroy();
    if (res === 'ok') {
      avSfx('puerta');
      setFlag(k);
      this.children.list.filter((im) => im.cerrojoFlag === k).forEach((im) => { if (im.onTex) im.setTexture(im.onTex); else im.setVisible(false); });
      this.baldosas = this.baldosas.filter((im) => { if (Math.abs(im.y / T - this.def.villa.puertas[i].y) <= 2.5) { im.destroy(); return false; } return true; });
      this.cameras.main.flash(160, 200, 160, 255);
      await say(this, U.villa.abre);
      musicRate(1);
      guardar();
      this.busy = false;
      return;
    }
    // fallo: acople, la puerta te empuja hacia atrás y Villa rima
    avSfx('acople');
    this.cameras.main.shake(220, 0.01);
    musicRate(1);
    let y = av.y;
    for (let k2 = 0; k2 < V.empuje; k2++) if (!this.solidAt(av.x, y + 1) && !(this.def.puertas || []).some((p) => p.x === av.x && p.y === y + 1)) y++;
    if (y !== av.y) {
      av.y = y;
      await new Promise((r) => this.tweens.add({ targets: this.player, y: footY(y), duration: 260, ease: 'Quad.easeOut', onComplete: r }));
    }
    const L = res === 'lento' ? U.villa.lento : U.villa.fallos[Math.floor(Math.random() * U.villa.fallos.length)];
    this.retrato('lider_villa');
    await say(this, L);
    if (!flag('villaPista')) { setFlag('villaPista'); await say(this, U.villa.pista); }
    this.quitarRetrato();
    this.sortDepths();
    this.busy = false;
  },

  updateRitmo(b, n) {
    const R = this.ritmo;
    if (!R) return;
    // el aro: de 34 px a 8 px entre un golpe y el siguiente; en el golpe (dentro del margen) se rellena
    const cam = this.cameras.main, px = this.player.x - cam.worldView.x, py = this.player.y - 12 - cam.worldView.y;
    const fr = b - Math.floor(b); // 0 = golpe, sube hasta el siguiente
    const r = 8 + 26 * (1 - fr);
    const largo = 60000 / V.bpm / (musicRate() || 1);
    const cerca = Math.abs(b - n) * largo <= R.margen;
    R.aro.clear().lineStyle(3, cerca ? 0xffe14a : 0xffffff, 0.95).strokeCircle(px, py, r);
    R.aro.lineStyle(2, 0x5a2a8a, 0.9).strokeCircle(px, py, 8);
    if (cerca) R.aro.fillStyle(0xffe14a, 0.55).fillCircle(px, py, 10);
    if (input.b) { input.consume(); R.resolve('lento'); return; }
    // te quedas parado después de empezar
    if (R.ultimo != null && b > R.ultimo + 1 + 0.5) { R.resolve('lento'); return; }
    if (!input.a) return;
    input.consume();
    const g = this.golpeAhora();
    const bien = Math.abs(g.errReal) <= R.margen && (R.ultimo == null || g.n === R.ultimo + 1);
    if (!bien) { R.resolve('fallo'); return; }
    R.ultimo = g.n;
    R.golpes++;
    avSfx('ritmo_ok');
    R.cartel.setText(U.villa.golpe.replace('{n}', R.golpes));
    this.tweens.add({ targets: R.cartel, scale: { from: 1.3, to: 1 }, duration: 120 });
    if (R.golpes >= V.golpes) R.resolve('ok');
  },

  async interactActo3b() {
    const i = this.puertaVillaDelante();
    if (i >= 0) {
      if (i > 0 && !flag(`villaPuerta${i}`)) return false;
      await this.puertaVilla(i);
      return true;
    }
    return false;
  },

  // ---------- hablar ----------
  async hablarActo3b(a) {
    const n = a.def;
    if (n.id === 'borja' && av.medallas.length >= 8) { await this.talk(U.npcs.borja8); return true; }
    if (n.accion === 'horchatera') {
      const H = U.horchatera;
      if (flag('horchatera')) { await this.talk(H.despues); return true; }
      this.busy = true;
      await say(this, H.hola.slice(0, -1));
      const r = await say(this, H.hola.slice(-1), {}, H.opciones);
      setFlag('horchatera');
      jingle(this, 'jingle_objeto');
      if (r === 0) {
        const m = crearBicho('fartonet', 30);
        capturado('fartonet');
        const donde = recibir(m, 6);
        await say(this, [['', donde === 'trastero' ? H.bichoTrastero : H.bicho]]);
      } else {
        addObjeto('farto', 3);
        await say(this, [['', H.objetos]]);
      }
      guardar();
      this.busy = false;
      return true;
    }
    if (n.accion === 'villaLider') {
      if (vencido('villa')) { await this.talk([['VILLA', U.entrenadores.villa.despues]]); return true; }
      this.busy = true;
      await say(this, U.villa.lider);
      this.retrato('lider_villa', true);
      await say(this, [['VILLA', U.entrenadores.villa.reto]]);
      this.battle({ tipo: 'entrenador', id: 'villa' });
      return true;
    }
    return false;
  },

  async afterActo3b(tras) {
    if (tras.id === 'villa' && tras.resultado === 'victoria') {
      await premioLider(this, 'villa', U.villa);
      guardar();
      return true;
    }
    return false;
  },
};

