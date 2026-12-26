'use strict';
const {chromium}=require('playwright-core');
const path=require('node:path'),url=require('node:url'),assert=require('node:assert/strict');
(async()=>{
 const b=await chromium.launch({channel:process.env.BROWSER_CHANNEL||'msedge',args:['--enable-unsafe-swiftshader']});
 try{
  const p=await b.newPage({viewport:{width:1080,height:700},hasTouch:true,offline:true});
  const errors=[];
  p.on('pageerror',e=>errors.push(e.message));
  p.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,350))});
  p.on('request',r=>{if(/^https?:/.test(r.url()))errors.push(r.url())});
  const button=name=>p.locator('[data-act="'+name+'"]:visible').first();
  const click=name=>button(name).click({timeout:15000});
  const pos=()=>p.evaluate(()=>cam.position.toArray());
  await p.goto(url.pathToFileURL(path.join(__dirname,'../index.html')).href);
  await p.waitForFunction(()=>window.cityReady);
  assert.equal(await p.evaluate(()=>info.clipped),0);
  const origin=await pos();
  await p.mouse.move(400,314);await p.mouse.down();await p.mouse.move(513,390);await p.mouse.up();
  await p.waitForFunction(x=>cam.position.x!==x,origin[0]);
  await p.mouse.wheel(0,130);
  await click('home');await p.waitForFunction(x=>cam.position.x===x,origin[0]);
  await p.keyboard.down('w');await p.waitForFunction(x=>cam.position.x!==x,origin[0]);await p.keyboard.up('w');
  await click('book');await p.locator('dialog .go').click();
  assert.equal(await p.locator('article button').count(),6);
  await p.locator('article button').last().click();
  assert.match(await p.locator('#caption').innerText(),/凌霄金殿/);
  for(let i=1;i<=6;i++){
   await p.keyboard.press(String(i));
   await p.waitForFunction(n=>Math.abs(cam.position.x-Outlook.sites[n][2][0])<.001,i-1)
  }
  console.log('离线载入、拖动、键盘移动、归位、手册和六景切换通过');
  await click('time');await p.waitForFunction(()=>painter.U.night.value>.9);
  await click('mist');await p.waitForFunction(()=>painter.U.mist.value<.1);
  const download=p.waitForEvent('download');
  await click('camera');const saved=await download;
  assert.match(saved.suggestedFilename(),/月夜\.png$/);
  const file=await saved.path(),png=require('node:fs').readFileSync(file);
  assert.equal(png.readUInt32BE(0),0x89504e47);assert.equal(png.readUInt32BE(16),1080);assert.ok(png.length>50000);
  await click('time');await p.waitForFunction(()=>painter.U.dawn.value>.9);
  await click('time');await click('mist');await click('hide');await p.locator('#reveal').click();
  await click('auto');await p.evaluate(()=>update(12.1));
  assert.match(await p.locator('#caption').innerText(),/云山全境/);
  await click('auto');
  await p.setViewportSize({width:390,height:844});
  await button('next').tap();assert.match(await p.locator('#caption').innerText(),/南门灯市/);
  await button('map').tap();await p.locator('article button').first().tap();
  assert.match(await p.locator('#caption').innerText(),/云山全境/);
  assert.deepEqual(errors,[]);console.log('三种天色、收雾、照片下载、隐藏界面、自动巡游与竖屏触控通过')
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
