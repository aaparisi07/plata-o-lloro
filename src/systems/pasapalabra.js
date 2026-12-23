// Lógica del Pasapalabra sin Phaser (docs/minijuegos.md, sección 5): elegir el rosco y comparar respuestas.
// Las preguntas están en src/data/pasapalabra.json.

// Para comparar: mayúsculas, sin tildes (la Ñ sigue siendo Ñ) y sin espacios, guiones ni apóstrofos.
export function normalize(s) {
  return String(s)
    .toUpperCase()
    .replace(/Ñ/g, '\u0001')
    .normalize('NFD').replace(/[\u0300-\u036f]/g, '')
    .replace(/\u0001/g, 'Ñ')
    .replace(/[\s\-‐‑–—'’`´.]/g, '');
}

export function levenshtein(a, b) {
  const m = a.length, n = b.length;
  let prev = Array.from({ length: n + 1 }, (_, j) => j);
  for (let i = 1; i <= m; i++) {
    const cur = [i];
    for (let j = 1; j <= n; j++) cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    prev = cur;
  }
  return prev[n];
}

// Las palabras que cuentan de una respuesta de varias: ni artículos ni preposiciones ni las genéricas
const VACIAS = new Set(['EL', 'LA', 'LOS', 'LAS', 'UN', 'UNA', 'DE', 'DEL', 'Y', 'EN', 'A', 'AL', 'LO', 'ELS', 'LES', 'I', 'L', 'D', 'MINI', 'BAR', 'BEACH']);
const palabras = (s) => String(s).split(/[\s'’\-]+/).map(normalize).filter((w) => w && !VACIAS.has(w));

// ¿Vale la respuesta? Cualquiera de la lista; con 6 letras o más se perdona 1 letra mal.
// Si la buena tiene varias palabras, vale decir solo la principal: la que cumple lo de la letra ("Agua" por
// "Agua de Valencia"). También vale con el artículo delante ("el Rioja"). q = { letra, tipo } de la pregunta.
export function isRight(answer, valid, q = null, tolerance = { from: 6, max: 1 }) {
  if (!normalize(answer)) return false;
  const casi = (a, b) => a === b || (b.length >= tolerance.from && levenshtein(a, b) <= tolerance.max);
  const suyas = palabras(answer);
  const L = q && normalize(q.letra);
  if (suyas.length && valid.some((v) => {
    const v2 = palabras(v);
    if (casi(suyas.join(''), v2.join(''))) return true;
    if (v2.length < 2 || !L) return false;
    // todas las que dices son de la respuesta, y una de ellas es la de la letra
    return suyas.every((w) => v2.some((x) => casi(w, x)))
      && suyas.some((w) => (q.tipo === 'contiene' ? w.includes(L) : w.startsWith(L)));
  })) return true;
  const a = normalize(answer);
  return valid.some((v) => {
    const b = normalize(v);
    if (a === b) return true;
    return b.length >= tolerance.from && levenshtein(a, b) <= tolerance.max;
  });
}

// Una pregunta al azar por letra, en el orden del JSON.
export function makeRosco(data, rnd = Math.random) {
  return data.letras.map(({ letra, preguntas }) => {
    const q = preguntas[Math.floor(rnd() * preguntas.length)];
    return { letra, tipo: q.tipo, pista: q.pista, respuestas: q.respuestas, estado: 'pendiente' };
  });
}

// La siguiente letra pendiente después de i (dando la vuelta); -1 si no queda ninguna.
export function nextPending(rosco, i) {
  for (let k = 1; k <= rosco.length; k++) {
    const j = (i + k) % rosco.length;
    if (rosco[j].estado === 'pendiente') return j;
  }
  return -1;
}
