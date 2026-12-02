import { build } from 'esbuild';
import { chromium, firefox, webkit } from 'playwright';
import { readFile } from 'node:fs/promises';

const bundle = await build({entryPoints:['experiments/text-field/harness.jsx'],bundle:true,write:false,platform:'browser',format:'iife',jsx:'automatic'});
const css = await readFile('experiments/text-field/style.css','utf8');
const report = {};
for (const [name, engine] of Object.entries({chromium,firefox,webkit})) {
  if (process.env.SPIKE_ENGINE && process.env.SPIKE_ENGINE !== name) continue;
  let browser;
  try { browser = await engine.launch({headless:true}); }
  catch (error) { report[name]={unavailable:String(error).split('\n')[0]}; continue; }
  try {
    const page=await browser.newPage();
    page.setDefaultTimeout(5000);
    await page.setContent('<style></style><div id="root"></div>');
    await page.locator('style').evaluate((el,value)=>el.textContent=value,css);
    await page.addScriptTag({content:bundle.outputFiles[0].text});
    const mount=async options=>{await page.evaluate(o=>window.mount(o),options);await page.locator('#field').waitFor();};
    const snap=()=>page.locator('#field').evaluate(el=>({
      value:el.value,shown:el.matches(':placeholder-shown'),focused:el.matches(':focus'),
      floating:getComputedStyle(el.nextElementSibling).fontSize==='12px',
      placeholder:el.getAttribute('placeholder'),name:el.labels[0].textContent,
      describedby:el.getAttribute('aria-describedby'),
    }));
    const out={version:browser.version(),matrix:{},geometry:{},forcedColors:{},ssr:{},editing:{}};
    for (const type of ['text','email','password','tel','url','search']) {
      out.matrix[type]={};
      for (const [candidate,placeholder] of Object.entries({empty:'',space:' ',real:'Example'})) {
        await mount({variant:'filled',type,placeholder});
        const states={empty:await snap()};
        await page.locator('#field').focus(); states.focus=await snap();
        await page.locator('#field').fill('abc'); states.nonemptyFocus=await snap();
        await page.locator('#field').blur(); states.nonemptyBlur=await snap();
        await page.locator('#field').evaluate(el=>el.value='   '); states.whitespace=await snap();
        await page.locator('#field').evaluate(el=>el.value='programmatic'); states.programmatic=await snap();
        await page.locator('button[type=reset]').click(); states.reset=await snap();
        states.aria=await page.locator('#field').ariaSnapshot();
        out.matrix[type][candidate]=states;
      }
    }
    for (const [key,options] of Object.entries({
      disabledEmpty:{disabled:true}, disabledValue:{disabled:true,initial:'value'},
      readOnlyEmpty:{readOnly:true},readOnlyValue:{readOnly:true,initial:'value'},
      defaultValue:{initial:'value'},controlled:{controlled:true,initial:'value'},
    })) { await mount({variant:'filled',...options});out.matrix[key]=await snap(); }
    await mount({variant:'filled',controlled:true,initial:'before'});
    await page.locator('#field').fill('after');out.matrix.controlledEdit=await snap();
    await page.locator('button[type=reset]').click();out.matrix.controlledReset=await snap();
    await page.evaluate(()=>window.probeSet('updated'));await page.waitForFunction(()=>document.querySelector('#field').value==='updated');out.matrix.controlledUpdate=await snap();
    await mount({variant:'filled',label:'A considerably longer label for wrapping and zoom',initial:'value'});
    for (const dir of ['ltr','rtl']) for(const width of [320,160]) {
      await page.locator('.field').evaluate((el,p)=>{el.dir=p.dir;el.style.width=p.width+'px';}, {dir,width});
      out.geometry[dir+width]=await page.locator('.field').evaluate(el=>{
        const box=e=>{const r=e.getBoundingClientRect();return {x:r.x,y:r.y,width:r.width,height:r.height};};
        return {control:box(el.querySelector('.control')),input:box(el.querySelector('input')),label:box(el.querySelector('label')),support:box(el.querySelector('#help'))};
      });
    }
    await mount({variant:'filled'});
    await page.locator('#field').fill('abcdef');await page.locator('#field').evaluate(e=>e.setSelectionRange(1,4));await page.keyboard.insertText('X');
    out.editing.replace=await snap();await page.keyboard.press('Backspace');out.editing.delete=await snap();
    await page.keyboard.press('ArrowLeft');out.editing.caret=await page.locator('#field').evaluate(e=>e.selectionStart);
    try {
      await page.emulateMedia({forcedColors:'active'});
      out.forcedColors=await page.locator('#field').evaluate(el=>({active:matchMedia('(forced-colors: active)').matches,color:getComputedStyle(el).color,label:getComputedStyle(el.nextElementSibling).color,border:getComputedStyle(el.parentElement).borderBottomColor,outline:getComputedStyle(el).outlineColor}));
      await page.emulateMedia({forcedColors:'none'});
    } catch(error) {out.forcedColors={error:String(error)};}
    for(const [key,options] of Object.entries({emptyControlled:{controlled:true},fullControlled:{controlled:true,initial:'server'},uncontrolled:{initial:'server'}})) {
      await page.evaluate(()=>window.unmountProbe());
      const html=await page.evaluate(o=>window.markup(o),{variant:'filled',...options});
      await page.evaluate(html=>{document.querySelector('#root').innerHTML=html;},html);
      const before=await snap(); await page.locator('#field').fill('pre-edit');const pre=await snap();
      const errors=[]; const listener=msg=>{if(msg.type()==='error')errors.push(msg.text());};page.on('console',listener);
      await page.evaluate(o=>window.hydrate(o),{variant:'filled',...options});
      await page.waitForTimeout(150); const hydrated=await snap();
      await page.locator('#field').fill('post-edit');const after=await snap();page.off('console',listener);
      out.ssr[key]={before,pre,hydrated,after,errors};
    }
    report[name]=out;
  } catch(error) {report[name]={error:String(error),stack:error.stack};}
  finally {await browser.close();}
}
console.log(JSON.stringify(report,null,2));
if(Object.values(report).some(r=>r.error||r.unavailable))process.exitCode=1;
