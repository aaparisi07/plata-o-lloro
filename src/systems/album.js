// Cromos (docs/fase5.md, sección 4.2): 20 cromos, con repetidos, guardados entre partidas (save.js).
// Completar el álbum desbloquea a Marz en LA NOCHE.
import { data, charName } from '../data/index.js';
import { save } from './save.js';

export const cromos = () => data.minijuegos.cromos;
export const cromoName = (id) => data.modos.album.nombres[id] || charName(id);
export const owned = (id) => (save.album[id] || 0) > 0;
export const ownedCount = () => cromos().filter((c) => owned(c.id)).length;
export const repes = () => cromos().reduce((a, c) => a + Math.max(0, (save.album[c.id] || 0) - 1), 0);
export const albumComplete = () => ownedCount() === cromos().length;
// se pinta con el sprite del mapa si lo hay; si no, con un dibujo (drawCromoIcon)
export const hasSprite = (id) => !!(data.characters.characters[id] || data.npcs.looks[id]);

// abre un sobre: n cromos al azar; devuelve [{ id, nuevo }] y si con este sobre se ha completado
export function openPack(n, rng = Math.random) {
  const was = albumComplete();
  const list = cromos();
  const got = Array.from({ length: n }, () => {
    const c = list[Math.floor(rng() * list.length)];
    return { id: c.id, nuevo: save.addCromo(c.id) };
  });
  return { got, completed: !was && albumComplete() };
}

// dibujos de 24×24 para los cromos que no son personas, centrados en (cx, cy)
export function drawCromoIcon(g, id, cx, cy, dim = false) {
  const x = cx - 12, y = cy - 12;
  const R = (c, a, b, w, h) => g.fillStyle(dim ? 0x3a3550 : c).fillRect(x + a, y + b, w, h);
  if (id === 'i20') { R(0x14101e, 1, 7, 22, 11); R(0xe8e8ee, 2, 8, 20, 8); R(0x7fa7d9, 7, 9, 9, 3); R(0x111111, 4, 16, 4, 3); R(0x111111, 16, 16, 4, 3); }
  else if (id === 'carpa') { R(0xf4ead5, 1, 8, 22, 14); for (let i = 0; i < 22; i += 4) R(0xd93b3b, 1 + i, 8, 2, 14); R(0xd93b3b, 3, 3, 18, 5); R(0x2a1a10, 9, 15, 6, 7); }
  else if (id === 'chinocarpa') { R(0xb8302b, 1, 4, 22, 18); R(0xffcf3f, 3, 6, 18, 4); R(0xffe9a8, 9, 13, 6, 9); R(0x14101e, 4, 13, 4, 4); R(0x14101e, 16, 13, 4, 4); }
  else if (id === 'rioja') { R(0x7a3e5c, 1, 4, 22, 18); R(0xf4ead5, 3, 6, 18, 4); R(0xffcf3f, 6, 13, 4, 7); R(0xffffff, 6, 12, 4, 2); R(0xffcf3f, 14, 13, 4, 7); R(0xffffff, 14, 12, 4, 2); }
  else if (id === 'paella59') { R(0x14101e, 0, 9, 24, 8); R(0x555566, 1, 10, 22, 6); R(0xf0b030, 3, 11, 18, 4); R(0xd93b3b, 7, 12, 2, 1); R(0x3a9b3a, 13, 13, 3, 1); R(0xffcf3f, 9, 2, 6, 5); R(0xffcf3f, 11, 7, 2, 2); }
  else if (id === 'rinoseronte') { R(0x8a8a9a, 3, 8, 16, 9); R(0x8a8a9a, 17, 9, 5, 6); R(0xf4ead5, 21, 6, 2, 4); R(0x6a6a7a, 4, 17, 3, 4); R(0x6a6a7a, 14, 17, 3, 4); R(0x14101e, 18, 10, 1, 1); }
  else R(0x8a8a9a, 4, 4, 16, 16);
}
