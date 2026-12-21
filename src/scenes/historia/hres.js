// Pantalla de resultado común a los minijuegos de los capítulos: caja con las líneas y "A" para cerrar.
import { input } from '../../systems/input.js';
import { sfx } from '../../systems/sfx.js';
import { W, H, addText, addBox, COLORS } from '../../systems/dialog.js';

export function showResult(scene, lines, ok, result) {
  const h = 40 + lines.length * 12;
  addBox(scene, 16, H / 2 - h / 2, W - 32, h).setDepth(30);
  addText(scene, W / 2, H / 2 - h / 2 + 10, [...lines, '', 'A'].join('\n'), ok ? COLORS.acc : COLORS.ink)
    .setOrigin(0.5, 0).setDepth(31).setAlign('center').setWordWrapWidth(W - 48, true);
  if (ok) sfx.fanfare(); else sfx.page();
  scene.result = result;
  scene.waitA = true;
  scene.waitT = scene.time.now + 500;
}

// devuelve true si la escena está esperando la A del resultado (y la cierra al pulsarla)
export function resultWait(scene) {
  if (!scene.waitA) return false;
  if (input.a && scene.time.now > scene.waitT) {
    input.consume();
    scene.waitA = false;
    const cb = scene.onEnd;
    scene.scene.stop();
    cb?.(scene.result);
  }
  return true;
}
