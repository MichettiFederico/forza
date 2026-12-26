import { createState, $ } from './state.js';
import { run } from './loop.js';
import { input } from './input.js';
import { mix } from './audio.js';
import { updateCamera } from './camera.js';
import { resolveMap } from '../maps/registry.js';
import { reset } from '../vehicle/physics.js';
import { createWorld } from '../render/world.js';
import { truck } from '../render/truck.js';
import { effects } from '../render/effects.js';
import { hud } from '../ui/hud.js';
import { menu } from '../ui/menu.js';
const p = createState();
let renderer, world, model, render;
function resize() {
  if (!world) return;
  const k = Math.min(1, [p.cap, 854, 1280, 1920][p.options.quality] / innerWidth);
  renderer.setSize(innerWidth * k, innerHeight * k, false);
  world.cam.aspect = innerWidth / innerHeight;
  world.cam.updateProjectionMatrix();
}
function start(map, racing) {
  try {
    renderer ??= new THREE.WebGLRenderer({
      canvas: $('screen3'),
      alpha: true,
      antialias: true,
      powerPreference: 'high-performance',
    });
    if (map.id !== p.track?.id) {
      if (world) {
        const assets = new Set();
        world.scene.traverse((o) => {
          if (o.geometry) assets.add(o.geometry);
          if (o.material) {
            assets.add(o.material);
            if (o.material.map) assets.add(o.material.map);
          }
        });
        for (const a of assets) a.dispose();
      }
      p.track = resolveMap(map);
      world = createWorld(p.track);
      model = truck(world);
      render = effects(world, model, renderer, p);
    }
    p.inspect = null;
    document.body.classList.remove('inspect', 'looking');
    p.home = false;
    p.racing = racing;
    reset(p);
    resize();
  } catch (e) {
    $('desc').textContent = 'Error al iniciar. Verificá WebGL y recargá. ' + e.message;
    throw e;
  }
}
const ui = menu(p, start, resize);
input(p, ui, resize);
window.onresize = resize;
run(
  p,
  (dt) => {
    world.update(p);
    model.position(p);
    updateCamera(world.cam, p, dt);
    mix(p);
    hud(p);
    render();
  },
  resize,
  ui.pause,
);
