// Repaso general: TODOS los textos de la Aventura (src/data/historia/*.json menos los mapas), paginados con la caja de
// diálogo de verdad, en el iPhone 13 y a 360 px. Es textos_fase11.cjs sin quedarse con lo nuevo de la fase 11.
// Uso: node scripts/pruebas/textos_aventura.cjs
process.env.TODOS = '1';
require('./textos_fase11.cjs');
