import { W, H } from '../../systems/dialog.js';
import { say } from './avui.js';
import { cover } from './kit.js';

// Ilustraciones a pantalla completa (public/assets/escenas/, 320×213 y _2x), como intro_casal: fundido desde negro,
// un zoom muy lento y la caja de diálogo encima. Se bajan la primera vez que salen (no pesan en el arranque).
export async function cargarEscena(scene, key) {
  const ks = [key, `${key}_2x`].filter((k) => !scene.textures.exists(`esc_${k}`));
  if (!ks.length) return;
  scene.load.setPath(`${import.meta.env.BASE_URL}assets/`);
  ks.forEach((k) => scene.load.image(`esc_${k}`, `escenas/${k}.png`));
  await new Promise((r) => { scene.load.once('complete', r); scene.load.start(); });
}

// muestra la escena con las líneas de diálogo encima. opts.antes(im): algo más mientras entra (sonido, chispas...);
// opts.queda: no la quita al acabar (devuelve { im, neg, fuera() } para quitarla después)
export async function escena(scene, key, lineas, opts = {}) {
  await cargarEscena(scene, key);
  const area = { y: 0, h: H - 72 };
  const neg = scene.add.rectangle(0, 0, W, H, 0x000000).setOrigin(0).setScrollFactor(0).setDepth(9850).setAlpha(0);
  const im = cover(scene, `esc_${key}`, area, 'ancho').setScrollFactor(0).setDepth(9851).setAlpha(0);
  await new Promise((r) => scene.tweens.add({ targets: neg, alpha: 1, duration: 260, onComplete: r }));
  scene.tweens.add({ targets: im, alpha: 1, duration: 600 });
  scene.tweens.add({ targets: im, scale: im.scale * 1.06, duration: 9000, ease: 'Sine.easeInOut' });
  if (opts.antes) await opts.antes(im);
  else await new Promise((r) => scene.time.delayedCall(500, r));
  if (lineas?.length) await say(scene, lineas, opts.vars || {});
  const fuera = () => new Promise((r) => scene.tweens.add({ targets: [im, neg], alpha: 0, duration: 450, onComplete: () => { im.destroy(); neg.destroy(); r(); } }));
  if (opts.queda) return { im, neg, fuera };
  await fuera();
  return null;
}
