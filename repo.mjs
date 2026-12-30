import { readFileSync, statSync } from 'node:fs';
import { dirname, join, normalize } from 'node:path';
import { fileURLToPath } from 'node:url';
import { execFileSync } from 'node:child_process';

process.chdir(fileURLToPath(new URL('.', import.meta.url)));
const read = file => readFileSync(file, 'utf8');
const rows = read('ARCHITECTURE.md').split('\n').filter(s => s.startsWith('| ')).slice(2)
  .map(s => s.split('|').slice(1,3).map(x => x.trim()));
const key = s => s.toLowerCase().normalize('NFD').replace(/\p{M}/gu,'');
const query = key(process.argv.slice(2).join(' '));
if (query === 'check') {
  const seen = new Set();
  function visit(file) {
    file = normalize(file);
    if (seen.has(file)) return;
    seen.add(file);
    const size = statSync(file).size;
    if (!/\.(js|html)$/.test(file) || file === normalize('assets/streets.js') || file === 'three.min.js') return;
    if (size > 100000 && read(file).includes(';base64,')) throw Error('Extraer imágenes de '+file);
    const deps = file.endsWith('.html') ? /(?:src=["']|url\(["']?)([\w./-]+)/g :
      /(?:\bfrom\s*|\bimport\s*|new URL\(\s*)['"](\.\.?\/[^'"]+)['"]/g;
    for (const [, dep] of read(file).matchAll(deps)) visit(join(dirname(file), dep.split(/[?#]/)[0]));
  }
  visit('index.html');
  for (const [, files] of rows) for (const file of files.split(/\s+/)) visit(file);
  execFileSync(process.execPath, ['tests/test.mjs'], {stdio:'inherit'});
  execFileSync(process.execPath, ['tests/convoy.mjs'], {stdio:'inherit'});
  execFileSync(process.execPath, ['tests/frontage.mjs'], {stdio:'inherit'});
  execFileSync(process.execPath, ['tests/scenery.mjs'], {stdio:'inherit'});
  execFileSync(process.execPath, ['tests/reflections.mjs'], {stdio:'inherit'});
  console.log('OK ·', seen.size, 'rutas verificadas');
} else if (query === 'cambios') {
  execFileSync('git', ['diff','--stat','HEAD'], {stdio:'inherit'});
  execFileSync('git', ['ls-files','--others','--exclude-standard'], {stdio:'inherit'});
} else {
  const hits = rows.filter(([topic]) => query && query.split(/\s+/).every(q => key(topic).includes(q)));
  if (hits.length) for (const [topic, files] of hits) console.log(topic, '→', files);
  else console.log('node repo.mjs <tema> | check | cambios\n'+rows.map(r=>r[0]).join(' · '));
}
