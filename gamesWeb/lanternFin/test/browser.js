'use strict';
const assert=require('node:assert/strict');
const path=require('node:path'),{pathToFileURL}=require('node:url');
const {chromium}=require(require.resolve('playwright-core',{paths:[path.resolve(__dirname,'../../../website')]}));
(async()=>{
  const browser=await chromium.launch(process.env.BROWSER_PATH?{executablePath:process.env.BROWSER_PATH}:{channel:'msedge'});
  try{
    const p=await browser.newPage({viewport:{width:1440,height:810},hasTouch:true});
    const errors=[];p.on('pageerror',e=>errors.push(e.message));p.setDefaultTimeout(5000);
    await p.goto(pathToFileURL(path.resolve(__dirname,'../index.html')).href);
    const button=k=>p.locator('[data-act="'+k+'"]:visible').first();
    const click=k=>button(k).click();
    const heading=()=>p.locator('#heading').innerText();
    const save=()=>p.evaluate(()=>JSON.parse(localStorage.getItem('lanternFin.v1')));
    await click('help');await click('title');await click('start');
    await p.keyboard.down('d');await p.keyboard.down('w');await p.keyboard.down('Space');
    await p.waitForTimeout(1040);await p.keyboard.up('w');
    await p.waitForFunction(()=>document.querySelector('#goal').textContent.includes('1 / 3'));
    await p.keyboard.up('d');await p.keyboard.up('Space');await p.keyboard.press('Escape');
    assert.equal(await heading(),'暂歇');assert.ok((await save()).run.done[0]);
    await p.reload();await click('start');assert.match(await p.innerText('#goal'),/1 \/ 3/);
    await p.keyboard.press('m');assert.equal(await heading(),'一盏醒来');await p.keyboard.press('m');
    await p.keyboard.press('Escape');await click('map');await click('gear');await click('returnMap');
    await click('pause');await click('title');
    // Set up a completed objective checkpoint immediately outside each open tide gate.
    async function gate(id){
      await p.evaluate(id=>{
        const s=Ocean.fresh();s.current=s.cleared=id;s.relics=Array.from({length:id},(_,i)=>i);
        s.choices=Array(Math.floor(id/6)).fill(0);s.pearls=60;
        const g=Ocean.create(s);if(g.boss)g.boss.hp=0;
        g.targets.forEach(t=>t.done=true);g.relic.taken=true;
        g.p.x=g.gate.x-104;g.p.y=g.gate.y;s.run=Ocean.snapshot(g);
        localStorage.setItem('lanternFin.v1',JSON.stringify(s));
      },id);
      await p.reload();await click('start');await p.keyboard.down('d');
      await p.waitForSelector('#heading');await p.keyboard.up('d');
    }
    await gate(1);await click('puzzles');await click('box:0');
    for(let i=0;i<9&&await button('hint').count();i++)await click('hint');
    assert.deepEqual((await save()).boxes,[0]);
    await click('boxes');await click('win');await click('shop');await click('buy:0');await click('win');
    assert.equal((await save()).gear[0],1);
    await click('next');await click('pause');await click('title');
    for(const id of [5,11,17,23,29,35]){
      await gate(id);assert.equal(await heading(),'潮汐的抉择');await click('vote:0');
      if(id<35){await click('map');await click('win');await click('next');await click('pause');await click('title')}
    }
    await click('next');assert.equal(await heading(),'人间渡');await click('hidden');assert.equal(await heading(),'灯外之海');
    await click('endings');await click('map');await click('night');await click('select:35');
    assert.ok((await save()).run.dark);
    await click('pause');await click('title');
    await p.setViewportSize({width:390,height:844});await button('start').tap();
    await button('pulse').tap();await button('dash').tap();await p.waitForTimeout(450);
    await button('pause').tap();assert.ok((await save()).run.x>300);
    await click('map');await click('puzzles');await click('box:17');
    assert.equal(await p.locator('.board button').count(),49);
    assert.ok(await p.evaluate(()=>document.querySelector('#panel').scrollWidth<=document.querySelector('#panel').clientWidth));
    assert.deepEqual(errors,[]);
    console.log('PASS · offline entry, keyboard, touch, autosave, 6 chapters, workshop, puzzles, endings, night tide');
  }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
