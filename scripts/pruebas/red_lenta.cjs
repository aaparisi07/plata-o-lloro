// Proxy con la red de "3G rápido" de las DevTools (562,5 ms de latencia por petición y 1,44 Mbit/s de bajada
// compartidos) delante del preview: así también va lenta la red del service worker, que la limitación de
// Chrome por página no frena. node scripts/pruebas/red_lenta.cjs [puerto=5182] [destino=5181]
// El destino también puede ser la web publicada (https://...): NODE_USE_ENV_PROXY=1 para salir por el proxy.
const http = require('http');
const zlib = require('zlib');
const PUERTO = +(process.argv[2] || 5182), DESTINO = process.argv[3] || '5181';
const REMOTO = /^https?:/.test(DESTINO);
const LAT = 562.5, BPS = 184320;
let libre = Date.now(); // cuándo queda libre el "cable" (bajada compartida)
function envia(res, chunk) {
  // cada trozo sale cuando le toca por ancho de banda
  const ahora = Date.now();
  libre = Math.max(libre, ahora) + (chunk.length / BPS) * 1000;
  return new Promise((ok) => setTimeout(() => { res.write(chunk); ok(); }, libre - ahora));
}
http.createServer((req, res) => {
  if (REMOTO) {
    setTimeout(async () => {
      try {
        const h = { ...req.headers }; delete h.host; h['accept-encoding'] = 'gzip';
        const r = await fetch(DESTINO + req.url, { method: req.method, headers: h, redirect: 'manual' });
        const out = {};
        r.headers.forEach((v, k) => { if (!['content-encoding', 'content-length', 'transfer-encoding', 'connection'].includes(k)) out[k] = v; });
        let buf = Buffer.from(await r.arrayBuffer());
        // (fetch descomprime: se vuelve a comprimir lo que GitHub Pages manda comprimido, para medir lo mismo)
        if (r.headers.get('content-encoding') === 'gzip' && /gzip/.test(req.headers['accept-encoding'] || '')) { buf = zlib.gzipSync(buf); out['content-encoding'] = 'gzip'; }
        res.writeHead(r.status, out);
        for (let i = 0; i < buf.length; i += 16384) await envia(res, buf.subarray(i, i + 16384));
        res.end();
      } catch { res.writeHead(502); res.end(); }
    }, LAT);
    return;
  }
  setTimeout(() => {
    const p = http.request({ host: '127.0.0.1', port: +DESTINO, path: req.url, method: req.method, headers: { ...req.headers, host: `localhost:${DESTINO}` } }, async (r) => {
      res.writeHead(r.statusCode, r.headers);
      const cola = [];
      r.on('data', (c) => cola.push(c));
      r.on('end', async () => { for (const c of cola) await envia(res, c); res.end(); });
    });
    p.on('error', () => { res.writeHead(502); res.end(); });
    req.pipe(p);
  }, LAT);
}).listen(PUERTO, () => console.log(`red lenta en ${PUERTO} → ${DESTINO}`));
