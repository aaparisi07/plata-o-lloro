// Intercambio de bichos entre amigos por código, sin servidor (docs: prompt de mejoras, punto 8).
// Código: 'BIX1' + 'z' (comprimido) o 'j' + '.' + base64url + '.' + control FNV-1a (como el de exportar partida).
// Dentro va el bicho: especie, mote, nivel, exp, ataques, brillante, entrenador original y un id único.
// Un mismo código no se puede recibir dos veces en la misma partida (av.recibidos guarda los id).
import { especie, ataque, crearBicho, expDeNivel, curar, maxPs } from './bichos.js';
import { av, fnv, b64, unb64, pasa, puedeComprimir } from './aventura.js';

const PREFIJO = 'BIX1';

export async function codigoDe(m) {
  const id = `${m.uid || 'x'}-${Date.now().toString(36)}-${Math.floor(Math.random() * 1e6).toString(36)}`;
  const datos = {
    e: m.id, m: m.mote || null, n: m.nivel, x: m.exp, a: m.ataques.map((a) => a.id),
    s: !!m.brillante, o: m.ot || av.prota.nombre, id,
  };
  let bytes = new TextEncoder().encode(JSON.stringify(datos)), modo = 'j';
  if (puedeComprimir()) { try { bytes = await pasa(bytes, CompressionStream); modo = 'z'; } catch { /* sin comprimir */ } }
  const cuerpo = b64(bytes);
  return `${PREFIJO}${modo}.${cuerpo}.${fnv(cuerpo)}`;
}

// devuelve { m } con el bicho listo para recibir o { error: 'formato'|'control'|'especie'|'nivel'|'repetido' }
export async function leerCodigo(texto) {
  const t = String(texto || '').replace(/\s+/g, '');
  const r = /^BIX1([zj])\.([A-Za-z0-9_-]+)\.([0-9a-z]+)$/.exec(t);
  if (!r) return { error: 'formato' };
  if (fnv(r[2]) !== r[3]) return { error: 'control' };
  let d;
  try {
    let bytes = unb64(r[2]);
    if (r[1] === 'z') { if (!puedeComprimir()) return { error: 'formato' }; bytes = await pasa(bytes, DecompressionStream); }
    d = JSON.parse(new TextDecoder().decode(bytes));
  } catch { return { error: 'formato' }; }
  if (!d || typeof d !== 'object' || typeof d.id !== 'string') return { error: 'formato' };
  if (!especie(d.e)) return { error: 'especie' };
  const n = Number(d.n);
  if (!Number.isInteger(n) || n < 1 || n > 100) return { error: 'nivel' };
  if (av.recibidos?.includes(d.id)) return { error: 'repetido' };
  const m = crearBicho(d.e, n);
  // ataques que existen (si no queda ninguno, los suyos de ese nivel)
  const ats = (Array.isArray(d.a) ? d.a : []).filter((a) => typeof a === 'string' && ataque(a)).slice(0, 4);
  if (ats.length) m.ataques = ats.map((a) => ({ id: a, pp: ataque(a).pp }));
  const x = Number(d.x);
  m.exp = Number.isFinite(x) ? Math.min(Math.max(x, expDeNivel(n)), expDeNivel(n + 1) - 1) : expDeNivel(n);
  if (typeof d.m === 'string' && d.m.trim()) m.mote = d.m.trim().slice(0, 12);
  if (d.s) m.brillante = true;
  m.ot = typeof d.o === 'string' && d.o.trim() ? d.o.trim().slice(0, 12) : '?';
  curar(m);
  m.ps = maxPs(m);
  return { m, id: d.id };
}
