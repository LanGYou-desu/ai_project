'use strict';
const {chromium}=require('playwright-core'),assert=require('node:assert/strict'),path=require('node:path');
const url=require('node:url').pathToFileURL(path.join(__dirname,'../index.html')).href;
(async()=>{
 const browser=await chromium.launch({channel:'msedge',args:['--enable-unsafe-swiftshader']});
 try{
  const page=await browser.newPage({viewport:{width:1220,height:800},offline:true});
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  page.on('console',m=>{if(m.type()==='error')errors.push(m.text())});
  page.setDefaultTimeout(60000);
  await page.goto(url);
  const state=()=>page.evaluate(()=>ui.model.snapshot());
  const click=id=>page.click('#'+id);
  assert.deepEqual(await state(),{season:2,glaze:0,cut:0});
  await click('trim');
  await page.mouse.click(361,370);
  assert.equal((await state()).cut,0);
  assert.equal(await page.isEnabled('#cut'),true);
  await click('cut');assert.equal((await state()).cut,1);
  await click('undo');assert.equal((await state()).cut,0);
  await click('redo');assert.equal((await state()).cut,1);
  await click('done');await click('seasons button:last-child');
  await click('glaze');await click('colors button:nth-child(3)');
  await page.reload();
  assert.deepEqual(await state(),{season:3,glaze:2,cut:1});
  assert.equal(await page.evaluate(()=>art.mapleTree.branches[0].g.visible),false);
  await click('trim');await click('restore');await click('done');
  await click('seasons button:first-child');
  const position=()=>page.evaluate(()=>art.camera.position.toArray());
  const home=await position();
  await page.mouse.move(500,400);await page.mouse.down();await page.mouse.move(680,460);await page.mouse.up();
  assert.notDeepEqual(await position(),home);
  await page.mouse.wheel(0,-250);await page.waitForFunction(()=>art.camera.top<4);
  await click('home');assert.deepEqual(await position(),home);
  await click('hide');assert.ok(await page.isHidden('nav'));
  await page.mouse.click(500,400);assert.ok(await page.isVisible('nav'));
  await page.setViewportSize({width:360,height:800});
  await click('glaze');
  assert.ok(await page.evaluate(()=>[...document.querySelectorAll('button')].every(b=>{
   const r=b.getBoundingClientRect();return r.left>=0&&r.right<=innerWidth
  })));
  assert.deepEqual(errors,[]);
  console.log('离线交互、存档、镜头与窄屏检查通过')
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
