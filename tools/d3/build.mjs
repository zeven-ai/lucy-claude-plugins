// Writes the d3.min.js of both plugins from entry.js. The directory takes no script over 256 KiB,
// and the full d3 is 273 KiB.
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { build } from 'esbuild';

const here = fileURLToPath(new URL('.', import.meta.url));
const pages = ['athlete/skills/zeven-views', 'coach/skills/coach-views'].map((p) =>
  join(here, '../..', p, 'references/view/dist'),
);

const exported = new Set(
  readFileSync(join(here, 'entry.js'), 'utf8')
    .match(/\{([\s\S]*)\}/)[1]
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean),
);
for (const dir of pages)
  for (const file of readdirSync(dir).filter((f) => /\.(js|html)$/.test(f) && f !== 'd3.min.js')) {
    const text = readFileSync(join(dir, file), 'utf8').replaceAll('d3.min.js', '');
    for (const [, name] of text.matchAll(/\bd3\.([a-zA-Z]+)/g))
      if (!exported.has(name)) throw new Error(`${file} uses d3.${name}: add it to entry.js`);
  }

const { version } = JSON.parse(readFileSync(join(here, 'node_modules/d3/package.json'), 'utf8'));
const { outputFiles } = await build({
  entryPoints: [join(here, 'entry.js')],
  bundle: true,
  minify: true,
  format: 'iife',
  globalName: 'd3',
  target: 'es2020',
  legalComments: 'none',
  write: false,
  banner: {
    js: `// https://d3js.org v${version} Copyright 2010-2023 Mike Bostock, ISC license. Only the functions these pages use.`,
  },
});
for (const dir of pages) writeFileSync(join(dir, 'd3.min.js'), outputFiles[0].contents);
console.log(`d3.min.js: ${outputFiles[0].contents.length} bytes`);
