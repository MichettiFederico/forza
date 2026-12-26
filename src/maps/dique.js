import { lakeside } from '../render/lakeside.js';

// Distances in metres. The reservoir surface is the zero elevation datum.
export const dique = {
  id: 'dique',
  nombre: 'Dique del Fuerte',
  openWorld: true,
  // Natural collision edges: left cliff and right-hand lakeside guardrail.
  collisionEdges: { left: -87.9, right: 8.38 },
  elevation(x, s) {
    const offset = x - this.ruta(s),
      base = this.terreno(s);
    if (offset < -9) {
      const rise = Math.max(0, Math.min(1, (-offset - 9) / 80));
      return base + 27 * rise;
    }
    const shore = this.costa(s);
    if (offset > 9.5 && shore > 9.51) {
      const descent = Math.max(0, Math.min(1, (offset - 9.5) / (shore - 9.5)));
      return base + 0.06 - 10 * descent;
    }
    return base;
  },
  gradeAt(x, s, yaw) {
    const dx = Math.sin(yaw) * 2,
      ds = Math.cos(yaw) * 2;
    return Math.atan((this.elevation(x + dx, s + ds) - this.elevation(x - dx, s - ds)) / 4);
  },
  bioma: {
    nombre: 'Tandil',
    niebla: 0xc2aa92,
    densidad: 0.0036,
    sol: 0xffdfbb,
    pasto: 0x9ba667,
    semilla: 321,
  },
  terreno: (s) =>
    5.8 + 1.4 * Math.cos(s * 0.015) - 1.6 * Math.sin(s * 0.007) + 0.52 * Math.cos(s * 0.027),
  ruta: (s) => 19 * Math.sin(s * 0.009) + 9 * Math.cos(s * 0.014) + 12 * Math.sin(s * 0.005),
  costa(s) {
    return s >= 900 && s < 1200 ? 9.5 : 9.56 + 0.944 * this.terreno(s);
  },
  superficies: [
    { nombre: 'Costanera', hasta: 4.9, agarre: 1.04, resistencia: 0.19, pico: 0.12 },
    { nombre: 'Banquina', hasta: 5.6, agarre: 0.78, resistencia: 0.85, pico: 0.17 },
    { nombre: 'Césped', hasta: 7.3, agarre: 0.61, resistencia: 1.12, pico: 0.22 },
  ],
  checkpoints: [360, 750, 1125, 1510, 1950, 2400],
  spawns: { jugador: { s: 0, offset: 1.65 }, rival: { s: 0, offset: -1.65 } },
  traffic: { lane: 2.48, spacing: 116, speed: 12.5, opening: 44, duringRace: false },
  scenery: lakeside,
};
