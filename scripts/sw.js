// Service worker de /historia/ (docs/aventura-carga.md). vite.config.js lo copia a dist/sw.js con VERSION y GUARDAR
// rellenos. Lo que lleva huella en el nombre (las hojas de los atlas y el JS/CSS del juego) se guarda para siempre y
// se sirve sin preguntar; el resto de gráficos y sonidos, y la propia página, se sirven de la caché y se refrescan
// por detrás (una versión nueva llega en la visita siguiente: su sw.js cambia y guarda la página nueva al instalarse).
const VERSION = '__VERSION__';
const GUARDAR = __GUARDAR__; // los ficheros con huella de esta versión (lo demás de la caché fija se borra)
const FIJA = 'pol-fija';
const RECURSOS = 'pol-recursos';
const PAGINA = 'pol-pagina';
const scope = new URL(self.registration.scope);

// lo que el navegador ya ha bajado (la primera visita va sin service worker) se copia a la caché sin volver a
// bajarlo: 'only-if-cached' solo mira la caché del navegador y nunca va a la red
async function recoger() {
  const fija = await caches.open(FIJA);
  for (const f of GUARDAR) {
    const url = new URL(f, scope).href;
    if (await fija.match(url)) continue;
    try {
      // (el JS y el CSS, que son poco, se cogen de la red si el navegador no los tiene a mano; las hojas, no)
      const r = await fetch(url, f.startsWith('atlas/') ? { cache: 'only-if-cached', mode: 'same-origin' } : { cache: 'force-cache' });
      if (r.ok) await fija.put(url, r);
    } catch { /* no estaba: ya se guardará cuando se pida */ }
  }
}

self.addEventListener('install', (e) => {
  self.skipWaiting();
  e.waitUntil(caches.open(PAGINA).then((c) => c.add(scope.pathname)).catch(() => {}));
});

self.addEventListener('activate', (e) => e.waitUntil((async () => {
  const fija = await caches.open(FIJA);
  // se guardan también los de la versión anterior: una página vieja que aún esté abierta (o la que sale de la caché
  // en la primera visita tras publicar) sigue pidiendo sus hojas, que ya no están en la web (QA Muse, tramo 3)
  const meta = await caches.open('pol-meta');
  const previa = await meta.match('guardar').then((r) => (r ? r.json() : [])).catch(() => []);
  const quedan = new Set([...GUARDAR, ...(previa.version === VERSION ? previa.antes || [] : previa.lista || [])]);
  for (const r of await fija.keys()) if (!quedan.has(new URL(r.url).pathname.slice(scope.pathname.length))) await fija.delete(r);
  if (previa.version !== VERSION) await meta.put('guardar', new Response(JSON.stringify({ version: VERSION, lista: GUARDAR, antes: previa.lista || [] })));
  await self.clients.claim();
  await recoger();
})()));

// la página avisa cuando ha bajado las hojas del principio (por si alguna llegó antes de que mandara este)
self.addEventListener('message', (e) => { if (e.data === 'recoger') e.waitUntil(recoger()); });

const conHuella = (rel) => rel.startsWith('atlas/') || /^assets\/[^/]+-[\w-]{8,}\.(js|css|woff2?)$/.test(rel);

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET' || req.cache === 'no-store') return;
  const url = new URL(req.url);
  if (url.origin !== scope.origin || !url.pathname.startsWith(scope.pathname)) return;
  const rel = url.pathname.slice(scope.pathname.length);
  if (req.mode === 'navigate' || rel === '' || rel === 'index.html') {
    // la página: la guardada enseguida (y se refresca por detrás); si no hay, de la red
    e.respondWith(caches.open(PAGINA).then(async (c) => {
      const hit = await c.match(scope.pathname);
      const red = fetch(scope.pathname, { cache: 'no-cache' }).then((r) => { if (r.ok) c.put(scope.pathname, r.clone()); return r; });
      if (hit) { e.waitUntil(red.catch(() => {})); return hit; }
      return red;
    }));
    return;
  }
  if (conHuella(rel)) {
    e.respondWith(caches.open(FIJA).then(async (c) => {
      const hit = await c.match(req);
      if (hit) return hit;
      const r = await fetch(req);
      if (r.ok) c.put(req, r.clone());
      return r;
    }));
    return;
  }
  if (url.search || !/^(assets|aventura|icons)\//.test(rel)) return;
  // gráficos, sonidos y datos sueltos: de la caché enseguida y se refresca por detrás
  e.respondWith(caches.open(RECURSOS).then(async (c) => {
    const hit = await c.match(req);
    const red = fetch(req).then((r) => { if (r.ok) c.put(req, r.clone()); return r; });
    if (hit) { e.waitUntil(red.catch(() => {})); return hit; }
    return red;
  }));
});
