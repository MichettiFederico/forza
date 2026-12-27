import { convoy } from '../render/convoy.js';
import { applyQuality } from './quality.js';
import { connectPad } from './wheel.js?manual=1';
import { createState, $ } from './state.js';
import { run } from './loop.js';
import { input } from './input.js?manual=1';
import { mix } from './audio.js';
import { updateCamera } from './camera.js';
import { resolveMap } from '../maps/registry.js';
import { reset } from '../vehicle/physics.js';
import { createWorld } from '../render/world.js';
import { truck } from '../render/truck.js';
import { effects } from '../render/effects.js';
import { hud } from '../ui/hud.js';
import { menu } from '../ui/menu.js?manual=1';
const p = createState();
let renderer, world, model, render, traffic;
function resize() {
  if (!world) return;
  applyQuality(renderer, world, p);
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
        world.dispose?.();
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
      traffic = convoy(world.scene, model);
      render = effects(world, model, renderer, p);
    }
    p.inspect = null;
    document.body.classList.remove('inspect', 'looking');
    p.racing = racing;
    reset(p);
    resize();
    p.home = false;
  } catch (e) {
    $('play').disabled = false;
    $('play').textContent = 'REINTENTAR';
    $('play').onclick = () => location.reload();
    $('desc').textContent = 'Error al iniciar. Verificá WebGL y recargá. ' + e.message;
    throw e;
  }
}
const ui = menu(p, start);
const play = $('play');
window.dispatchEvent(new Event('game-ready'));
play.onclick = ui.launch;
if (play.dataset.pending) ui.launch();
input(p, ui);
p.pollPad = connectPad(p, ui);
window.onresize = resize;
run(
  p,
  (dt) => {
    world.update(p);
    model.position(p);
    traffic(p);
    updateCamera(world.cam, p, dt);
    mix(p);
    hud(p);
    render();
  },
  resize,
  ui.pause,
);
