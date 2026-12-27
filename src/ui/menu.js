import { $ } from '../core/state.js';
import { setTransmission } from '../vehicle/physics.js';
import { maps } from '../maps/registry.js';
import { sound, mix } from '../core/audio.js';

export function menu(p, start) {
  const map = maps[0];
  let plan;
  document.querySelector('#home .tag').textContent = 'TANDIL　 /　 ARGENTINA';
  $('forecast').textContent = map.places.length + ' DESTINOS　 /　 MUNDO CONTINUO　 /　 TANDIL, ARGENTINA';
  function transmission() {
    if (p.home) {
      $($('manualBox').checked ? 'autoBox' : 'manualBox').click();
    } else {
      setTransmission(p, !p.options.manual);
    }
  }
  function launch() {
    if (!p.home) return;
    Object.assign(p.options, { manual: $('manualBox').checked, panorama: true, view: 3 });
    sound();
    start(map, false);
    document.body.classList.add('urban');
    $('home').hidden = true;
    $('stage').textContent = p.track.nombre.toUpperCase();
    $('event').textContent = 'MODO LIBRE';
    for (const id of ['bar', 'pos', 'clock']) $(id).hidden = true;
  }

  function pause() {
    p.keys = {};
    p.pad = null;
    Object.assign(p.look, { id: null, pan: 0, tilt: 0, tx: 0, ty: 0 });
    if (p.paused) {
      $('menu').close();
      p.paused = false;
      plan = null;
      return;
    }
    p.paused = true;
    mix(p);
    plan = p.track.panel(p, pause);
    $('menu').showModal();
  }
  $('resume').onclick = pause;
  $('menu').oncancel = e => {
    e.preventDefault();
    pause();
  };
  function camera(inspect = false) {
    p.inspect = inspect && !p.inspect ? { az: -1.11, el: 0.073, radius: 2.39 } : null;
    document.body.classList.toggle('inspect', !!p.inspect);
    if (!inspect) p.options.view = p.options.view === 3 ? 0 : 3;
  }
  return { pause, launch, transmission, camera, move: (x, y) => plan.move(x, y), choose: () => plan.choose() };
}
