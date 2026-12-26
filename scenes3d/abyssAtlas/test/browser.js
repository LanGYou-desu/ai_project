'use strict';
const path=require('node:path'),url=require('node:url'),assert=require('node:assert/strict');
const {chromium}=require(require.resolve('playwright-core',{paths:[__dirname,path.join(__dirname,'../../../website')]}));
(async()=>{
 const b=await chromium.launch({channel:process.env.BROWSER_CHANNEL||'msedge',args:['--enable-unsafe-swiftshader']});
 try{
  const p=await b.newPage({viewport:{width:1170,height:720},offline:true,hasTouch:true,reducedMotion:'reduce'});
  const errors=[];
  p.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,680))});
  p.on('pageerror',e=>errors.push(e.message));
  p.on('request',r=>{if(r.url().startsWith('http'))errors.push(r.url())});
  const click=id=>p.locator('#'+id).click({timeout:13000});
  await p.goto(url.pathToFileURL(path.resolve(__dirname,'../index.html')).href);
  const shot=async name=>{if(process.env.CAPTURE)await p.screenshot({path:'.tmp-'+name+'.jpg',quality:91})};
  const pos=()=>p.evaluate(()=>cam.position.toArray());
  let origin=await pos();
  await p.mouse.move(510,362);await p.mouse.down();await p.mouse.move(459,283);await p.mouse.up();
  await p.waitForFunction(v=>cam.position.x!==v,origin[0]);
  await click('reset');assert.deepEqual(await pos(),origin);
  const order=await p.evaluate(()=>order.map(i=>[i,guide[i].views.length]));
  for(const [i,n] of order){
   await p.keyboard.press(i===9?'6':String(i));
   assert.equal(await p.evaluate(()=>layer),i);
   for(let j=0;j<n;j++){
     if(j)await p.keyboard.press('ArrowRight');
     assert.equal(await p.evaluate(()=>spot),j);
     await shot('site'+i+'_'+j);
   }
   console.log('已检查',i,n,'个视角');
  }
  await click('map');await shot('section');
  assert.equal(await p.evaluate(()=>layer),8);
  await p.locator('#scale button').nth(2).click();await click('book');
  await p.locator('#locations button').nth(2).click();assert.equal(await p.evaluate(()=>zoneAt(layer,spot)),2);
  await click('dive');await click('tour');await p.waitForFunction(()=>depth>2546);await click('tour');
  for(let d of [1350,2540,2600,6999,7000,12000,13000,15500,18300]){
    await p.evaluate(d=>{locate(d);view.draw(0)},d);
    assert.ok(Math.abs((await pos())[1]+d)<.01);
  }
  await click('dive');assert.equal(await p.evaluate(()=>zoneAt(layer,spot)),7);
  for(const [depth,zone] of [[1720,10],[2546,2],[15200,9],[15518,19],[15620,11],[17830,7]]){
    await p.evaluate(d=>{locate(d);view.draw(0)},depth);
    await click('dive');
    assert.equal(await p.evaluate(()=>zoneAt(layer,spot)),zone);
  }
  await click('hide');await click('show');
  const pending=p.waitForEvent('download');await click('photo');
  const data=require('node:fs').readFileSync(await (await pending).path());
  assert.equal(data.readUInt32BE(0),0x89504e47);
  await p.setViewportSize({width:390,height:844});
  await p.locator('#rail button').nth(2).tap();await shot('mobile');
  await p.locator('#next').tap();assert.equal(await p.evaluate(()=>spot),1);
  await p.locator('#book').tap();await shot('mobilebook');await p.locator('#journal .close').tap();
  await p.locator('#map').tap();await shot('mobilemap');
  await p.locator('#scale button').nth(6).tap();
  assert.equal(await p.evaluate(()=>layer),6);
  assert.deepEqual(errors,[]);
  console.log('离线所有地点、剖面、中轴、自动下潜、触控与 PNG 已通过');
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
