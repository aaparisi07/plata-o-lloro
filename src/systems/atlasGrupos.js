// El grupo de cada gráfico de public/assets (lo que se baja junto), por su ruta. Lo usan el generador de los
// atlas (scripts/atlas.mjs) y el juego, para cargar al arrancar solo lo que hace falta (docs/aventura-carga.md):
//   inicio: el título y el kit de la interfaz · mundo: personajes, piezas de los mapas, objetos e iconos
//   caras: retratos y entrenadores · combate: bichos de frente y de espaldas, fondos de combate
//   intro, tienda, evolucion: las ilustraciones grandes de esas pantallas (sueltas, no van en atlas)
//   noche: lo del modo noche (y lo que comparte con la Aventura: hojas de 16×32, casillas, edificios y objetos) · brillante: los bichos brillantes (solo cuando sale uno)
// los edificios y objetos que pinta también el mapa de la noche (systems/map.js los carga al arrancar)
export const MAP_IMAGES = [
  'edificios/teu_lloc', 'edificios/bar_santi', 'edificios/chino_carpa', 'edificios/mini_rioja', 'edificios/tkedas',
  'edificios/casal_falla', 'edificios/escudo_falla', 'edificios/estanco', 'edificios/friends', 'edificios/club_birra',
  'edificios/chalet_casa',
  'objetos/arbol', 'objetos/banco', 'objetos/barbacoa', 'objetos/coche_blanco', 'objetos/coche_gris', 'objetos/coche_rojo',
  'objetos/contenedor_azul', 'objetos/contenedor_verde', 'objetos/farola', 'objetos/futbolin', 'objetos/i20',
  'objetos/mesa_sombrilla', 'objetos/moto', 'objetos/palmera', 'objetos/papelera', 'objetos/seto', 'objetos/tumbonas',
];
export const GRUPOS = ['inicio', 'mundo', 'caras', 'combate', 'noche', 'brillante'];
export function grupoDe(rel) {
  if (/^(titulo|ui)\//.test(rel)) return 'inicio';
  if (/^escenas\/intro_/.test(rel)) return 'intro';
  if (/^escenas\/tienda_/.test(rel)) return 'tienda';
  if (/^escenas\/evolucion_/.test(rel)) return 'evolucion';
  if (/^escenas\//.test(rel)) return 'escenas';
  // los tres iniciales de frente salen en el título de la Aventura (saltando en la plaza): van con lo del título
  // (QA Muse, tramo 3: con la caché vacía eran tres cuadrados negros junto a «Continuar»)
  if (/^bichos\/frente\/(brasilla|anguileta|xufeta)\.png$/.test(rel)) return 'inicio';
  if (/^(retratos|entrenadores)\//.test(rel)) return 'caras';
  if (/^bichos\/brillante\//.test(rel)) return 'brillante';
  if (/^(bichos\/(frente|espalda)|fondos_combate)\//.test(rel)) return 'combate';
  if (/^sprites\/personajes32\//.test(rel)) return 'mundo';
  // (sprites/personajes: las hojas de 16×32, que usa también la noche al arrancar: van con lo de la noche, que es poco)
  if (MAP_IMAGES.includes(rel.replace(/\.png$/, ''))) return 'noche';
  if (/^(sprites|tiles|espaldas|fondos)\//.test(rel) || (/^[^/]+\.png$/.test(rel) && !/^mapa_valencia/.test(rel))) return 'noche';
  return 'mundo'; // exterior, interiores, edificios, objetos, efectos, anim, bichos/icono, mapa_valencia...
}
