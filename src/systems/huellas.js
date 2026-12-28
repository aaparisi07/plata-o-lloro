// Los ficheros sueltos (gráficos, mapas, sonidos) se piden con la huella de su contenido (?h=…): lo que hay guardado
// en el móvil nunca se mezcla con lo de otra versión. En desarrollo no hay huellas y las direcciones quedan igual.
import Phaser from 'phaser';
import HUELLAS from 'virtual:huellas';

const RAIZ = `${import.meta.env.BASE_URL}assets/`;

export function conHuella(url) {
  const h = typeof url === 'string' && url.startsWith(RAIZ) && HUELLAS[url.slice(RAIZ.length)];
  return h ? `${url}?h=${h}` : url;
}

const load = Phaser.Loader.File.prototype.load;
Phaser.Loader.File.prototype.load = function carga() {
  this.url = conHuella(this.url);
  return load.call(this);
};
