'use strict';
const {chromium}=require('playwright-core'),assert=require('node:assert/strict');
const path=require('node:path'),url=require('node:url');
(async()=>{
 const browser=await chromium.launch({channel:process.env.BROWSER_CHANNEL||'msedge'});
 try{
  const p=await browser.newPage({offline:true,hasTouch:true,viewport:{width:1280,height:760}});
  const errors=[];
  p.on('pageerror',e=>errors.push(e.message));
  p.on('console',m=>{if(m.type()==='error')errors.push(m.text())});
  p.on('request',r=>{if(/^https?:/.test(r.url()))errors.push(r.url())});
  p.setDefaultTimeout(12000);
  const cmd=id=>p.locator('dialog[open] [data-do="'+id+'"],body:not(:has(dialog[open])) main [data-do="'+id+'"]').first();
  const click=id=>cmd(id).click();
  const info=()=>p.evaluate(()=>({step:round?.phase,tension:round?.tension,chapter:s.chapter,zone:s.zone,fish:Fish.kinds(s)}));
  await p.goto(url.pathToFileURL(path.join(__dirname,'../index.html')).href);
  await click('map');assert.equal(await p.locator('.row:disabled').count(),2);await click('close');
  await p.mouse.click(455,405);
  assert.equal((await info()).zone,2);
  await p.waitForFunction(()=>round?.phase==='wait');
  await click('main');await p.waitForFunction(()=>!round);
  assert.equal((await info()).fish,0);
  await click('album');await click('fish 2');await click('target 2');
  await click('main');await p.waitForFunction(()=>round?.phase==='bite');
  await p.keyboard.down('Space');await p.waitForFunction(()=>round?.phase==='fight');
  await p.keyboard.up('Space');await p.keyboard.press('Escape');
  await p.waitForFunction(()=>panel.open);
  const frozen=await info();await p.waitForTimeout(260);assert.deepEqual(await info(),frozen);await click('close');
  let held=false;
  for(let i=0;i<360;i++){
   const a=await info();
   if(!a.step)break;
   if(held&&a.tension>70){await p.keyboard.up('Space');held=false}
   if(!held&&a.tension<33){await p.keyboard.down('Space');held=true}
   await p.waitForTimeout(76)
  }
  await p.keyboard.up('Space');
  assert.equal((await info()).fish,1);
  await click('letters');await click('claim');await click('close');
  await click('shop');await click('buy 0');await click('close');
  await p.reload();assert.equal((await info()).chapter,1);
  assert.equal(await p.evaluate(()=>s.gear[0]),1);
  console.log('离线启动、锁定、提前提竿、手动收放线、暂停、领奖、升级和刷新存档通过');
  await p.setViewportSize({width:390,height:844});
  await cmd('bait').tap();await cmd('pick bait 1').tap();
  await cmd('zone').tap();await cmd('pick zone 0').tap();
  await cmd('main').tap();await p.waitForFunction(()=>round?.phase==='bite');
  await cmd('main').tap();assert.equal((await info()).step,'fight');
  await cmd('menu').tap();await cmd('abandon').tap();
  await cmd('menu').tap();await cmd('view').tap();
  const photo=p.waitForEvent('download');await cmd('photo').tap();
  assert.match((await photo).suggestedFilename(),/pineAngler-0.png/);
  await cmd('view').tap();
  console.log('竖屏触控、放弃本竿、湖景照片下载通过');
  // Complete the remaining journal in accelerated simulation, through the same inputs.
  await p.evaluate(()=>{
   const click=k=>{
    const b=document.querySelector((panel.open?'dialog':'main')+' [data-do="'+k+'"]');
    if(!b||b.disabled)throw Error('unavailable '+k);b.click()
   };
   function step(){loop(last+65)}
   const raf=window.requestAnimationFrame;window.requestAnimationFrame=()=>0;
   try{
    for(const id of [0,1,3,4,5,10,6,7,8,9,11,12,13,14,15,16,17]){
     click('album');click('page '+Math.floor(id/6));click('fish '+id);click('target '+id);
     press();
     for(let j=0;j<100&&round.phase!=='bite';j++)step();
     press();
     if(round.fish.id!==id)throw Error('wrong species');
     for(let j=0;j<600&&round;j++){
      if(round.tension>71)held=false;
      if(round.tension<31)held=true;
      step()
     }
     if(!panel.open)throw Error('catch failed '+id);
     if(F.goal(s)?.ok){click('letters');click('claim')}
     click('close')
    }
   }finally{window.requestAnimationFrame=raf}
  });
  await p.reload();assert.equal((await info()).chapter,6);assert.equal((await info()).fish,18);
  await click('letters');assert.equal(await p.locator('details').count(),6);
  await click('album');
  const poster=p.waitForEvent('download');await click('poster');
  const file=await poster;assert.equal(file.suggestedFilename(),'pineAngler-journal.png');
  const bytes=require('node:fs').readFileSync(await file.path());
  assert.equal(bytes.readUInt32BE(0),0x89504e47);
  assert.equal(bytes.readUInt32BE(16),1440);assert.equal(bytes.readUInt32BE(20),1700);
  assert.deepEqual(errors,[]);console.log('全图鉴、六封信、结局、通关后读档与手记导出通过')
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
