'use strict';
const {chromium}=require('playwright-core');
const fs=require('node:fs'),path=require('node:path');
const {pathToFileURL}=require('node:url');
const assert=require('node:assert/strict');
(async()=>{
  const b=await chromium.launch({channel:process.env.BROWSER_CHANNEL||'msedge',args:['--enable-unsafe-swiftshader']});
  try{
    const p=await b.newPage({viewport:{width:1320,height:820},hasTouch:true});
    const issues=[];
    p.on('pageerror',e=>issues.push(e.message));
    p.on('console',m=>{if(m.type()==='error')issues.push(m.text());});
    p.on('request',r=>{if(/^https?:/.test(r.url()))issues.push(r.url());});
    await p.context().setOffline(true);
    await p.goto(pathToFileURL(path.resolve(__dirname,'../index.html')).href);
    p.setDefaultTimeout(15000);
    const tap=sel=>p.locator(sel).tap();
    for(let i=1;i<=8;i++){
      await tap('nav button:nth-child('+i+')');
      assert.ok(await p.evaluate(()=>selected.level===0&&state.zoom>1));
    }
    await tap('#home');await tap('#labels');
    assert.equal(await p.locator('.pin').count(),0);await tap('#labels');
    await p.mouse.move(460,540);await p.mouse.down();await p.mouse.move(484,514);await p.mouse.up();
    assert.ok(await p.evaluate(()=>state.x!==0&&state.z!==0));
    await p.mouse.down({button:'right'});await p.mouse.move(532,497);await p.mouse.up({button:'right'});
    assert.ok(await p.evaluate(()=>state.angle!==0));
    await tap('#north');assert.ok(await p.evaluate(()=>state.angle===0&&state.tilt>1.5));
    await tap('#plus');assert.ok(await p.evaluate(()=>state.zoom>1));
    for(let i=1;i<=7;i++){
      await tap('#maps');await tap('#results button:nth-child('+i+')');
      assert.equal(await p.evaluate(()=>model.id),i-1);
    }
    await tap('#search');
    assert.equal(await p.locator('#results button').count(),65);
    let places=0;
    for(let i=2;i<=10;i++){
      await tap('#filters button:nth-child('+i+')');
      places+=await p.locator('#results button').count();
    }
    assert.equal(places,342);
    await tap('#filters button:first-child');
    await p.fill('#query','霜月');
    await p.keyboard.press('Enter');
    assert.ok(await p.evaluate(()=>model.id===6&&!selected));
    for(const title of ['新基捷城','如翼之峰','蒙德城','大日御舆','月之暗面','赤王陵']){
      await tap('#search');await p.fill('#query',title);await tap('#results button:first-child');
      assert.equal(await p.textContent('#focus h2'),title);
    }
    for(const n of [1,2]){
      await tap('#export');
      const [download]=await Promise.all([p.waitForEvent('download'),tap('#results button:nth-of-type('+n+')')]);
      const a=fs.readFileSync(await download.path());
      assert.equal(a.toString('hex',0,4),n===1?'676c5446':'89504e47');
    }
    await tap('#home');
    for(const [width,height] of [[390,844],[844,390],[320,568],[1440,900]]){
      await p.setViewportSize({width,height});await tap('#home');
      assert.ok(await p.evaluate(()=>[...document.querySelectorAll('#tools,.actions,nav')].every(e=>{
        const a=e.getBoundingClientRect();return a.left>=0&&a.right<=innerWidth+1&&a.top>=0&&a.bottom<=innerHeight;
      })));
      await tap('#search');await p.fill('#query','璃月港');await tap('#results button:first-child');
      await tap('#home');
    }
    assert.deepEqual(issues,[]);
    console.log('断网模式下 8 个地区、7 张地图、搜索、平移旋转、缩放、PNG/GLB 下载和 4 种视口检查通过。');
  }finally{await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
