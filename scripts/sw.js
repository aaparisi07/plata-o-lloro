// Service worker de la Noche (docs/app-instalable.md). vite.config.js lo copia a dist/sw.js con los datos de la versión.
// Guarda el juego entero para jugar sin conexión. La Aventura vive en historia/ con el suyo: de ahí no se toca nada,
// ni sus peticiones ni sus cachés (las nuestras empiezan todas por PRE).
const VERSION = '__VERSION__';
const LISTA = '__LISTA__'; // [ruta, sha256 recortado, 1 si se pide con ?h=]
const ENTRADA = '__ENTRADA__'; // el JS y el CSS que pide el index.html de esta versión
const PRE = 'noche-app-';
const CACHE = PRE + VERSION;
const scope = new URL(self.registration.scope);
const audio = new URL(self.location).searchParams.get('audio'); // el formato que suena en este aparato: el otro no se baja
const OTRO = { ogg: '.mp3', mp3: '.ogg' }[audio];
const ficheros = LISTA.filter(([f]) => !OTRO || !f.endsWith(OTRO));

const FUERA = /^historia(\/|$)/;
// el nombre (o el ?h=) dice qué contenido es: guardado una vez, vale para siempre
const conHuella = (rel, busca) => busca.startsWith('?h=') || /^assets\/[^/]+-[\w-]{8}\.(js|css|woff2?)$/.test(rel);
const direccion = ([f, h, q]) => new URL(f + (q ? `?h=${h}` : ''), scope).href;

async function huella(buf) {
  const d = new Uint8Array(await crypto.subtle.digest('SHA-256', buf));
  return [...d.slice(0, 5)].map((b) => b.toString(16).padStart(2, '0')).join('');
}

// un fichero, comprobando que es el de esta versión (recién publicado, el servidor aún puede dar el de antes)
async function baja(item, url) {
  const fija = conHuella(item[0], new URL(url).search);
  for (const cache of fija ? ['default', 'reload'] : ['no-cache', 'reload']) {
    const r = await fetch(url, { cache });
    if (!r.ok) continue;
    const buf = await r.arrayBuffer();
    if (await huella(buf) === item[1]) return new Response(buf, { headers: { 'Content-Type': r.headers.get('Content-Type') || 'application/octet-stream' } });
  }
  throw new Error(`no llega bien ${item[0]}`);
}

async function avisa(msg) {
  for (const c of await self.clients.matchAll({ includeUncontrolled: true })) c.postMessage(msg);
}

// si se corta a medias, lo ya bajado se queda y la próxima vez sigue por ahí
async function guarda() {
  const c = await caches.open(CACHE);
  const viejas = await Promise.all((await caches.keys()).filter((k) => k.startsWith(PRE) && k !== CACHE).map((k) => caches.open(k)));
  const cola = [...ficheros];
  let n = 0;
  const uno = async () => {
    for (let item = cola.shift(); item; item = cola.shift()) {
      const url = direccion(item);
      if (!await c.match(url)) {
        let r = null;
        if (conHuella(item[0], new URL(url).search)) for (const v of viejas) r ||= await v.match(url); // no ha cambiado: no se vuelve a bajar
        await c.put(url, r || await baja(item, url));
      }
      if (++n % 20 === 0 || n === ficheros.length) avisa({ noche: 'progreso', n, de: ficheros.length });
    }
  };
  await Promise.all(Array.from({ length: 6 }, uno));
}

self.addEventListener('install', (e) => e.waitUntil(guarda()));

self.addEventListener('activate', (e) => e.waitUntil((async () => {
  for (const k of await caches.keys()) if (k.startsWith(PRE) && k !== CACHE) await caches.delete(k);
  await self.clients.claim();
})()));

self.addEventListener('message', (e) => {
  if (e.data === 'activar') self.skipWaiting(); // solo cuando la página lo pide (desde el título)
  if (e.data === 'quien') e.ports[0]?.postMessage({ version: VERSION, entrada: ENTRADA });
});

// de la red, pero sin quedarse esperando si la cobertura es mala
async function redPrimero(clave, req, op) {
  const c = await caches.open(CACHE), hay = await c.match(clave);
  const red = fetch(req, op);
  if (!hay) return red;
  red.catch(() => {});
  try {
    const r = await Promise.race([red, new Promise((_, no) => { setTimeout(no, 4000); })]);
    return r.ok && !r.redirected ? r : hay;
  } catch { return hay; }
}

const conocidos = new Set(LISTA.map(([f]) => f));

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== scope.origin || !url.pathname.startsWith(scope.pathname)) return;
  const rel = decodeURIComponent(url.pathname.slice(scope.pathname.length));
  if (FUERA.test(rel)) return; // la Aventura, directa a la red
  if (rel === '' || rel === 'index.html') { e.respondWith(redPrimero(scope.href, scope.href, { cache: 'no-cache' })); return; }
  if (conHuella(rel, url.search)) {
    e.respondWith(caches.open(CACHE).then(async (c) => await c.match(req.url)
      || fetch(req).catch(async (err) => { const r = await c.match(new URL(rel, scope).href, { ignoreSearch: true }); if (r) return r; throw err; })));
    return;
  }
  if (conocidos.has(rel)) e.respondWith(redPrimero(new URL(rel, scope).href, req)); // iconos y manifiesto
});
