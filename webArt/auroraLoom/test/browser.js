'use strict';
const {chromium}=require('playwright-core'),path=require('node:path'),fs=require('node:fs');
const {pathToFileURL}=require('node:url'),assert=require('node:assert/strict');
(async()=>{
 const browser=await chromium.launch({channel:'msedge',args:['--enable-unsafe-swiftshader']});
 try{
  const page=await browser.newPage({offline:true,reducedMotion:'reduce',hasTouch:true,viewport:{width:960,height:540}});
  page.setDefaultTimeout(60000);
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  page.on('request',r=>{if(/^https?:/.test(r.url()))errors.push(r.url())});
  await page.goto(pathToFileURL(path.resolve(__dirname,'../index.html')).href);
  assert(await page.evaluate(()=>paused));
  const brightness=()=>page.evaluate(()=>{
   draw();
   const c=art.getContext('2d');
   function measure(y,h){
    const d=c.getImageData(0,y,art.width,h).data;let total=0;
    for(let i=0;i<d.length;i+=16)total+=d[i]+d[i+1]+d[i+2];
    return total
   }
   return [measure(0,195),measure(437,102)]
  });
  await page.click('#clear');await page.click('#colors button:last-child');
  const dark=await brightness();
  await page.mouse.move(77,149);await page.mouse.down();
  for(let i=0;i<22;i++)await page.mouse.move(77+i*37,149+36*Math.sin(i*.4));
  await page.mouse.up();
  const lit=await brightness();
  assert(lit.every((value,i)=>value>dark[i]*1.05),'绘制后星空与倒影均应变亮');
  const drawn=await page.evaluate(()=>s.lines);
  assert.equal(drawn.length,1);assert.equal(drawn[0].ink,3);
  await page.click('#undo');assert.deepEqual(await brightness(),dark);
  await page.click('#redo');assert.deepEqual(await brightness(),lit);
  console.log('绘制前后天空与湖面采样亮度',dark,lit);
  await page.click('#fresh');assert.deepEqual(await page.evaluate(()=>s.lines),drawn);
  await page.click('#trail');await page.click('#help');
  await page.focus('#strength');await page.keyboard.press('ArrowRight');
  await page.click('#close');await page.click('#next');
  assert.equal(await page.evaluate(()=>s.lines.length),0);
  await page.keyboard.press('ArrowLeft');await page.reload();
  assert.deepEqual(await page.evaluate(()=>[s.lines,s.strength,s.trails]),[drawn,83,true]);
  await page.mouse.click(441,129);await page.mouse.click(365,406);
  assert.deepEqual(await page.evaluate(()=>[stars.length,drops.length]),[1,1]);
  await page.click('#hide');await page.touchscreen.tap(384,277);
  assert.equal(await page.evaluate(()=>clean),false);
  await page.keyboard.press('p');await page.waitForFunction(()=>clock>.09);
  await page.keyboard.press('p');
  await page.setViewportSize({width:390,height:844});await page.waitForFunction(()=>layer.v.portrait);
  await page.tap('#colors button:first-child');
  await page.tap('#next');await page.tap('#prev');
  assert.deepEqual(await page.evaluate(()=>s.lines),drawn);
  for(const selector of ['#save','#play','#prev','#next','#undo','#colors button:first-child','#fresh']){
   const ok=await page.locator(selector).evaluate(b=>{
    const r=b.getBoundingClientRect();return b.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2))
   });
   assert(ok,selector+' 被遮挡')
  }
  const next=page.waitForEvent('download');await page.tap('#save');
  const file=await (await next).path(),data=fs.readFileSync(file);
  assert.equal(data.readUInt32BE(16),2880);assert.equal(data.readUInt32BE(20),5120);assert(data.length>1000000);
  assert.deepEqual(errors,[]);
  console.log('离线绘制、撤销重做、湖湾存档、涟漪、流星、触控与竖屏 5K 导出通过')
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
