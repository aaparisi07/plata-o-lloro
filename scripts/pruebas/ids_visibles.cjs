// QA final, punto 17 (docs/aventura-qa-final.md): ningún ID interno en pantalla. Cada mapa de mapas_aventura.json
// tiene su nombre en ui_aventura.json > mapas (lo usan el guardado, las señales, la placa de las puertas, el banner
// y el objetivo), y ninguno se parece a un ID (MAYÚSCULAS_CON_GUION, números pegados como «micalet3»).
// Sin navegador. Uso: node scripts/pruebas/ids_visibles.cjs
const { readFileSync } = require('node:fs');
const path = require('node:path');
const R = path.join(__dirname, '../../src/data/historia/');
const M = JSON.parse(readFileSync(R + 'mapas_aventura.json')).mapas;
const U = JSON.parse(readFileSync(R + 'ui_aventura.json'));
let fallos = 0;
const ok = (c, m) => { console.log(`${c ? 'OK   ' : 'FALLA'} ${m}`); if (!c) fallos++; };
const sin = Object.keys(M).filter((id) => !U.mapas[id]);
ok(!sin.length, `todos los mapas tienen nombre visible (${Object.keys(M).length} mapas) ${sin.join(', ')}`);
const raros = Object.entries(U.mapas).filter(([, n]) => typeof n !== 'string' || /_|[a-z]\d$/.test(n) || /^[a-z_]+\d*$/.test(n));
ok(!raros.length, `ningún nombre parece un ID ${raros.map((r) => r.join('=')).join(', ')}`);
// los textos de los grupos de chat y la pausa no llevan ids de mapa sin traducir
const G = readFileSync(R + 'grupo_chat.json', 'utf8');
const ids = Object.keys(M).filter((id) => /_|\d/.test(id) && new RegExp(`"[^"]*\\b${id}\\b[^"]*"`).test(G.replace(/"(mapa|destino|a|id|lugar|en|si_mapa)": *"[^"]*"/g, '')));
ok(!ids.length, `el chat no enseña ids de mapa ${ids.join(', ')}`);
console.log(fallos ? `IDS VISIBLES: ${fallos} FALLOS` : 'IDS VISIBLES OK');
process.exit(fallos ? 1 : 0);
