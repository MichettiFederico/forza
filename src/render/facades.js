// Reusable storefront atlas. The upper floors share reflected sky and recessed details.
export function facades(texture, rand) {
  const names = [
    'CAFÉ  SIERRAS',
    'PANADERÍA',
    'LIBRERÍA',
    'ALMACÉN',
    'HELADOS',
    'PIZZERÍA',
    'FARMACIA',
    'LA ESTACIÓN',
  ];
  const base = ['#f0d4ac', '#c29270', '#ddd8be', '#d5a494', '#b3c3c5', '#e8c48c', '#dac0a2', '#bd7252'];
  const awnings = [
    '#914531',
    '#2a4345',
    '#303647',
    '#824c33',
    '#437e83',
    '#9d372b',
    '#265e45',
    '#454337',
  ];
  return texture(2048, 1024, (c) => {
    for (let i = 0; i < 8; i++) {
      c.save();
      c.translate((i % 4) * 512, Math.floor(i / 4) * 512);
      c.fillStyle = base[i];
      c.fillRect(0, 0, 512, 512);
      for (let j = 0; j < 14000; j++) {
        c.fillStyle = rand() > 0.5 ? '#fff2bc1b' : '#23140b17';
        c.fillRect(rand() * 512, rand() * 512, rand() * 4 + 1, 1.6);
      }
      // Subtle damp staining and accumulated dust at the base of the plaster.
      const weathering = c.createLinearGradient(0, 0, 0, 304);
      weathering.addColorStop(0, '#342b241b');
      weathering.addColorStop(0.35, '#ffffff00');
      weathering.addColorStop(0.8, '#ffffff00');
      weathering.addColorStop(1, '#453a3033');
      c.fillStyle = weathering;
      c.fillRect(0, 0, 512, 304);
      const band = (y, h, col) => {
        c.fillStyle = col;
        c.fillRect(0, y, 512, h);
      };
      function windowAt(x, y, w, h, store) {
        c.fillStyle = '#fff6d7';
        c.fillRect(x - 6, y - 6, w + 12, h + 12);
        c.fillStyle = '#392c27';
        c.fillRect(x - 3, y - 3, w + 6, h + 6);
        const fill = c.createLinearGradient(0, y, 0, y + h);
        const on = rand() < 0.25 || store;
        fill.addColorStop(0, on ? '#573324' : '#192836');
        fill.addColorStop(0.34, on ? '#edb977' : '#54667a');
        fill.addColorStop(0.6, on ? '#ad724c' : '#ac8c73');
        fill.addColorStop(1, '#16232c');
        c.fillStyle = fill;
        c.fillRect(x, y, w, h);
        if (!on) {
          c.fillStyle = '#dce8ed19';
          c.beginPath();
          c.moveTo(x, y + h * .12);
          c.lineTo(x + w, y + h * .43);
          c.lineTo(x + w, y + h * .53);
          c.lineTo(x, y + h * .22);
          c.fill();
        }
        c.fillStyle = '#22191b88';
        c.fillRect(x, y, w, 10);
        if (store)
          for (let j = 0; j < 10; j++)
            c.fillRect(x + rand() * (w - 16), y + h - 30 - rand() * 25, 12, 48);
        c.fillStyle = '#252327';
        c.fillRect(x + w * 0.5 - 2, y, 4, h);
        c.fillRect(x, y + h * 0.27, w, 4);
        c.fillStyle = '#f6e9ce';
        c.fillRect(x - 10, y + h + 5, w + 20, 6);
        c.fillStyle = '#19142768';
        c.fillRect(x - 10, y + h + 11, w + 20, 7);
      }
      for (let y of [51, 192]) {
        band(y - 41, 8, '#fff5d2');
        band(y - 33, 12, '#57372766');
        for (let j = 0; j < 4; j++) windowAt(30 + 126 * j, y, 74, 79, false);
        if (i % 2)
          for (let j = 0; j < 39; j++) {
            c.fillStyle = '#352824';
            c.fillRect(j * 13, y + 63, 2, 31);
            band(y + 62, 3, '#433630');
          }
      }
      band(293, 18, '#4d342d70');
      band(304, 208, '#443531');
      for (let j = 0; j < 4; j++) windowAt(13 + j * 126, 362, 107, 125, true);
      band(302, 53, awnings[i]);
      c.fillStyle = '#ffedce';
      c.font = 'bold 32px Arial';
      c.textAlign = 'center';
      c.fillText(names[i], 256, 341, 467);
      band(352, 6, '#ffe1ae');
      band(358, 21, '#170d166b');
      for (const x of [0, 498]) {
        c.fillStyle = '#efe1c7';
        c.fillRect(x, 0, 14, 512);
      }
      band(0, 12, '#6a5045');
      band(502, 10, '#2c2530');
      c.restore();
    }
  });
}
