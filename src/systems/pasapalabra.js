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

// ¿Vale la respuesta? Cualquiera de la lista; con 6 letras o más se perdona 1 letra mal.
export function isRight(answer, valid, tolerance = { from: 6, max: 1 }) {
  const a = normalize(answer);
  if (!a) return false;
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
