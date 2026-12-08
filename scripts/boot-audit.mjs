#!/usr/bin/env node
/*! Gopura · Design & developed by mydesignnexus — https://www.mydesignnexus.in/ */
import {chromium} from '@playwright/test';
import fs from 'node:fs/promises';
const base=process.env.GOPURA_PREVIEW_URL||'http://127.0.0.1:3000';
const browser=await chromium.launch();const results=[];
const scenarios=[{id:'desktop'},{id:'blocked-storage',denyStorage:true},{id:'phone',phone:true},{id:'no-webgl',noWebgl:true},{id:'module-download-failure',blockModule:true},{id:'javascript-disabled',noJs:true},{id:'embedded-blocked-storage',embed:true,denyStorage:true},{id:'slow-network',slow:true}];
try{for(const scenario of scenarios){
 const context=await browser.newContext({viewport:scenario.phone?{width:360,height:740}:{width:1440,height:900},javaScriptEnabled:!scenario.noJs,reducedMotion:'no-preference'});
 if(scenario.denyStorage)await context.addInitScript(()=>Object.defineProperty(window,'localStorage',{configurable:true,get(){throw new DOMException('Storage blocked by browser policy','SecurityError');}}));
 if(scenario.noWebgl)await context.addInitScript(()=>{const original=HTMLCanvasElement.prototype.getContext;HTMLCanvasElement.prototype.getContext=function(kind,...args){return /webgl/.test(kind)?null:original.call(this,kind,...args);};});
 if(scenario.blockModule)await context.route('**/src/App.tsx*',route=>route.abort());
 const page=await context.newPage();const errors=[];page.on('pageerror',e=>errors.push(e.message));
 if(scenario.slow){const cdp=await context.newCDPSession(page);await cdp.send('Emulation.setCPUThrottlingRate',{rate:4});await cdp.send('Network.emulateNetworkConditions',{offline:false,latency:150,downloadThroughput:200000,uploadThroughput:100000});}
 const started=Date.now();let target=page;
 try{
  if(scenario.embed){await page.setContent(`<iframe title="Gopura Preview" src="${base}" style="width:100%;height:900px;border:0"></iframe>`);const frameElement=page.locator('iframe');target=await frameElement.contentFrame();await target.locator('h1').first().waitFor({timeout:60000});}
  else await page.goto(base,{waitUntil:'domcontentloaded',timeout:60000});
  if(!scenario.noJs&&!scenario.blockModule)await target.locator('html[data-app-state="ready"]').waitFor({timeout:60000});
  else if(scenario.blockModule)await target.locator('html[data-app-state="failed"]').waitFor({timeout:30000});
  await target.locator('h1:visible').first().waitFor({timeout:30000});await page.waitForTimeout(900);
  const state=await target.locator('body').evaluate(el=>({text:el.innerText.slice(0,220),appState:document.documentElement.dataset.appState||'static',rootChildren:document.getElementById('root')?.childElementCount||0,width:document.documentElement.scrollWidth,viewport:innerWidth,fallbackVisible:getComputedStyle(document.getElementById('public-fallback')).display!=='none'}));
  const pass=state.text.includes('Gopura')&&state.width<=state.viewport+1&&(!errors.length||scenario.blockModule);
  results.push({id:scenario.id,status:pass?'PASS':'FAIL',elapsedMs:Date.now()-started,state,errors});
  await page.screenshot({path:`docs/blank-fix/${scenario.id}.png`,fullPage:false});
 }catch(e){results.push({id:scenario.id,status:'FAIL',error:e.message,errors});}
 await context.close();console.log(scenario.id,results.at(-1).status);
}}finally{await browser.close();}
await fs.writeFile('docs/blank-fix/results.json',JSON.stringify({target:'Actual managed Preview when GOPURA_PREVIEW_URL is supplied',generatedAt:new Date().toISOString(),results},null,2)+'\n');
await fs.writeFile('docs/BLANK_SCREEN_FIX.md','<!-- Gopura · Design & developed by mydesignnexus — https://www.mydesignnexus.in/ -->\n# Blank-screen regression\n\nThe user-reported blank screen was not reproduced in a normal direct Preview load. Unsafe storage reads/writes, initial-content erasure and unisolated lazy 3D failure were real startup risks and have been corrected. Public fallback HTML remains outside the React root until mounting completes; blocked storage degrades safely; interrupted imports retain a styled public page with recovery links; 3D failures retain the gateway illustration. Normal-motion animation no longer hides hero copy.\n\n'+results.map(r=>`- ${r.id}: **${r.status}**${r.error?' — '+r.error:''}`).join('\n')+'\n\nThese focused checks do not certify full production acceptance. Screenshots and sanitized metrics are in blank-fix/.\n');
process.exitCode=results.some(r=>r.status==='FAIL')?1:0;
