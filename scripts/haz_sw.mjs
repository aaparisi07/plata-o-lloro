// Escribe dist/sw.js a partir de scripts/sw.js con la lista de todo lo que ha salido del build y su número de versión.
// Lo usan vite.config.js (npm run build) y scripts/pruebas/app.mjs (para inventarse una versión nueva).
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';

export const huella = (f) => crypto.createHash('sha256').update(fs.readFileSync(f)).digest('hex').slice(0, 10);
const NO_VA = /(\.md|\.map|gitkeep)$/;
export const lista = (dir) => (fs.existsSync(dir) ? fs.readdirSync(dir, { recursive: true, withFileTypes: true }) : [])
  .filter((d) => d.isFile() && !NO_VA.test(d.name))
  .map((d) => path.relative(dir, path.join(d.parentPath, d.name)).split(path.sep).join('/')).sort();

export function hazSW(dist, pub = path.resolve('public')) {
  const suelto = new Set(lista(path.join(pub, 'assets')).map((f) => `assets/${f}`));
  const todo = lista(dist).filter((f) => f !== 'sw.js' && !f.startsWith('historia/'))
    .map((f) => [f === 'index.html' ? '' : f, huella(path.join(dist, f)), suelto.has(f) ? 1 : 0]);
  const sw = fs.readFileSync(new URL('./sw.js', import.meta.url), 'utf8');
  const version = crypto.createHash('sha256').update(JSON.stringify(todo) + sw).digest('hex').slice(0, 10);
  const entrada = [...fs.readFileSync(path.join(dist, 'index.html'), 'utf8').matchAll(/assets\/[\w-]+\.(?:js|css)/g)].map((m) => m[0]);
  const pon = (t, k, v) => t.replace(`'__${k}__'`, () => JSON.stringify(v));
  fs.writeFileSync(path.join(dist, 'sw.js'), pon(pon(pon(sw, 'VERSION', version), 'LISTA', todo), 'ENTRADA', entrada));
  return version;
}
