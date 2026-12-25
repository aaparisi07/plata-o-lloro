// Repaso general, tramo 5: el post-juego, jugado de verdad desde la partida que deja recorrido_liga.cjs
// (partidas/campeon.json): la Sala de la fama (desde el carnet del móvil), las 8 revanchas (Marz, Félix, Juan, Ra,
// Joseja, Gregor, Villa y Alvarito: "¿revancha?", el combate y "hoy ya no" si vuelves a hablar), los cuatro legendarios
// (el Micalet en el campanario, Tirant en Riba-roja, la Dama en el palmeral de la Ruta 1 y la Senyora pescando en la
// luz del lago) capturados con lo que se compra en la tienda, y que con el título y las 8 revanchas se abre la terraza
// de Fu (el grupo entero; sus diez combates los juega recorrido_grupo.cjs).
// La captura de un legendario es difícil (ratio 3): se baja la vida con el ataque más flojo y se tiran Llimones (y la
// Taronja d'Or de la Liga, que no falla). Como en los otros tramos, el equipo sube de nivel (subeNivel) y aquí también
// se le da plata para comprar Llimones, como si la hubieras ganado: es lo único que no se juega.
// Uso: node scripts/pruebas/recorrido_postjuego.cjs
const path = require('path');
const { jugador } = require('./jugar.cjs');
const comun = require('./recorrido_comun.cjs');
(async () => {
  // DESDE=legendarios empieza en la partida guardada tras las revanchas y hace solo los legendarios
  // (y SOLO=dama_elx, solo ese legendario)
  const soloLeg = process.env.DESDE === 'legendarios';
  const T = await comun.desde(soloLeg ? 'postjuego_revanchas' : 'campeon');
  const p = T.p, J = jugador(T);
  const { ok, fin, revisaMapa, foto, subeNivel, objetos, vistos, guardaAqui } = comun(T, J, 'POSTJUEGO');
  const llega = async (m) => { if (!vistos.has(m)) { vistos.add(m); await revisaMapa(m); } };
  const viaja = (m, o = {}) => J.viaja(m, { alLlegar: llega, ...o });
  const vencidos = () => T.ev(() => [...window.__av.vencidos]);
  const flag = (k) => T.ev((k) => window.__av.flags[k], k);
  const escenas = () => T.scenes();
  ok('se empieza de campeón', !!(await flag('campeon')), JSON.stringify(await J.estado()));
  await subeNivel(70);
  if (!soloLeg) {
  // 1. la Sala de la fama, desde el carnet (B → CARNET → ARRIBA)
  await T.k('Escape', 1, 700);
  // el móvil es una rejilla de apps (cols × filas): ir a la del carnet
  for (let i = 0; i < 12; i++) {
    const q = await T.ev(() => { const s = window.__game.scene.getScene('AvPause'); return { sel: s.sel, cols: s.cols, obj: s.apps.indexOf('carnet') }; });
    if (q.sel === q.obj) break;
    if (Math.floor(q.sel / q.cols) !== Math.floor(q.obj / q.cols)) await T.k('ArrowDown', 1, 250); else await T.k('ArrowRight', 1, 250);
  }
  await T.k('Enter', 1, 800);
  await T.k('ArrowUp', 1, 800);
  const fama = await T.ev(() => { const s = window.__game.scene.getScene('AvFama'); return s?.sys.isActive() ? s.lista.length : -1; });
  ok('la Sala de la fama, desde el carnet, con tu equipo', fama === 1, String(fama));
  await foto('post_fama');
  for (let i = 0; i < 4 && (await escenas()) !== 'AvWorld'; i++) await T.k('Escape', 1, 500);
  // 2. las 8 revanchas
  const REV = [['gimnasio', 'marz', null], ['gimnasio_felix', 'felix', 'felixLider'], ['gimnasio_juan', 'juan', 'juanLider'], ['gimnasio_ra', 'ra', 'raLider'], ['torre_joseja', 'joseja', 'josejaLider'], ['gimnasio_gregor', 'gregor', 'gregorLider'], ['gimnasio_villa', 'villa', 'villaLider'], ['gimnasio_alvarito', 'alvarito', 'alvaritoLider']];
  const hoy = () => T.ev(() => new Date().toDateString());
  for (const [mapa, lider, npc] of REV) {
    await viaja(mapa);
    const habla = async () => {
      if (npc) return J.habla(npc);
      // Marz no es un NPC normal: se le habla en su sitio del gimnasio
      const m = await T.ev(() => { const w = window.__game.scene.getScene('AvWorld'); return w.marz ? [w.marz.x, w.marz.y] : null; });
      if (!m) return null;
      await J.anda([[m[0], m[1] + 1], [m[0] - 1, m[1]], [m[0] + 1, m[1]], [m[0], m[1] - 1]]); await J.mira(m[0], m[1]);
      const n0 = J.lineas.length; await T.k('Enter', 1, 400); await J.resuelve(); return J.lineas.slice(n0);
    };
    // si pierdes, despiertas en el centro: curar, volver y otra vez
    for (let i = 0; i < 4 && (await flag(`rev_${lider}`)) !== (await hoy()); i++) {
      if ((await J.estado()).mapa !== mapa) { await subeNivel(75 + 3 * i); await viaja(mapa); }
      await habla();
    }
    // la victoria se apunta con la fecha (y sale de vencidos para poder repetirla otro día)
    ok(`revancha de ${lider}`, (await flag(`rev_${lider}`)) === (await hoy()) && !(await vencidos()).includes(`rev_${lider}`), JSON.stringify([await flag(`rev_${lider}`), J.lineas.slice(-2)]));
    const l2 = await habla();
    ok(`${lider}: hoy ya no hay otra`, J.combates >= 0 && (l2 || []).length > 0 && !(await escenas()).includes('AvBattle'));
  }
  // 3. el grupo entero: con el título y las 8 revanchas, al entrar en Marxalenes se abre la terraza de Fu
  await viaja('marxalenes');
  ok('el reto del grupo entero se abre', !!(await flag('grupoReto')));
  await viaja('terraza_fu');
  ok('la terraza de Fu está abierta', (await J.estado()).mapa === 'terraza_fu');
  await viaja('marxalenes');
  await guardaAqui(path.join(__dirname, 'partidas/postjuego_revanchas.json'));
  }
  // 4. los cuatro legendarios: buscar, debilitar y capturar
  // la captura la hace J.captura: cada habla/resuelve de los legendarios le pasa el combate (alCombate)
  const alCombate = () => J.captura({ pegar: true });
  const captura = async (abre) => { await abre(); await J.resuelve({ alCombate }); };
  const compra = async (n) => {
    // plata como si la hubieras ganado, y Llimones en la tienda del estanco
    await T.ev((n) => { window.__av.plata = Math.max(window.__av.plata, n * 120 + 500); }, n);
    await viaja('estanco');
    const id = 'estanquero';
    const l0 = await T.ev(() => window.__av.bolsa.llimona || 0);
    await J.habla(id, { overlay: async (s) => {
      if (s !== 'AvShop') return 'salir';
      // (la tienda nueva: «¿Cuántas?» y «¿Seguro?», con J.compra)
      await J.compra('llimona', Math.min(n, 99));
      await T.k('Escape', 1, 500);
    } });
    return (await T.ev(() => window.__av.bolsa.llimona || 0)) - l0;
  };
  ok('se compran Llimones en el estanco', (await compra(99)) > 0, JSON.stringify(await objetos()));
  const LEG = [
    ['micalet', 'micalet3', async () => { await viaja('micalet3'); await J.habla('leg_micalet', { alCombate }); }],
    ['tirant', 'ribaroja', async () => { await viaja('ribaroja'); await J.habla('leg_tirant', { alCombate }); }],
    ['dama_elx', 'palmeral', async () => { await viaja('palmeral'); await J.habla('leg_dama_elx', { alCombate }); }],
    ['senyora_albufera', 'albufera', async () => {
      await viaja('albufera');
      const L = await T.ev(() => window.__AV.mapas.mapas.albufera.luzSenyora);
      // desde la punta del muelle, mirando al agua de delante de la luz
      await J.anda(L[0], L[1] + 2); await J.mira(L[0], L[1] + 1);
      await T.k('Enter', 1, 400);
      // con la Canya y la Barca pregunta qué haces: pescar
      for (let i = 0; i < 80; i++) {
        if ((await escenas()).includes('AvBattle')) return;
        const f = await T.ev(() => window.__game.scene.getScene('AvWorld').pesca?.fase);
        if (f === 'pica') { await T.k('Enter', 1, 300); continue; }
        if ((await escenas()).includes('Dialog')) await T.k('Enter', 1, 300); else await p.waitForTimeout(80);
      }
    }],
  ];
  for (const [id, mapa, abre] of LEG.filter(([id]) => !process.env.SOLO || process.env.SOLO === id)) {
    let tumbado = 0;
    for (let v = 0; v < 8 && (await flag(`leg_${id}`)) !== 'capturado'; v++) {
      if ((await T.ev(() => window.__av.bolsa.llimona || 0)) < 30) await compra(99);
      await J.guarda();
      // desde el QA del tramo 2 el juego se guarda solo al acabar cada combate: la partida de antes del combate ya no
      // está en el móvil, así que la prueba se queda una copia (lo que haría quien exporta la partida antes)
      const copia = await T.ev(() => localStorage.getItem('pol-historia-aventura'));
      await captura(abre);
      // si se debilita (por un golpe de más, o por el retroceso cuando se queda sin PP), se va hasta la próxima Liga:
      // volver a la partida de antes del combate y volver a intentarlo
      if (typeof (await flag(`leg_${id}`)) === 'number') {
        tumbado++;
        await T.ev((c) => localStorage.setItem('pol-historia-aventura', c), copia);
        await J.recargaGuardada();
      }
    }
    if (tumbado) console.log(`      (${id}: debilitado ${tumbado} vez/veces; recargada la partida y vuelta a intentar)`);
    ok(`legendario ${id}: encontrado y capturado`, (await flag(`leg_${id}`)) === 'capturado' && (await T.ev((id) => window.__av.capturados.includes(id), id)), JSON.stringify([await flag(`leg_${id}`), J.lineas.slice(-2)]));
    const desaparece = await T.ev(() => window.__game.scene.getScene('AvWorld').actors.some((a) => a.def?.accion === 'legendario' && a.sprite?.visible !== false));
    if (mapa !== 'albufera') ok(`${id}: ya no está en su sitio`, !desaparece);
  }
  await viaja('marxalenes');
  await guardaAqui(path.join(__dirname, 'partidas/postjuego.json'));
  await foto('post_fin');
  if (J.log.length) console.log('      ' + J.log.filter((l) => /derrota/.test(l)).join('\n      '));
  await fin();
})();
