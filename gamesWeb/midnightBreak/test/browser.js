'use strict';
const assert=require('node:assert/strict'),path=require('node:path'),{pathToFileURL}=require('node:url');
const {chromium}=require('playwright-core');
(async()=>{
 const browser=await chromium.launch({channel:process.env.BROWSER_CHANNEL||'msedge',args:['--enable-unsafe-swiftshader']});
 try{
  const p=await browser.newPage({viewport:{width:1050,height:640},offline:true,hasTouch:true});
  p.setDefaultTimeout(45000);p.setDefaultNavigationTimeout(45000);
  const issues=[];
  p.on('pageerror',e=>issues.push(e.message));p.on('console',m=>{if(m.type()==='error')issues.push(m.text().slice(0,240))});
  p.on('request',r=>{if(/^https?:/.test(r.url()))issues.push(r.url())});
  const el=a=>p.locator('[data-act="'+a+'"]'),click=a=>el(a).click();
  await p.goto(pathToFileURL(path.join(__dirname,'../index.html')).href);
  await click('story');await click('begin 0');
  await p.mouse.click(689,255);
  await p.keyboard.press('ArrowLeft');await p.keyboard.press('ArrowUp');
  await click('coach');await click('shoot');
  await p.waitForFunction(()=>!busy&&profile.best[0]===1);
  await click('home');await p.reload();
  assert.equal(await p.evaluate(()=>profile.best[0]),1);
  await click('practice');await click('top');await click('spin -1');await p.keyboard.press('Space');
  await p.waitForFunction(()=>!busy&&used===1).catch(async error=>{
   console.log(await p.evaluate(()=>[busy,mode,used,table.elapsed]),issues.slice(0,3));throw error
  });
  await click('undo');assert(await p.evaluate(()=>used===0&&left().length===15));
  await click('leave');await click('home');await click('duel');await click('versus');
  // A short deliberately missed shot passes ball in hand to the other player.
  await p.evaluate(()=>{angle=Math.PI/2;changePower(.02)});
  await click('shoot');await p.waitForFunction(()=>hand&&!busy);
  assert(await p.evaluate(()=>turn.player===1));
  await p.mouse.click(520,320);assert(await p.evaluate(()=>!hand));
  await click('leave');await click('home');
  await p.setViewportSize({width:390,height:844});
  await el('story').tap();await el('begin 1').tap();
  await p.touchscreen.tap(231,321);await el('coach').tap();
  assert(await p.evaluate(()=>coached&&!!document.querySelector('#hit').textContent));
  console.log('断网启动、实出杆、刷新续玩、练球撤回、双人自由球与触控均通过');
  // Reuse the physics loop directly for the rest of the campaign, then check the actual UI and save.
  await p.evaluate(()=>{
   for(let i=1;i<12;i++){
    start('story',i);
    while(left().length){
     const r=findLine(table,Club.chapters[i].rule,Pool);
     if(!r)throw Error('Missing line at '+i);
     previous=left();used++;
     Pool.simulate(table,r.angle,r.power);settle();
    }
    if(profile.best[i]===0)throw Error('Not saved '+i);
    if(i<11)modal.close()
   }
  });
  await click('choice');await click('end 0');assert.equal(await p.evaluate(()=>profile.end),0);
  await click('choice');await click('end 1');await click('home');await p.reload();
  assert(await p.evaluate(()=>profile.end===1&&profile.best.every(Boolean)));
  assert.deepEqual(issues,[]);console.log('十二局结算与两个结局通过')
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
