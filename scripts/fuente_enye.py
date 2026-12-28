"""Las letras con tilde de la fuente del juego: en Press Start 2P la tilde toca la letra, «SEÑA» se lee «SENA» y
«FUTBOLÍN», «FUTBOLíN». Dibuja la eñe y las vocales con tilde en la misma cuadrícula de 8x8, con la tilde separada, y las guarda en src/fuente/enye.woff2
(style.css la usa solo para esas letras). Uso: pip install fonttools brotli && python3 scripts/fuente_enye.py"""
from pathlib import Path
from fontTools.fontBuilder import FontBuilder
from fontTools.pens.ttGlyphPen import TTGlyphPen

# De arriba abajo. La primera fila es la 8, por encima de la caja de la letra: ahí va la tilde, y así la mayúscula se
# queda casi con su alto (6 filas de 7) y no parece minúscula. dialog.js le deja ese píxel de aire a cada texto.
LETRAS = {
    'Ntilde': (0xD1, ['.######.', '........', '##...##.', '###..##.', '####.##.', '##.####.', '##..###.', '##...##.']),
    'ntilde': (0xF1, ['........', '.#####..', '........', '######..', '##...##.', '##...##.', '##...##.', '##...##.']),
}
# las vocales con tilde: el cuerpo en 6 filas (las minúsculas, en 5) y la tilde, gorda y suelta, encima
CUERPO = {
    'A': ['..###...', '.##.##..', '##...##.', '#######.', '##...##.', '##...##.'],
    'E': ['#######.', '##......', '######..', '##......', '##......', '#######.'],
    'I': ['.######.', '...##...', '...##...', '...##...', '...##...', '.######.'],
    'O': ['.#####..', '##...##.', '##...##.', '##...##.', '##...##.', '.#####..'],
    'U': ['##...##.', '##...##.', '##...##.', '##...##.', '##...##.', '.#####..'],
    'a': ['.#####..', '.....##.', '.######.', '##...##.', '.######.'],
    'e': ['.#####..', '##...##.', '#######.', '##......', '.#####..'],
    'i': ['..###...', '...##...', '...##...', '...##...', '.######.'],
    'o': ['.#####..', '##...##.', '##...##.', '##...##.', '.#####..'],
    'u': ['##...##.', '##...##.', '##...##.', '##...##.', '.######.'],
}
for tilde, letras in (('....##..', 'ÁÉÍÓÚáéíóú'), ('..##....', 'ÀÈÌÒÙàèìòù')):
    for c, base in zip(letras, 'AEIOUaeiou'):
        LETRAS[f'uni{ord(c):04X}'] = (ord(c), ([] if c.isupper() else ['........']) + [tilde, '........', *CUERPO[base]])
U = 125  # un píxel, en una letra de 1000


def dibuja(filas):
    pen = TTGlyphPen(None)
    for j, fila in enumerate(filas):
        y = (8 - j) * U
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
print('unicode-range:', ', '.join(f'U+{c:X}' for c, _ in sorted(LETRAS.values())))
print(out, out.stat().st_size, 'bytes')
