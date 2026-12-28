// Lo común de las pruebas con navegador: compila el juego en una carpeta temporal, lo sirve y abre Chromium.
import { createRequire } from 'node:module';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { execSync } from 'node:child_process';
import { build, preview } from 'vite';

export const args = Object.fromEntries(process.argv.slice(2).map((a) => { const i = a.indexOf('='); return i < 0 ? [a, true] : [a.slice(0, i), a.slice(i + 1)]; }));

function playwright() {
  const req = createRequire(import.meta.url);
  try { return req('playwright'); } catch { /* no está en el proyecto: el global */ }
  return req(join(execSync('npm root -g').toString().trim(), 'playwright'));
}

let srv = null, nav = null, dir = null;

export async function abrir({ dispositivo = 'iPhone 13' } = {}) {
  let url = args.url;
  if (!url) {
    dir = mkdtempSync(join(tmpdir(), 'plata-'));
    await build({ logLevel: 'error', build: { outDir: dir, emptyOutDir: true } });
    srv = await preview({ logLevel: 'error', build: { outDir: dir }, preview: { port: 0 } });
    url = srv.resolvedUrls.local[0];
  }
  const { chromium, devices } = playwright();
  nav = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader'] });
  const ctx = await nav.newContext(dispositivo === 'ordenador' ? { serviceWorkers: 'block', viewport: { width: Number(args.ancho || 1100), height: Number(args.alto || 760) } } : { ...devices[dispositivo], serviceWorkers: 'block', ...(args.alto || args.ancho ? { viewport: { width: Number(args.ancho || 390), height: Number(args.alto || 640) } } : {}) });
  await ctx.addInitScript(() => { window.__sinAvisos = true; }); // el aviso de instalar tiene sus pruebas (scripts/pruebas/app.mjs)
  const page = await ctx.newPage();
  const fin = { errores: [] };
  page.on('pageerror', (e) => fin.errores.push(e.message));
  await page.goto(url);
  await page.waitForFunction(() => window.__game?.scene.isActive('Title'), null, { timeout: 40000 });
  return { page, fin };
}

export const direccion = () => args.url || srv.resolvedUrls.local[0]; // dónde está servido el juego

export async function cerrar() {
  await nav?.close();
  await new Promise((ok) => (srv ? srv.httpServer.close(ok) : ok()));
  if (dir) rmSync(dir, { recursive: true, force: true });
}
