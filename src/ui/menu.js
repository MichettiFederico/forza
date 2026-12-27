import { $, read, save } from '../core/state.js';
import { maps } from '../maps/registry.js';
import { reset } from '../vehicle/physics.js';
import { sound, mix } from '../core/audio.js';
import { fmt } from './hud.js';
export function menu(p, start, resize) {
  let mode = 0;
  const map = maps[0],
    o = p.options,
    buttons = [...document.querySelectorAll('[data-race]')];

  const select = (i) => {
    if (map.urban) {
      mode = 0;
      buttons[0].classList.add('sel');
      buttons[1].classList.remove('sel');
      $('desc').textContent = 'Recorré Tandil sin controles de carrera.';
      return;
    }
    mode = (i + 2) % 2;
    buttons.forEach((b, j) => b.classList.toggle('sel', j === mode));
    $('desc').textContent = mode
      ? 'Cruzá todos los controles y superá al rival.'
      : 'Explorá el Dique del Fuerte sin reloj ni meta.';
  };

  document.querySelector('#home .tag').textContent = 'TANDIL　 /　 ARGENTINA';
  $('forecast').textContent = map.urban
    ? map.places.length + ' DESTINOS　 /　 MUNDO CONTINUO　 /　 TANDIL, ARGENTINA'
    : map.bioma.nombre.toUpperCase() +
      '　 /　' +
      map.checkpoints.at(-1) / 1000 +
      ' KM　 /　' +
      map.checkpoints.length +
      ' CONTROLES';
  buttons[1].hidden = map.urban === true;

  function launch(i) {
    if (map.urban) i = 0;
    // Restore the requested defaults whenever a new session is launched.
    o.manual = true;
    o.view = 3;
    save('config', o);
    sound();
    start(map, !!i);
    document.body.classList.toggle('urban', !!p.track.urban);
    $('home').hidden = true;
    $('stage').textContent = p.track.nombre.toUpperCase();
    $('bar').max = p.track.end;
    $('event').textContent = i ? 'CARRERA · 1 / 1' : 'MODO LIBRE';
    for (const id of ['bar', 'pos', 'clock']) $(id).hidden = !i;
  }
  buttons.forEach((b, i) => {
    b.onmouseenter = b.onfocus = () => select(i);
    b.onclick = () => launch(i);
  });
  select(0);

  const settings = [...document.querySelectorAll('[data-option]')];
  for (const el of settings)
    el.onchange = () => {
      o[el.dataset.option] =
        el.type === 'checkbox'
          ? el.checked
          : el.dataset.option === 'quality'
            ? Number(el.value)
            : el.value;
      save('config', o);
      resize();
    };
  function pause() {
    p.keys = {};
    Object.assign(p.look, { id: null, pan: 0, tilt: 0, tx: 0, ty: 0 });
    if (p.paused) {
      $('menu').close();
      p.paused = false;
      if (p.done) reset(p);
      return;
    }
    p.paused = true;
    mix(p);
    $('cityPanel').hidden = !p.track.urban;
    if (p.track.urban) p.track.panel(p, pause);
    $('title').textContent = p.done ? (p.foeFinish ? 'SEGUNDO PUESTO' : 'PRIMER PUESTO') : 'PAUSA';
    $('help').hidden = p.done;
    $('result').textContent = '';
    if (p.done) {
      const key = 'best:' + p.track.id,
        best = Math.min(p.time, read(key, Infinity));
      save(key, best);
      $('result').textContent =
        'Tiempo ' +
        fmt(p.time) +
        ' · Mejor ' +
        fmt(best) +
        ' · Máxima ' +
        Math.round(p.top) +
        ' km/h · Contactos ' +
        p.collisions;
    }
    for (const el of settings) {
      const val = o[el.dataset.option];
      if (el.type === 'checkbox') el.checked = val;
      else el.value = val;
    }
    $('resume').textContent = p.done ? 'Otra carrera' : 'Continuar';
    $('menu').showModal();
  }
  $('resume').onclick = pause;
  $('menu').oncancel = (e) => {
    e.preventDefault();
    pause();
  };
  $('back').onclick = () => {
    document.body.classList.remove('urban');
    p.home = true;
    p.paused = false;
    $('menu').close();
    $('home').hidden = false;
    mix(p);
  };
  function browse(e) {
    const k = e.code;
    if (['ArrowLeft', 'ArrowRight', 'ArrowDown', 'ArrowUp'].includes(k)) {
      select(1 - mode);
      buttons[mode].focus();
    } else if (k === 'Enter' || k === 'Space' || k === 'KeyW') {
      launch(mode);
      if (k === 'KeyW') p.keys[k] = true;
    } else return;
    e.preventDefault();
  }
  return { pause, browse };
}
