'use strict';
const {chromium}=require('../../../website/node_modules/playwright-core'),fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
(async()=>{
 const browser=await chromium.launch({channel:'msedge',args:['--enable-unsafe-swiftshader','--use-angle=swiftshader']});
 const errors=[];
 try{
  const page=await browser.newPage({viewport:{width:1366,height:768}});
  page.setDefaultTimeout(50000);
  page.on('pageerror',e=>{errors.push(e.message);console.error(e)});page.on('console',e=>{if(e.type()==='error')errors.push(e.text())});
  const out=path.resolve(__dirname,'../../../output/sunHart');fs.mkdirSync(out,{recursive:true});
  const shot=name=>page.screenshot({path:path.join(out,name+'.jpg'),quality:94});
  const act=id=>page.locator('[data-do="'+id+'"]:visible').first().click();
  await page.goto(require('node:url').pathToFileURL(path.resolve(__dirname,'../index.html')).href);await shot('home');
  await act('new');await page.waitForSelector('#sheet .primary');await shot('intro');await act('close');await shot('begin');
  await page.keyboard.press('e');await page.keyboard.press('e');await page.keyboard.press('e');await shot('first');
  await page.keyboard.press('m');await shot('map');await act('close');
  async function quality(label){
   await page.keyboard.press('Escape');await act('settings');await act('quality');
   assert.match(await page.locator('[data-do="quality"]').innerText(),label);
   await act('close');await page.waitForSelector('#hud:visible')
  }
  await quality(/流畅/);
  // Keep software WebGL inexpensive during the long held-key section.
  await page.setViewportSize({width:712,height:400});
  await page.keyboard.press('g');await page.keyboard.down('Shift');await page.keyboard.down('w');
  await page.waitForFunction(()=>document.getElementById('interact').innerText.includes('读取'),null,{timeout:240000});
  await page.keyboard.up('w');await page.keyboard.up('Shift');await page.setViewportSize({width:1366,height:768});await shot('relic');await page.keyboard.press('e');
  await page.waitForSelector('#sheet .story:visible');await shot('story');await act('close');
  await page.keyboard.press('f');await page.waitForTimeout(900);await shot('moon');
  await page.reload();await act('continue');await page.waitForSelector('#hud:visible');
  assert.match(await page.locator('#objective').innerText(),/1 \/ 3/);
  await page.setViewportSize({width:390,height:780});await quality(/精细/);await shot('phone');
  assert.deepEqual(errors,[]);console.log('PASS title, free walking, bridge, first testimony, phases, save, narrow HUD')
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
