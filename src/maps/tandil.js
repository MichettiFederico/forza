import { cityBlocks } from '../render/city.js';
// A fictional cross-town avenue, not a street survey.
export const tandil = {
  id: 'tandil',
  nombre: 'Tandil · Sierras',
  bioma: {
    nombre: 'Buenos Aires',
    niebla: 0xeebf96,
    densidad: 0.0046,
    sol: 0xffdaac,
    pasto: 0x859e6c,
    semilla: 249,
  },
  terreno: (s) => 9 + 3.4 * Math.cos(s * 0.009) + 7 * Math.sin(s * 0.0032) + 1.35 * Math.cos(s * 0.018),
  ruta: (s) => 16 * Math.sin(s * 0.007) + 6 * Math.cos(s * 0.011) + 23 * Math.sin(s * 0.003),
  superficies: [
    { nombre: 'Avenida', hasta: 7.4, agarre: 1.04, resistencia: 0.19, pico: 0.12 },
    { nombre: 'Cordón', hasta: 7.65, agarre: 0.76, resistencia: 0.94, pico: 0.18 },
    { nombre: 'Vereda', hasta: 8.5, agarre: 0.64, resistencia: 1.1, pico: 0.21 },
  ],
  checkpoints: [450, 1050, 1650, 2250, 3000, 3600],
  spawns: { jugador: { s: 0, offset: 1.85 }, rival: { s: 0, offset: -1.85 } },
  traffic: { lane: 5.43, spacing: 93, speed: 13.5, opening: 29, duringRace: true },
  scenery: cityBlocks,
};
