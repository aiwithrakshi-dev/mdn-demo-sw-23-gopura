#!/usr/bin/env node
/*! Gopura · Design & developed by mydesignnexus — https://www.mydesignnexus.in/ */
import { chromium } from '@playwright/test';
import fs from 'node:fs/promises';
const base = process.env.GOPURA_PREVIEW_URL;
if (!base) throw Error('Actual managed Preview origin required, not a direct dev port');
const timeline = JSON.parse(await fs.readFile('tutorial/output/timeline.json', 'utf8'));
const assets = JSON.parse(await fs.readFile('tutorial/assets.json', 'utf8'));
const browser = await chromium.launch();
const results = [], errors = [];
const context = await browser.newContext({ viewport: { width: 1440, height: 900 }, reducedMotion: 'reduce' });
const page = await context.newPage();
page.on('pageerror', e => errors.push(e.message.replace(/https?:\/\/[^\s]+/g, '[asset URL]')));
function assert(ok, message) { if (!ok) throw Error(message); }
async function test(name, fn) {
  try { results.push({ name, status: 'PASS', details: await fn() }); }
  catch (e) { results.push({ name, status: 'FAIL', error: e.message.replace(/https?:\/\/[^\s]+/g, '[asset URL]') }); }
  console.log(name, results.at(-1).status);
}
async function playing(p) {
  await p.waitForFunction(() => { const v = document.querySelector('video'); return v && v.readyState >= 2 && !v.paused; }, null, { timeout: 60000 });
}
async function captionFrame(p, after = 0) {
  await p.waitForFunction(() => Array.from(document.querySelector('video')?.textTracks || []).some(t => t.kind === 'captions' && t.mode === 'showing' && t.cues?.length > 13), null, { timeout: 30000 });
  const time = await p.locator('video').evaluate((v, start) => {
    const track = Array.from(v.textTracks).find(t => t.kind === 'captions');
    const cue = Array.from(track.cues).find(c => c.startTime > start);
    const time = (cue.startTime + cue.endTime) / 2;
    v.pause(); v.currentTime = time; return time;
  }, after);
  await p.waitForFunction(t => { const v = document.querySelector('video'); return v && !v.seeking && v.readyState >= 2 && Math.abs(v.currentTime - t) < .2; }, time, { timeout: 30000 });
  await p.waitForTimeout(250);
  assert(await p.locator('video').evaluate(v => Array.from(v.textTracks).find(t => t.kind === 'captions')?.activeCues?.length > 0), 'No active native caption at screenshot seek');
}
try {
  await page.goto(base);
  await page.locator('html[data-app-state=ready]').waitFor();
  await page.locator('#film-play').waitFor({ timeout: 30000 });
  await test('no sound autoplay', async () => {
    assert(await page.locator('#film video').count() === 0, 'Video mounted before user action');
    return 'Poster only until explicit Play';
  });
  await test('landing CTA focus', async () => {
    await page.getByRole('button', { name: 'Watch the tutorial', exact: true }).click();
    await page.waitForTimeout(700);
    assert(await page.locator('#film-play').evaluate(e => e === document.activeElement), 'CTA did not focus Play');
  });
  await test('desktop real playback', async () => {
    await page.locator('#film-play').click(); await playing(page);
    return await page.locator('video').evaluate(v => ({ width: v.videoWidth, height: v.videoHeight, duration: v.duration }));
  });
  await test('English captions enabled', async () => {
    await page.waitForFunction(() => Array.from(document.querySelector('video')?.textTracks || []).some(t => t.kind === 'captions' && t.mode === 'showing' && t.cues?.length > 13), null, { timeout: 30000 });
    return await page.locator('video').evaluate(v => Array.from(v.textTracks).map(t => ({ kind: t.kind, mode: t.mode, cues: t.cues?.length })));
  });
  await test('all thirteen measured chapter seeks', async () => {
    const actual = [], buttons = page.locator('#film .film-chapters button');
    assert(await buttons.count() === 13, 'Not thirteen chapter chips');
    for (let i = 0; i < 13; i++) {
      await buttons.nth(i).click(); const expected = timeline.chapters[i].start;
      await page.waitForFunction(s => { const v = document.querySelector('video'); return v && !v.seeking && v.readyState >= 2 && Math.abs(v.currentTime - s) < 2; }, expected, { timeout: 30000 });
      actual.push({ chapter: i + 1, expected, actual: await page.locator('video').evaluate(v => v.currentTime) });
    }
    await page.locator('video').evaluate(v => v.pause()); return actual;
  });
  await captionFrame(page, timeline.chapters[12].start + 2);
  await page.locator('#film').screenshot({ path: 'docs/blank-fix/tutorial-desktop.png' });
  await test('complete spoken transcript', async () => {
    await page.getByRole('button', { name: 'Read the complete transcript' }).click();
    assert(await page.locator('#film .panel h3').count() === 13, 'Incomplete spoken transcript');
  });
  await test('Guides has thirteen current-version clips', async () => {
    await page.goto(base + '/guides'); await page.getByRole('link', { name: /Open clip/ }).first().waitFor();
    assert(await page.getByRole('link', { name: /Open clip/ }).count() === 13, 'Guide clip count mismatch');
    assert(await page.locator('.prose h3').count() === 13, 'Guide transcript count mismatch');
    await page.screenshot({ path: 'docs/blank-fix/tutorial-guides.png', fullPage: false });
  });
  const mobile = await browser.newContext({ viewport: { width: 360, height: 740 }, reducedMotion: 'reduce' });
  const phone = await mobile.newPage();
  await test('mobile 720p playback', async () => {
    await phone.goto(base); await phone.locator('#film-play').waitFor(); await phone.locator('#film-play').click(); await playing(phone);
    const size = await phone.locator('video').evaluate(v => ({ width: v.videoWidth, height: v.videoHeight, viewport: innerWidth, documentWidth: document.documentElement.scrollWidth }));
    assert(size.width === 1280 && size.height === 720, 'Wrong mobile video resolution');
    assert(size.documentWidth <= size.viewport + 1, 'Mobile horizontal overflow');
    await captionFrame(phone, 2);
    await phone.locator('#film').screenshot({ path: 'docs/blank-fix/tutorial-mobile.png' });
    return { ...size, activeNativeCaptions: true };
  });
  await mobile.close();
  await test('interrupted media actionable retry', async () => {
    await page.goto(base); await page.locator('#film-play').waitFor();
    const media = /\/manus-storage\/public\/.*\.(mp4|webm)/;
    await page.route(media, r => r.abort()); await page.locator('#film-play').click();
    await page.getByRole('button', { name: 'Retry playback' }).waitFor({ timeout: 20000 });
    await page.unroute(media); await page.getByRole('button', { name: 'Retry playback' }).click();
    await playing(page); await page.locator('video').evaluate(v => v.pause());
  });
  await test('managed storage range requests', async () => {
    const response = await page.request.get(base + assets.mp4_1080, { headers: { Range: 'bytes=0-1023' } });
    assert(response.status() === 206, 'Storage did not return206');
    return { status: response.status(), contentType: response.headers()['content-type'], contentRange: response.headers()['content-range'], cacheControl: response.headers()['cache-control'] };
  });
} finally { await browser.close(); }
results.push({ name: 'no uncaught page errors', status: errors.length ? 'FAIL' : 'PASS', details: errors });
await fs.writeFile('tutorial/PLAYBACK_QA.json', JSON.stringify({ target: 'Actual managed Preview', generatedAt: new Date().toISOString(), results }, null, 2) + '\n');
process.exitCode = results.some(x => x.status === 'FAIL') ? 1 : 0;
