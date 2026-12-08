/*! Gopura · Design & developed by mydesignnexus — https://www.mydesignnexus.in/ */
import {chromium} from '@playwright/test';import fs from 'node:fs/promises';
const base=process.env.GOPURA_PREVIEW_URL;if(!base)throw Error('Actual managed Preview required');
const source=await fs.readFile('scripts/tutorial-capture.mjs','utf8');const init=source.slice(source.indexOf('const maskInitScript ='),source.indexOf('\nfunction safeText'))+'\nmaskInitScript();';
const browser=await chromium.launch();const ctx=await browser.newContext();await ctx.addInitScript(init);const page=await ctx.newPage();const errors=[];page.on('pageerror',e=>errors.push(e.message));
await page.goto(base+'/login');await page.locator('html[data-app-state=ready]').waitFor();await page.getByRole('button',{name:'Owner',exact:true}).waitFor();
await page.evaluate(()=>{const p=document.createElement('p');p.id='recording-privacy-canary';p.textContent='gpr_test_RECORDING_PRIVACY_CANARY_NOT_A_REAL_KEY';document.body.append(p);});
await page.waitForFunction(()=>document.getElementById('recording-privacy-canary')?.textContent==='[one-time secret hidden]');
const result={scope:'Actual Preview DOM privacy initialization; synthetic marker is not a credential or app fixture',canaryReplaced:true,publicPasswordHidden:!await page.locator('body').innerText().then(t=>t.includes('Demo@12345')),uncaughtErrors:errors,status:errors.length?'FAIL':'PASS',generatedAt:new Date().toISOString()};
await browser.close();await fs.writeFile('tutorial/PRIVACY_INIT_QA.json',JSON.stringify(result,null,2)+'\n');console.log('Capture privacy init',result.status);if(result.status!=='PASS'||!result.publicPasswordHidden)process.exitCode=1;
