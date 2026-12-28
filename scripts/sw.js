// Service worker de la app de la Aventura (docs/aventura-app-instalable.md; antes, solo para la carga: docs/aventura-carga.md).
// scripts/haz_sw.mjs lo copia a dist/sw.js con la versión y la lista de todo lo que sale del build. Al instalarse lo
// guarda todo (para jugar sin conexión) y va diciendo a la página cuánto lleva. La página se pide a la red primero
// (con caída a lo guardado); lo demás sale de lo guardado de esta versión. Una versión nueva se queda esperando
// hasta que en el título se dice que sí (nunca a mitad de partida).
// La Noche vive en la raíz con su propio service worker y sus cachés (noche-app-…): aquí solo se tocan las que
// empiezan por PRE y las viejas de la Aventura (pol-fija, pol-recursos, pol-pagina, pol-meta).
const VERSION = '__VERSION__';
const LISTA = '__LISTA__'; // [ruta, sha256 recortado, bytes]; '' es la página
const ENTRADA = '__ENTRADA__'; // el JS y el CSS que pide el index.html de esta versión
const PRE = 'aventura-';
const CACHE = PRE + VERSION;
const VIEJAS = ['pol-fija', 'pol-recursos', 'pol-pagina', 'pol-meta'];
const scope = new URL(self.registration.scope);
const audio = new URL(self.location).searchParams.get('audio'); // el formato que suena en este aparato: el otro no se baja
const OTRO = { ogg: '.mp3', mp3: '.ogg' }[audio];
const ficheros = LISTA.filter(([f]) => !OTRO || !f.endsWith(OTRO));
const TOTAL = ficheros.reduce((s, x) => s + x[2], 0);
const porRuta = new Map(LISTA.map((x) => [x[0], x]));

// el nombre dice qué contenido es (Vite y los atlas le ponen la huella): guardado una vez, vale para siempre
const conHuella = (rel) => rel.startsWith('atlas/') || /^assets\/[^/]+-[\w-]{8,}\.(js|css|woff2?)$/.test(rel);
const direccion = (rel) => new URL(rel, scope).href;

async function huella(buf) {
  const d = new Uint8Array(await crypto.subtle.digest('SHA-256', buf));
  return [...d.slice(0, 5)].map((b) => b.toString(16).padStart(2, '0')).join('');
}

// un fichero, comprobando que es el de esta versión (recién publicado, el servidor aún puede dar el de antes).
// Primero lo que el navegador ya tenga (la primera visita lo acaba de bajar para jugar): así no se baja dos veces
async function baja([rel, h]) {
  for (const cache of rel ? ['force-cache', 'reload'] : ['no-cache', 'reload']) {
    let r;
    try { r = await fetch(direccion(rel), { cache }); } catch (e) { if (cache === 'reload') throw e; continue; }
    if (!r.ok) continue;
    const buf = await r.arrayBuffer();
    if (await huella(buf) === h) return new Response(buf, { headers: { 'Content-Type': r.headers.get('Content-Type') || 'application/octet-stream' } });
  }
  throw new Error(`no llega bien ${rel}`);
}

async function avisa(msg) {
  for (const c of await self.clients.matchAll({ includeUncontrolled: true })) c.postMessage(msg);
}

// lo que ya estaba guardado en una versión anterior con la misma huella no se vuelve a bajar
async function deAntes(rel, h) {
  for (const k of await caches.keys()) {
    if (!k.startsWith(PRE) || k === CACHE) continue;
    const c = await caches.open(k);
    const lista = await c.match('__lista').then((r) => (r ? r.json() : null)).catch(() => null);
    if (lista?.[rel] === h) { const r = await c.match(direccion(rel)); if (r) return r; }
  }
  return null;
}

// si se corta a medias, lo ya bajado se queda y la próxima vez sigue por ahí
async function guarda() {
  const c = await caches.open(CACHE);
  const cola = [...ficheros];
  let bytes = 0, ultimo = 0;
  const uno = async () => {
    for (let item = cola.shift(); item; item = cola.shift()) {
      const url = direccion(item[0]);
      if (!await c.match(url)) await c.put(url, (await deAntes(item[0], item[1])) || await baja(item));
      bytes += item[2];
      if (Date.now() - ultimo > 250 || !cola.length) { ultimo = Date.now(); avisa({ aventura: 'progreso', bytes, de: TOTAL }); }
    }
  };
  await Promise.all(Array.from({ length: 6 }, uno));
  await c.put('__lista', new Response(JSON.stringify(Object.fromEntries(ficheros.map(([f, h]) => [f, h])))));
  avisa({ aventura: 'progreso', bytes: TOTAL, de: TOTAL });
}

self.addEventListener('install', (e) => e.waitUntil((async () => {
  await guarda();
  // si antes no había app (nada o el service worker viejo de la carga), entra ya: no hay partida que cortar
  const hay = (await caches.keys()).some((k) => k.startsWith(PRE) && k !== CACHE);
  if (!hay) self.skipWaiting();
})()));

self.addEventListener('activate', (e) => e.waitUntil((async () => {
  for (const k of await caches.keys()) if ((k.startsWith(PRE) && k !== CACHE) || VIEJAS.includes(k)) await caches.delete(k);
  await self.clients.claim();
  avisa({ aventura: 'lista', version: VERSION });
})()));

self.addEventListener('message', (e) => {
  if (e.data === 'activar') self.skipWaiting(); // solo cuando la página lo pide (desde el título)
  if (e.data === 'quien') e.ports[0]?.postMessage({ version: VERSION, entrada: ENTRADA, total: TOTAL });
});

// la página: de la red, pero sin quedarse esperando si la cobertura es mala; sin red, la guardada
async function pagina(req) {
  const c = await caches.open(CACHE), hay = await c.match(scope.href);
  const red = fetch(scope.href, { cache: 'no-cache', credentials: 'same-origin' });
  if (!hay) return red.catch(() => caches.match(scope.href));
  red.catch(() => {});
  try {
    const r = await Promise.race([red, new Promise((_, no) => { setTimeout(no, 4000); })]);
    return r.ok && !r.redirected ? r : hay;
  } catch { return hay; }
}

// lo de esta versión: de lo guardado; si aún no ha llegado (instalándose), de la red
async function guardado(req, rel) {
  const c = await caches.open(CACHE);
  const hit = await c.match(direccion(rel));
  if (hit) return hit;
  try { return await fetch(req); } catch (err) {
    const otro = await caches.match(direccion(rel), { ignoreSearch: true }); // de otra versión, mejor que nada
    if (otro) return otro;
    throw err;
  }
}

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== scope.origin || !url.pathname.startsWith(scope.pathname)) return;
  const rel = decodeURIComponent(url.pathname.slice(scope.pathname.length));
  if (req.mode === 'navigate' || rel === '' || rel === 'index.html') { e.respondWith(pagina(req)); return; }
  if (porRuta.has(rel)) { e.respondWith(guardado(req, rel)); return; }
  // lo de otra versión (una página vieja aún abierta pide sus ficheros con huella): de cualquier caché nuestra
  if (conHuella(rel)) {
    e.respondWith((async () => {
      for (const k of await caches.keys()) {
        if (!k.startsWith(PRE)) continue;
        const r = await (await caches.open(k)).match(direccion(rel));
        if (r) return r;
      }
      return fetch(req);
    })());
  }
  // el resto (lo que no es de este build), directo a la red
});
