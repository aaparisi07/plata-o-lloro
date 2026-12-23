// Ninguna pantalla hace zoom ni mueve la página (src/systems/sinZoom.js). iPhone 13 emulado:
// doble toque y pellizco de verdad (CDP: Input.dispatchTouchEvent y Input.synthesizePinchGesture) en el mapa,
// en un combate y en el minijuego de karts de Asturias. Después de cada gesto, window.visualViewport.scale = 1
// y la página no se ha movido. Además, con eventos sintéticos: el doble toque, el pellizco, los gestos de Safari,
// el dblclick, Control+rueda, Control +/−/0 y AvPág/RePág/espacio/flechas salen cancelados, y en un <input> no.
const { partida, DIR } = require('./lib.cjs');
(async () => {
  const T = await partida({}, 20);
  const cdp = await T.p.context().newCDPSession(T.p);
  const box = await T.p.evaluate(() => { const r = document.querySelector('#game canvas').getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; });
  const toque = async (x, y) => {
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y }] });
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  };
  const estado = () => T.ev(() => ({ scale: window.visualViewport.scale, sx: window.scrollX, sy: window.scrollY }));
  const sinteticos = () => T.ev(() => {
    const c = document.querySelector('#game canvas'), r = {};
    const tq = (type, n) => { const ts = Array.from({ length: n }, (_, i) => new Touch({ identifier: i, target: c, clientX: 100 + i * 40, clientY: 200 }));
      const e = new TouchEvent(type, { touches: type === 'touchend' ? [] : ts, changedTouches: ts, bubbles: true, cancelable: true }); c.dispatchEvent(e); return e.defaultPrevented; };
    tq('touchstart', 1); tq('touchend', 1); tq('touchstart', 1); r.dobleToque = tq('touchend', 1);
    r.pellizco = tq('touchmove', 2);
    r.gesto = ['gesturestart', 'gesturechange', 'gestureend'].every((t) => { const e = new Event(t, { bubbles: true, cancelable: true }); c.dispatchEvent(e); return e.defaultPrevented; });
    const dc = new MouseEvent('dblclick', { bubbles: true, cancelable: true }); c.dispatchEvent(dc); r.dblclick = dc.defaultPrevented;
    const wh = new WheelEvent('wheel', { ctrlKey: true, deltaY: -50, bubbles: true, cancelable: true }); c.dispatchEvent(wh); r.ctrlRueda = wh.defaultPrevented;
    r.ctrlTeclas = ['+', '-', '0'].every((key) => { const e = new KeyboardEvent('keydown', { key, ctrlKey: true, bubbles: true, cancelable: true }); document.body.dispatchEvent(e); return e.defaultPrevented; })
      && ['+', '-', '0'].every((key) => { const e = new KeyboardEvent('keydown', { key, metaKey: true, bubbles: true, cancelable: true }); document.body.dispatchEvent(e); return e.defaultPrevented; });
    r.teclasScroll = ['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' ', 'PageUp', 'PageDown'].every((key) => { const e = new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true }); document.body.dispatchEvent(e); return e.defaultPrevented; });
    // en una caja de texto, el doble toque y las teclas siguen funcionando
    const inp = document.createElement('input'); document.body.appendChild(inp);
    const ti = (type) => { const t = new Touch({ identifier: 9, target: inp, clientX: 10, clientY: 10 }); const e = new TouchEvent(type, { touches: [], changedTouches: [t], bubbles: true, cancelable: true }); inp.dispatchEvent(e); return e.defaultPrevented; };
    ti('touchend'); r.inputLibre = !ti('touchend');
    const ki = new KeyboardEvent('keydown', { key: ' ', bubbles: true, cancelable: true }); inp.dispatchEvent(ki); r.inputLibre &&= !ki.defaultPrevented;
    r.inputLetra = getComputedStyle(inp).fontSize; inp.remove();
    return r;
  });
  let ok = true;
  const prueba = async (donde) => {
    await toque(box.x, box.y); await T.p.waitForTimeout(80); await toque(box.x, box.y); await T.p.waitForTimeout(400);
    const a = await estado();
    await cdp.send('Input.synthesizePinchGesture', { x: box.x, y: box.y, scaleFactor: 2.5, relativeSpeed: 800, gestureSourceType: 'touch' });
    await T.p.waitForTimeout(500);
    const b = await estado();
    await T.p.keyboard.press('PageDown'); await T.p.keyboard.press('Space'); await T.p.waitForTimeout(300);
    const c = await estado();
    const s = await sinteticos();
    const bien = [a, b, c].every((e) => e.scale === 1 && e.sx === 0 && e.sy === 0) && Object.entries(s).every(([k, v]) => k === 'inputLetra' ? v === '16px' : v === true);
    console.log(donde, JSON.stringify({ trasDobleToque: a, trasPellizco: b, trasTeclas: c, cancelados: s }), bien ? 'ok' : 'MAL');
    if (!bien) ok = false;
    await T.p.screenshot({ path: DIR + 'sin_zoom_' + donde + '.png' });
  };
  await prueba('mapa');
  await T.ev(() => { const w = window.__game.scene.getScene('AvWorld'); w.battle({ tipo: 'salvaje', rival: [window.__avCrear('brasilla', 5)] }); });
  await T.p.waitForTimeout(2500);
  console.log('escenas', await T.scenes());
  await prueba('combate');
  await T.ev(() => { const g = window.__game; g.scene.getScenes(true).forEach((s) => g.scene.stop(s.scene.key)); g.scene.start('Kart', { me: 'alex', rivals: ['ra', 'villa', 'juan'], sinFlotador: true, onEnd: () => {} }); });
  await T.p.waitForTimeout(2500);
  console.log('escenas', await T.scenes());
  await prueba('kart');
  console.log('ERRS', JSON.stringify(T.errs)); console.log(ok && !T.errs.length ? 'SINZOOM OK' : 'SINZOOM FALLA'); process.exit(0);
})();
