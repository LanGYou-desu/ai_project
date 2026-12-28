'use strict';
const {chromium}=require('playwright-core'),path=require('node:path'),assert=require('node:assert/strict');
const {pathToFileURL}=require('node:url'),fs=require('node:fs');
(async()=>{
 const browser=await chromium.launch({channel:'msedge'});
 try{
  const page=await browser.newPage({offline:true,viewport:{width:1280,height:720},hasTouch:true});
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  page.on('request',r=>{if(/^https?:/.test(r.url()))errors.push(r.url())});
  page.setDefaultTimeout(45000);
  const ready=()=>page.waitForFunction(()=>+land.dataset.ready===jobId);
  const url=pathToFileURL(path.resolve(__dirname,'../index.html')).href;
  await page.goto(url);await ready();
  assert(await page.evaluate(()=>!!sea.track));
  await page.mouse.click(520,400);await ready();
  assert(await page.evaluate(()=>!sea.track&&state.strokes.length===1));
  await page.click('#down');await page.mouse.move(520,400);await page.mouse.down();await page.mouse.move(673,446,{steps:6});await page.mouse.up();await ready();
  assert(await page.evaluate(()=>!!sea.track));
  await page.click('#undo');assert(await page.evaluate(()=>!sea.track));
  await page.click('#redo');assert(await page.evaluate(()=>!!sea.track));
  await page.click('#route');await page.mouse.click(520,400);await page.mouse.click(800,376);
  assert(await page.evaluate(()=>!!sea.track&&!port));
  await page.locator('#tide').focus();await page.keyboard.press('ArrowRight');
  await ready();assert.equal(await page.evaluate(()=>state.tide),1);
  await page.click('#help');
  const backup=page.waitForEvent('download');await page.click('#backup');const f=await (await backup).path();
  const saved=JSON.parse(fs.readFileSync(f,'utf8'));assert.equal(saved.strokes.length,2);
  await page.click('#new');await page.click('#help');await page.locator('#file').setInputFiles(f);
  await page.waitForFunction(()=>state.strokes.length===2);
  await page.reload();await ready();assert.deepEqual(await page.evaluate(()=>state),saved);
  await page.click('#hide');await page.mouse.click(322,160);assert(!await page.evaluate(()=>clean));
  await page.click('#next');await ready();
  await page.setViewportSize({width:390,height:844});
  await page.tap('#up');await page.touchscreen.tap(196,410);
  await ready();assert.equal(await page.evaluate(()=>state.strokes.length),1);
  await page.click('#prev');await ready();assert.deepEqual(await page.evaluate(()=>state),saved);
  await page.tap('#pause');const time=await page.evaluate(()=>clock);
  await page.waitForTimeout(110);assert.equal(await page.evaluate(()=>clock),time);
  const download=page.waitForEvent('download');await page.tap('#save');
  const png=fs.readFileSync(await (await download).path());
  assert.equal(png.readUInt32BE(16),2880);assert.equal(png.readUInt32BE(20),5120);
  assert.deepEqual(errors,[]);console.log('离线编辑、航道切换、撤销重做、存档往返、触控及 5K 导出通过')
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
