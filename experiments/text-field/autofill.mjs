import { build } from 'esbuild';
import { chromium } from 'playwright';
import { readFile } from 'node:fs/promises';
const bundle=await build({entryPoints:['experiments/text-field/harness.jsx'],bundle:true,write:false,platform:'browser',format:'iife',jsx:'automatic'});
const browser=await chromium.launch({headless:true});
try {
  const page=await browser.newPage();
  await page.setContent('<style></style><div id="root"></div>');
  await page.locator('style').evaluate((e,css)=>e.textContent=css,await readFile('experiments/text-field/style.css','utf8'));
  await page.addScriptTag({content:bundle.outputFiles[0].text});
  await page.evaluate(()=>window.mount({variant:'filled',type:'email'}));
  await page.locator('#field').waitFor();
  const cdp=await page.context().newCDPSession(page);
  try {
    await cdp.send('DOM.enable'); await cdp.send('Autofill.enable');
    const root=await cdp.send('DOM.getDocument');
    const {nodeId}=await cdp.send('DOM.querySelector',{nodeId:root.root.nodeId,selector:'#field'});
    const {node}=await cdp.send('DOM.describeNode',{nodeId});
    await cdp.send('Autofill.trigger',{fieldId:node.backendNodeId,address:{fields:[{name:'EMAIL_ADDRESS',value:'spike@example.test'}]}});
    console.log(JSON.stringify(await page.locator('#field').evaluate(e=>({value:e.value,autofill:e.matches(':autofill'),shown:e.matches(':placeholder-shown'),labelSize:getComputedStyle(e.nextElementSibling).fontSize}))));
  } catch(error) { console.log(JSON.stringify({unavailable:String(error)})); }
} finally {await browser.close();}
