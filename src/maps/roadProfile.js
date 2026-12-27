// Shared rendering and tyre contact hints. The mapped centreline and collision width stay unchanged.
const highway = /^Ruta (Nacional|Provincial) /;
export const shoulderInset = 1.65;
export const isRoute = e => !(e.type & 8) && highway.test(e.name);
export function roadProfile(e) {
  const dirt = !!(e.type & 8);
  const route = isRoute(e);
  const urban = !route && !dirt && (e.type & 3) !== 3;
  const clearance = node => node.degree > 2 ? node.span + 0.65 : 0;
  const start = clearance(e.a), end = clearance(e.b);
  const zebra = urban && e.len - start - end > 13;
  return {
    dirt, route, urban, start, end,
    crossingA: zebra && start > 0,
    crossingB: zebra && end > 0,
    axis: dirt || (!route && (e.type & 3) !== 2) ? null :
      e.type & 4 ? 'white' : 'yellow',
  };
}
