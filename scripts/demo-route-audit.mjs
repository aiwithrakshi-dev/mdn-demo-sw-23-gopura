#!/usr/bin/env node
/*! Gopura · Design & developed by mydesignnexus — https://www.mydesignnexus.in/ */
import { chromium } from '@playwright/test';
import fs from 'node:fs/promises';
const base=process.env.GOPURA_PREVIEW_URL;
if(!base)throw Error('Actual managed Preview origin required');
const browser=await chromium.launch();const results=[];
const routes=['/app','/app/catalog','/app/toolsets','/app/keys','/app/connections','/app/end-users','/app/playground','/app/logs','/app/usage','/app/alerts','/app/audit','/app/settings'];
try {for(const phone of [false,true]){
 const context=await browser.newContext({viewport:phone?{width:360,height:740}:{width:1440,height:900},reducedMotion:phone?'reduce':'no-preference'});
 await context.addInitScript(()=>{for(const name of ['localStorage','sessionStorage'])Object.defineProperty(window,name,{configurable:true,get(){throw new DOMException('Blocked by browser policy','SecurityError');}});});
 const page=await context.newPage();const errors=[];page.on('pageerror',e=>errors.push(e.message.replace(/https?:\/\/[^\s]+/g,'[asset URL]')));
 try {
  await page.goto(base+'/login');await page.getByLabel('Email').fill('owner@navya.demo');await page.getByLabel('Password',{exact:true}).fill('Demo@12345');await page.getByRole('button',{name:'Sign in',exact:true}).click();await page.waitForURL('**/app',{timeout:30000});
  for(const route of routes){
   try{await page.goto(base+route);await page.locator('html[data-app-state=ready]').waitFor({timeout:30000});await page.locator('main h1').first().waitFor({timeout:30000});await page.waitForFunction(()=>{const m=document.querySelector('main');return m&&m.innerText.length>180&&!/Loading workspace|Fetching workspace|Loading\.\.\./i.test(m.innerText);},null,{timeout:30000});
    const state=await page.locator('main').evaluate(m=>({heading:m.querySelector('h1')?.innerText,textLength:m.innerText.length,documentWidth:document.documentElement.scrollWidth,viewport:innerWidth}));
    if(new URL(page.url()).pathname!==route||state.documentWidth>state.viewport+1)throw Error('Wrong route or horizontal overflow');results.push({device:phone?'phone':'desktop',route,status:'PASS',state});
   }catch(e){results.push({device:phone?'phone':'desktop',route,status:'FAIL',error:e.message.replace(/https?:\/\/[^\s]+/g,'[asset URL]')});}console.log(phone?'phone':'desktop',route,results.at(-1).status);
  }
  await page.screenshot({path:`docs/blank-fix/demo-${phone?'phone':'desktop'}-blocked-storage.png`});
 }catch(e){results.push({device:phone?'phone':'desktop',scope:'sign-in',status:'FAIL',error:e.message.replace(/https?:\/\/[^\s]+/g,'[asset URL]')});}
 results.push({device:phone?'phone':'desktop',scope:'uncaught page errors',status:errors.length?'FAIL':'PASS',errors});await context.close();
}}finally{await browser.close();}
await fs.writeFile('docs/blank-fix/demo-routes.json',JSON.stringify({target:'Actual managed Preview',generatedAt:new Date().toISOString(),scope:'Owner sign-in and twelve route reloads; local and session storage denied; desktop normal motion and phone reduced motion; no mutation except fictional-account sign-in',results},null,2)+'\n');process.exitCode=results.some(r=>r.status==='FAIL')?1:0;
