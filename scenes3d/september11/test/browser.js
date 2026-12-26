'use strict';
const assert=require('node:assert/strict');
const path=require('node:path'),{pathToFileURL}=require('node:url');
const {chromium}=require('playwright-core');
(async()=>{
  const browser=await chromium.launch({channel:process.env.BROWSER_CHANNEL||'msedge',args:['--enable-unsafe-swiftshader']});
  try{
    const p=await browser.newPage({viewport:{width:1080,height:720},offline:true,hasTouch:true});
    p.setDefaultTimeout(12000);
    const errors=[];
    p.on('pageerror',err=>errors.push(err.message));
    p.on('console',msg=>{if(msg.type()==='error')errors.push(msg.text().slice(0,500))});
    p.on('request',req=>{if(/^https?:/.test(req.url()))errors.push(req.url())});
    await p.goto(pathToFileURL(path.join(__dirname,'../index.html')).href);
    await p.waitForFunction(()=>window.sceneReady);
    const press=k=>p.keyboard.press(k);
    const click=selector=>p.locator(selector).click();
    const text=selector=>p.locator(selector).innerText();
    const settle=()=>p.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve(true)))));
    const shot=async()=>{
      await settle();
      const png=await p.screenshot({clip:{x:300,y:80,width:480,height:370}});
      assert.ok(png.length>15000,'场景画面缺失');
      return png;
    };
    const origin=await shot();
    assert.equal(await text('#clock'),'08:30');
    await p.mouse.move(522,300);await p.mouse.down();await p.mouse.move(656,328);await p.mouse.up();
    assert.ok(!origin.equals(await shot()));
    await press('r');
    assert.deepEqual((await shot()).equals(origin),true);
    await p.mouse.wheel(0,-200);assert.ok(!origin.equals(await shot()));
    await click('#cam');await click('[data-angle="1"]');
    for(const name of ['双塔近景','高空远眺','塔顶俯瞰','撤离码头']){
      assert.equal(await text('#cam span'),name);
      assert.ok(!origin.equals(await shot()));await press('c');
    }
    assert.ok(origin.equals(await shot()));
    await click('#next');assert.equal(await text('#subject'),'北塔遭撞击');
    await press('ArrowRight');assert.equal(await text('#clock'),'09:03');
    const seek=t=>p.evaluate(t=>{
      const input=document.getElementById('seek');input.value=t;
      input.dispatchEvent(new Event('input'));
    },t);
    await seek(39);assert.equal(await text('#subject'),'沿水路撤离');
    await click('#sound');
    await press('4');assert.match(await text('#place span'),/阿灵顿/);
    const pentagon=await shot();
    await press('6');assert.match(await text('#place span'),/尚克斯维尔/);
    assert.ok(!pentagon.equals(await shot()));
    for(const [id,labels] of [[1,['五环全景','西侧草坪','消防救援']],[2,['山谷全景','铁杉林缘','牧场远眺']]]){
      await click('#place');await click('[data-site="'+id+'"]');
      await seek(12);
      for(const name of labels){
        assert.equal(await text('#cam span'),name);
        assert.ok(!origin.equals(await shot()));await press('c');
      }
    }
    await press('a');assert.match(await text('#place span'),/纽约/);
    await seek(48);assert.ok(pentagon.equals(await shot()),'跨地点倒带后恢复五角大楼');
    await seek(59);assert.equal(await text('#cam span'),'消防救援');
    await seek(86);assert.equal(await text('#cam span'),'铁杉林缘');
    await seek(91);assert.equal(await text('#subject'),'西侧局部坍塌');
    await click('#place');await click('[data-replay="5"]');
    await p.waitForFunction(()=>document.querySelector('#seek').valueAsNumber>75.1);
    await click('#play');assert.match(await text('#place span'),/尚克斯维尔/);
    await click('#sound');
    await press('5');await click('#sound');await click('#play');
    await p.waitForFunction(()=>document.querySelector('#seek').valueAsNumber>64.5);
    await click('#info');
    assert.equal(await p.locator('#chapters button').count(),6);
    const paused=await p.inputValue('#seek');
    await settle();assert.equal(await p.inputValue('#seek'),paused);
    await click('#chapters button:last-child');
    assert.equal(await text('#clock'),'10:28');
    await click('#rate');assert.equal(await text('#rate'),'1.5×');
    await press('m');await press('h');await click('#show');
    await press('8');assert.match(await text('#text'),/2,977/);
    assert.match(await p.getAttribute('#play','title'),/重新播放/);
    await click('#play');await p.waitForFunction(()=>document.querySelector('#seek').valueAsNumber<3);
    await click('#play');await press('1');
    assert.ok(origin.equals(await shot()),'倒带后开场应可复现');
    console.log('桌面离线加载、旋转缩放、三地十一机位、史料、章节、环境声开关、播放与倒带通过');
    await p.setViewportSize({width:390,height:844});
    const tap=selector=>p.locator(selector).tap();
    await tap('#marks button:nth-child(4)');assert.equal(await text('#clock'),'09:37');
    await tap('#cam');await tap('[data-angle="2"]');await tap('#hide');await tap('#show');
    await tap('#place');await tap('[data-site="2"]');
    assert.match(await text('#place span'),/尚克斯维尔/);
    await tap('#place');await tap('#follow');assert.match(await text('#place span'),/阿灵顿/);
    await tap('#info');await tap('#close');
    const track=await p.locator('#seek').boundingBox();
    await p.touchscreen.tap(track.x+track.width*.53,track.y+track.height/2);
    assert.ok(Math.abs(Number(await p.inputValue('#seek'))-59.36)<1);
    for(const [width,height] of [[320,600],[390,844],[844,390],[1280,720]]){
      await p.setViewportSize({width,height});
      await settle();
      assert.ok(await p.evaluate(()=>Array.from(document.querySelectorAll('header,footer,#marks button,.controls')).every(e=>{
        const r=e.getBoundingClientRect();return r.x>=0&&r.y>=0&&r.right<=innerWidth&&r.bottom<=innerHeight;
      })),width+' 布局超出屏幕');
    }
    assert.deepEqual(errors,[]);
    console.log('竖屏触控、时间轴拖动、横竖屏适配通过，无外部资源请求和浏览器错误');
  }finally{await browser.close()}
})().catch(err=>{console.error(err);process.exitCode=1});
