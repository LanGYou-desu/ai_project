'use strict';
// Optional smoke test for the single-file edition. No production test hooks.
const {chromium}=require('playwright-core');
const {pathToFileURL}=require('node:url'),path=require('node:path'),assert=require('node:assert/strict');
(async()=>{
 const b=await chromium.launch({channel:process.env.BROWSER_CHANNEL||'msedge',args:['--enable-unsafe-swiftshader']});
 try{
  const p=await b.newPage({offline:true,viewport:{width:1360,height:780},hasTouch:true});
  const issues=[];
  p.on('pageerror',e=>issues.push(e.message));
  p.on('console',m=>{if(m.type()==='error')issues.push(m.text().slice(0,420))});
  p.on('request',r=>{if(/^https?:/.test(r.url()))issues.push(r.url())});
  const button=a=>p.locator('[data-action="'+a+'"]');
  const click=a=>button(a).click({timeout:24000});
  const mode=async m=>p.waitForFunction(expected=>screenMode===expected,m,{timeout:24000});
  await p.goto(pathToFileURL(path.join(__dirname,'../index.html')).href);
  await mode('home');assert(await button('pick 1').isDisabled());
  await click('inspect');await p.mouse.move(420,360);await p.mouse.down();await p.mouse.move(785,360);await p.mouse.up();
  assert(await p.evaluate(()=>angle>2));await p.keyboard.press('Escape');await mode('home');
  await click('help');await click('quality');await click('back');
  await click('start');await mode('flight');
  await p.keyboard.down('d');await p.waitForFunction(()=>f.x>2);await p.keyboard.up('d');
  await p.keyboard.press('Escape');await mode('paused');
  const time=await p.evaluate(()=>f.t);await click('help');await click('back');assert.equal(await p.evaluate(()=>f.t),time);
  await click('continue');await mode('flight');
  await p.evaluate(()=>{for(let i=0;i<4500&&f.phase==='flying';i++)Flight.step(f,{y:-1},1/60)});
  await mode('result');assert.equal(await p.evaluate(()=>f.phase),'lost');await click('start');
  await p.keyboard.press('g');assert(await p.evaluate(()=>guide));
  for(let i=0;i<6;i++){
   await mode('flight');
   assert.equal(await p.evaluate(()=>f.id),i);
   // Fast-forward through the real physics. Leave the last few metres to the render loop.
   await p.evaluate(()=>{
    for(let j=0;j<15000&&f.s<f.finish-5&&f.phase==='flying';j++)
     Flight.step(f,{guide:true,scan:!!f.gates[f.gate]?.blue},1/90)
   });
   await mode('result').catch(async err=>{console.log(issues.slice(0,3),await p.evaluate(()=>[screenMode,f.id,f.s,f.finish,f.t,document.hidden]));throw err});
   assert.equal(await p.evaluate(()=>f.phase),'won');
   console.log('航段',i+1,await p.evaluate(()=>[f.hits,f.scans,profile.stars[f.id]]));
   if(i<5)await click('next')
  }
  await click('choice');await click('end 0');await mode('epilogue');
  assert.equal(await p.evaluate(()=>profile.ending),0);
  await click('choice');await click('end 1');await mode('epilogue');
  await p.reload();await mode('home');
  assert(await p.evaluate(()=>profile.ending===1&&profile.stars.every(x=>x===2)&&!quality));
  await p.setViewportSize({width:390,height:844});
  await button('pick 0').tap();await button('start').tap();await mode('flight');
  await p.locator('#pad').tap({position:{x:98,y:55}});await button('guide').tap();
  await p.waitForFunction(()=>f.assisted&&f.x>0);
  await button('pause').tap();await button('home').tap();
  assert.deepEqual(issues,[]);
  console.log('离线加载、键盘与触控、暂停、重飞、双结局和存档恢复通过')
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
