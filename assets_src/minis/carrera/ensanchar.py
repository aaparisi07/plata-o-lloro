"""Ensancha los tramos estrechos del circuito para que quepan 3 coches de lado (docs/karts.md).
Uso: python3 assets_src/minis/carrera/ensanchar.py   (con pillow, numpy, scipy y scikit-image)
Lee circuito_original.png (el de Copilot, sin tocar) y escribe public/assets/minis/carrera/circuito.png.
Después hay que volver a pasar superficies.py."""
import numpy as np
from PIL import Image, ImageDraw
from scipy import ndimage as nd
from skimage import measure

MEDIO = 25   # medio ancho mínimo del asfalto, en px del dibujo
PIANO = 9
# centro de los tramos que hay que abrir (px del dibujo)
TRAMOS = [
    [(128, 730), (134, 712), (150, 701), (172, 702), (196, 711), (216, 716), (238, 712), (256, 695)],  # horquilla de abajo
    [(170, 345), (190, 330), (212, 317), (230, 302), (246, 284), (258, 262)],                         # chicane
    [(262, 250), (246, 234), (222, 224), (200, 216), (184, 202)],                                     # salida de la horquilla de arriba
]
im = Image.open('assets_src/minis/carrera/circuito_original.png').convert('RGB')
a = np.array(im); src = a.copy(); H, W = a.shape[:2]
rng = np.random.default_rng(1)

# ---------- el tejado que se mete en la calle del pueblo: se achata y detrás van el asfalto y el piano ----------
def poli(pts):
    i = Image.new('1', (W, H)); ImageDraw.Draw(i).polygon(pts, fill=1); return np.array(i)
ox, oy = 1020, 230
T = [(465,497),(488,518),(625,452),(808,552),(828,552),(828,518),(1202,518),(1202,396),(828,396),(692,325),(668,325),(520,402)]
tej = poli([(ox + x / 5, oy + y / 5) for x, y in T])
x0, x1 = 1112, 1262
a[288:310, x0:x1] = src[272:294, x0 - 26:x1 - 26]                    # asfalto
a[309:320, x0 + 10:x1 - 1] = src[254:265, 1084:1084 + x1 - x0 - 11][::-1]   # piano, copiado del de enfrente
arena = np.array([(222, 184, 130), (226, 189, 136), (219, 180, 126)])
for x in range(x0 + 1, x1):
    for y in range(320, 341):
        if tej[y, x] or y < 328 and x > 1125: a[y, x] = arena[rng.integers(0, 3)]
for y in range(319, 342):
    ys = 295 + (y - 319) * (341 - 295) / (342 - 319)
    for x in range(x0, x1):
        k = int(ys)
        if tej[min(k, H - 1), x]: a[y, x] = src[k, x]

# ---------- tramos estrechos ----------
f = a.astype(int); mx, mn = f.max(2), f.min(2)
g = nd.binary_opening((mx - mn < 22) & (mx < 100) & (mx > 45), iterations=2)
lab, _ = nd.label(g); pista = nd.binary_closing(lab == lab[835, 500], iterations=3)
tubo = Image.new('1', (W, H)); d = ImageDraw.Draw(tubo)
for t in TRAMOS:
    p = np.array(t, float)
    for (ax, ay), (bx, by) in zip(p[:-1], p[1:]):
        for k in np.linspace(0, 1, 30):
            x, y = ax + (bx - ax) * k, ay + (by - ay) * k
            d.ellipse([x - MEDIO, y - MEDIO, x + MEDIO, y + MEDIO], fill=1)
nueva = pista | np.array(tubo)
nueva = nd.gaussian_filter(nueva.astype(float), 7) > 0.5   # bordes redondos
zona = nd.binary_dilation(np.array(tubo), iterations=6)
nueva = np.where(zona, nueva | pista, pista)
mas = nueva & ~pista
cambio = nd.binary_dilation(nd.binary_opening(mas, iterations=1), iterations=PIANO + 3)
# asfalto nuevo, con la textura de la recta
tex = src[812:860, 420:680]
yy, xx = np.where(nd.binary_dilation(mas, iterations=2) & nueva)
a[yy, xx] = tex[yy % 48, xx % 260]
# piano nuevo: franjas de 9 px a lo largo del borde
dist, idx = nd.distance_transform_edt(~nueva, return_indices=True)
arco = np.zeros((H, W))
for c in measure.find_contours(nd.binary_dilation(nueva, iterations=1).astype(float), 0.5):
    if len(c) < 200: continue
    s = np.r_[0, np.cumsum(np.hypot(*np.diff(c, axis=0).T))]
    n = max(2, round(s[-1] / 19)) * 2
    arco[c[:, 0].round().astype(int), c[:, 1].round().astype(int)] = 1 + np.floor(s / s[-1] * n)
_, ia = nd.distance_transform_edt(arco == 0, return_indices=True)
franja = arco[ia[0], ia[1]]
an = (dist > 0) & (dist <= PIANO + 1.5) & cambio
rojo, blanco, linea, borde = (232, 58, 40), (244, 240, 234), (250, 250, 248), (70, 40, 26)
for y, x in zip(*np.where(an)):
    k = dist[y, x]
    a[y, x] = linea if k <= 1.5 else borde if k > PIANO else (rojo if franja[y, x] % 2 else blanco) + rng.integers(-5, 6, 1)
# 256 colores: pesa la tercera parte (la descarga del móvil lo agradece)
Image.fromarray(a).quantize(256, method=Image.Quantize.MEDIANCUT, kmeans=2, dither=Image.Dither.NONE).save('public/assets/minis/carrera/circuito.png', optimize=True)
