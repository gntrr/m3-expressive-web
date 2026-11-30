import { build } from 'esbuild';
import { chromium, firefox, webkit } from 'playwright';
import assert from 'node:assert/strict';

const result = await build({ entryPoints: ['experiments/indeterminate-checkbox/phase2-harness.jsx'], bundle: true, write: false, platform: 'browser', format: 'iife', jsx: 'automatic', logLevel: 'silent' });
const code = result.outputFiles[0].text;
const report = {};
for (const [browserName, engine] of Object.entries({ chromium, firefox, webkit })) {
  let browser;
  try { browser = await engine.launch({ headless: true }); } catch (error) { report[browserName] = { unavailable: String(error).split('\n')[0] }; continue; }
  const page = await browser.newPage();
  await page.setContent('<div id="root"></div>');
  await page.addScriptTag({ content: code });
  const results = { version: browser.version(), baseline: [], candidates: [], actions: [], resets: [] };
  const run = async (options, action = 'pointer') => {
    await page.evaluate(o => window.mountPhase2(o), options);
    const input = page.locator('input').first();
    if (action === 'pointer') await input.click();
    else if (action === 'space') { await input.focus(); await page.keyboard.press('Space'); }
    else if (action === 'wrap') await page.locator('#wrap').click({ position: { x: 4, y: 4 } });
    else if (action === 'explicit') await page.locator('#explicit').click();
    else if (action === 'click') await input.evaluate(e => e.click());
    else if (action === 'dispatch') await input.evaluate(e => e.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true })));
    await page.waitForTimeout(30);
    const snap = await page.evaluate(() => window.snapshotPhase2());
    snap.aria = await input.ariaSnapshot();
    return snap;
  };
  for (const kind of ['checkbox', 'radio', 'switch', 'mixed', 'lib-checkbox', 'lib-radio', 'lib-switch', 'single', 'multi']) {
    for (const cancel of ['none', 'capture', 'bubble']) for (const accept of [false, true]) for (const flush of [false, true]) {
      const options = { kind, cancel, accept, flush };
      const snap = await run(options);
      if (browserName === 'chromium') {
        assert.equal(snap.callbacks, 1);
        assert.equal(snap.committed, accept);
        assert.equal(snap.checked, accept && cancel === 'none');
      }
      results.baseline.push({ ...options, checked: snap.checked, mixed: snap.mixed, committed: snap.committed, callbacks: snap.callbacks, form: snap.form, aria: snap.aria,
        change: snap.log.filter(e => e.stage === 'synthetic-change').map(({ trusted, prevented, phase }) => ({ trusted, prevented, phase })) });
    }
  }
  for (const candidate of ['none', 'microtask', 'task']) for (const cancel of ['none', 'capture', 'bubble']) for (const flush of [false, true]) for (const action of ['pointer', 'space', 'click', 'dispatch']) {
    const options = { kind: 'mixed', candidate, cancel, flush, accept: true };
    results.candidates.push({ ...options, action, ...(await run(options, action)) });
  }
  for (const action of ['pointer', 'space', 'wrap', 'explicit', 'click', 'dispatch']) {
    results.actions.push({ action, ...(await run({ kind: 'mixed', accept: true, cancel: 'bubble' }, action)) });
  }
  results.nativeEvents = [];
  for (const cancel of ['none', 'capture', 'bubble']) for (const accept of [false, true]) {
    const snap = await run({ kind: 'checkbox', accept, cancel });
    results.nativeEvents.push({ cancel, accept, checked: snap.checked, committed: snap.committed, callbacks: snap.callbacks, log: snap.log });
  }
  results.races = [];
  await page.evaluate(() => window.mountPhase2({ kind: 'mixed', accept: true, cancel: 'bubble', candidate: 'task' }));
  await page.locator('input').first().dblclick({ delay: 0 });
  await page.waitForTimeout(30);
  results.races.push({ kind: 'double-pointer', ...(await page.evaluate(() => window.snapshotPhase2())) });
  await page.evaluate(() => {
    window.mountPhase2({ kind: 'mixed', accept: true, cancel: 'bubble', candidate: 'task' });
    document.querySelector('input').click();
    window.phase2.root.unmount();
  });
  await page.waitForTimeout(30);
  results.races.push({ kind: 'unmount-before-task', log: await page.evaluate(() => window.phase2.log) });
  for (const reset of ['native', 'controlled', 'cancel']) for (const method of ['reset()', 'button']) {
    await page.evaluate(reset => window.mountPhase2({ kind: 'checkbox', accept: true, cancel: 'none', reset }), reset);
    await page.locator('input').first().click();
    const pre = await page.locator('input').first().evaluate(e => ({ checked: e.checked, defaultChecked: e.defaultChecked }));
    if (method === 'button') await page.locator('button[type=reset]').click();
    else await page.evaluate(() => document.querySelector('form').reset());
    await page.waitForTimeout(30);
    const after = await page.evaluate(() => window.snapshotPhase2());
    results.resets.push({ reset, method, pre, checked: after.checked, committed: after.committed, form: after.form });
  }
  report[browserName] = results;
  await browser.close();
}
for (const r of Object.values(report)) if (r.baseline) {
  r.candidateSummary = r.candidates.map(({kind, candidate, cancel, flush, accept, action, checked, mixed, committed, callbacks, log}) => ({kind, candidate, cancel, flush, accept, action, checked, mixed, committed, callbacks, timeline: log.map(x => x.stage)}));
  r.candidates = r.candidates.filter(x => x.cancel === 'bubble' && x.flush === false && ['pointer', 'click'].includes(x.action));
}
console.log(JSON.stringify(report));
