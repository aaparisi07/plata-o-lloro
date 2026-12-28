// Que el móvil no borre la partida cuando le falte sitio. Se pide una vez, al guardar por primera vez o al instalar.
let pedido = false;
export function pidePersistencia() {
  if (pedido) return;
  pedido = true;
  try { navigator.storage?.persisted?.().then((ya) => ya || navigator.storage.persist()).catch(() => {}); } catch { /* no se puede */ }
}
