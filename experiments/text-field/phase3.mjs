import { build } from 'esbuild';
import { chromium, firefox } from 'playwright';
import { readFile } from 'node:fs/promises';
import assert from 'node:assert/strict';
const bundle=await build({entryPoints:['experiments/text-field/harness.jsx'],bundle:true,write:false,platform:'browser',format:'iife',jsx:'automatic'});
const base=await readFile('experiments/text-field/style.css','utf8');
const fix=await readFile('experiments/text-field/phase3.css','utf8');
const results={};
for(const [name,engine] of Object.entries({chromium,firefox})) {
  const browser=await engine.launch({headless:true});
  try {
    const page=await browser.newPage();page.setDefaultTimeout(7000);
    await page.setContent('<style></style><style id="candidate"></style><div id="root"></div>');
    await page.locator('style').first().evaluate((e,v)=>e.textContent=v,base);
    await page.addScriptTag({content:bundle.outputFiles[0].text});
    const mount=async options=>{await page.evaluate(o=>window.mount(o),{variant:'filled',...options});await page.locator('#field').waitFor();};
    const measure=()=>page.locator('.field').evaluate(e=>{
      const c=e.querySelector('.control'),i=e.querySelector('input'),l=e.querySelector('label'),h=e.querySelector('#help');
      const b=x=>{const r=x.getBoundingClientRect();return {x:r.x,y:r.y,width:r.width,height:r.height,bottom:r.bottom};};
      const cs=getComputedStyle(i),ls=getComputedStyle(l);
      return {control:b(c),input:b(i),label:b(l),support:b(h),paddingTop:cs.paddingTop,lineHeight:ls.lineHeight,fontSize:ls.fontSize,
        lines:Math.round(l.getBoundingClientRect().height/parseFloat(ls.lineHeight)),position:ls.position,overflowWrap:ls.overflowWrap,
        value:i.value,focused:i.matches(':focus'),placeholderShown:i.matches(':placeholder-shown'),
        textTop:i.getBoundingClientRect().top+parseFloat(cs.paddingTop),outline:getComputedStyle(i).outlineStyle};
    });
    const out={version:browser.version(),cases:[],baseline:{},interaction:{}};
    const long='A considerably longer label for wrapping and zoom';
    await mount({label:long,initial:'value'});await page.locator('.field').evaluate(e=>e.style.width='160px');
    out.baseline.original=await measure();
    for(const layout of ['grid','flex']) {
      await page.locator('#candidate').evaluate((e,v)=>e.textContent=v,fix);
      for(const [kind,label] of Object.entries({short:'Account',long,unbroken:'SupercalifragilisticexpialidociousSupercalifragilistic',translated:'Nama lengkap penerima dengan alamat yang sangat panjang'})) {
        for(const width of [320,240,200,160,120]) for(const direction of ['ltr','rtl']) {
          await mount({label,initial:'value'});
          await page.locator('.field').evaluate((e,o)=>{e.dataset.layout=o.layout;e.dir=o.direction;e.style.width=o.width+'px';},{layout,direction,width});
          const unfocused=await measure();
          await page.locator('#field').focus();const focused=await measure();
          out.cases.push({layout,kind,width,direction,unfocused,focused});
        }
      }
    }
    await mount({label:long,initial:'value'});
    await page.locator('.field').evaluate(e=>{e.dataset.layout='grid';e.style.width='160px';e.style.fontSize='32px';e.style.lineHeight='48px';});
    out.baseline.enlarged=await measure();
    await mount({label:'Account',placeholder:'Example'});
    await page.locator('.field').evaluate(e=>e.dataset.layout='grid');
    out.interaction.empty=await measure();
    await page.locator('label').click();out.interaction.labelFocus=await measure();
    await page.locator('#field').fill('hello');out.interaction.edit=await measure();
    out.interaction.form=await page.locator('#field').evaluate(e=>new FormData(e.form).get('account'));
    await page.locator('button[type=reset]').click();out.interaction.reset=await measure();
    out.interaction.aria=await page.locator('#field').ariaSnapshot();
    await mount({controlled:true,initial:'first'});await page.locator('.field').evaluate(e=>e.dataset.layout='grid');
    await page.locator('#field').fill('second');await page.evaluate(()=>window.probeSet('third'));
    await page.waitForFunction(()=>document.querySelector('#field').value==='third');out.interaction.controlled=await measure();
    for (const [key,options] of Object.entries({longEmpty:{label:long},disabledEmpty:{disabled:true},disabledValue:{disabled:true,initial:'hello'},readOnlyEmpty:{readOnly:true},readOnlyValue:{readOnly:true,initial:'hello'},error:{error:true,initial:'hello'}})) {
      await mount(options);await page.locator('.field').evaluate(e=>{e.dataset.layout='grid';e.style.width='160px';});
      out.interaction[key]=await measure();
      if(key==='longEmpty') {await page.locator('label').click();out.interaction.longEmptyFocused=await measure();}
    }
    await mount({label:long,initial:'value'});await page.locator('.field').evaluate(e=>{e.dataset.layout='grid';e.style.width='160px';e.dir='rtl';e.querySelector('input').dir='ltr';});
    out.interaction.inputDirection=await page.locator('#field').evaluate(e=>getComputedStyle(e).direction);
    await page.locator('html').evaluate(e=>e.style.fontSize='32px');out.interaction.rootScale=await measure();
    await page.locator('html').evaluate(e=>e.style.fontSize='');
    await page.locator('#help').evaluate(e=>e.textContent='Long supporting or error text must wrap and remain outside the editable field without clipping.');
    out.interaction.longSupport=await measure();
    await page.locator('button[type=reset]').focus();await page.keyboard.press('Shift+Tab');
    out.interaction.keyboard=await measure();
    assert.equal(out.interaction.keyboard.focused,true);
    assert.equal(out.interaction.keyboard.outline,'solid');
    await page.emulateMedia({forcedColors:'active'});await page.locator('#field').focus();
    out.interaction.forced=await page.locator('#field').evaluate(e=>({active:matchMedia('(forced-colors: active)').matches,outline:getComputedStyle(e).outlineStyle,color:getComputedStyle(e).outlineColor}));
    assert.equal(out.interaction.form,'hello');assert.equal(out.interaction.labelFocus.focused,true);
    results[name]=out;
  } finally {await browser.close();}
}
for(const [name,v] of Object.entries(results)) {
  const overlaps=v.cases.filter(c=>c.unfocused.label.bottom>c.unfocused.textTop+.1);
  assert.equal(overlaps.length,0, `${name}: nonempty label overlaps editable row`);
  console.log(JSON.stringify({engine:name,version:v.version,original:v.baseline.original,enlarged:v.baseline.enlarged,
    short:v.cases.find(c=>c.layout==='grid'&&c.kind==='short'&&c.width===320&&c.direction==='ltr'),
    long:v.cases.find(c=>c.layout==='grid'&&c.kind==='long'&&c.width===160&&c.direction==='ltr'),
    minWidth:v.cases.filter(c=>c.width===120&&c.direction==='ltr').map(c=>({layout:c.layout,kind:c.kind,height:c.unfocused.control.height,labelBottom:c.unfocused.label.bottom,textTop:c.unfocused.textTop})),
    overlaps:overlaps.map(c=>[c.layout,c.kind,c.width,c.direction]),interaction:v.interaction}));
}
