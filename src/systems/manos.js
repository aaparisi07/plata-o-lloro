// Los dibujos de piedra, papel o tijera (0, 1, 2), en píxeles: los usa el Gran Premi (docs/karts.md, 4.1)
const PAL = { o: 0x14101e, g: 0x8c8c98, l: 0xc4c4d0, d: 0x5e5e6c, w: 0xf8f4e8, s: 0xcfc8b4, b: 0x6fa0d8, r: 0xd93b3b, k: 0x8a2230, m: 0xdfe6f0, n: 0x9aa6ba };
const DIB = [
  [
    '................', '.....ooooo......', '....ollllgoo....', '...ollllggggo...', '..ollllgggggdo..', '..olllggggggdo..', '.olllgggdggggdo.', '.ollggggggggddo.',
    '.olggggggggdddo.', '.ogggdggggggddo.', '.oggggggggdgddo.', '..ogggggggdddo..', '..oddgggddddo...', '...oodddddoo....', '.....ooooo......', '................',
  ],
  [
    '................', '..ooooooooo.....', '..owwwwwwwoo....', '..owwwwwwwoso...', '..owbbbbwwosso..', '..owwwwwwwooooo.', '..owwwwwwwwwwso.', '..owbbbbbbbbwso.',
    '..owwwwwwwwwwso.', '..owbbbbbbbbwso.', '..owwwwwwwwwwso.', '..owbbbbbbwwwso.', '..owwwwwwwwwwso.', '..osssssssssss o'.replace(' ', ''), '..oooooooooooo..', '................',
  ],
  [
    '..oo........oo..', '..omo......omo..', '..ommo....ommo..', '...omno..omno...', '...ommo..ommo...', '....omnoomno....', '....ommoommo....', '.....omnnmo.....',
    '......onno......', '.....orookro....', '...ooorooroooo..'.slice(0, 16), '..orrro..orrro..', '.oro.ork.oro.oro', '.oro.oro.oro.oro', '..orrro..orrro..', '...ooo....ooo...',
  ],
];
// pinta la mano n con el centro en (x, y); k: tamaño de cada píxel
export function pintaMano(g, n, x, y, k = 2) {
  DIB[n].forEach((f, j) => [...f].forEach((c, i) => { if (PAL[c] !== undefined) g.fillStyle(PAL[c]).fillRect(x + (i - 8) * k, y + (j - 8) * k, k, k); }));
}
