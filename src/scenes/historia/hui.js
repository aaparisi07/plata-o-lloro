// Dibujitos compartidos del modo HISTORIA: estrellas, tachado del planning, fotos del viaje y el cerdito
// del chat (la fuente no tiene emojis: se pintan en píxeles).
export function drawStar(g, x, y, on) {
  const pts = [];
  for (let i = 0; i < 10; i++) {
    const r = i % 2 ? 2.4 : 5.6, a = -Math.PI / 2 + (i * Math.PI) / 5;
    pts.push({ x: x + Math.cos(a) * r, y: y + Math.sin(a) * r });
  }
  g.fillStyle(0x14101e).fillPoints(pts.map((p) => ({ x: p.x + 1, y: p.y + 1 })), true);
  g.fillStyle(on ? 0xffcf3f : 0x4a3f6a).fillPoints(pts, true);
}

export function drawPig(g, x, y) {
  g.fillStyle(0xf4a0b8).fillRect(x, y + 1, 8, 6).fillRect(x + 1, y, 2, 1).fillRect(x + 5, y, 2, 1);
  g.fillStyle(0xd86a8a).fillRect(x + 2, y + 4, 4, 2);
  g.fillStyle(0x14101e).fillRect(x + 2, y + 2, 1, 1).fillRect(x + 5, y + 2, 1, 1).fillRect(x + 3, y + 5, 1, 1).fillRect(x + 4, y + 5, 1, 1);
}

// polaroid de una foto del viaje (sin fotos reales: estas solo se usan en los combates)
export function drawPhoto(g, id, x, y, w, h, have) {
  g.fillStyle(0x14101e).fillRect(x - 1, y - 1, w + 2, h + 2);
  g.fillStyle(have ? 0xf4f0e6 : 0x3a2f5a).fillRect(x, y, w, h);
  const ix = x + 3, iy = y + 3, iw = w - 6, ih = h - 12;
  if (!have) { g.fillStyle(0x2b1f4a).fillRect(ix, iy, iw, ih); g.fillStyle(0x5a4a86).fillRect(ix + iw / 2 - 2, iy + ih / 2 - 5, 4, 7).fillRect(ix + iw / 2 - 2, iy + ih / 2 + 4, 4, 2); return; }
  const sky = (c) => g.fillStyle(c).fillRect(ix, iy, iw, ih);
  const cx = ix + iw / 2, by = iy + ih;
  switch (id) {
    case 'gasolinera':
      sky(0x8ec8ee); g.fillStyle(0x6a6a72).fillRect(ix, by - 8, iw, 8);
      g.fillStyle(0xd93b3b).fillRect(ix + 2, by - 20, 6, 12); g.fillStyle(0xf4ead5).fillRect(ix + 3, by - 18, 4, 3);
      [0x3d6fd6, 0xf4f4f8, 0x2a2a2a].forEach((c, i) => g.fillStyle(c).fillRect(ix + 11 + i * 9, by - 12, 8, 5));
      break;
    case 'chuleton':
      sky(0x2a1d16); g.fillStyle(0x3a3a44).fillRect(ix + 2, by - 8, iw - 4, 2);
      g.fillStyle(0x8a3a2a).fillEllipse(cx, by - 14, iw - 10, 12); g.fillStyle(0xf0d2a0).fillEllipse(cx - 6, by - 15, 5, 3);
      g.fillStyle(0xff7a1a).fillRect(ix + 4, by - 4, 3, 3).fillRect(cx, by - 4, 3, 3).fillRect(ix + iw - 7, by - 4, 3, 3);
      break;
    case 'neopreno':
      sky(0x8ec8ee); g.fillStyle(0x3f8a3a).fillRect(ix, by - 7, iw, 7);
      for (let i = 0; i < 5; i++) { g.fillStyle(0x14101e).fillRect(ix + 3 + i * 6, by - 16, 4, 10); g.fillStyle(0xf0c8a0).fillRect(ix + 3 + i * 6, by - 19, 4, 3); }
      break;
    case 'cudillero':
      sky(0x8ec8ee); g.fillStyle(0x2a6fb0).fillRect(ix, by - 10, iw, 4); g.fillStyle(0xe8d29a).fillRect(ix, by - 6, iw, 6);
      [0xf4f4f8, 0xd96a3a, 0xf4d03a, 0x6ab0d8].forEach((c, i) => g.fillStyle(c).fillRect(ix + 2 + i * 8, iy + 3 + (i % 2) * 3, 6, 6));
      break;
    case 'sidra':
      sky(0x6a4a2a); g.fillStyle(0x2f6b2c).fillRect(cx - 3, iy + 1, 6, 10);
      g.fillStyle(0xf2d67a, 0.9).fillRect(cx - 1, iy + 11, 2, ih - 20);
      g.fillStyle(0xdfe8ee).fillRect(cx - 5, by - 10, 10, 9); g.fillStyle(0xf2d67a).fillRect(cx - 4, by - 4, 8, 3);
      break;
    case 'alpaca':
      sky(0x8ec8ee); g.fillStyle(0x3f8a3a).fillRect(ix, by - 6, iw, 6);
      g.fillStyle(0xf4ead5).fillRect(cx - 8, by - 14, 14, 8).fillRect(cx + 3, by - 24, 5, 12).fillRect(cx - 7, by - 6, 2, 4).fillRect(cx + 3, by - 6, 2, 4);
      g.fillStyle(0x14101e).fillRect(cx + 6, by - 22, 1, 1);
      break;
    case 'cachopo':
      sky(0x6a3b22); g.fillStyle(0xf4f4f8).fillEllipse(cx, by - 9, iw - 4, 12);
      g.fillStyle(0xd99a3a).fillEllipse(cx, by - 10, iw - 12, 8); g.fillStyle(0xf2c45a).fillRect(cx - 6, by - 12, 4, 2);
      break;
    default: // grupo
      sky(0x8ec8ee); g.fillStyle(0x6a6a72).fillRect(ix, by - 6, iw, 6);
      g.fillStyle(0xd84a8a).fillRect(cx - 6, iy + 2, 12, 10).fillStyle(0x5ad45a).fillRect(cx - 4, iy + 4, 3, 3);
      for (let i = 0; i < 6; i++) { g.fillStyle([0xd93b3b, 0x3d6fd6, 0xf4d03a, 0x5ad45a, 0x8a5ab0, 0xf4f4f8][i]).fillRect(ix + 2 + i * 5, by - 13, 4, 7); g.fillStyle(0xf0c8a0).fillRect(ix + 2 + i * 5, by - 16, 4, 3); }
  }
}
