import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { appendFileSync, mkdirSync, mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { join, resolve } from 'node:path';

const root = resolve(import.meta.dirname, '..');
const artifacts = join(root, 'fixtures', 'next-app', '.artifacts');
mkdirSync(artifacts, { recursive: true });
const temp = mkdtempSync(join(artifacts, 'regression-'));
const original = join(temp, 'original.tgz');
const changed = join(temp, 'changed.tgz');
const content = join(temp, 'content');

function run(command, args) {
  execFileSync(command, args, { cwd: root, stdio: 'inherit' });
}

function digest(path) {
  return createHash('sha512').update(readFileSync(path)).digest('hex');
}

try {
  console.log('==> Clean isolated fixture');
  run('bun', ['run', 'test:next-fixture']);
  console.log('==> Consecutive fixture run, same build');
  run('bun', ['run', 'test:next-fixture']);

  run('bun', ['pm', 'pack', '--filename', original, '--quiet']);
  mkdirSync(content);
  run('tar', ['-xzf', original, '-C', content]);
  appendFileSync(join(content, 'package', 'README.md'), '\nFixture regression artifact marker.\n');
  run('tar', ['-czf', changed, '-C', content, 'package']);
  if (digest(original) === digest(changed)) throw new Error('Regression artifact did not change.');
  console.log(`==> Same-version changed artifact SHA-512: ${digest(changed)}`);
  run('node', ['scripts/test-next-fixture.mjs', '--test-artifact', changed]);
  console.log('Packed fixture consecutive-run regression passed.');
} finally {
  rmSync(temp, { force: true, recursive: true });
}
