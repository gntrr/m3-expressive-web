import { execFileSync, spawn } from 'node:child_process';
import { createHash } from 'node:crypto';
import { cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { readdir } from 'node:fs/promises';
import { join, relative, resolve } from 'node:path';

const repositoryRoot = resolve(import.meta.dirname, '..');
const fixtureTemplate = join(repositoryRoot, 'fixtures', 'next-app');
const artifactDirectory = join(fixtureTemplate, '.artifacts');
let fixtureRoot;
const serverUrl = 'http://127.0.0.1:3105';

function assert(condition, message) {
  if (!condition) throw new Error(message);
}

function run(command, args, cwd) {
  execFileSync(command, args, {
    cwd,
    stdio: 'inherit',
  });
}

function delay(milliseconds) {
  return new Promise((resolveDelay) => setTimeout(resolveDelay, milliseconds));
}

async function filesRecursively(directory) {
  const entries = await readdir(directory, { withFileTypes: true });
  const nested = await Promise.all(entries.map(async (entry) => {
    const path = join(directory, entry.name);
    return entry.isDirectory() ? filesRecursively(path) : [path];
  }));
  return nested.flat();
}

function digest(path) {
  return createHash('sha512').update(readFileSync(path)).digest('hex');
}

async function verifyInstalledArtifact(extractedPackage, installedPackage) {
  const expectedFiles = await filesRecursively(extractedPackage);
  const installedFiles = await filesRecursively(installedPackage);
  const expectedPaths = expectedFiles.map((file) => relative(extractedPackage, file)).sort();
  const installedPaths = installedFiles.map((file) => relative(installedPackage, file)).sort();
  assert(JSON.stringify(expectedPaths) === JSON.stringify(installedPaths), 'Installed package file list differs from the current tarball.');
  for (const path of expectedPaths) {
    assert(digest(join(extractedPackage, path)) === digest(join(installedPackage, path)), `Installed package differs from the current tarball: ${path}`);
  }
  const manifest = JSON.parse(readFileSync(join(installedPackage, 'package.json'), 'utf8'));
  const libraryManifest = JSON.parse(readFileSync(join(repositoryRoot, 'package.json'), 'utf8'));
  assert(manifest.name === libraryManifest.name && manifest.version === libraryManifest.version, 'Packed package name/version differs from the library.');
  const fixtureManifest = JSON.parse(readFileSync(join(fixtureRoot, 'package.json'), 'utf8'));
  for (const [name, version] of Object.entries(manifest.dependencies ?? {})) {
    assert(fixtureManifest.dependencies[name] === version, `Packed runtime dependency ${name}@${version} must be pinned in the fixture lockfile.`);
  }
  for (const [subpath, target] of Object.entries(manifest.exports)) {
    for (const path of typeof target === 'string' ? [target] : [target.import, target.types]) {
      if (path !== undefined) assert(existsSync(join(installedPackage, path)), `Packed export ${subpath} is missing ${path}.`);
    }
  }
}

async function waitForServer(child) {
  let lastError;
  for (let attempt = 0; attempt < 60; attempt += 1) {
    try {
      const response = await fetch(serverUrl);
      if (response.ok) return response;
      lastError = new Error(`HTTP ${response.status}`);
    } catch (error) {
      lastError = error;
    }
    if (child.exitCode !== null) {
      throw new Error(`Next fixture server exited early with code ${child.exitCode}.`);
    }
    await delay(250);
  }
  throw new Error(`Timed out waiting for Next fixture server: ${String(lastError)}`);
}

async function assertClientChunksExcludeMcu() {
  const chunksDirectory = join(fixtureRoot, '.next', 'static', 'chunks');
  const chunks = await filesRecursively(chunksDirectory);
  const mcuReference = '@material/material-color-utilities';

  for (const chunk of chunks) {
    if (!chunk.endsWith('.js')) continue;
    const contents = readFileSync(chunk, 'utf8');
    assert(
      !contents.includes(mcuReference),
      `Client chunk unexpectedly contains Material Color Utilities: ${chunk}`,
    );
  }
}

async function runBrowserSmoke() {
  const { chromium } = await import('playwright');
  const server = spawn('bun', ['run', 'start', '--', '--port', '3105'], {
    cwd: fixtureRoot,
    stdio: ['ignore', 'pipe', 'pipe'],
  });
  let output = '';
  server.stdout.on('data', (data) => { output += data.toString(); });
  server.stderr.on('data', (data) => { output += data.toString(); });

  try {
    const response = await waitForServer(server);
    const markup = await response.text();
    assert(markup.includes('Server button'), 'The production server did not render the Server Component page.');
    assert(markup.includes('Server radio'), 'The production server did not render Radio.');
    assert(markup.includes('Switch notifications'), 'The production server did not prerender Switch.');
    assert(markup.includes('Checkbox consent'), 'The production server did not prerender Checkbox.');

    const browser = await chromium.launch({ headless: true });
    const page = await browser.newPage();
    const browserErrors = [];
    page.on('console', (message) => {
      if (message.type() === 'error') browserErrors.push(message.text());
    });
    page.on('pageerror', (error) => browserErrors.push(error.message));

    await page.goto(serverUrl, { waitUntil: 'networkidle' });

    const checkbox = page.getByRole('checkbox', { name: 'Checkbox consent' });
    const consentForm = page.getByRole('form', { name: 'Consent form' });
    assert(!(await consentForm.evaluate((form) => form.checkValidity())), 'Unchecked required Checkbox should be invalid.');
    const checkboxBounds = await checkbox.boundingBox();
    assert(checkboxBounds && checkboxBounds.width === 40 && checkboxBounds.height === 40, 'Checkbox target is not 40×40.');
    await checkbox.click();
    assert(await checkbox.isChecked(), 'Checkbox did not hydrate controlled selection.');
    assert(await consentForm.evaluate((form) => new FormData(form).get('consent')) === 'on', 'Checkbox native form value is incorrect.');
    await checkbox.focus();
    await page.keyboard.press('Space');
    assert(!(await checkbox.isChecked()), 'Checkbox did not respond to native Space.');

    const switchControl = page.getByRole('switch', { name: 'Switch notifications' });
    const switchBounds = await switchControl.boundingBox();
    assert(switchBounds && switchBounds.width === 60 && switchBounds.height === 40, 'Switch target is not 60×40.');
    await page.mouse.move(switchBounds.x + switchBounds.width / 2, switchBounds.y + switchBounds.height / 2);
    await page.mouse.down();
    const pressedWidth = await page.locator('.md-switch__thumb').first().evaluate((thumb) => thumb.getBoundingClientRect().width);
    assert(pressedWidth === 28, `Pressed switch thumb should be 28px, got ${pressedWidth}.`);
    await page.mouse.up();
    assert(await switchControl.isChecked(), 'Switch did not hydrate controlled selection.');
    await switchControl.focus();
    await page.keyboard.press('Space');
    assert(!(await switchControl.isChecked()), 'Switch did not respond to native Space.');

    await page.getByText('Shipping', { exact: true }).click();
    assert(await page.getByRole('radio', { name: 'Shipping' }).isChecked(), 'Radio did not hydrate controlled selection.');
    assert(await page.getByRole('form', { name: 'Delivery form' }).evaluate((form) => new FormData(form).get('delivery')) === 'shipping', 'Radio form data did not reflect selection.');
    const shipping = page.getByRole('radio', { name: 'Shipping' });
    await shipping.focus();
    await page.keyboard.press('ArrowLeft');
    assert(await page.getByRole('radio', { name: 'Pickup' }).isChecked(), 'Native radio arrow navigation failed.');
    await page.emulateMedia({ forcedColors: 'active', reducedMotion: 'reduce' });
    await checkbox.click();
    const mark = page.locator('.md-checkbox__mark').first();
    assert(await mark.evaluate((element) => getComputedStyle(element).display) !== 'none', 'Checked mark disappeared in forced colors.');
    const markContrast = await mark.evaluate((element) => {
      const box = element.parentElement;
      const path = element.querySelector('path');
      return box && path && getComputedStyle(box).backgroundColor !== getComputedStyle(path).stroke;
    });
    assert(markContrast, 'Checked mark and container are indistinguishable in forced colors.');
    const selectedDot = page.locator('.md-radio__input:checked + .md-radio__visual .md-radio__dot').first();
    assert(await selectedDot.evaluate((dot) => getComputedStyle(dot).display) !== 'none', 'Selected radio dot disappeared in forced colors.');
    const switchTrack = page.locator('.md-switch__track').first();
    assert(await switchTrack.evaluate((track) => getComputedStyle(track).borderTopStyle) === 'solid', 'Switch boundary disappeared in forced colors.');
    await page.emulateMedia({ forcedColors: 'none', reducedMotion: 'no-preference' });

    const toggle = page.getByRole('button', { name: 'Toggle favorite' });
    await toggle.click();
    assert(await toggle.getAttribute('aria-pressed') === 'true', 'ToggleIconButton did not hydrate its controlled state.');

    const filter = page.getByRole('button', { name: 'Vegetarian' });
    await filter.click();
    assert(await filter.getAttribute('aria-pressed') === 'true', 'FilterChip did not hydrate its controlled state.');

    const day = page.getByRole('radio', { name: 'Day' });
    await page.getByText('Day', { exact: true }).click();
    assert(await day.isChecked(), 'SingleSelectSegmentedButtonGroup did not update its selected value.');

    const orders = page.getByRole('checkbox', { name: 'Orders' });
    await page.getByText('Orders', { exact: true }).click();
    assert(await orders.isChecked(), 'MultiSelectSegmentedButtonGroup did not update its selected value.');

    await page.getByRole('button', { name: 'Remove Mina Chen' }).click();
    assert(await page.getByTestId('mina-chip').count() === 0, 'InputChip remove action did not update the consumer state.');

    await delay(100);
    await browser.close();
    assert(browserErrors.length === 0, `Browser reported hydration/runtime errors:\n${browserErrors.join('\n')}`);
  } catch (error) {
    throw new Error(`${error instanceof Error ? error.message : String(error)}\nNext server output:\n${output}`);
  } finally {
    server.kill('SIGTERM');
    await Promise.race([
      new Promise((resolveExit) => server.once('exit', resolveExit)),
      delay(5_000),
    ]);
    if (server.exitCode === null) server.kill('SIGKILL');
  }
}

assert(existsSync(join(repositoryRoot, 'dist', 'index.js')), 'Build the library before testing the Next.js fixture.');
assert(process.argv.length === 2 || (process.argv.length === 4 && process.argv[2] === '--test-artifact'), 'Usage: test-next-fixture.mjs [--test-artifact <tarball>]');
mkdirSync(artifactDirectory, { recursive: true });
const temporaryRoot = mkdtempSync(join(artifactDirectory, 'run-'));
fixtureRoot = join(temporaryRoot, 'app');
const extractedPackage = join(temporaryRoot, 'extracted');
const packageDirectory = join(fixtureRoot, 'node_modules', 'm3-expressive-web');
const tarballPath = process.argv[2] === '--test-artifact'
  ? resolve(process.argv[3])
  : join(temporaryRoot, 'm3-expressive-web.tgz');

try {
  mkdirSync(fixtureRoot);
  for (const entry of ['app', 'package.json', 'bun.lock', 'next-env.d.ts', 'next.config.ts', 'tsconfig.json']) {
    cpSync(join(fixtureTemplate, entry), join(fixtureRoot, entry), { recursive: true });
  }

  if (process.argv[2] !== '--test-artifact') {
    console.log('==> Pack library artifact');
    run('bun', ['pm', 'pack', '--filename', tarballPath, '--quiet'], repositoryRoot);
  } else {
    console.log(`==> Test supplied artifact: ${tarballPath}`);
  }
  console.log(`Artifact SHA-512: ${digest(tarballPath)}`);

  console.log('==> Install locked fixture dependencies');
  run('bun', ['install', '--frozen-lockfile'], fixtureRoot);
  console.log('==> Install and verify current packed artifact');
  mkdirSync(extractedPackage);
  run('tar', ['-xzf', tarballPath, '-C', extractedPackage, '--strip-components=1'], temporaryRoot);
  assert(!existsSync(join(extractedPackage, 'src')), 'The fixture package unexpectedly contains source files.');
  assert(existsSync(join(extractedPackage, 'dist', 'index.js')), 'The packed library runtime is missing.');
  cpSync(extractedPackage, packageDirectory, { recursive: true, errorOnExist: true, force: false });
  await verifyInstalledArtifact(extractedPackage, packageDirectory);

  console.log('==> Build Next.js fixture');
  run('bun', ['run', 'build'], fixtureRoot);
  console.log('==> Inspect client chunks for MCU isolation');
  await assertClientChunksExcludeMcu();
  console.log('==> Run production hydration smoke');
  await runBrowserSmoke();
  console.log('Next.js packed consumer build and hydration smoke check passed.');
} finally {
  rmSync(temporaryRoot, { force: true, recursive: true });
}
