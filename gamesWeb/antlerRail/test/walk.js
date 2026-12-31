'use strict';
const path=require('node:path'),fs=require('node:fs'),assert=require('node:assert/strict'),{pathToFileURL}=require('node:url');
const {chromium}=require(require.resolve('playwright-core',{paths:[__dirname+'/../../../website']}));
const R=require('../js/rail'),B=require('../js/boroughs');
(async()=>{
 const browser=await chromium.launch({channel:'msedge',headless:true});
 try{
  const page=await browser.newPage({viewport:{width:1440,height:810}});
  const errors=[];page.on('pageerror',e=>{console.error(e);errors.push(e)});
  const out=path.resolve(__dirname,'../../../output/antlerRail');fs.mkdirSync(out,{recursive:true});
  const shot=async name=>{await page.waitForTimeout(310);await page.screenshot({path:path.join(out,name+'.png')})};
  const key=k=>page.keyboard.press(k),click=a=>page.locator('[data-do="'+a+'"]:visible').last().click({timeout:4000}),wait=s=>page.waitForSelector(s,{timeout:5400});
  const read=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('antlerRail.v1')));
  const url=pathToFileURL(path.resolve(__dirname,'../index.html')).href;
  async function load(id){
   await page.goto('about:blank');await page.goto(url);
   const p={...R.fresh(),id,step:4,live:[1,2,3,4,5,6],items:[19,8,9],secrets:[8,9,10],street:{x:512,y:367},explored:[id]};
   await page.evaluate(p=>localStorage.setItem('antlerRail.v1',JSON.stringify(p)),p);
   await page.reload();await click('start');await wait('#walk');
   await page.waitForFunction(id=>Paint.art('yard'+Math.floor(id/3)).naturalWidth>0,id);
  }
  async function event(){
   await click('walk-host');await wait('.choice');await click('choice-0');await wait('.fair');
  }
  await load(0);await shot('district-0');
  await page.mouse.click(258,701);await wait('.dialog');
  assert.deepEqual((await read()).relics,[0]);await key('Enter');
  await page.reload();await click('start');await wait('#walk');
  assert.deepEqual((await read()).relics,[0]);await event();await shot('heat');
  for(let k=0;k<3;k++){
    await page.waitForFunction(()=>Math.abs(parseFloat(document.querySelector('.gauge b').style.left)-parseFloat(document.querySelector('.gauge i').style.left))<4);
    await key('Space');
  }
  await wait('.dialog');await key('Enter');await key('Enter');assert.deepEqual((await read()).badges,[0]);
  await click('walk-path');await click('alley-11');await wait('#walk');
  await click('walk-post');await wait('.dialog');await key('Enter');await key('Enter');
  assert.deepEqual((await read()).delivered,[0]);await key('j');await shot('album');assert((await page.locator('.entries').textContent()).includes(B.receipts[0]));await key('Escape');await key('b');await wait('#hud');
  for(let i=1;i<21;i++){
    await load(i);await page.waitForTimeout(150);
    if([1,3,5,6,8,13,16,18,19].includes(i))await shot('district-'+i);
    if(i===1){
      await event();
      for(let k=0;k<135;k++){
        const offset=await page.evaluate(()=>{
          const flag=document.querySelector('.race i'),player=document.querySelector('.race b');
          return flag?Math.sign(parseFloat(flag.style.left)-parseFloat(player.style.left)):null;
        });
        if(offset===null)break;
        if(offset)await key(offset>0?'ArrowRight':'ArrowLeft');
        await page.waitForTimeout(120);
      }
      await wait('.dialog');assert.deepEqual((await read()).badges,[1]);
    }
    if(i===2){
      const sequence=[];await event();
      for(let k=0;k<4;k++){
        await wait('.pads .selected');
        const idx=await page.evaluate(()=>[...document.querySelectorAll('.pads button')].findIndex(b=>b.classList.contains('selected')));
        sequence.push(idx);await page.waitForSelector('.pads .selected',{state:'hidden',timeout:1800});
      }
      await page.waitForFunction(()=>document.querySelector('#score').textContent.includes('轮到你'));
      for(const idx of sequence)await key(String(idx+1));
      await wait('.dialog');assert.deepEqual((await read()).badges,[2]);
    }
    if(i===5){
      await event();await shot('slide');for(const n of '123212')await click('fair-'+n);
      await wait('.dialog');assert.deepEqual((await read()).badges,[5]);
    }
    if(i===3){
      await event();for(const n of [1,2,3,7,6,5,4,8,9,10,11,15,14,13,12])await click('fair-'+n);
      await wait('.dialog');assert.deepEqual((await read()).badges,[3]);
    }
    if(i===4){
     await event();await shot('pour');for(const n of [0,1,1,2,2,0,1,2,0,1,1,2])await click('fair-'+n);
     await wait('.dialog');assert.deepEqual((await read()).badges,[4]);
    }
  }
  await page.setViewportSize({width:390,height:844});
  await load(18);await shot('walk-mobile');await event();await shot('pairs-mobile');
  const pairs=new Map();
  for(let i=0;i<12;i++){
    await click('fair-'+i);
    if((await read()).badges.length)break;
    const name=await page.locator('.cards button').nth(i).textContent();
    if(!pairs.has(name))pairs.set(name,[]);
    pairs.get(name).push(i);
  }
  for(const [i,j] of pairs.values()){
    if((await read()).badges.length)break;
    if(!await page.locator('.cards button').nth(i).evaluate(b=>b.classList.contains('won'))){
      await click('fair-'+i);await click('fair-'+j);
    }
  }
  await wait('.dialog');assert.deepEqual((await read()).badges,[18]);
  await key('Enter');await key('Enter');
  await key('b');await wait('#hud');await click('borough');await wait('#walk');
  assert.equal(errors.length,0);console.log('All 21 districts, all seven activity wins, letter delivery and mobile controls passed');
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
