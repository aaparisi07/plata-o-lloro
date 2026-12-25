// Proxy con la red de "3G rápido" de las DevTools (562,5 ms de latencia por petición y 1,44 Mbit/s de bajada
// compartidos) delante del preview: así también va lenta la red del service worker, que la limitación de
// Chrome por página no frena. node scripts/pruebas/red_lenta.cjs [puerto=5182] [destino=5181]
const http = require('http');
const PUERTO = +(process.argv[2] || 5182), DESTINO = +(process.argv[3] || 5181);
const LAT = 562.5, BPS = 184320;
let libre = Date.now(); // cuándo queda libre el "cable" (bajada compartida)
function envia(res, chunk) {
  // cada trozo sale cuando le toca por ancho de banda
  const ahora = Date.now();
  libre = Math.max(libre, ahora) + (chunk.length / BPS) * 1000;
  return new Promise((ok) => setTimeout(() => { res.write(chunk); ok(); }, libre - ahora));
}
http.createServer((req, res) => {
  setTimeout(() => {
    const p = http.request({ host: '127.0.0.1', port: DESTINO, path: req.url, method: req.method, headers: { ...req.headers, host: `localhost:${DESTINO}` } }, async (r) => {
      res.writeHead(r.statusCode, r.headers);
      const cola = [];
      r.on('data', (c) => cola.push(c));
      r.on('end', async () => { for (const c of cola) await envia(res, c); res.end(); });
    });
    p.on('error', () => { res.writeHead(502); res.end(); });
    req.pipe(p);
  }, LAT);
}).listen(PUERTO, () => console.log(`red lenta en ${PUERTO} → ${DESTINO}`));
