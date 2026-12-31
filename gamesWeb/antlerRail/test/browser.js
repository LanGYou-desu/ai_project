'use strict';
const path=require('node:path'),fs=require('node:fs'),assert=require('node:assert/strict'),{pathToFileURL}=require('node:url');
const {chromium}=require(require.resolve('playwright-core',{paths:[__dirname+'/../../../website']}));
const R=require('../js/rail');
(async()=>{
 const browser=await chromium.launch({channel:'msedge',headless:true});
 try{
 const page=await browser.newPage({viewport:{width:1440,height:810}});
 const errors=[];page.on('pageerror',e=>{console.error(e);errors.push(e)});
 const out=path.resolve(__dirname,'../../../output/antlerRail');fs.mkdirSync(out,{recursive:true});
 const shot=async name=>{await page.waitForTimeout(290);await page.screenshot({path:path.join(out,name+'.png')})};
 const key=k=>page.keyboard.press(k),button=a=>'[data-do="'+a+'"]',click=a=>page.locator(button(a)).first().click({timeout:3500}),wait=s=>page.waitForSelector(s,{timeout:5200});
 const read=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('antlerRail.v1')));
 async function load(p){
 await page.goto('about:blank');await page.goto(pathToFileURL(path.resolve(__dirname,'../index.html')).href);
 await page.evaluate(p=>localStorage.setItem('antlerRail.v1',JSON.stringify(p)),p);
 await page.reload();await click('start');await wait('#hud');
 }
 async function finish(){
  await wait('.dialog');
  for(let i=0;i<16&&await page.locator('.dialog').count();i++){
    if(await page.locator('.choice').count())await click('choice-0');else await key('Enter');
  }
  await wait('#hud');
 }
 await page.goto(pathToFileURL(path.resolve(__dirname,'../index.html')).href);
 await shot('title');await click('start');await wait('#hud');await page.waitForFunction(()=>Paint.cam?.ready);await shot('platform');
 for(let i=1;i<=4;i++){await key('g');await wait('.dialog');if(i===1)await shot('talk');await finish();assert.equal((await read()).step,i)}
 await key('m');await click('station-1');await shot('map');await click('depart');await shot('train');await key('Space');await page.waitForTimeout(1850);await click('skip');
 await page.waitForFunction(()=>Paint.cam?.ready&&Paint.cam.id===1);await shot('town');await key('f');assert.equal((await read()).id,13);await key('f');assert.equal((await read()).id,1);await key('g');await finish();await key('g');await wait('.lamps');await click('hint');await shot('lamps');await click('solve');await finish();
 await key('f');await finish();const p=await read();assert.deepEqual(p.live,[1]);assert.deepEqual(p.favors,[1]);assert(p.items.includes(13));await page.reload();await click('start');await key('j');await shot('book');await key('j');
 await key('m');await click('atlas');await wait('#scroll');await shot('atlas');await key('Escape');await key('Escape');
 await load({...R.fresh(),step:4});
 await page.waitForFunction(()=>Paint.cam?.ready);await key('h');await shot('panorama');await click('pixel');await shot('detail');await key('h');await wait('#hud');
 await key('w');await wait('[data-do="goto-plate"]');await shot('upper');await click('goto-plate');await finish();
 await wait('.pipes');await shot('print');
 const P=require('../js/proofs'),board=P.puzzle(0);
 for(let j=0;j<9&&await page.locator('.pipes').count();j++){
   while(board.tiles[j]!==board.goal[j]&&await page.locator('.pipes').count()){
    await click('pipe-'+j);board.tiles[j]=P.spin(board.tiles[j]);
   }
 }
 await finish();assert.deepEqual((await read()).records,[0]);await shot('lower');
 await key('j');await click('tab-case');await shot('proofs');await key('Escape');
 await key('m');await click('station-11');await click('jump');
 await page.waitForFunction(()=>Paint.cam?.id===11&&Paint.cam.ready);
 await key('w');await click('goto-plate');await finish();await wait('.pipes');await click('print');await finish();
 assert.deepEqual((await read()).records,[0,11]);assert.equal((await read()).rulings[0],0);
 await key('j');await click('tab-case');await click('pin-0-talk');await finish();assert.deepEqual((await read()).heard,[0]);
 const late={...p,live:[1,2,3,4,5,6],items:[19,20,8,9],secrets:[8,9,10],deeds:{1:0,2:1,3:0,4:1,5:1,6:0},id:7,x:.648};
 assert(R.canBridge(late));await load(late);await page.waitForTimeout(150);await key('e');await wait('.dialog');await key('Enter');await key('Enter');await click('choice-2');await finish();assert.deepEqual((await read()).endings,[2]);
 for(let i=0;i<21;i++){
   if(i===7)continue;
   await key('m');await click('station-'+i);await click('jump');await wait('#hud');
   await page.waitForFunction(i=>document.querySelector('#place b')?.textContent===World.stops[i].name&&Paint.cam?.id===i&&Paint.cam.ready,i,{timeout:12000});
   assert.equal((await read()).id,i);
   if(i===3||i===16||i===18)await shot('station-'+i);
 }
 const all=Array.from({length:21},(_,i)=>i);
 await load({...late,plates:all,records:all,rulings:{0:0,1:0,2:1,3:1,4:0,5:1,6:0}});
 await page.waitForFunction(()=>Paint.cam?.ready);
 await key('e');await wait('.dialog');await key('Enter');await key('Enter');await shot('final');await click('choice-3');await finish();
 assert.deepEqual((await read()).endings,[3]);
 await page.setViewportSize({width:390,height:844});
 await load({...R.fresh(),step:4,id:2});await page.waitForFunction(()=>Paint.cam?.ready);await shot('mobile');await click('map');await shot('mobile-map');await click('station-5');await click('jump');await wait('#hud');await click('go');await wait('.dialog');await shot('mobile-talk');await finish();
 await key('Escape');await click('home');await shot('mobile-title');
 assert.equal(errors.length,0);console.log('Edge browser game flow passed');
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
