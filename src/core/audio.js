let audio,
  volume,
  tones = [],
  impact,
  windGain,
  gritGain,
  engineFilter,
  exhaustGain;
export function sound() {
  if (audio?.state === 'suspended') audio.resume();
  if (audio || !window.AudioContext) return;
  audio = new AudioContext();
  volume = audio.createGain();
  volume.gain.value = 0;
  engineFilter = audio.createBiquadFilter();
  engineFilter.type = 'lowpass';
  engineFilter.frequency.value = 420;
  volume.connect(engineFilter);
  engineFilter.connect(audio.destination);
  const noise = audio.createBuffer(1, audio.sampleRate * 2, audio.sampleRate),
    data = noise.getChannelData(0);
  for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
  function layer(hz, q) {
    const src = audio.createBufferSource(),
      filter = audio.createBiquadFilter(),
      gain = audio.createGain();
    src.buffer = noise;
    src.loop = true;
    filter.type = 'bandpass';
    filter.frequency.value = hz;
    filter.Q.value = q;
    gain.gain.value = 0;
    src.connect(filter);
    filter.connect(gain);
    gain.connect(audio.destination);
    src.start();
    return gain;
  }
  impact = layer(164, 0.86);
  exhaustGain = layer(96, 0.72);
  windGain = layer(440, 0.58);
  gritGain = layer(1720, 1.6);
  for (let n of [1, 1.5, 3, 6.01, 9, 12.02]) {
    let osc = audio.createOscillator(),
      g = audio.createGain();
    osc.type = n === 3 ? 'triangle' : 'sine';
    g.gain.value = n === 3 ? 1.2 : 0.64 / Math.sqrt(n);
    osc.connect(g);
    g.connect(volume);
    osc.start();
    tones.push([osc, n]);
  }
}
export function mix(p) {
  if (!audio) return;
  const t = audio.currentTime,
    { rpm, boosting, accel, shift, v, hit, spin, slip } = p,
    load = Math.max(0, Math.min(1, p.engineLoad ?? (accel > 0 ? 0.65 : 0.12)));
  const inside = p.options.view === 3;
  const audible = !p.options.muted && !p.paused && !p.home && p.started;
  const gain = (node, value) => node.gain.setTargetAtTime(audible ? value : 0, t, 0.037);
  gain(impact, hit * 1.3 + shift * 0.52);
  gain(exhaustGain, 0.018 + load * 0.045 + (boosting ? 0.018 : 0));
  gain(windGain, 0.15 * (v / 55) ** 2 + (boosting ? 0.061 : 0));
  gain(
    gritGain,
    Math.min(0.18, Math.abs(slip) * 0.72 + spin * 0.034 + (p.keys.Space ? 0.12 : 0)) *
      Math.min(1, Math.abs(v) / 8),
  );
  if (!audible) {
    gain(volume, 0);
    return;
  }
  engineFilter.frequency.setTargetAtTime(
    (inside ? 125 : 245) + rpm * (0.055 + load * 0.105),
    t,
    0.055,
  );
  for (const [osc, n] of tones) osc.frequency.setTargetAtTime((rpm * n) / 60, t, 0.05);
  gain(volume, (0.028 + load * 0.052) * (shift > 0 ? 0.42 : 1) * (inside ? 0.72 : 1));
}
