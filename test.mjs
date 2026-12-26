import assert from 'node:assert/strict';
import { createState } from './src/core/state.js';
import { maps, resolveMap } from './src/maps/registry.js';
import { step, reset, recover, shiftGear } from './src/vehicle/physics.js';
for (const map of maps) {
  const p = createState(),
    t = resolveMap(map);
  p.track = t;
  p.racing = false;
  reset(p);
  const run = (n) => {
    for (let i = 0; i < n; i++) step(p, 1 / 120);
  };
  p.keys.KeyW = true;
  run(120);
  assert.equal(p.gearNow, 1);
  assert.equal(p.shift, 0);
  p.options.manual = true;
  shiftGear(p, 1);
  run(50);
  assert.equal(p.gearNow, 2);
  p.keys.ShiftLeft = true;
  run(80);
  assert(p.boost < 1);
  for (const a of t.superficies) {
    p.x = t.road(p.s) + a.hasta - 0.8;
    run(1);
    assert.equal(p.ground, a);
  }
  p.s = t.end;
  recover(p);
  run(5);
  assert(!p.done);
  p.racing = true;
  p.options.manual = false;
  reset(p);
  p.s = t.checkpoints[0];
  p.x = t.road(p.s) + 15;
  p.keys.KeyW = true;
  run(1);
  assert.equal(p.splits.length, 0);
  assert(p.s < t.checkpoints[0]);
  assert(p.time > 2);
  reset(p);
  // Simple feedback driver uses preview and digital inputs only.
  let worst = 0;
  for (let i = 0; i < 50000 && !p.done; i++) {
    const look = 9 + p.v * 0.65;
    const error = Math.atan2(t.road(p.s + look) + 1.6 - p.x, look) - p.yaw - p.angular * 0.115;
    p.keys = { KeyW: p.v < 32, KeyA: error < -0.009, KeyD: error > 0.009 };
    run(1);
    worst = Math.max(worst, Math.abs(p.x - t.road(p.s)));
    assert(Number.isFinite(p.v + p.s + p.x + p.yaw + p.foe));
  }
  console.log(t.nombre, p.done, p.time, p.foe, p.splits.length, worst);
  assert(p.done && p.foe > 0);
  assert.equal(p.splits.length, t.checkpoints.length);
}
