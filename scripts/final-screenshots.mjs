#!/usr/bin/env node
/*! Gopura · Design & developed by mydesignnexus — https://www.mydesignnexus.in/ */
import {spawn} from 'node:child_process';
import {chromium} from '@playwright/test';
import fs from 'node:fs/promises';
const base='http://127.0.0.1:3109';
const server=spawn(process.execPath,['dist/index.js'],{env:{...process.env,NODE_ENV:'production',PORT:'3109'},stdio:'ignore'});
let browser;
try {
 for(let i=0;i<50;i++){try{if((await fetch(base+'/api/health')).ok)break;}catch{}await new Promise(r=>setTimeout(r,500));}
 browser=await chromium.launch();const context=await browser.newContext({viewport:{width:1440,height:900},reducedMotion:'reduce'});const page=await context.newPage();
 await page.goto(base+'/');await page.getByRole('heading',{level:1}).waitFor();await page.waitForTimeout(1200);
 await page.screenshot({path:'docs/screenshots/landing-final.png',fullPage:true});
 await page.locator('#film').screenshot({path:'docs/screenshots/film-readiness-section.png'});
 await page.locator('#contact').screenshot({path:'docs/screenshots/contact.png'});
 await context.request.post(base+'/api/v1/auth/login',{data:{email:'admin@gopura.demo',password:'Demo@12345'}});
 await page.goto(base+'/admin/system');await page.getByRole('heading',{name:'Runtime and vault',exact:true}).waitFor({timeout:30000});await page.getByRole('heading',{name:'pincode dataset',exact:true}).waitFor({timeout:30000});
 await page.screenshot({path:'docs/screenshots/admin-system-final.png',fullPage:true});
 const phone=await browser.newContext({viewport:{width:360,height:740},reducedMotion:'reduce'});
 await phone.request.post(base+'/api/v1/auth/login',{data:{email:'owner@navya.demo',password:'Demo@12345'}});
 const boot=await phone.request.get(base+'/api/v1/bootstrap').then(r=>r.json());
 const eu=boot.endUsers?.[0];if(!eu)throw new Error('No real end-user fixture available');
 const issued=await phone.request.post(base+'/api/v1/connect-links',{data:{endUserId:eu.id,purpose:'Read the listed simulated DigiLocker documents'}}).then(r=>r.json());
 if(!issued.link)throw new Error('Consent link creation failed');const consent=await phone.newPage();await consent.goto(base+issued.link);await consent.locator('.loading-state').waitFor({state:'hidden',timeout:30000});await consent.waitForTimeout(1200);await consent.screenshot({path:'docs/screenshots/consent-mobile.png',fullPage:true});
 await fs.writeFile('docs/FINAL_SCREENSHOTS.md','<!-- Gopura · Design & developed by mydesignnexus — https://www.mydesignnexus.in/ -->\n# Final screenshot scope\n\nReal production-built landing, the honestly gated film section (not a rendered film), Contact us, data-backed Admin System and a valid phone end-user consent page were captured. Main app screens were copied from the latest settled affected geometry capture set. Consent tokens remain in memory and the database stores only their hash. No consent was approved by the screenshot run.\n');
 console.log('Final real landing/contact/admin/consent screenshots captured.');
} finally {if(browser)await browser.close();server.kill('SIGTERM');}
