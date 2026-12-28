// La app instalable: el service worker (scripts/sw.js), el aviso de versión nueva y el de instalar.
import { pidePersistencia } from './persistir.js';

const VISTO = 'plata-o-lloro:instalar'; // el aviso de instalar ya ha salido en este navegador (no va en el código de la partida)
const CADA = 60000; // de cuánto en cuánto se mira, como mucho, si hay versión nueva

export const app = {
  nueva: false, // hay otra versión bajada, esperando a que digas que sí
  lista: false, // se puede jugar sin conexión
  progreso: 0, // lo que lleva guardado, de 0 a 1
  version: null,
};

let reg = null, instalador = null, mirado = 0, actualizando = false;

const standalone = () => window.matchMedia('(display-mode: standalone), (display-mode: fullscreen)').matches || navigator.standalone === true;
const ua = navigator.userAgent;
const iphone = /iPhone|iPad|iPod/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1);
const safari = iphone && /Safari\//.test(ua) && !/CriOS|FxiOS|EdgiOS|OPT\/|DuckDuckGo|GSA\//.test(ua);

window.addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); instalador = e; });
window.addEventListener('appinstalled', () => { instalador = null; app.instalada = true; pidePersistencia(); });

// cómo se instala aquí: 'ya' | 'boton' (Android y ordenador) | 'safari' | 'iphone' (otro navegador) | 'menu'
export const comoSeInstala = () => (app.instalada || standalone() ? 'ya' : instalador ? 'boton' : safari ? 'safari' : iphone ? 'iphone' : 'menu');

// el aviso sale una sola vez, y solo donde se puede instalar
export function tocaAviso() {
  if (window.__sinAvisos || !['boton', 'safari'].includes(comoSeInstala())) return false;
  try { return !localStorage.getItem(VISTO); } catch { return false; }
}
export function avisoVisto() { try { localStorage.setItem(VISTO, '1'); } catch { /* sin almacenamiento */ } }

export async function instala() {
  const e = instalador;
  instalador = null; // solo vale para una vez
  if (!e) return;
  await e.prompt();
  await e.userChoice.catch(() => {});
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
  app.lista = true;
  app.progreso = 1;
  app.version = (await quien(reg.active))?.version || app.version;
}

// ¿hay versión nueva? (al llegar al título y al volver a la app)
export function mira() {
  if (!reg || !navigator.onLine || performance.now() - mirado < CADA) return;
  mirado = performance.now();
  reg.update().catch(() => {});
}

// solo lo llama el título: nunca a mitad de una noche ni de un minijuego
export function actualiza() {
  if (actualizando) return;
  actualizando = true;
  const recarga = () => location.reload();
  navigator.serviceWorker.addEventListener('controllerchange', recarga, { once: true });
  setTimeout(recarga, 5000);
  if (reg?.waiting) reg.waiting.postMessage('activar'); else recarga();
}

// al llegar al título por primera vez: el juego ya ha cargado y no le quita la red
export async function arrancaApp({ game }) {
  if (reg || !import.meta.env.PROD || !('serviceWorker' in navigator)) return;
  const SW = navigator.serviceWorker;
  SW.addEventListener('message', ({ data: d }) => { if (d?.noche === 'progreso' && !app.lista) app.progreso = d.n / d.de; });
  const dir = `${import.meta.env.BASE_URL}sw.js?audio=${game.device.audio.ogg ? 'ogg' : 'mp3'}`; // solo se guarda el formato que suena aquí
  try { reg = await SW.register(dir, { updateViaCache: 'none' }); } catch { /* sin permiso */ }
  if (!reg) return;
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
