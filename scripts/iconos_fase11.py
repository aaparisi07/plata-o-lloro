# Iconos provisionales de los objetos nuevos de la fase 11 (viajes, Orxata y el grupo entero): no hay dibujo para
# ellos, así que salen de recolorear un icono parecido de objetos/items/ (girar el tono). Cuando lleguen los de verdad,
# basta con sustituir los PNG de objetos/items/fase11/ (32×32).
# Uso: python3 scripts/iconos_fase11.py
import colorsys
from PIL import Image
SRC = 'public/assets/objetos/items/'
DST = SRC + 'fase11/'
ICONOS = {
    # nombre: (icono base, giro de tono en grados, saturación ×, brillo ×)
    'chocolate_caliente': ('horchata', 25, 1.6, 0.55),
    'pierogi_plato': ('farto', -10, 0.5, 1.15),
    'paczki': ('bunyol', -40, 1.0, 1.1),
    'ensaimada_viaje': ('bunyol', 10, 0.35, 1.3),
    'orxata': ('horchata', 40, 1.4, 1.0),
    'guantes': ('tupper', 5, 1.2, 0.9),
    'bolsas_vacio': ('tupper', 0, 0.0, 1.25),
    'pulsera_oblit': ('escarapela', 200, 1.3, 1.0),
    'caja_ensaimadas': ('coca_llanda', -15, 0.6, 1.2),
    'sudadera_rinoseronte': ('tupper', 275, 1.2, 0.6),
}
for nom, (base, giro, sat, bri) in ICONOS.items():
    im = Image.open(SRC + base + '.png').convert('RGBA')
    px = im.load()
    for y in range(im.height):
        for x in range(im.width):
            r, g, b, a = px[x, y]
            if not a: continue
            h, s, v = colorsys.rgb_to_hsv(r / 255, g / 255, b / 255)
            h = (h + giro / 360) % 1; s = min(1, s * sat); v = min(1, v * bri)
            r2, g2, b2 = colorsys.hsv_to_rgb(h, s, v)
            px[x, y] = (round(r2 * 255), round(g2 * 255), round(b2 * 255), a)
    im.save(DST + nom + '.png')
    print(DST + nom + '.png')
