import { $, read, save } from './state.js';
import { defaults, capture, readControls } from './bindings.js';
import { shiftGear } from '../vehicle/physics.js';

const actions = {
  turn: 'Dirección',
  gas: 'Acelerador',
  brake: 'Freno',
  hand: 'Freno de mano',
  down: 'Bajar marcha',
  up: 'Subir marcha',
};
for (let n = 1; n <= 6; n++) actions['g' + n] = n + 'ª';
function devices() {
  try {
    return Array.from(navigator.getGamepads?.() ?? []).filter((d) => d && d.connected !== false);
  } catch {
    return [];
  }
}
export function connectWheel(p) {
  const panel = $('devices'),
    selector = $('device'),
    hint = $('hintWheel'),
    status = $('wheelState');
  const buttons = {};
  let pads = [],
    device = null,
    profile = {},
    waiting = null,
    last = null,
    signature = null,
    disabled = read('wheelOff', false);
  function paint() {
    for (const [k, button] of Object.entries(buttons)) {
      const b = profile[k];
      button.disabled = !device;
      button.setAttribute('aria-pressed', String(waiting?.key === k));
      button.lastChild.textContent =
        waiting?.key === k ? '…' : b ? (b.axis ? 'E' : 'B') + (b.index + 1) : '—';
    }
    $('resetWheel').disabled = !device;
    status.textContent = !navigator.getGamepads
      ? 'API no disponible'
      : !pads.length
        ? 'Sin detectar'
        : disabled
          ? 'Desactivado'
          : !profile.turn
            ? 'Calibrar'
            : 'Conectado';
  }
  function cancel() {
    waiting = null;
    hint.textContent = '';
    paint();
  }
  function select() {
    device = disabled
      ? null
      : (pads.find((d) => d.id === read('wheelId', '')) ??
        pads.find((d) => /wheel|volante|g29|g920|g923|thrustmaster|fanatec|moza/i.test(d.id)) ??
        pads[0] ??
        null);
    selector.value = device ? String(device.index) : 'off';
    profile = device ? read('wheel:' + device.id, defaults(device)) : {};
    last = null;
    cancel();
  }
  selector.onchange = () => {
    disabled = selector.value === 'off';
    save('wheelOff', disabled);
    if (!disabled) save('wheelId', pads.find((d) => String(d.index) === selector.value).id);
    select();
  };
  for (const [key, label] of Object.entries(actions)) {
    const button = document.createElement('button');
    button.type = 'button';
    button.id = 'bind-' + key;
    button.append(label, document.createElement('span'));
    $(key.startsWith('g') && key !== 'gas' ? 'gearSlots' : 'bindings').append(button);
    buttons[key] = button;
    button.onclick = () => {
      if (waiting?.key === key) return cancel();
      waiting = { key, listen: capture(key, pads) };
      hint.textContent =
        key === 'turn'
          ? 'Girá todo a la derecha y volvé al centro.'
          : key === 'gas' || key === 'brake'
            ? 'Pisá a fondo y soltá el pedal.'
            : 'Pulsá la leva o el botón. Para palanca, engraná la marcha.';
      paint();
    };
  }
  $('resetWheel').onclick = () => {
    profile = defaults(device);
    save('wheel:' + device.id, profile);
    cancel();
  };
  panel.ontoggle = () => {
    if (!panel.open) cancel();
  };
  function display(current) {
    const label = (vals) => vals.map((n) => Math.round(n * 100) + '%');
    const [turn, gas, brake] = label([current.turn, current.gas, current.brake]);
    const meters =
      'Giro ' +
      turn +
      ' · Gas ' +
      gas +
      ' · Freno ' +
      brake +
      (current.slot ? ' · ' + current.slot + 'ª' : current.up ? ' · +' : current.down ? ' · −' : '');
    if ($('metersWheel').textContent !== meters) $('metersWheel').textContent = meters;
    if (!waiting) return;
    const binding = waiting.listen(pads);
    if (!binding) return;
    const key = waiting.key;
    for (const [other, b] of Object.entries(profile)) {
      if (b.id === binding.id && b.index === binding.index && b.axis === binding.axis) {
        const shared =
          b.axis &&
          ['brake', 'gas'].includes(other) &&
          ['brake', 'gas'].includes(key) &&
          (b.peak - b.rest) * (binding.peak - binding.rest) < 0;
        if (!shared) delete profile[other];
      }
    }
    profile[key] = binding;
    save('wheel:' + device.id, profile);
    cancel();
    hint.textContent =
      actions[key] +
      ' asignado. ' +
      (p.options.manual ? '' : 'Activá Caja manual para usar los cambios.');
  }
  return () => {
    pads = devices();
    const sig = pads.map((d) => d.index + '|' + d.id).join(';');
    if (signature !== sig) {
      signature = sig;
      selector.replaceChildren(
        new Option('Solo teclado', 'off'),
        ...pads.map((d) => new Option(d.id, String(d.index))),
      );
      select();
    }
    const current = device ? readControls(profile, pads) : null;
    if (p.home || p.paused || p.done) {
      p.pad = null;
      if (p.paused && panel.open && current && !p.done) display(current);
      else if (waiting) cancel();
      if (!current && $('metersWheel').textContent) $('metersWheel').textContent = '';
      last = null;
      return;
    }
    if (last && current && p.options.manual) {
      if (current.slot && last.slot !== current.slot) shiftGear(p, current.slot - p.gearNow);
      else if (current.up && !last.up) shiftGear(p, 1);
      else if (current.down && !last.down) shiftGear(p, -1);
    }
    p.pad = current;
    last = current;
  };
}
