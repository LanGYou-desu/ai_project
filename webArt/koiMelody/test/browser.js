'use strict';

// Optional. Install playwright-core locally and provide a Chromium browser.
const {chromium}=require('playwright-core');
const assert=require('node:assert/strict');
const fs=require('node:fs/promises');
const path=require('node:path');
const {pathToFileURL}=require('node:url');

async function run(){
  const browser=await chromium.launch(process.env.BROWSER_PATH?
    {executablePath:process.env.BROWSER_PATH}:{channel:'msedge'});
  try{
    const page=await browser.newPage({viewport:{width:1280,height:720},hasTouch:true});
    const errors=[];
    page.setDefaultTimeout(5000);
    page.on('pageerror',e=>errors.push(e.message));
    page.on('requestfailed',r=>errors.push(r.url()));
    page.on('request',r=>{if(/^https?:/.test(r.url()))errors.push(r.url())});
    await page.context().setOffline(true);
    await page.goto(pathToFileURL(path.join(__dirname,'../index.html')).href);
    const click=s=>page.locator(s).click();
    const option=name=>page.locator('#menu button').filter({hasText:name}).click();
    const visible=s=>page.locator(s).waitFor({state:'visible'});
    const text=s=>page.locator(s).textContent();
    await visible('#wave i:first-child');
    await click('#play');
    await visible('#wave .lit:first-child');
    await click('#score');await option('月落满池');
    assert.equal(await text('#score span'),'月落满池');
    await visible('#play[title^="暂停"]');
    await click('#play');
    await click('#tone');await option('风铃');
    assert.equal(await text('#tone span'),'风铃');
    await click('#scene');await option('月夜');
    assert.equal(await page.locator('#world').getAttribute('data-scene'),'2');
    await click('#mute');await visible('#mute[title^="开启"]');await click('#mute');
    await click('#guide');await click('#freeze');await click('#dismiss');
    await click('#record');await click('#record');
    assert.equal(await text('#score span'),'月落满池');
    await page.keyboard.press('r');
    await page.touchscreen.tap(200,220);
    await page.mouse.move(350,300);
    await page.mouse.down();await page.mouse.move(840,300,{steps:18});await page.mouse.up();
    await page.keyboard.press('r');
    const saved=await page.evaluate(()=>JSON.parse(localStorage.getItem('koi-melody.v1')));
    assert.equal(saved.length,1);
    assert.equal(saved[0].voice,2);
    assert.ok(saved[0].events.length>=6);
    await page.reload();
    await click('#score');await option('拾音');
    assert.equal(await text('#tone span'),'风铃');
    assert.equal(await text('#score span'),saved[0].title);
    await click('#play');await visible('#wave .lit:first-child');
    await click('#play');await click('#play');
    await visible('#play[title^="播放"]');
    const download=page.waitForEvent('download');
    await click('#download');
    const file=await fs.readFile(await (await download).path());
    assert.equal(file.toString('ascii',0,4),'RIFF');
    assert.equal(file.readUInt32LE(40),file.length-44);
    assert.equal(file.readUInt32LE(24),44100);
    assert.ok(file.subarray(44).some(byte=>byte>0));
    page.once('dialog',dialog=>dialog.accept());
    await click('#score');await click('#menu .remove');
    assert.equal(await text('#score span'),'荷风入弦');
    await page.keyboard.press('Escape');
    for(const [width,height] of [[320,568],[390,844],[568,320],[768,1024],[1024,768],[1440,900]]){
      await page.setViewportSize({width,height});
      for(const id of ['play','record','score','tone','scene','download','guide']){
        const b=await page.locator('#'+id).boundingBox();
        assert.ok(b.x>=0 && b.x+b.width<=width && b.y>=0 && b.y+b.height<=height,id+' '+width);
        await page.locator('#'+id).click({trial:true});
      }
      await click('#scene');
      const box=await page.locator('#menu').boundingBox();
      assert.ok(box.y>=0 && box.x>=0 && box.x+box.width<=width);
      await page.keyboard.press('Escape');
    }
    assert.deepEqual(errors,[]);
    console.log('离线浏览器测试通过');
  }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1});
