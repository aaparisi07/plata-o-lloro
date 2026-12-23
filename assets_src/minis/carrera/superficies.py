"""Saca de circuito.png el mapa de superficies y mide el ancho de la pista (Gran Premi, docs/karts.md).
Uso (desde la raíz del repo, con pillow, numpy y scipy):  python3 assets_src/minis/carrera/superficies.py
Escribe public/assets/minis/carrera/superficies.png (gris = código × 30) y, en data/carrera.json, la línea central,
la línea ideal y el ancho del asfalto en cada punto. Lo puesto a mano (parrilla, meta, controles…) no lo toca.
Códigos: 0 hierba, 1 asfalto, 2 piano, 3 grava, 4 neumáticos, 5 no se pisa, 6 calle de boxes, 7 acera."""
import json, sys
import numpy as np
from PIL import Image
from scipy import ndimage as nd

P = 'public/assets/minis/carrera/'
J = 'src/data/carrera.json'
DEBUG = sys.argv[1] if len(sys.argv) > 1 else None
im = Image.open(P + 'circuito.png').convert('RGB')
a = np.array(im).astype(int)
r, g, b = a[..., 0], a[..., 1], a[..., 2]
Hh, Ww = r.shape
mx, mn = a.max(2), a.min(2)
yy, xx = np.mgrid[0:Hh, 0:Ww]
disk = lambda n: (lambda v: v[0] ** 2 + v[1] ** 2 <= n * n)(np.mgrid[-n:n + 1, -n:n + 1])

def pieza(m, x, y):
    lab, _ = nd.label(m)
    return lab == lab[y, x]

def grandes(m, n):
    lab, k = nd.label(m)
    sz = np.bincount(lab.ravel()); sz[0] = 0
    return sz[lab] >= n

gris = nd.binary_opening((mx - mn < 22) & (mx < 100) & (mx > 45), iterations=2)
pista = pieza(gris, 500, 835)
# las rayas de la meta y de la parrilla también son asfalto
pista |= (yy > 801) & (yy < 866) & (xx > 380) & (xx < 1080)
pista = nd.binary_closing(pista, disk(5))
# calle de boxes: el gris de arriba, con sus rayas, y las dos bocas
box = nd.binary_closing(pieza(gris, 700, 775), disk(6))
from PIL import ImageDraw
def poli(*pts):
    i = Image.new('1', (Ww, Hh)); ImageDraw.Draw(i).polygon(pts, fill=1); return np.array(i)
bocas = poli((300, 802), (384, 758), (430, 758), (384, 802)) | poli((1158, 802), (1080, 758), (1030, 758), (1076, 802))
box = (box | bocas) & ~pista
acera = (yy > 783) & (yy < 802) & (xx > 370) & (xx < 1090) & ~pista & ~box

rojo = (r > 170) & (g < 90) & (b < 90)
blanco = (mn > 185)
cerca = nd.binary_dilation(pista, disk(13))
piano = nd.binary_closing((rojo | blanco) & cerca, disk(3)) & cerca & ~pista & ~box & ~acera
piano = grandes(piano, 150)
piano |= nd.binary_dilation(pista, disk(3)) & ~box & ~acera & ~pista

verde = (g > r + 12) & (g > b + 50)
hierba = verde & (g > 125) & (r > 95)
oscuro = verde & ~hierba
# árboles y arbustos: manchas con mucho verde oscuro
dens = nd.uniform_filter(((g < 118) & (g >= r) & (b < 80)).astype(float), 13)
arbol = nd.binary_opening(dens > 0.30, disk(3))
arena = (r > 150) & (g > 110) & (b > 60) & (r - b > 38) & (r > g + 5) & ~nd.binary_dilation(pista, disk(5))
arena = nd.binary_opening(nd.binary_closing(arena, disk(3)), disk(4))
grava = np.zeros_like(arena)
for x, y in [(110, 180), (120, 310), (250, 345), (70, 700), (180, 645), (1470, 850), (1380, 885)]:
    yb, xb = max(0, y - 8), max(0, x - 8)
    lab, _ = nd.label(arena)
    ids = np.unique(lab[yb:y + 8, xb:x + 8]); ids = ids[ids > 0]
    grava |= np.isin(lab, ids)
zonas = [(75, 35, 300, 260), (70, 255, 215, 365), (170, 290, 310, 400), (20, 615, 250, 840), (1290, 790, 1530, 930)]
z = np.zeros_like(arena)
for x0, y0, x1, y1 in zonas: z[y0:y1, x0:x1] = True
grava = nd.binary_closing(grava & z, disk(5)) & ~pista
goma = nd.binary_closing((mx < 62) & (mx - mn < 18), disk(3))
goma = nd.binary_opening(goma, disk(3))
muro = np.zeros_like(goma)
for x0, y0, x1, y1 in zonas:
    muro[y0:y1, x0:x1] |= goma[y0:y1, x0:x1]
muro &= ~pista
azul = (b > 140) & (b > r + 40)
flor = ~grandes(nd.binary_dilation(~verde & ~arbol, disk(2)), 700)
piedra = (mx - mn < 60) & (mx > 105) & (r >= b) & ~verde
resto = ~(hierba | pista | box | acera | piano | grava | muro)
prohibido = nd.binary_opening((azul | piedra | ((r > 150) & ~verde)) & resto, disk(1))
prohibido = grandes(nd.binary_closing(prohibido, disk(4)) , 260) | arbol
prohibido &= ~nd.binary_dilation(pista | piano | box, disk(2))
prohibido &= ~(grava | muro | acera)
# las casas enteras y lo que rodean
prohibido = nd.binary_fill_holes(prohibido | muro | pista | box) & ~(muro | pista | box | grava | piano | acera) & (prohibido | ~hierba & ~oscuro)
prohibido = grandes(prohibido & ~(flor & ~arbol), 120)

# el borde deshilachado de la grava también es grava
fleco = prohibido & nd.binary_dilation(grava, disk(16)) & (r - b > 45) & ~arbol & ~muro
grava |= nd.binary_closing(grava | fleco, disk(3)) & ~(pista | piano | muro | arbol | box)
prohibido &= ~grava
prohibido = grandes(prohibido, 120)

s = np.zeros((Hh, Ww), np.uint8)
s[prohibido] = 5; s[grava] = 3; s[muro] = 4; s[acera] = 7; s[piano] = 2; s[box] = 6; s[pista] = 1
m = s[762:800, 390:1120]; m[m == 5] = 7 # motas sueltas en el bordillo de los boxes: no son un muro
s[:3] = s[-3:] = 5; s[:, :3] = s[:, -3:] = 5
Image.fromarray(s * 30).save(P + 'superficies.png', optimize=True)

# ---------- línea central ----------
W0 = [(713,835),(500,835),(250,835),(150,810),(110,750),(150,695),(195,702),(245,715),(268,670),(255,625),(200,590),(110,550),(65,490),(80,400),(150,340),(225,310),(268,250),(245,220),(190,208),(170,170),(200,130),(260,125),(330,150),(700,150),(1200,150),(1270,190),(1270,250),(1230,285),(1100,285),(1065,320),(1065,400),(1060,450),(1000,465),(925,500),(950,550),(1030,570),(1130,550),(1190,600),(1270,625),(1370,605),(1450,650),(1470,740),(1430,810),(1330,835),(1000,835)]
N = 240
def remuestrea(p, n):
    q = np.vstack([p, p[:1]]); d = np.r_[0, np.cumsum(np.hypot(*np.diff(q, axis=0).T))]
    t = np.linspace(0, d[-1], n, endpoint=False)
    return np.c_[np.interp(t, d, q[:, 0]), np.interp(t, d, q[:, 1])]
def suave(p, k):
    for _ in range(k): p = (np.roll(p, 1, 0) + 2 * p + np.roll(p, -1, 0)) / 4
    return p
def normales(p):
    t = np.roll(p, -1, 0) - np.roll(p, 1, 0); t /= np.hypot(*t.T)[:, None]
    return np.c_[-t[:, 1], t[:, 0]]
def rayo(x, y, nx, ny):
    k = 0.0
    while k < 60 and pista[int(np.clip(y + ny * k, 0, Hh - 1)), int(np.clip(x + nx * k, 0, Ww - 1))]: k += 0.5
    return k
df = nd.distance_transform_edt(pista)
gy, gx = np.gradient(nd.gaussian_filter(df, 2))
c = remuestrea(np.array(W0, float), N)
for it in range(400):   # sube por la distancia al borde hasta el centro
    i = np.clip(c.round().astype(int), 0, [Ww - 1, Hh - 1])
    n = normales(c); gr = np.c_[gx[i[:, 1], i[:, 0]], gy[i[:, 1], i[:, 0]]]
    c += n * (gr * n).sum(1)[:, None] * 1.2
    c = remuestrea(suave(c, 1) if it % 12 == 0 else c, N)
k0 = np.argmin(np.hypot(c[:, 0] - 713, c[:, 1] - 835)); c = np.roll(c, -k0, 0)
n = normales(c)
izq = np.array([rayo(x, y, *v) for (x, y), v in zip(c, n)]); der = np.array([rayo(x, y, *-v) for (x, y), v in zip(c, n)])
# ancho = el doble de lo que hay del centro del asfalto al borde (el mejor punto a mano de la línea)
ancho = np.array([2 * df[int(y) - 12:int(y) + 13, int(x) - 12:int(x) + 13].max() for x, y in c])
L = np.hypot(*(np.roll(c, -1, 0) - c).T).sum()
print('largo', round(L), 'px; ancho mín', ancho.min().round(1), 'en', c[ancho.argmin()].round(), 'media', ancho.mean().round(1))

# ---------- línea ideal: la de menos curva sin salirse (15 px de margen con el borde) ----------
M = 14
from scipy.optimize import lsq_linear
D = -2 * np.eye(N) + np.roll(np.eye(N), 1, 0) + np.roll(np.eye(N), -1, 0)
D1 = np.roll(np.eye(N), 1, 1) - np.eye(N)
lo, hi = -(np.minimum(der, 40) - M), np.minimum(izq, 40) - M
hi = np.maximum(hi, lo + 0.5)
A = np.vstack([D * n[:, :1], D * n[:, 1:], 0.12 * D1 * n[:, :1], 0.12 * D1 * n[:, 1:]])
bb = -np.r_[D @ c[:, 0], D @ c[:, 1], 0.12 * D1 @ c[:, 0], 0.12 * D1 @ c[:, 1]]
o = lsq_linear(A, bb, (lo, hi)).x
ideal = suave(c + n * o[:, None], 2)

d = json.load(open(J))
d['pista']['ancho_px'] = {'min': float(ancho.min().round(1)), 'media': float(ancho.mean().round(1))}
d['pista']['centro'] = [[round(float(x), 1), round(float(y), 1)] for x, y in c]
d['pista']['ideal'] = [[round(float(x), 1), round(float(y), 1)] for x, y in ideal]
t = json.dumps(d, ensure_ascii=False, indent=2)
import re
t = re.sub(r'\[\s+(-?[\d.]+),\s+(-?[\d.]+)\s+\]', r'[\1, \2]', t)
t = re.sub(r'\],\n\s+\[(?=-?\d)', '], [', t)
open(J, 'w').write(t + '\n')

if DEBUG:
    C = np.array([[0,0,0],[0,200,255],[255,0,255],[255,160,0],[0,0,0],[255,0,0],[120,120,255],[255,255,0]])
    v = np.where((s > 0)[..., None], a * 0.45 + C[s] * 0.55, a).astype(np.uint8)
    q = Image.fromarray(v); dr = ImageDraw.Draw(q)
    dr.line([tuple(x) for x in c] + [tuple(c[0])], fill=(255, 255, 255), width=1)
    dr.line([tuple(x) for x in ideal] + [tuple(ideal[0])], fill=(255, 255, 0), width=2)
    for i in range(0, N, 10): dr.text(tuple(c[i]), str(i), fill=(0, 0, 0))
    q.save(DEBUG)
