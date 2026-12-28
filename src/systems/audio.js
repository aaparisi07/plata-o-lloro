// Música y sonidos de la noche con los temas chiptune de la Aventura (public/assets/audio/aventura/).
// Un solo tema a la vez para todo el juego (game.sound es global); cada escena pide el suyo al arrancar
// (data/audio.json → escenas) y World/Battle lo eligen por zona o por rival.
// Volumen de música y de efectos guardado en localStorage (se cambia en el móvil, pestaña SONIDO).
// En iPhone el audio solo suena tras el primer toque: Phaser desbloquea el AudioContext solo y,
// al desbloquearse, se vuelve a poner el tema que tocaba.
import { data } from '../data/index.js';
import { conHuella } from './huellas.js';

const KEY = 'pol-volumen';
const A = () => data.audio;
let game = null;
let cur = null; // { key, snd }
let jingleOn = null;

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

// en el arranque solo los efectos y los jingles (~0,6 MB); cada tema (~3 MB en total) se baja la primera vez
// que suena, sin parar el juego (fetch + decodeAudioData a la caché de Phaser)
export function preloadAudio(scene) {
  const base = 'audio/aventura/';
  for (const k of A().jingles) scene.load.audio(k, [`${base}${k}.ogg`, `${base}${k}.mp3`]);
  for (const k of A().sfx) scene.load.audio(`sfx_${k}`, [`${base}sfx/${k}.ogg`, `${base}sfx/${k}.mp3`]);
}

const loading = {};
let wanted = null;
function fetchTheme(key) {
  if (loading[key]) return loading[key];
  const ctx = game.sound.context;
  if (!ctx) return Promise.resolve(false);
  const ext = game.device.audio.ogg ? 'ogg' : 'mp3';
  const url = conHuella(`${import.meta.env.BASE_URL}assets/audio/aventura/${key}.${ext}`);
  loading[key] = fetch(url).then((r) => r.arrayBuffer())
    .then((buf) => new Promise((ok, ko) => ctx.decodeAudioData(buf, ok, ko)))
    .then((audio) => { if (!game.cache.audio.exists(key)) game.cache.audio.add(key, audio); return true; })
    .catch(() => { delete loading[key]; return false; });
  return loading[key];
}

// el tema de fondo; si ya suena, sigue por donde iba
export function music(key) {
  if (!game) return;
  wanted = key;
  if (cur && cur.key === key) { if (!cur.snd.isPlaying && !jingleOn && !cur.snd.isPaused) cur.snd.play(); return; }
  stopMusic();
  if (!key) return;
  if (!has(key)) {
    if (A().temas.includes(key)) fetchTheme(key).then((ok) => { if (ok && wanted === key && !cur) music(key); });
    return;
  }
  const snd = game.sound.add(key, { loop: true, volume: vol.musica });
  cur = { key, snd };
  if (!jingleOn) snd.play();
}

export function stopMusic() {
  wanted = null;
  if (cur) { cur.snd.stop(); cur.snd.destroy(); }
  cur = null;
}

export const musicKey = () => cur?.key || null;

// un jingle: para el tema, suena una vez y el tema vuelve donde estaba
export function jingle(key) {
  if (!has(key)) return;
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
}

export function playSfx(k, v = 1) {
  if (!vol.efectos || !has(`sfx_${k}`)) return false;
  game.sound.play(`sfx_${k}`, { volume: vol.efectos * v });
  return true;
}

// ---------- qué suena en cada escena ----------

// tenso: con la votación del final en marcha o con Javi suelto en tu zona
const javiHere = (state) => state.mode === 'noche' && state.javi?.appeared && !state.done?.javi && state.javi.zone === state.zone;
const zoneMusic = (state) => (state.final || javiHere(state) ? A().tenso : A().zonas[state.zone]) || A().zonas.bares;

export function worldMusic(state) { music(zoneMusic(state)); }

function battleMusic(scene) {
  music(A().lider.includes(scene.rivalId) ? A().combateLider : A().combate);
}

function onCreate(scene, state) {
  const k = scene.sys.settings.key;
  if (k === 'World') {
    if (scene.params?.after === 'win') music(A().victoria);
    else worldMusic(state);
  } else if (k === 'Battle') battleMusic(scene);
  else if (k === 'End') {
    if (state.ending === 'plata') music(A().finalBueno);
    else { stopMusic(); jingle('jingle_derrota'); }
  } else if (A().escenas[k]) music(A().escenas[k]);
  // tras el título, el resto de temas se van bajando de uno en uno por detrás
  if (k === 'Title' && !prefetched) {
    prefetched = true;
    A().temas.reduce((p, t) => p.then(() => fetchTheme(t)), fetchTheme(A().escenas.Title));
  }
}
let prefetched = false;

// al cerrar una escena con tema propio que iba encima del mapa (truc, futbolín, estanco...), vuelve el del mapa
function onShutdown(scene, state) {
  const k = scene.sys.settings.key;
  if (!A().escenas[k]) return;
  const w = game.scene.getScene('World');
  if (w && w.sys.isActive() && game.scene.isActive('World')) worldMusic(state);
}

export function initGameAudio(g, state) {
  game = g;
  g.sound.pauseOnBlur = true;
  g.sound.on('unlocked', () => { if (cur && !cur.snd.isPlaying) cur.snd.play(); });
  g.events.once('ready', () => {
    g.scene.scenes.forEach((s) => {
      s.sys.events.on('create', () => onCreate(s, state));
      s.sys.events.on('shutdown', () => onShutdown(s, state));
    });
  });
}
