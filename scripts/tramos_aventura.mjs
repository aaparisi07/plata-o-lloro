// Partidas preparadas de /historia/?tramo=N (docs/prompts-muse-aventura.md): para probar la Aventura por tramos
// sin jugar los anteriores. Escribe public/aventura/tramos/tramo2..5.json (el 1 es una partida nueva).
//
// De dónde sale cada cosa:
//  - la historia (flags, a quién has ganado, sitios, Bitxodex, mapa y casilla, plata y mochila) es la de las partidas
//    que guardaron los recorridos jugados (scripts/pruebas/partidas/): allí el equipo se subió de nivel a mano;
//  - el equipo es el de un jugador normal de la simulación (scripts/sim_aventura.mjs fotos=...), la partida típica
//    en ese punto, y como ese jugador lleva 3 bichos, se completa hasta 6 con bichos corrientes de las zonas por las
//    que ya ha pasado, un poco por debajo de los suyos (los ataques, los de su nivel);
//  - la inicial es la que pide cada tramo, con su rival de Fredy (flags miInicial y fredyEligio).
// Uso: node scripts/tramos_aventura.mjs            (con las partidas de los recorridos ya guardadas)
import { readFileSync, writeFileSync, mkdirSync, existsSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { initBichos, crearBicho, especie, curar } from '../src/systems/bichos.js';

const raiz = new URL('../', import.meta.url);
const load = (f) => JSON.parse(readFileSync(new URL(`src/data/historia/${f}.json`, raiz)));
const D = { bichos: load('bichos'), ataques: load('ataques_bichos'), tipos: load('tipos_bichos'), reglas: load('reglas_aventura'), habilidades: load('habilidades') };
initBichos(D);
const ENC = load('encuentros'), ENT = load('entrenadores_aventura'), R = D.reglas;
const partida = (f) => JSON.parse(readFileSync(new URL(`scripts/pruebas/partidas/${f}.json`, raiz)));
const SCR = process.env.TMPDIR_TRAMOS || '/tmp';

// 1. la simulación: la partida típica de cada inicial en los 4 puntos
const fotosF = `${SCR}/fotos_tramos.json`;
execFileSync('node', [new URL('scripts/sim_aventura.mjs', raiz).pathname, 'fase=9', 'n=300', `fotos=${fotosF}`], { stdio: 'ignore' });
const FOTOS = JSON.parse(readFileSync(fotosF));

// la forma que tiene un bicho a ese nivel (evoluciona por nivel)
const forma = (id, nivel) => { let e = especie(id); while (e.evoluciona_a && e.nivel_evo && nivel >= e.nivel_evo) e = especie(e.evoluciona_a); return e.id; };
const linea = (id) => { const ids = new Set([id]); let cambia = true; while (cambia) { cambia = false; for (const b of D.bichos.bichos) if ((ids.has(b.evoluciona_a) && !ids.has(b.id)) || (ids.has(b.id) && b.evoluciona_a && !ids.has(b.evoluciona_a))) { ids.add(b.id); ids.add(b.evoluciona_a); cambia = true; } } ids.delete(null); return ids; };
const INICIALES = new Set(R.inicio.iniciales.flatMap((i) => [...linea(i)]));

// completa el equipo hasta 6: los bichos más corrientes de las zonas visitadas, de tipos que aún no tiene
function completa(equipo, lugares) {
  const zonas = Object.keys(ENC).filter((k) => k !== '_info' && lugares.some((l) => k === l || k.startsWith(l) || l.startsWith(k)));
  const peso = {};
  for (const z of zonas) for (const [, Z] of Object.entries(ENC[z])) for (const [id, w] of Z.bichos || []) peso[id] = (peso[id] || 0) + w;
  const tiene = new Set(equipo.flatMap((m) => [...linea(m.id)]));
  const tipos = new Set(equipo.flatMap((m) => especie(m.id).tipos));
  const cand = Object.entries(peso).filter(([id]) => !tiene.has(id) && !INICIALES.has(id) && especie(id).rareza !== 'legendario').sort((a, b) => b[1] - a[1]).map(([id]) => id);
  const bajo = Math.min(...equipo.map((m) => m.nivel));
  const out = [...equipo];
  while (out.length < 6 && cand.length) {
    const i = Math.max(0, cand.findIndex((id) => !especie(id).tipos.some((t) => tipos.has(t))));
    const id = cand.splice(i, 1)[0];
    linea(id).forEach((x) => { const j = cand.indexOf(x); if (j >= 0) cand.splice(j, 1); });
    const nivel = Math.max(3, bajo - (out.length - equipo.length) - 1);
    const m = crearBicho(forma(id, nivel), nivel);
    especie(m.id).tipos.forEach((t) => tipos.add(t));
    out.push(m);
  }
  return out;
}

function prepara(t, base, ini, punto, cambios = {}) {
  const f = FOTOS[ini][punto];
  if (!f) throw new Error(`la simulación no tiene foto ${punto} para ${ini}`);
  const s = structuredClone(base);
  const eq = completa(f.equipo, s.lugares || []).map((m) => { curar(m); m.estado = null; return m; });
  s.equipo = eq;
  s.trastero = [];
  // la mochila: la de la partida, con lo que lleva el jugador normal de la simulación si es más
  for (const [k, n] of Object.entries(f.bag)) if (n > 0 && R.objetos[k]) s.bolsa[k] = Math.max(s.bolsa[k] || 0, n);
  // QA final: Agua de Valencia en todos los tramos (contra sueño y parálisis) y Llimonas de sobra en el 5 (legendarios)
  const extra = { 2: { agua_valencia: 4 }, 3: { agua_valencia: 5 }, 4: { agua_valencia: 6 }, 5: { agua_valencia: 8, llimona: 15 } }[t] || {};
  for (const [k, n] of Object.entries(extra)) s.bolsa[k] = Math.max(s.bolsa[k] || 0, n);
  // la plata, como mucho la del jugador normal (QA del tramo 2: la de los recorridos sobraba y no se gastaba)
  s.plata = Math.min(s.plata, f.plata);
  const ids = eq.flatMap((m) => [...linea(m.id)].filter((x) => x === m.id || especie(x).etapa < especie(m.id).etapa));
  s.vistos = [...new Set([...s.vistos, ...f.vistos, ...ids])];
  s.capturados = [...new Set([...s.capturados, ...eq.map((m) => m.id), ...f.capturas.filter((x) => s.vistos.includes(x))])];
  s.flags.miInicial = ini;
  s.flags.fredyEligio = ENT.ventaja[ini];
  s.facil = false;
  Object.assign(s, cambios);
  s.tramo = t;
  return s;
}

const out = new URL('public/aventura/tramos/', raiz);
mkdirSync(out, { recursive: true });
const escribe = (t, s) => { writeFileSync(new URL(`tramo${t}.json`, out), JSON.stringify(s)); console.log(`tramo ${t}: ${s.mapa} (${s.x},${s.y}) · ${s.medallas.length} medallas · ${s.equipo.map((m) => `${especie(m.id).nombre} ${m.nivel}`).join(', ')} · ${s.plata} de plata`); };

// tramo 2: al salir del gimnasio de Félix (2 medallas), con Brasilla
escribe(2, prepara(2, partida('acto1'), 'brasilla', 'felix', { segundos: 2 * 3600 }));
// tramo 3: al salir del gimnasio de Ra (4 medallas), con Anguileta
escribe(3, prepara(3, partida('tras_ra'), 'anguileta', 'ra', { segundos: 4 * 3600 }));
// tramo 4: de vuelta de Baleares (6 medallas), con Brasilla. La partida de al salir de Gregor más lo que cambian
// Breslavia y Baleares jugados (los recorridos de los viajes, VOLCADO=... : antes y después)
{
  const base = partida('tras_gregor');
  for (const v of ['v_bres', 'v_bal']) {
    const a = JSON.parse(readFileSync(`${SCR}/${v}_inicio.json`)), b = JSON.parse(readFileSync(`${SCR}/${v}_fin.json`));
    for (const [k, x] of Object.entries(b.flags)) if (JSON.stringify(a.flags[k]) !== JSON.stringify(x) && !/^(repelente|centroAntesViaje)$/.test(k)) base.flags[k] = x;
    for (const k of ['vencidos', 'vistos', 'capturados', 'lugares', 'recibidos']) base[k] = [...new Set([...(base[k] || []), ...(b[k] || []).filter((x) => !(a[k] || []).includes(x))])];
    for (const [k, n] of Object.entries(b.bolsa)) { const d = n - (a.bolsa[k] || 0); if (d > 0 && R.objetos[k]?.tipo !== 'bola') base.bolsa[k] = (base.bolsa[k] || 0) + d; }
  }
  base.flags.centroAntesViaje = null;
  const V = R.viajes.baleares.islas.valencia;
  Object.assign(base, { mapa: V.mapa, x: V.x, y: V.y, dir: V.dir || 'down' });
  escribe(4, prepara(4, base, 'brasilla', 'baleares', { segundos: 7 * 3600 }));
}
// tramo 5: campeón, después de los créditos (en casa), con Xufeta; la Sala de la fama con este equipo
{
  const s = prepara(5, partida('campeon'), 'xufeta', 'campeon', { segundos: 12 * 3600 });
  (s.fama || []).forEach((e) => { e.equipo = s.equipo.map((m) => ({ id: m.id, nivel: m.nivel, mote: m.mote || null })); });
  escribe(5, s);
}
if (!existsSync(new URL('tramo1.json', out))) { /* el 1 es una partida nueva: no lleva fichero */ }
