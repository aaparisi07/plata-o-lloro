"""La Ñ y la ñ de la fuente del juego: en Press Start 2P la tilde toca la letra y «SEÑA» se lee «SENA».
Dibuja las dos en la misma cuadrícula de 8x8, con la tilde separada, y las guarda en src/fuente/enye.woff2
(style.css la usa solo para esas dos letras). Uso: pip install fonttools brotli && python3 scripts/fuente_enye.py"""
from pathlib import Path
from fontTools.fontBuilder import FontBuilder
from fontTools.pens.ttGlyphPen import TTGlyphPen

# de arriba abajo: la primera fila es la 7 y la línea base queda debajo de la última
LETRAS = {
    'Ntilde': (0xD1, ['.######.', '........', '##...##.', '###..##.', '#######.', '##.####.', '##..###.']),
    'ntilde': (0xF1, ['.#####..', '........', '######..', '##...##.', '##...##.', '##...##.', '##...##.']),
}
U = 125  # un píxel, en una letra de 1000


def dibuja(filas):
    pen = TTGlyphPen(None)
    for j, fila in enumerate(filas):
        y = (7 - j) * U
        x = 0
        while x < 8:
            if fila[x] != '#':
                x += 1
                continue
            x0 = x
            while x < 8 and fila[x] == '#':
                x += 1
            a, b = x0 * U, x * U
            pen.moveTo((a, y)); pen.lineTo((a, y + U)); pen.lineTo((b, y + U)); pen.lineTo((b, y)); pen.closePath()
    return pen.glyph()


glifos = {'.notdef': dibuja([])} | {k: dibuja(f) for k, (_, f) in LETRAS.items()}
fb = FontBuilder(1000, isTTF=True)
fb.setupGlyphOrder(list(glifos))
fb.setupCharacterMap({c: k for k, (c, _) in LETRAS.items()})
fb.setupGlyf(glifos)
fb.setupHorizontalMetrics({k: (1000, 0) for k in glifos})
fb.setupHorizontalHeader(ascent=1000, descent=0)
fb.setupNameTable({'familyName': 'Plata Enye', 'styleName': 'Regular'})
fb.setupOS2(sTypoAscender=1000, sTypoDescender=0, usWinAscent=1000, usWinDescent=374)
fb.setupPost()
fb.font.flavor = 'woff2'
out = Path(__file__).parent.parent / 'src/fuente/enye.woff2'
out.parent.mkdir(exist_ok=True)
fb.save(out)
print(out, out.stat().st_size, 'bytes')
