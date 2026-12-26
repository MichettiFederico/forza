import { panel, drawMap, itinerary } from '../ui/planner.js';
import { city } from './urban.js';
import { dique } from './dique.js';
import { tandil } from './tandil.js';
import { valle } from './valle.js';
export const maps = [dique, tandil, valle];
export const selectable = [{ ...city, panel, drawMap, itinerary }, ...maps];
export function resolveMap(m) {
  const { ruta: road, terreno: hill, checkpoints: cp, superficies: surfaces } = m;
  if (
    !m.id ||
    !m.nombre ||
    !m.bioma ||
    !cp.length ||
    !m.spawns.jugador ||
    !m.spawns.rival ||
    cp.some((z, i) => !Number.isFinite(z) || z <= (cp[i - 1] ?? m.spawns.jugador.s)) ||
    surfaces.length !== 3 ||
    surfaces.some(
      (a, i) =>
        !(a.hasta > (surfaces[i - 1]?.hasta ?? 0) && a.agarre > 0 && a.pico > 0 && a.resistencia >= 0),
    ) ||
    !Number.isFinite(road(0) + hill(0))
  )
    throw Error('Mapa inválido ' + m.id);
  return {
    ...m,
    road,
    hill,
    end: cp.at(-1),
    limit: surfaces[2].hasta,
    slope: (z) => (road(z + 0.1) - road(z - 0.1)) * 5,
    grade: (z) => Math.atan((hill(z + 3) - hill(z - 3)) / 6),
    surface: (d) => surfaces.find((a) => Math.abs(d) <= a.hasta) || surfaces[2],
  };
}
