'use strict';

// Optional integration checks. Only this test needs Playwright and a local browser.
const assert = require('node:assert/strict');
const {pathToFileURL} = require('node:url');
const path = require('node:path');
const fs = require('node:fs/promises');
const {chromium} = require('playwright-core');

async function main() {
  const browser = await chromium.launch(process.env.BROWSER_PATH
    ? {executablePath:process.env.BROWSER_PATH} : {channel:'msedge'});
  try {
    const page = await browser.newPage({viewport:{width:1280,height:720},reducedMotion:'reduce'});
    page.setDefaultTimeout(12000);
    const errors = [];
    page.on('pageerror',e=>errors.push(String(e)));
    page.on('requestfailed',r=>errors.push(r.url()));
    page.on('request',r=>{ if(/^https?:/.test(r.url())) errors.push('网络依赖 '+r.url()); });
    await page.goto(pathToFileURL(path.join(__dirname,'../index.html')).href);
    const click = selector=>page.locator(selector).click();
    const text = selector=>page.locator(selector).textContent();
    assert.equal(await text('#name'),'云岫归帆');
    assert.equal(await page.getAttribute('#freeze','title'),'继续动态');
    await page.evaluate(()=>document.fonts.ready);
    assert.ok(await page.evaluate(()=>document.fonts.check('700 24px Shan') && document.fonts.check('16px Verse')));
    for(const tone of ['丹霞','黛紫','水墨','月白','青岚']) {
      await click('[aria-label="'+tone+'"]');
      assert.equal(await text('#tone'),tone);
    }
    await click('#adjust');
    for (const id of ['height','woods','mist']) {
      await page.locator('#'+id).press('End');
      assert.equal(await page.inputValue('#'+id),'100');
    }
    await click('#reset');
    assert.equal(await page.inputValue('#height'),'55');
    await page.locator('#mist').press('Home');
    await click('#done');
    const {x,y,width,height} = await page.locator('#sun').boundingBox();
    await page.mouse.move(x+width/2,y+height/2);
    await page.mouse.down();
    await page.mouse.move(x+width/2-128,y+height/2+36,{steps:4});
    await page.mouse.up();
    await page.waitForURL(/217-0-55-0-65-51-35$/);
    const saved = page.url();
    await click('#like');
    await click('#next');
    assert.notEqual(page.url(),saved);
    await page.goBack();
    await page.waitForURL(saved);
    await page.reload();
    await click('#next');
    await click('#collection');
    await click('.recall');
    assert.equal(page.url(),saved);
    await click('#collection');
    await click('.card .row button');
    assert.ok(await page.isVisible('.empty'));
    await page.keyboard.press('Escape');
    await click('#focus');
    assert.ok(await page.isVisible('#leave'));
    await page.keyboard.press('Escape');
    assert.ok(await page.isHidden('#leave'));
    await click('#help');
    assert.ok(await page.isVisible('#guide'));
    await page.keyboard.press('Escape');
    await click('#freeze');
    assert.equal(await page.getAttribute('#freeze','title'),'暂停动态');
    await click('#freeze');
    await page.mouse.click(600,532);
    await click('#export');
    const proof = ()=>page.locator('#proof').evaluate(canvas=>canvas.toDataURL());
    const withText = await proof();
    await click('#inscribe');
    assert.notEqual(await proof(),withText);
    await click('#inscribe');
    const download = page.waitForEvent('download');
    await click('#save');
    const png = await fs.open(await (await download).path(),'r');
    try {
      const {buffer} = await png.read(Buffer.alloc(24),0,24,0);
      assert.equal(buffer.toString('ascii',1,4),'PNG');
      assert.equal(buffer.readUInt32BE(16),3840);
      assert.equal(buffer.readUInt32BE(20),2160);
    } finally { await png.close(); }
    for (const [width,height] of [[390,844],[320,568],[667,375],[768,1024],[1440,900]]) {
      await page.setViewportSize({width,height});
      await page.waitForTimeout(250);
      for (const selector of ['#help','#focus','#freeze','#export','#adjust','#next','#like','.swatch']) {
        const control = page.locator(selector).first();
        const box = await control.boundingBox();
        assert.ok(box.x>=0 && box.y>=0 && box.x+box.width<=width && box.y+box.height<=height,selector);
        await control.click({trial:true});
      }
    }
    assert.deepEqual(errors,[]);
    console.log('离线交互、收藏恢复、历史导航、PNG 下载及五种视口通过');
  } finally { await browser.close(); }
}
main().catch(e=>{ console.error(e);process.exitCode=1; });
