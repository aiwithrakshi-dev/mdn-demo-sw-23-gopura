#!/usr/bin/env node
/*! Gopura · Design & developed by mydesignnexus — https://www.mydesignnexus.in/ */
import { chromium } from '@playwright/test';
import fs from 'node:fs/promises';
const base=process.env.GOPURA_PREVIEW_URL;
if(!base)throw Error('Actual managed Preview origin required');
const phase=process.env.HERO_AUDIT_PHASE||'after';
await fs.mkdir('docs/hero-fix',{recursive:true});
const browser=await chromium.launch();const results=[];
async function capture(id,options={}){
 const context=await browser.newContext({viewport:options.phone?{width:360,height:740}:{width:1440,height:900},reducedMotion:options.reduced?'reduce':'no-preference'});
 await context.addInitScript(({lowMemory,saveData,noWebgl})=>{
  localStorage.setItem('gopura-theme','dark');
  Object.defineProperty(navigator,'deviceMemory',{configurable:true,get:()=>lowMemory?4:8});
  if(saveData)Object.defineProperty(navigator,'connection',{configurable:true,get:()=>({saveData:true})});
  if(noWebgl){const get=HTMLCanvasElement.prototype.getContext;HTMLCanvasElement.prototype.getContext=function(type,...args){return /webgl/.test(type)?null:get.call(this,type,...args);};}
 },options);
 const page=await context.newPage();const errors=[];page.on('pageerror',e=>errors.push(e.message.replace(/https?:\/\/[^\s]+/g,'[asset URL]')));
 const fallback=options.phone||options.reduced||options.lowMemory||options.saveData||options.noWebgl;
 try{
  await page.goto(base);await page.locator('html[data-app-state=ready]').waitFor({timeout:30000});
  const scene=page.locator('.hero-art [data-gateway-scene]');
  if(fallback)await scene.locator('img').waitFor({timeout:20000});
  else await scene.locator('canvas').waitFor({timeout:30000});
  await page.waitForTimeout(1500);
  const state=await scene.evaluate(e=>({mode:e.dataset.gatewayScene,canvas:!!e.querySelector('canvas'),width:e.getBoundingClientRect().width,height:e.getBoundingClientRect().height,documentWidth:document.documentElement.scrollWidth,viewport:innerWidth,bg:getComputedStyle(document.documentElement).getPropertyValue('--bg').trim(),renderBg:e.querySelector('[data-scene-bg]')?.getAttribute('data-scene-bg')}));
  if(state.documentWidth>state.viewport+1)throw Error('Horizontal overflow');
  if(fallback&&state.canvas)throw Error('Restricted mode mounted3D');
  if(!fallback&&!state.canvas)throw Error('High-capability case did not mount3D');
  if(phase==='after'&&!fallback&&state.renderBg!==state.bg)throw Error('Canvas palette differs from current theme');
  await page.locator('.hero').screenshot({path:`docs/hero-fix/${phase}-${id}.png`});
  results.push({id,status:'PASS',state});
  if(options.theme){
   await page.getByRole('button',{name:/theme/i}).first().click();await page.waitForTimeout(1000);
   const state=await scene.evaluate(e=>({bg:getComputedStyle(document.documentElement).getPropertyValue('--bg').trim(),renderBg:e.querySelector('[data-scene-bg]')?.getAttribute('data-scene-bg'),canvas:!!e.querySelector('canvas')}));
   if(phase==='after'&&state.bg!==state.renderBg)throw Error('Theme change did not update3D palette');
   await page.locator('.hero').screenshot({path:`docs/hero-fix/${phase}-desktop-light.png`});results.push({id:'desktop-light-theme-change',status:'PASS',state});
   await page.getByRole('button',{name:/theme/i}).first().click();await page.waitForTimeout(700);
   const box=await scene.boundingBox();await page.mouse.move(box.x+box.width*.9,box.y+box.height*.15);await page.waitForTimeout(400);
   await page.locator('.hero').screenshot({path:`docs/hero-fix/${phase}-desktop-tilt.png`});results.push({id:'desktop-pointer-tilt',status:'PASS'});
  }
  if(errors.length)throw Error('Uncaught page errors: '+errors.join(';'));
 }catch(e){results.push({id,status:'FAIL',error:e.message.replace(/https?:\/\/[^\s]+/g,'[asset URL]'),errors});}
 await context.close();console.log(id,results.at(-1).status);
}
try{
 await capture('desktop-dark',{theme:true});
 if(phase==='after')for(const [id,options] of [['phone',{phone:true}],['reduced-motion',{reduced:true}],['no-webgl',{noWebgl:true}],['low-memory',{lowMemory:true}],['save-data',{saveData:true}]])await capture(id,options);
}finally{await browser.close();}
await fs.writeFile(`docs/hero-fix/${phase}.json`,JSON.stringify({target:'Actual managed Preview',phase,generatedAt:new Date().toISOString(),scope:'Forced8GB normal-motion WebGL desktop; theme and tilt; restricted-device fallbacks. Screenshots require separate native visual review.',results},null,2)+'\n');process.exitCode=results.some(r=>r.status==='FAIL')?1:0;
