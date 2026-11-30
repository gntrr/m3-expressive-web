import { build } from 'esbuild';
import { chromium, firefox, webkit } from 'playwright';
import assert from 'node:assert/strict';

const bundle = await build({ entryPoints: ['experiments/indeterminate-checkbox/harness.jsx'], bundle: true, write: false, platform: 'browser', format: 'iife', jsx: 'automatic' });
const js = bundle.outputFiles[0].text;
const report = {};
for (const [name, engine] of Object.entries({ chromium, firefox, webkit })) {
  let browser;
  try { browser = await engine.launch({ headless: true }); }
  catch (error) { report[name] = { unavailable: String(error).split('\n')[0] }; continue; }
  try {
    const page = await browser.newPage();
    await page.setContent('<div id="root"></div>');
    await page.addScriptTag({ content: js });
    const snapshot = async () => page.locator('#input').evaluate(e => ({ checked: e.checked, mixed: e.indeterminate, cssChecked: e.matches(':checked'), cssMixed: e.matches(':indeterminate'), valid: e.validity.valid, data: new FormData(e.form).get('value') }));
    const mount = async (options) => page.evaluate(options => window.mount(options), options);
    const results = { version: browser.version(), matrix: [], rejection: [], accepted: [], canceled: [], reset: [], lifecycle: null };
    for (const checked of [false, true]) for (const mixed of [false, true]) {
      await mount({ checked, mixed });
      const value = await snapshot();
      const aria = await page.locator('#input').ariaSnapshot();
      assert.equal(value.checked, checked); assert.equal(value.mixed, mixed);
      assert.equal(value.cssMixed, mixed);
      assert.equal(value.valid, checked); assert.equal(value.data, checked ? 'on' : null);
      results.matrix.push({ checked, mixed, value, aria });
    }
    for (const checked of [false, true]) for (const action of ['click', 'space', 'wrap', 'explicit']) {
      await mount({ checked, mixed: true });
      if (action === 'click') await page.locator('#input').click();
      if (action === 'space') { await page.locator('#input').focus(); await page.keyboard.press('Space'); }
      if (action === 'wrap') await page.locator('#wrap').click({ position: { x: 4, y: 4 } });
      if (action === 'explicit') await page.locator('#explicit').click();
      const value = await snapshot(); const log = await page.evaluate(() => window.spike.log);
      assert.equal(value.checked, checked); assert.equal(value.mixed, true);
      assert.deepEqual(log.filter(x => x[0] === 'change').map(x => x[1]), [!checked]);
      results.rejection.push({ checked, action, value, log });
    }
    for (const mode of ['clear', 'retain', 'mixed-only']) for (const flush of [false, true]) {
      await mount({ checked: false, mixed: true, mode, flush });
      await page.locator('#input').click();
      const value = await snapshot(); const log = await page.evaluate(() => window.spike.log);
      assert.equal(value.checked, mode !== 'mixed-only'); assert.equal(value.mixed, mode === 'retain');
      results.accepted.push({ mode, flush, value, log });
    }
    for (const cancel of ['capture', 'bubble']) for (const mode of ['reject', 'clear']) for (const flush of [false, true]) {
      await mount({ checked: false, mixed: true, cancel, mode, flush });
      await page.locator('#input').click();
      const value = await snapshot();
      const log = await page.evaluate(() => window.spike.log);
      if (name === 'chromium' && mode === 'clear') {
        assert.deepEqual([value.checked, value.mixed], [false, true]);
        assert(log.some(x => x[0] === 'layout' && x[1] === true && x[2] === false));
      }
      results.canceled.push({ cancel, mode, flush, value, log });
    }
    await mount({ checked: false, mixed: true, disabled: true });
    results.disabledAria = await page.locator('#input').ariaSnapshot();
    await mount({ checked: false, mixed: true, strategy: 'effect-only' });
    await page.locator('#input').click();
    results.effectOnly = await snapshot();
    await mount({ checked: false, mixed: true });
    await page.locator('#input').evaluate(e => { e.checked = true; });
    await page.evaluate(() => document.querySelector('#form').reset());
    results.reset.push({ kind: 'reset()', value: await snapshot() });
    await page.locator('#input').evaluate(e => { e.checked = true; });
    await page.locator('button[type=reset]').click();
    results.reset.push({ kind: 'button', value: await snapshot() });
    await mount({ checked: false, mixed: true, strict: true });
    assert.equal(await page.evaluate(() => window.spike.consumerObject.current === document.querySelector('#input')), true);
    await page.evaluate(() => window.spike.setRefMode('callback'));
    await page.waitForFunction(() => window.spike.refs.includes('consumer-attach'));
    assert.equal(await page.evaluate(() => window.spike.consumerObject.current), null);
    await page.evaluate(() => window.spike.root.unmount());
    results.lifecycle = await page.evaluate(() => window.spike.refs);
    const markup = await page.evaluate(() => window.serverMarkup({ checked: false, mixed: true }));
    await page.locator('#root').evaluate((root, html) => { root.innerHTML = html; }, markup);
    const before = { value: await snapshot(), aria: await page.locator('#input').ariaSnapshot() };
    await page.evaluate(() => window.hydrateProbe({ checked: false, mixed: true }));
    await page.waitForFunction(() => document.querySelector('#input').indeterminate);
    results.hydration = { markup, before, after: { value: await snapshot(), aria: await page.locator('#input').ariaSnapshot() } };
    report[name] = results;
  } finally { await browser.close(); }
}
console.log(JSON.stringify(report, null, 2));
