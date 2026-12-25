// Aparcar el i20: la física y las reglas, sin pantalla (las usan I20Scene y scripts/sim_i20.mjs).
// Los números están en data/graficos.json > i20.

export const SECONDS = 60;
const RAD = Math.PI / 180;

// ¿Se tocan el coche (rectángulo girado) y una caja? Separación de ejes con los 4 ejes posibles.
export function hits(CAR, cx, cy, a, r) {
  const ux = Math.cos(a), uy = Math.sin(a), vx = -uy, vy = ux;
  const rx = r.x + r.w / 2, ry = r.y + r.h / 2, dx = rx - cx, dy = ry - cy;
  const axes = [[1, 0], [0, 1], [ux, uy], [vx, vy]];
  return axes.every(([ax, ay]) => {
    const carR = CAR.hl * Math.abs(ux * ax + uy * ay) + CAR.hw * Math.abs(vx * ax + vy * ay);
    const boxR = (r.w / 2) * Math.abs(ax) + (r.h / 2) * Math.abs(ay);
    return Math.abs(dx * ax + dy * ay) <= carR + boxR;
  });
}
const corners = (CAR, cx, cy, a) => [[1, 1], [1, -1], [-1, 1], [-1, -1]].map(([s, t]) => [
  cx + Math.cos(a) * CAR.hl * s - Math.sin(a) * CAR.hw * t,
  cy + Math.sin(a) * CAR.hl * s + Math.cos(a) * CAR.hw * t,
]);

// la calle: acera arriba, carril de aparcar debajo, la calzada y acera abajo
export function layout(G, n, W, H, pieAlto) {
  const CAR = G.coche, N = G.niveles[n];
  const top = 30, curb = top + Math.round((H - 60) * 0.28), road0 = curb + G.carril, bottom = H - pieAlto - 5;
  const hw = CAR.hw + 0.5, hl = CAR.hl;
  const obs = N.coches.map(([x, y, c]) => (N.bateria ? { x, y: curb + y, w: hw * 2, h: hl * 2, kind: 'car', c } : { x, y: curb + y, w: hl * 2, h: hw * 2, kind: 'car', c }));
  N.cosas.forEach((o) => obs.push({ ...o, y: curb + o.y, kind: 'pic' }));
  if (N.carpa) obs.push({ x: N.carpa, y: top - 10, w: W - N.carpa + 10, h: curb + 26 - top, kind: 'carpa' });
  const slot = { ...N.hueco, y: curb + N.hueco.y };
  const start = { x: N.inicio.x, y: curb + N.inicio.y, a: N.inicio.a * RAD };
  // los árboles y las farolas de la acera están pegados a la pared: no estorban
  const walls = [{ x: 0, y: 0, w: W, h: top + 4 + (N.bateria ? -22 : 0) }, { x: 0, y: bottom, w: W, h: 40 }, { x: -20, y: 0, w: 20, h: H }, { x: W, y: 0, w: 20, h: H }];
  return { top, curb, road0, bottom, obs, slot, start, want: N.recto * RAD, walls, plazas: N.plazas, margen: N.margen, grados: N.grados };
}

// grados que le faltan para estar recto (da igual hacia qué lado mire)
export function angErr(c, L) {
  let d = Math.abs((c.a - L.want) / RAD) % 360;
  if (d > 180) d = 360 - d;
  return d > 90 ? 180 - d : d;
}

// dentro de las líneas (con el margen del nivel) y recto
export const dentro = (G, L, c) => corners(G.coche, c.x, c.y, c.a).every(([x, y]) => {
  const s = L.slot, m = L.margen;
  return x >= s.x - m && x <= s.x + s.w + m && y >= s.y - m && y <= s.y + s.h + m;
}) && angErr(c, L) < L.grados;

// un paso: mueve el coche { x, y, a, v, steer }; devuelve lo que toca (un objeto, 'pared' o null)
export function mueve(G, L, c, inp, dt) {
  const target = (inp.right ? 1 : 0) - (inp.left ? 1 : 0);
  c.steer += (target * 0.55 - c.steer) * Math.min(1, dt * 8);
  if (inp.freno) c.v *= Math.max(0, 1 - dt * 6);
  else if (inp.up) c.v = Math.min(55, c.v + 55 * dt);
  else if (inp.down) c.v = Math.max(-35, c.v - 55 * dt);
  else c.v *= Math.max(0, 1 - dt * 2.2);
  if (Math.abs(c.v) < 0.5 && !inp.up && !inp.down) c.v = 0;
  const na = c.a + (c.v * Math.tan(c.steer) / G.coche.batalla) * dt;
  const nx = c.x + Math.cos(na) * c.v * dt, ny = c.y + Math.sin(na) * c.v * dt;
  const obj = L.obs.find((r) => hits(G.coche, nx, ny, na, r));
  if (obj || L.walls.some((r) => hits(G.coche, nx, ny, na, r))) { c.v = 0; return obj || 'pared'; }
  c.x = nx; c.y = ny; c.a = na;
  return null;
}
