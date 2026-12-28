// Escribe dist/sw.js (el service worker de la app de la Aventura, docs/aventura-app-instalable.md) a partir de
// scripts/sw.js con la lista de todo lo que ha salido del build, sus huellas, sus tamaños y el número de versión.
// Lo usa vite.config.js al acabar el build, y las pruebas (scripts/pruebas/app_aventura.cjs) para inventarse una
// versión nueva. Se queda fuera: lo que ya va dentro de un atlas (nunca se pide suelto), los .md, los .woff (todo
// navegador con service worker lee .woff2) y lo que empieza por _ (vistas previas).
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';

export const huella = (f) => crypto.createHash('sha256').update(fs.readFileSync(f)).digest('hex').slice(0, 10);
const NO_VA = /(\.md|\.map|\.txt|\.woff|gitkeep)$|(^|\/)_[^/]*$/;
export const lista = (dir) => (fs.existsSync(dir) ? fs.readdirSync(dir, { recursive: true, withFileTypes: true }) : [])
  .filter((d) => d.isFile())
  .map((d) => path.relative(dir, path.join(d.parentPath, d.name)).split(path.sep).join('/'))
  .filter((f) => !NO_VA.test(f)).sort();

// los de un atlas que además se piden sueltos fuera de Phaser (el CSS de la cruceta y los botones: src/scenes/aventura/kit.js)
const SUELTOS = ['assets/ui/kit/cruceta.png', 'assets/ui/kit/boton_a.png', 'assets/ui/kit/boton_b.png'];

export function hazSW(dist) {
  const atlas = path.join(dist, 'atlas/atlas.json');
  const enAtlas = new Set(fs.existsSync(atlas) ? Object.keys(JSON.parse(fs.readFileSync(atlas, 'utf8')).trozos || {}).map((k) => `assets/${k}`) : []);
  const todo = lista(dist).filter((f) => f !== 'sw.js' && (!enAtlas.has(f) || SUELTOS.includes(f)))
    .map((f) => [f === 'index.html' ? '' : f, huella(path.join(dist, f)), fs.statSync(path.join(dist, f)).size]);
  const sw = fs.readFileSync(new URL('./sw.js', import.meta.url), 'utf8');
  const version = crypto.createHash('sha256').update(JSON.stringify(todo) + sw).digest('hex').slice(0, 10);
  const entrada = [...fs.readFileSync(path.join(dist, 'index.html'), 'utf8').matchAll(/assets\/[\w.-]+\.(?:js|css)/g)].map((m) => m[0]);
  const pon = (t, k, v) => t.replace(`'__${k}__'`, () => JSON.stringify(v));
  fs.writeFileSync(path.join(dist, 'sw.js'), pon(pon(pon(sw, 'VERSION', version), 'LISTA', todo), 'ENTRADA', entrada));
  return { version, ficheros: todo.length, bytes: todo.reduce((s, x) => s + x[2], 0) };
}
