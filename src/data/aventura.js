// Datos de la Aventura de bichos (docs/aventura-fase1.md): todo sale de src/data/historia/*.json.
import bichos from './historia/bichos.json';
import ataques from './historia/ataques_bichos.json';
import tipos from './historia/tipos_bichos.json';
import reglas from './historia/reglas_aventura.json';
import encuentros from './historia/encuentros.json';
import entrenadores from './historia/entrenadores_aventura.json';
import ui from './historia/ui_aventura.json';
import mapas from './historia/mapas_aventura.json';
import fondos from './historia/fondos_combate.json';
import habilidades from './historia/habilidades.json';
import mapaMovil from './historia/mapa_movil.json';
import audio from './historia/audio_aventura.json';
import grupo from './historia/grupo_chat.json';
import { initBichos } from '../systems/bichos.js';

export const AV = { bichos, ataques, tipos, reglas, encuentros, entrenadores, ui, mapas, fondos, habilidades, mapaMovil, audio, grupo };
initBichos(AV);
