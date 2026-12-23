// Música y sonidos de la Aventura (public/assets/audio/aventura/, src/data/historia/audio_aventura.json).
// Igual que en la noche: con el título solo se cargan los jingles y los efectos (poco peso); los temas
// (~3 MB) se bajan por detrás de uno en uno después del título (fetch + decodeAudioData a la caché de Phaser),
// y si uno todavía no ha llegado cuando toca, suena en cuanto llega. Un solo tema a la vez.
// Los efectos de systems/sfx.js usan estas muestras mientras se juega la Aventura (setSampler).
import { AV } from '../data/aventura.js';
import { setSampler } from './sfx.js';
import { textoCfg } from './dialog.js';
import { input } from './input.js';
import { av, fallasOn, flag } from './aventura.js';

const KEY = 'pol-historia-aventura-volumen';
const A = () => AV.audio;
let game = null;
let cur = null; // { key, snd }
let jingleOn = null;
let activo = false;

function loadVol() {
  try { return { ...A().volumen, ...JSON.parse(localStorage.getItem(KEY) || '{}') }; } catch { return { ...A().volumen }; }
}
export const vol = loadVol();

export function setVolume(kind, v) {
  vol[kind] = Math.round(Math.max(0, Math.min(1, v)) * 10) / 10;
  try { localStorage.setItem(KEY, JSON.stringify(vol)); } catch { /* sin guardado */ }
  if (kind === 'musica' && cur) cur.snd.setVolume(vol.musica);
}

const has = (k) => !!game && game.cache.audio.exists(k);

// con el título: jingles y efectos (los temas, no)
export function preloadAvAudio(scene) {
  const base = 'audio/aventura/';
  const L = scene.load;
  for (const k of A().jingles) if (!scene.cache.audio.exists(k)) L.audio(k, [`${base}${k}.ogg`, `${base}${k}.mp3`]);
  for (const k of A().sfx) if (!scene.cache.audio.exists(`avsfx_${k}`)) L.audio(`avsfx_${k}`, [`${base}sfx/${k}.ogg`, `${base}sfx/${k}.mp3`]);
}

const loading = {};
let wanted = null;
function fetchTheme(key) {
  if (loading[key]) return loading[key];
  if (has(key)) return Promise.resolve(true);
  const ctx = game?.sound?.context;
  if (!ctx) return Promise.resolve(false);
  const ext = game.device.audio.ogg ? 'ogg' : 'mp3';
  const url = `${import.meta.env.BASE_URL}assets/audio/aventura/${key}.${ext}`;
  loading[key] = fetch(url).then((r) => r.arrayBuffer())
    .then((buf) => new Promise((ok, ko) => ctx.decodeAudioData(buf, ok, ko)))
    .then((audio) => { if (!game.cache.audio.exists(key)) game.cache.audio.add(key, audio); return true; })
    .catch(() => { delete loading[key]; return false; });
  return loading[key];
}

let prefetched = false;
// después del título: todos los temas, uno detrás de otro (primero el del título)
export function prefetchTemas() {
  if (prefetched || !game) return;
  prefetched = true;
  const lista = [A().titulo, A().pueblo, A().ruta, ...A().temas];
  lista.reduce((p, t) => p.then(() => fetchTheme(t)), Promise.resolve());
}

// el tema de fondo; si ya suena, sigue por donde iba
export function music(key) {
  if (!game) return;
  wanted = key;
  if (cur && cur.key === key) { if (!cur.snd.isPlaying && !jingleOn && !cur.snd.isPaused) cur.snd.play(); return; }
  stopMusic(false);
  if (!key) return;
  if (!has(key)) {
    fetchTheme(key).then((ok) => { if (ok && wanted === key && !cur) music(key); });
    return;
  }
  const snd = game.sound.add(key, { loop: true, volume: vol.musica });
  cur = { key, snd };
  if (!jingleOn) snd.play();
}

export function stopMusic(olvidar = true) {
  if (olvidar) wanted = null;
  if (cur) { cur.snd.stop(); cur.snd.destroy(); }
  cur = null;
}

export const musicKey = () => cur?.key || wanted || null;

// posición del tema que suena, en ms del tema (para el ritmo de Villa): con Web Audio, del reloj del audio, menos
// el retraso de salida (lo que tarda en oírse). null si no suena nada (el juego usa entonces su propio reloj).
export function musicPos() {
  const s = cur?.snd;
  if (!s || !s.isPlaying || jingleOn || typeof s.getCurrentTime !== 'function') return null;
  const ctx = game.sound.context;
  const lat = (ctx?.outputLatency || ctx?.baseLatency || 0) * 1000 * (s.totalRate || 1);
  const dur = (s.duration || 0) * 1000;
  let ms = s.seek * 1000 - lat;
  if (dur > 0) ms = ((ms % dur) + dur) % dur;
  return ms;
}
// velocidad del tema (las puertas del club van cada vez más rápidas)
export function musicRate(r) {
  const s = cur?.snd;
  if (r == null) return s ? s.rate || 1 : 1;
  if (s) s.setRate(r);
  return r;
}

// un jingle: para el tema, suena una vez y el tema vuelve donde estaba
export function avJingle(key) {
  if (!has(key)) return false;
  jingleOn?.stop();
  if (cur?.snd.isPlaying) cur.snd.pause();
  const j = game.sound.add(key, { volume: Math.max(vol.musica, vol.efectos * 0.8) });
  jingleOn = j;
  j.once('complete', () => {
    j.destroy();
    if (jingleOn === j) jingleOn = null;
    if (cur && !jingleOn) { if (cur.snd.isPaused) cur.snd.resume(); else if (!cur.snd.isPlaying) cur.snd.play(); }
  });
  j.play();
  return true;
}

// un efecto que se corta de golpe a los 'ms' (la campana del Micalet con la 8ª medalla)
export function avSfxCorto(k, ms, v = 1) {
  if (!vol.efectos || !has(`avsfx_${k}`)) return;
  const s = game.sound.add(`avsfx_${k}`, { volume: vol.efectos * v });
  s.play();
  setTimeout(() => { s.stop(); s.destroy(); }, ms);
}

export function avSfx(k, v = 1) {
  if (!vol.efectos || !has(`avsfx_${k}`)) return !vol.efectos && has(`avsfx_${k}`);
  game.sound.play(`avsfx_${k}`, { volume: vol.efectos * v });
  return true;
}

// ---------- qué suena ----------

export function temaDeMapa(id) {
  const P = A().porMapa;
  if (P[id]) return P[id];
  const pre = Object.keys(P).find((k) => id.startsWith(`${k}_`)); // centro_paterna → centro
  if (pre) return P[pre];
  const def = AV.mapas.mapas[id];
  if (def?.fallas && fallasOn(def)) return def.fallas.musica; // Marxalenes en Fallas
  if (def?.musica && !(def.musica_hasta && flag(def.musica_hasta))) return def.musica; // musica_hasta: flag que la quita
  return /^ruta/.test(id) ? A().ruta : A().pueblo;
}

export function temaDeCombate(tipo, E) {
  const C = A().combate;
  if (tipo === 'salvaje' || !E) return C.salvaje;
  if (E.musica) return E.musica;
  return /^(lider_|alto_|campeon_|boss_)/.test(E.retrato || '') ? C.lider : C.entrenador;
}

// nombres de systems/sfx.js → muestras de la Aventura (null = usa el pitido de siempre)
const MAPA_SFX = {
  cursor: ['cursor', 0.7], confirm: ['seleccionar', 0.8], page: ['cursor', 0.5], bump: ['choque', 0.7],
  hitFoe: ['golpe', 1], hitMe: ['golpe', 1], battleStart: ['encuentro', 1], notif: ['exclamacion', 1],
  type: ['texto', 0.25],
};
const JINGLE_SFX = { fanfare: 'jingle_objeto' };
let lastBump = 0;

function sampler(k) {
  if (!activo) return false;
  if (JINGLE_SFX[k]) return avJingle(JINGLE_SFX[k]);
  const m = MAPA_SFX[k];
  if (!m) return false;
  if (k === 'bump') { const t = Date.now(); if (t - lastBump < 250) return true; lastBump = t; }
  return avSfx(m[0], m[1]);
}

// velocidad del texto de la Aventura (OPCIONES: lenta, normal o rápida; mantener A acelera)
function textoAventura(on) {
  const T = AV.reglas.texto;
  textoCfg.velocidad = on ? () => T[av?.opciones?.texto || T.porDefecto] || T.rapida : null;
  textoCfg.acelera = on ? () => input.holdA : () => false;
  textoCfg.boost = on ? T.mantenerA : 1;
  textoCfg.mantenerA = on;
}

// las escenas de la Aventura (AvTitle, AvWorld...) encienden las muestras; al salir a otra parte del juego se apagan
export function initAvAudio(g) {
  game = g;
  setSampler(sampler);
  g.sound.on('unlocked', () => { if (activo && cur && !cur.snd.isPlaying && !jingleOn) cur.snd.play(); });
  g.events.once('ready', () => {
    g.scene.scenes.forEach((s) => {
      const k = s.sys.settings.key;
      s.sys.events.on('create', () => {
        const esAv = /^Av/.test(k);
        if (esAv) { activo = true; textoAventura(true); }
        else if (!['Dialog'].includes(k) && activo) { activo = false; stopMusic(); textoAventura(false); }
      });
    });
  });
}
