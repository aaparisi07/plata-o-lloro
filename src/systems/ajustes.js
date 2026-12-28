// AJUSTES y el aviso de instalar. Van en HTML por encima del juego, no en el lienzo: hay que pegar texto, y el móvil
// solo deja copiar e instalar desde un toque de verdad en un botón.
import { data } from '../data/index.js';
import { input } from './input.js';
import { fmt } from './battle.js';
import { app, comoSeInstala, instala, avisoVisto } from './app.js';
import { exporta, leeCodigo, importa, resumen, loDeAqui } from './copia.js';

let capa = null, reloj = null;
export const panelAbierto = () => !!capa;

export function cierraPanel() {
  clearInterval(reloj);
  capa?.remove();
  capa = null;
  input.consume();
  input.quieta();
}

function el(tag, txt, clase) {
  const n = document.createElement(tag);
  if (txt) n.textContent = txt;
  if (clase) n.className = clase;
  return n;
}
function boton(txt, f, clase = '') {
  const b = el('button', txt, clase);
  b.type = 'button';
  b.addEventListener('click', f);
  return b;
}

function pon(titulo, ...nodos) {
  if (!capa) {
    capa = el('div', '', 'panel');
    capa.setAttribute('role', 'dialog');
    // las teclas de aquí no llegan al juego
    for (const t of ['keydown', 'keyup']) capa.addEventListener(t, (e) => { e.stopPropagation(); if (t === 'keydown' && e.key === 'Escape') cierraPanel(); });
    document.body.append(capa);
  }
  clearInterval(reloj);
  const caja = el('div', '', 'caja');
  caja.append(el('h2', titulo), ...nodos.filter(Boolean));
  capa.replaceChildren(caja);
  capa.setAttribute('aria-label', titulo);
  capa.tabIndex = -1;
  capa.focus({ preventScroll: true });
}
const fila = (...b) => { const f = el('div', '', 'fila'); f.append(...b); return f; };

// ---------- instalar ----------
function pasosInstalar() {
  const T = data.app.aviso, c = comoSeInstala();
  if (c === 'boton') return [el('p', T.android)];
  if (c === 'menu') return [el('p', T.otro)];
  const ol = el('ol');
  T.iphone.forEach((t) => ol.append(el('li', t)));
  return [c === 'iphone' && el('p', T.iphoneOtro), ol, el('p', T.iphonePartida, 'ojo')];
}

export function abreInstalar(alCerrar = cierraPanel) {
  const T = data.app.aviso;
  avisoVisto();
  pon(T.titulo, ...pasosInstalar(), comoSeInstala() === 'boton'
    ? fila(boton(T.instalar, () => { instala(); alCerrar(); }, 'si'), boton(T.luego, alCerrar))
    : fila(boton(T.vale, alCerrar, 'si')));
}

// ---------- ajustes ----------
export function abreAjustes() {
  const T = data.app, P = T.partida, I = T.app;
  const conex = el('p', '', 'suave'), ya = comoSeInstala() === 'ya';
  const pinta = () => {
    conex.textContent = (app.lista ? I.listo : app.progreso ? fmt(I.bajando, { p: Math.floor(app.progreso * 100) }) : I.no) + (app.version ? ` ${fmt(I.version, { v: app.version })}.` : '');
  };
  pinta();
  pon(T.titulo,
    el('h3', P.titulo), el('p', P.que), fila(boton(P.exportar, abreExportar), boton(P.importar, () => abreImportar())),
    el('h3', I.titulo), ya ? el('p', I.instalada) : fila(boton(I.instalar, () => abreInstalar(abreAjustes))), conex,
    fila(boton(T.cerrar, cierraPanel, 'si')));
  reloj = setInterval(pinta, 500);
}

async function abreExportar() {
  const T = data.app, P = T.partida;
  const codigo = await exporta(); // antes de enseñarlo: al copiar no se puede esperar, el móvil no dejaría
  const t = el('textarea');
  t.readOnly = true; t.value = codigo; t.rows = 5;
  t.setAttribute('aria-label', P.exportarTxt);
  const dice = el('p', '', 'dice');
  dice.setAttribute('aria-live', 'polite');
  const copia = async () => {
    let ok = false;
    try { await navigator.clipboard.writeText(codigo); ok = true; } catch {
      t.focus(); t.setSelectionRange(0, codigo.length);
      try { ok = document.execCommand('copy'); } catch { /* a mano */ }
    }
    dice.textContent = ok ? P.copiado : P.copiaMano;
  };
  pon(P.exportar, el('p', P.exportarTxt), t, fila(boton(P.copiar, copia, 'si')), dice, fila(boton(T.volver, abreAjustes)));
}

function abreImportar(texto = '') {
  const T = data.app, P = T.partida;
  const t = el('textarea');
  t.rows = 5; t.value = texto; t.placeholder = 'POL1…';
  t.autocapitalize = 'off'; t.spellcheck = false; t.setAttribute('autocorrect', 'off'); t.setAttribute('aria-label', P.importarTxt);
  const dice = el('p', '', 'dice mal');
  dice.setAttribute('role', 'alert');
  const error = (e) => { dice.textContent = P.errores[e.tipo] || P.errores.roto; };
  const carga = async () => {
    let o;
    try { o = await leeCodigo(t.value); } catch (e) { error(e); return; }
    pon(P.importar, el('p', fmt(P.seguro, { trae: resumen(o), hay: resumen(loDeAqui()) }), 'lineas'), dice, fila(
      boton(P.si, () => {
        try { importa(o); } catch (e) { error(e); return; }
        pon(P.importar, el('p', P.hecho));
        setTimeout(() => location.reload(), 600);
      }, 'si'),
      boton(P.no, () => abreImportar(t.value)),
    ));
    dice.textContent = '';
  };
  pon(P.importar, el('p', P.importarTxt), t, dice, fila(boton(P.cargar, carga, 'si'), boton(T.volver, abreAjustes)));
}
