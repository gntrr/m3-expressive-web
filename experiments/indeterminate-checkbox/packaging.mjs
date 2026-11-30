import { build } from 'tsup';
import { mkdtemp, readFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const outDir = await mkdtemp(join(tmpdir(), 'm3-client-spike-'));
await build({
  entry: ['experiments/indeterminate-checkbox/client-entry.jsx'],
  outDir, config: false, format: ['esm'], platform: 'browser', target: 'es2022',
  bundle: false, splitting: false, clean: false, dts: false,
  external: ['react', 'react-dom', 'react/jsx-runtime'],
});
const emitted = await readFile(join(outDir, 'client-entry.js'), 'utf8');
console.log(JSON.stringify({ outDir, bytes: Buffer.byteLength(emitted), directive: /^\s*['\"]use client['\"]/.test(emitted), emitted }, null, 2));
