// La app instalable de la Aventura (docs/aventura-app-instalable.md): el service worker (scripts/sw.js), lo que lleva
// guardado para jugar sin conexión, el aviso de versión nueva (solo en el título) y el de instalar.
// La Noche (en la raíz) tiene los suyos en su rama: no se tocan ni sus cachés ni su registro.

const VISTO = 'pol-historia-aventura-instalar'; // el aviso de instalar ya ha salido en este navegador
const CADA = 60000; // de cuánto en cuánto se mira, como mucho, si hay versión nueva

export const app = {
  nueva: false, // hay otra versión bajada, esperando a que digas que sí en el título
  lista: false, // se puede jugar sin conexión
  progreso: 0, // lo que lleva guardado, de 0 a 1
  version: null,
  instalada: false,
};

let reg = null, instalador = null, mirado = 0, actualizando = false;

export const standalone = () => window.matchMedia?.('(display-mode: standalone), (display-mode: fullscreen)').matches || navigator.standalone === true;
const ua = navigator.userAgent;
const iphone = /iPhone|iPad|iPod/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1);
const safari = iphone && /Safari\//.test(ua) && !/CriOS|FxiOS|EdgiOS|OPT\/|DuckDuckGo|GSA\//.test(ua);
export const android = /Android/.test(ua);

window.addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); instalador = e; });
window.addEventListener('appinstalled', () => { instalador = null; app.instalada = true; });

// cómo se instala aquí: 'ya' | 'boton' (Android y ordenador) | 'safari' | 'iphone' (otro navegador) | 'menu'
export const comoSeInstala = () => (app.instalada || standalone() ? 'ya' : instalador ? 'boton' : safari ? 'safari' : iphone ? 'iphone' : 'menu');
// (en Android el permiso de instalar llega un poco después de cargar: se espera un rato)
export async function esperaInstalador(ms = 3000) {
  for (let t = 0; t < ms && !instalador && android && !standalone(); t += 200) await new Promise((r) => { setTimeout(r, 200); });
  return comoSeInstala();
}

// el aviso sale una sola vez, y solo donde se puede instalar
export function tocaAviso() {
  if (window.__sinAvisos || !['boton', 'safari'].includes(comoSeInstala())) return false;
  try { return !localStorage.getItem(VISTO); } catch { return false; }
}
export function avisoVisto() { try { localStorage.setItem(VISTO, '1'); } catch { /* sin almacenamiento */ } }

export async function instala() {
  const e = instalador;
  instalador = null; // solo vale para una vez
  if (!e) return false;
  await e.prompt();
  const r = await e.userChoice.catch(() => null);
  return r?.outcome === 'accepted';
}

const quien = (sw) => new Promise((ok) => {
  const c = new MessageChannel();
  c.port1.onmessage = (e) => ok(e.data);
  setTimeout(() => ok(null), 3000);
  sw.postMessage('quien', [c.port2]);
});
// el JS y el CSS que se están usando ahora mismo
const mios = () => [...document.querySelectorAll('script[src], link[rel=stylesheet]')].map((n) => (n.src || n.href).split('/assets/')[1]).filter(Boolean).map((f) => `assets/${f}`);

async function esperando() {
  const sw = reg?.waiting;
  if (!sw || actualizando) return;
  const q = await quien(sw);
  if (!q || reg.waiting !== sw) return;
  // la página ya venía de la red con la versión nueva: solo falta cambiar lo guardado, no hay nada que recargar
  if (q.entrada.every((f) => mios().includes(f))) sw.postMessage('activar');
  else app.nueva = true;
}

async function estado() {
  if (!reg?.active) return;
  const q = await quien(reg.active);
  if (!q) return;
  app.version = q.version;
  // activo = todo guardado (si no, aún se estaría instalando)
  app.lista = true;
  app.progreso = 1;
}

// ¿hay versión nueva? (al llegar al título y al volver a la app). Solo baja: no cambia nada hasta que se acepta
export function mira() {
  if (!reg || !navigator.onLine || performance.now() - mirado < CADA) return;
  mirado = performance.now();
  reg.update().catch(() => {});
}

// solo lo llama el título: nunca a mitad de partida ni de un combate
export function actualiza() {
  if (actualizando) return;
  actualizando = true;
  const recarga = () => location.reload();
  navigator.serviceWorker.addEventListener('controllerchange', recarga, { once: true });
  setTimeout(recarga, 5000);
  if (reg?.waiting) reg.waiting.postMessage('activar'); else recarga();
}

// el formato de audio que va a usar Phaser aquí (el mismo orden: ogg si suena): el otro no se guarda
function formatoAudio() {
  try { return new Audio().canPlayType('audio/ogg; codecs="vorbis"').replace(/^no$/, '') ? 'ogg' : 'mp3'; } catch { return 'mp3'; }
}

// al arrancar (pronto: así ya pasan por él las hojas del atlas que se piden al principio)
export async function arrancaApp() {
  if (reg || !import.meta.env.PROD || !('serviceWorker' in navigator) || new URLSearchParams(location.search).has('sinSW')) return;
  const SW = navigator.serviceWorker;
  SW.addEventListener('message', ({ data: d }) => {
    if (d?.aventura === 'progreso' && !app.lista) app.progreso = d.de ? d.bytes / d.de : 0;
    if (d?.aventura === 'lista') estado();
  });
  try { reg = await SW.register(`${import.meta.env.BASE_URL}sw.js?audio=${formatoAudio()}`, { updateViaCache: 'none' }); } catch { /* sin permiso */ }
  if (!reg) return;
  window.__avReg = reg; // (para las pruebas)
  mirado = performance.now();
  const sigue = (sw) => sw?.addEventListener('statechange', () => {
    if (sw.state === 'installed' && reg.active) esperando();
    if (sw.state === 'activated') estado();
  });
  sigue(reg.installing);
  sigue(reg.waiting);
  reg.addEventListener('updatefound', () => sigue(reg.installing));
  estado();
  esperando();
  document.addEventListener('visibilitychange', () => { if (!document.hidden) mira(); });
}

window.__avApp = app; // (para las pruebas)
