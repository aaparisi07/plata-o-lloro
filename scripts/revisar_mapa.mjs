// Comprueba que en el mapa nadie está pegado a otro, encima de algo sólido ni delante de una puerta.
// Uso: npm run revisar:mapa
import { readFileSync } from 'node:fs';

const root = new URL('../', import.meta.url).pathname;
const json = (f) => JSON.parse(readFileSync(root + f, 'utf8'));
const prop = (o, k) => (o.properties || []).find((p) => p.name === k)?.value;
const N = json('src/data/npcs.json');
const out = [];
for (const zone of N.zones.order) {
  const m = json(`public/assets/maps/${zone}.json`);
  const solid = new Set();
  const gids = new Set(m.tilesets.flatMap((ts) => (ts.tiles || []).filter((t) => prop(t, 'collides')).map((t) => ts.firstgid + t.id)));
  const layer = (n) => m.layers.find((l) => l.name === n)?.objects || [];
  m.layers.filter((l) => l.type === 'tilelayer').forEach((l) => l.data.forEach((g, i) => gids.has(g) && solid.add(`${i % m.width},${Math.floor(i / m.width)}`)));
  [...layer('objetos'), ...layer('senales')].forEach((o) => {
    if (!prop(o, 'solido')) return;
    const [x0, y0, x1, y1] = prop(o, 'solido').split(',').map(Number);
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) solid.add(`${x},${y}`);
  });
  const doors = layer('puertas').map((o) => ({ id: o.name, x: Math.floor(o.x / 16), y: Math.floor(o.y / 16) }));
  const people = N.npcs.flatMap((n) => (n.spots || [n]).filter((s) => s.zone === zone).map((s) => ({ id: n.id, x: s.x, y: s.y, modes: n.modes })));
  people.forEach((p, i) => {
    if (solid.has(`${p.x},${p.y}`)) out.push(`${zone}: ${p.id} está encima de algo sólido (${p.x}, ${p.y})`);
    if (![[1, 0], [-1, 0], [0, 1], [0, -1]].some(([a, b]) => !solid.has(`${p.x + a},${p.y + b}`))) out.push(`${zone}: a ${p.id} no se puede llegar`);
    doors.forEach((d) => { if (d.x === p.x && (d.y === p.y || d.y + 1 === p.y)) out.push(`${zone}: ${p.id} tapa la puerta de ${d.id}`); });
    people.slice(i + 1).forEach((q) => {
      if (q.id === p.id || p.modes || q.modes) return;
      if (Math.max(Math.abs(p.x - q.x), Math.abs(p.y - q.y)) < 2) out.push(`${zone}: ${p.id} (${p.x}, ${p.y}) y ${q.id} (${q.x}, ${q.y}) están pegados`);
    });
  });
}
console.log(out.length ? out.join('\n') : 'Mapa: nadie pegado a nadie ni tapando puertas.');
process.exit(out.length ? 1 : 0);
