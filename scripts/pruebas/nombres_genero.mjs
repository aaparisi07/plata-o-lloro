// Bug 10: el nombre de cada entrenador de la Aventura cuadra con el dibujo de su clase (chico o chica),
// salvo la broma de Sergio (una runner), que sale una sola vez en todo el juego.
// node scripts/pruebas/nombres_genero.mjs
import { readFileSync, readdirSync } from 'node:fs';
const dir = new URL('../../src/data/historia/', import.meta.url);
const E = JSON.parse(readFileSync(new URL('entrenadores_aventura.json', dir))).entrenadores;
// dibujo de cada clase (mirado en public/assets/entrenadores/): 'm' chico/hombre, 'f' chica/mujer
const DIBUJO = {
  clase_abuela: 'f', clase_benjamin_defensa: 'f', clase_benjamin_delantero: 'm', clase_benjamin_portero: 'm', clase_camarero: 'm',
  clase_chaval: 'm', clase_dj: 'm', clase_estudiante: 'm', clase_estudiante_dormido: 'm', clase_estudiante_pijama: 'f',
  clase_fallera: 'f', clase_fallera_mayor: 'f', clase_fallero: 'm', clase_fallero_directiva: 'm', clase_futbolista: 'm',
  clase_labrador: 'm', clase_labradora: 'f', clase_madre_parque: 'f', clase_musico: 'm', clase_padre_carrito: 'm',
  clase_pescador: 'm', clase_pescador_bota: 'm', clase_pescador_veterano: 'm', clase_pescadora: 'f', clase_rapero: 'm',
  clase_recluta_reformado: 'm', clase_recluta_visto: 'm', clase_runner: 'f', clase_runner_medalla: 'f', clase_socorrista: 'f',
  clase_turista: 'm', ruta_director_banda: 'm', ruta_faller: 'm', ruta_fallera: 'f', ruta_labrador_futbolin: 'm',
};
const CHICA = new Set(['Amparo', 'Pepica', 'Noa', 'Laura', 'Clara', 'Marina', 'Lucía', 'Rosa', 'Lola', 'Pepa', 'Nuria', 'Sara', 'Raquel', 'Carla', 'Inma', 'Xelo', 'Lotte']);
const CHICO = new Set(['Leo', 'Hugo', 'Dani', 'Paco', 'Pau', 'Jaume', 'DJ Nando', 'Marc', 'Rubén', 'Pepe', 'Vicent', 'Iker', 'Toni', 'Salva', 'Batiste', 'Nelo',
  'Quique', 'Pep', 'Jordi', 'Ximo', 'MC Quique', 'Kevin', 'Recluta', 'Sergi', 'Sergio', 'Álex', 'Nacho', 'Hans', 'Jean', 'Rafa', 'Lluís', 'Carles', 'Martí', 'Xavi', 'Lars']);
const BROMA = 'Me llamo Sergio, sí. Mi madre quería un Sergio y le dio igual todo lo demás.';
let fallos = 0;
const mal = [];
for (const [id, t] of Object.entries(E)) {
  const g = DIBUJO[t.sprite];
  if (!g) continue; // personajes con nombre propio (líderes, Alto Mando, Fredy...): su dibujo es el suyo
  const n = CHICA.has(t.nombre) ? 'f' : CHICO.has(t.nombre) ? 'm' : null;
  if (!n) { console.log(`FALLA ${id}: nombre "${t.nombre}" sin clasificar (añádelo a CHICA o CHICO)`); fallos++; continue; }
  if (n !== g) mal.push(`${id} (${t.clase} ${t.nombre}, dibujo de ${g === 'f' ? 'chica' : 'chico'})`);
}
const ok = (n, c, x = '') => { console.log((c ? 'OK    ' : 'FALLA ') + n + (x ? '  ' + x : '')); if (!c) fallos++; };
ok('solo hay un nombre que no pega con su dibujo, el de la broma', mal.length === 1 && mal[0].startsWith('runner_r4a'), mal.join('; '));
let veces = 0;
for (const f of readdirSync(dir)) if (f.endsWith('.json')) veces += readFileSync(new URL(f, dir), 'utf8').split(BROMA).length - 1;
const U = JSON.parse(readFileSync(new URL('ui_aventura.json', dir))).entrenadores;
ok('la broma de Sergio sale una sola vez y la dice él', veces === 1 && U.runner_r4a.reto.includes(BROMA) && E.runner_r4a.nombre === 'Sergio', `${veces} veces`);
console.log(fallos ? 'BUG10 FALLA' : 'BUG10 OK');
process.exit(fallos ? 1 : 0);
