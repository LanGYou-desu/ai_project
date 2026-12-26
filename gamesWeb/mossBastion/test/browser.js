'use strict';
const {chromium}=require('playwright-core'),path=require('node:path'),{pathToFileURL}=require('node:url'),assert=require('node:assert/strict');
(async()=>{
 const browser=await chromium.launch({channel:'msedge',args:['--enable-unsafe-swiftshader']});
 try{
  const page=await browser.newPage({viewport:{width:1120,height:666},offline:true,hasTouch:true});
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));page.on('request',r=>{if(/^https?:/.test(r.url()))errors.push(r.url())});
  const click=sel=>page.locator(sel).click({timeout:8000});
  const tap=async id=>{
   const {x,y}=await page.evaluate(id=>view.project(s.pads[id],.34),id);await page.touchscreen.tap(x,y)
  };
  await page.goto(pathToFileURL(path.resolve(__dirname,'..','index.html')).href);
  await page.waitForFunction(()=>typeof Keep!=='undefined'&&document.querySelector('#stage').textContent.length>0);
  await click('#guide');await page.keyboard.press('Escape');await click('#map');
  assert.equal(await page.locator('.levels button:disabled').count(),8);
  await click('#modal .close');await tap(4);await click('#build [data-act="3"]');
  assert.equal(await page.textContent('#gold'),'50');
  await tap(1);await click('#build [data-act="up"]');await click('#build [data-act="aim"]');
  assert.deepEqual(await page.evaluate(()=>[s.gold,s.pads[1].tower.priority]),[0,1]);
  await page.keyboard.press('Escape');await click('#speed');await click('#start');
  await page.waitForFunction(()=>s.enemies.length!==0);await page.keyboard.press('2');
  await page.keyboard.press('1');
  const point=await page.evaluate(()=>view.project(s.enemies[0]));
  await page.mouse.click(point.x,point.y);
  assert(await page.evaluate(()=>s.cool.every(n=>n>0)));
  await click('#pause');const now=await page.evaluate(()=>s.time);await page.waitForTimeout(185);
  assert.equal(await page.evaluate(()=>s.time),now);
  await click('[data-act="sound"]');await click('[data-act="restart"]');await click('[data-act="go0"]');
  assert.equal(await page.textContent('#gold'),'155');
  console.log('桌面建塔、法术、暂停和重开通过');
  await page.evaluate(()=>{
   const plan=[[4,3],[3,1],[1,'up'],[2,2],[4,'up'],[4,'up']];
   while(s.phase==='ready'){
    $('start').click();if(s.phase!=='active')throw Error('启动波次失败');
    while(s.phase==='active'){
     while(plan.length&&Keep.tower(s,...plan[0]))plan.shift();
     if(!s.queue.length&&s.enemies.length<=1)advance(.5);
     else {Keep.tick(s,.1);s.events.length=0}
    }
    if(s.phase==='ready')statusBar()
   }
  });
  await click('[data-act="level1"]');await page.reload();await page.waitForFunction(()=>document.querySelector('#stage').textContent==='蕨叶小径');
  assert.deepEqual(await page.evaluate(()=>[save.best[0],save.mute]),[3,true]);
  for(const [width,height] of [[390,844],[320,568],[844,390],[1024,768]]){
   await page.setViewportSize({width,height});
   await page.evaluate(()=>view.resize());
   assert(await page.evaluate(()=>s.pads.every((p,i)=>{
    const a=view.project(p,.34);
    return view.pick(a.x,a.y)===i&&document.elementFromPoint(a.x,a.y)===field
   })),width+' 塔位');
   await tap(4);
   const box=await page.locator('#build').boundingBox();
   assert(box&&box.x>=0&&box.x+box.width<=width&&box.y>=0&&box.y+box.height<=height);
   await click('#build .close')
  }
  await page.evaluate(()=>{save.best.fill(3);mapDialog()});
  await click('[data-act="endless"]');
  assert.equal(await page.textContent('#stage'),'无尽守望');
  assert.deepEqual(errors,[]);console.log('离线存档、下一关、四种尺寸触控命中和无尽入口通过')
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
