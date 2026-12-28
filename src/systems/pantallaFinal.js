// La regla de TODAS las pantallas finales (resultados, podios, resúmenes y retos), y de las que vengan:
// - la A no cuenta durante un segundo (balance.finalAMs);
// - después hay que haberla soltado y dejado de machacar (balance.rafagaAMs);
// - «A: seguir» solo sale cuando ya cuenta. Mientras no sale, la pantalla no se va a ningún sitio.
// Un minijuego nuevo llama a pantallaFinal(this) al enseñar su resultado, no pinta otro aviso y cierra con input.a.
import { data } from '../data/index.js';
import { input } from './input.js';
import { W, H, addText, COLORS, blink } from './dialog.js';

// y: abajo del todo del letrero. cuando(): otra condición más (que el resumen haya salido entero)
export function pantallaFinal(scene, { x = W / 2, y = H - 4, cuando = null, texto = data.texts.finalSeguir } = {}) {
  input.final();
  scene.finalAviso?.quita();
  const t = addText(scene, x, y, texto, COLORS.dark).setShadow(0, 0, '#000', 0).setOrigin(0.5, 1).setDepth(9900).setScrollFactor(0)
    .setBackgroundColor(COLORS.acc).setPadding(6, 4, 5, 3).setVisible(false);
  const pinta = () => {
    if (input.finalVisto) { quita(); return; } // ya se ha pasado
    const si = input.acepta && (!cuando || cuando());
    t.setVisible(si).setAlpha(si && blink(scene.time.now, 900, 650) ? 1 : 0.75);
  };
  const quita = () => {
    scene.events.off('update', pinta);
    scene.events.off('shutdown', quita);
    if (t.active) t.destroy();
    if (scene.finalAviso?.t === t) scene.finalAviso = null;
  };
  scene.events.on('update', pinta);
  scene.events.once('shutdown', quita);
  scene.finalAviso = { t, quita };
  return t;
}
