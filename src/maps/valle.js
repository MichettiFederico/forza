// Station in metres along the valley axis. Cubic Hermite interpolation keeps the tangent continuous.
function spline(points, step) {
  return (z) => {
    const t = z / step,
      i = Math.floor(t),
      u = t - i;
    const at = (k) => points[Math.max(0, Math.min(points.length - 1, k))];
    const a = at(i),
      b = at(i + 1);
    return (
      a +
      (b - a) * u * u * (3 - 2 * u) +
      0.5 * u * (1 - u) * ((1 - u) * (b - at(i - 1)) - u * (at(i + 2) - a))
    );
  };
}
export const valle = {
  id: 'valle',
  traffic: { lane: 2.55, spacing: 182, speed: 19, opening: 69, duringRace: false },
  nombre: 'Valle Abierto',
  bioma: {
    nombre: 'Patagonia',
    niebla: 0xe2b28a,
    densidad: 0.0049,
    cielo: 'andes.webp',
    sol: 0xffd293,
    pasto: 0xbab186,
    semilla: 40,
  },
  terreno: spline([5, 6, 8, 6, 4, 8, 12, 10, 5, 2, 4, 3, 7, 13, 16, 11, 6, 4, 8, 6, 4], 250),
  ruta: spline(
    [0, 0, 25, 0, -40, 5, 42, 12, -13, -5, -40, -42, 19, 40, 4, -38, -15, 40, 22, -20, -5],
    250,
  ),
  superficies: [
    { nombre: 'Asfalto', hasta: 5, agarre: 1.04, resistencia: 0.18, pico: 0.12 },
    { nombre: 'Tierra', hasta: 10, agarre: 0.71, resistencia: 0.65, pico: 0.21 },
    { nombre: 'Césped', hasta: 86, agarre: 0.52, resistencia: 1.12, pico: 0.27 },
  ],
  checkpoints: [750, 1500, 2400, 3200, 4150, 5000],
  spawns: { jugador: { s: 0, offset: 1.9 }, rival: { s: 0, offset: -1.9 } },
};
