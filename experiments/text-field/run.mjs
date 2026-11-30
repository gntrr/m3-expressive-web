import { build } from 'esbuild';
import { chromium, firefox, webkit } from 'playwright';
import { readFile } from 'node:fs/promises';
import assert from 'node:assert/strict';

const bundle = await build({ entryPoints: ['experiments/text-field/harness.jsx'], bundle: true, write: false, platform: 'browser', format: 'iife', jsx: 'automatic' });
const css = await readFile('experiments/text-field/style.css', 'utf8');
const report = {};
for (const [name, engine] of Object.entries({ chromium, firefox, webkit })) {
  let browser;
  try { browser = await engine.launch({ headless: true }); }
  catch (error) { report[name] = { unavailable: String(error).split('\n')[0] }; continue; }
  try {
    const page = await browser.newPage();
    await page.setContent('<style></style><div id="root"></div>');
    await page.locator('style').evaluate((e, css) => { e.textContent = css; }, css);
    await page.addScriptTag({ content: bundle.outputFiles[0].text });
    const mount = async opts => { await page.evaluate(o => window.mount(o), opts); await page.locator('#field').waitFor(); };
    const snap = async () => page.locator('#field').evaluate(e => {
      const l = e.nextElementSibling, control = e.parentElement.getBoundingClientRect(), label = l.getBoundingClientRect();
      return { value: e.value, placeholderShown: e.matches(':placeholder-shown'), focused: e.matches(':focus'), labelY: Math.round(label.top-control.top), labelSize: getComputedStyle(l).fontSize, name: e.labels[0].textContent, desc: e.getAttribute('aria-describedby'), legendWidth: e.parentElement.querySelector('legend')?.getBoundingClientRect().width };
    });
    const out = { version: browser.version(), types: {}, states: {}, aria: {}, editing: {}, geometry: {}, ssr: {} };
    for (const type of ['text', 'email', 'password', 'tel', 'url', 'search']) {
      await mount({ type });
      const empty = await snap();
      await page.locator('#field').focus(); const focus = await snap();
      await page.locator('#field').fill(type === 'email' ? 'a@b.co' : 'x');
      await page.locator('#field').blur(); const filled = await snap();
      out.types[type] = { empty, focus, filled };
      assert.equal(empty.labelSize, '16px'); assert.equal(focus.labelSize, '12px'); assert.equal(filled.labelSize, '12px');
    }
    for (const [key, options] of Object.entries({ disabledEmpty: {disabled:true}, disabledValue:{disabled:true,initial:'value'}, readOnlyEmpty:{readOnly:true},readOnlyValue:{readOnly:true,initial:'value'}, actualPlaceholder:{placeholder:'Example'}, whitespace:{initial:'   '}, controlled:{controlled:true,initial:'hello'}, defaultValue:{initial:'hello'}, error:{error:true}, filled:{variant:'filled'} })) {
      await mount(options); out.states[key] = await snap();
    }
    await mount({}); await page.locator('#field').fill('text');
    out.states.edit = await snap();
    await page.locator('#field').evaluate(e => { e.value = 'programmatic'; });
    out.states.programmatic = await snap();
    await page.locator('button[type=reset]').click(); out.states.nativeReset = await snap();
    await mount({controlled:true,initial:'before'});
    await page.locator('#field').fill('after'); out.states.controlledEdit = await snap();
    await page.locator('button[type=reset]').click(); out.states.controlledReset = await snap();
    await page.evaluate(() => window.probeSet('programmatic React')); await page.waitForFunction(() => document.querySelector('#field').value === 'programmatic React'); out.states.controlledUpdate = await snap();
    await mount({form:'outside'});
    out.states.externalForm = await page.locator('#field').evaluate(e => {
      const external = document.createElement('form'); external.id = 'outside'; document.body.append(external);
      e.value = 'external-value';
      const result = { owner: e.form?.id, submitted: new FormData(external).get('account') };
      external.remove(); return result;
    });
    await mount({}); out.aria.normal = await page.locator('#field').ariaSnapshot();
    await mount({error:true}); out.aria.error = await page.locator('#field').ariaSnapshot();
    await page.locator('#field').fill('abcdef'); await page.locator('#field').evaluate(e => e.setSelectionRange(1,4)); await page.keyboard.insertText('X');
    out.editing.selectionReplace = await snap();
    await page.keyboard.press('Backspace'); out.editing.delete = await snap();
    await page.keyboard.press('ArrowLeft'); out.editing.caret = await page.locator('#field').evaluate(e => e.selectionStart);
    await page.keyboard.press('Meta+z'); out.editing.undo = await snap();
    await page.locator('#field').dispatchEvent('compositionstart', { data: '' });
    await page.locator('#field').dispatchEvent('compositionend', { data: '文' });
    out.editing.syntheticComposition = 'events dispatched; not OS IME';
    await page.emulateMedia({ forcedColors: 'active' });
    out.states.forcedColors = await page.locator('#field').evaluate(e => ({ forced: matchMedia('(forced-colors: active)').matches, outline: getComputedStyle(e).outlineStyle }));
    await page.emulateMedia({ forcedColors: 'none' });
    await mount({initial:'text',label:'A considerably longer label for wrapping and zoom'});
    for (const dir of ['ltr','rtl']) {
      await page.locator('.field').evaluate((e, dir) => { e.dir = dir; e.style.width = '160px'; }, dir);
      out.geometry[dir] = await page.locator('.control').evaluate(e => {
        const l=e.querySelector('label').getBoundingClientRect(), g=e.querySelector('legend').getBoundingClientRect(), c=e.getBoundingClientRect();
        return {label:{x:l.x,y:l.y,width:l.width,height:l.height},legend:{x:g.x,y:g.y,width:g.width,height:g.height},control:{x:c.x,y:c.y,width:c.width,height:c.height},background:getComputedStyle(e.querySelector('fieldset')).backgroundColor};
      });
    }
    const markup = await page.evaluate(() => window.markup({initial:'server'}));
    await page.evaluate(() => window.unmountProbe());
    await page.evaluate(html => { document.querySelector('#root').innerHTML = html; }, markup);
    out.ssr.before = await snap();
    const errors=[]; page.on('console', msg => { if(msg.type()==='error') errors.push(msg.text()); });
    await page.locator('#field').fill('pre-hydration');
    out.ssr.preHydrationEdit = await snap();
    await page.evaluate(() => window.hydrate({initial:'server'}));
    await page.waitForTimeout(100);
    out.ssr.afterHydration = await snap();
    await page.locator('#field').fill('hydrated'); out.ssr.after = await snap(); out.ssr.errors=errors;
    report[name]=out;
  } catch (error) { report[name]={error:String(error), stack:error.stack}; }
  finally { await browser.close(); }
}
console.log(JSON.stringify(report,null,2));
if (report.chromium?.error || report.chromium?.unavailable ||
    Object.values(report).some(result => result.error)) process.exitCode = 1;
