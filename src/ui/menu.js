import { $, read, save } from '../core/state.js';
import { selectable as maps } from '../maps/registry.js';
import { reset } from '../vehicle/physics.js';
import { sound, mix } from '../core/audio.js';
import { fmt } from './hud.js';
export function menu(p, start, resize) {
  let track = Math.max(
      0,
      maps.findIndex((m) => m.id === read('lastMap', maps[0].id)),
    ),
    mode = 0;
  const o = p.options,
    buttons = [...document.querySelectorAll('[data-race]')];
  const select = (i) => {
    if (maps[track].urban) {
      mode = 0;
      buttons[0].classList.add('sel');
      buttons[1].classList.remove('sel');
      $('desc').textContent = 'Doblá en las esquinas. Con Esc abrís el plano y elegís destino.';
      return;
    }
    mode = (i + 2) % 2;
    buttons.forEach((b, j) => b.classList.toggle('sel', j === mode));
    $('desc').textContent = mode
      ? 'Cruzá todos los controles y superá al rival.'
      : 'Explorá sin reloj. Probá el agarre sobre tierra y césped.';
  };
  const routes = maps.map((m, i) => {
    const el = document.createElement('button');
    el.textContent = m.nombre;
    el.onclick = () => choose(i);
    $('tracks').append(el);
    return el;
  });
  function choose(i) {
    track = (i + maps.length) % maps.length;
    routes.forEach((el, j) => el.setAttribute('aria-pressed', String(track === j)));
    const m = maps[track];
    save('lastMap', m.id);
    buttons[1].hidden = m.urban === true;
    select(mode);
    document.querySelector('#home .tag').textContent = m.bioma.nombre.toUpperCase() + '　 /　 ARGENTINA';
    $('forecast').textContent = m.urban
      ? m.km + ' KM DE VÍAS  /  ' + m.places.length + ' DESTINOS'
      : m.bioma.nombre.toUpperCase() +
        '　 /　' +
        m.checkpoints.at(-1) / 1000 +
        ' KM　 /　' +
        m.checkpoints.length +
        ' CONTROLES';
  }
  function launch(i) {
    if (maps[track].urban) i = 0;
    sound();
    start(maps[track], !!i);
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
  choose(track);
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
    if (k === 'ArrowLeft' || k === 'ArrowRight') choose(track + (k === 'ArrowLeft' ? -1 : 1));
    else if (k === 'ArrowDown' || k === 'ArrowUp') {
      select(1 - mode);
      buttons[mode].focus();
    } else if (k === 'Enter' || k === 'Space' || k === 'KeyW') {
      if (routes.includes(e.target) && k !== 'KeyW') return;
      launch(mode);
      if (k === 'KeyW') p.keys[k] = true;
    } else return;
    e.preventDefault();
  }
  return { pause, browse };
}
