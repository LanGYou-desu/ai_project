'use strict';
// Optional end-to-end checks. Run with playwright-core available on NODE_PATH.
const {chromium}=require('playwright-core');
const assert=require('node:assert/strict');
const {pathToFileURL}=require('node:url');
const path=require('node:path');
const fs=require('node:fs');

(async()=>{
  const browser=await chromium.launch({channel:process.env.BROWSER_CHANNEL||'msedge',args:['--enable-unsafe-swiftshader']});
  try{
    const page=await browser.newPage({viewport:{width:960,height:620},hasTouch:true,isMobile:true});
    const errors=[];
    page.on('pageerror',e=>errors.push(e.message));
    page.on('console',m=>{if(m.type()==='error')errors.push(m.text());});
    page.on('request',r=>{if(/^https?:/.test(r.url()))errors.push(r.url());});
    await page.context().setOffline(true);
    await page.goto(pathToFileURL(path.resolve(__dirname,'../index.html')).href);
    const tap=selector=>page.locator(selector).tap({timeout:5000});
    const key=k=>page.keyboard.press(k);
    await page.waitForFunction(()=>state.s>0,{},{timeout:10000});
    await tap('#toggle');
    const paused=await page.evaluate(()=>state.s);
    await page.waitForTimeout(140);
    assert.equal(await page.evaluate(()=>state.s),paused);
    for(const speed of [2,.5,1]){
      await tap('#speed');assert.equal(await page.evaluate(()=>state.speed),speed);
    }
    for(let i=0;i<4;i++){
      await tap('nav button:nth-child('+(i+1)+')');
      assert.equal(await page.evaluate(()=>Line.section(state.s)),i);
    }
    for(let i=1;i<=4;i++){
      await tap('#switch');await tap('#menu button:nth-child('+(i+1)+')');
      assert.equal(await page.evaluate(()=>state.auto?4:state.shot),i);
    }
    await page.mouse.move(400,300);await page.mouse.down();await page.mouse.move(500,330);await page.mouse.up();
    assert.ok(await page.evaluate(()=>!state.auto&&state.yaw>0));
    await page.mouse.wheel(0,-120);
    await page.waitForFunction(()=>state.zoom<1,{},{timeout:3000});
    await page.mouse.dblclick(500,330);
    assert.ok(await page.evaluate(()=>state.zoom===1&&state.yaw===0));
    await key('h');assert.equal(await page.locator('main').isVisible(),false);
    await key('Escape');assert.equal(await page.locator('main').isVisible(),true);
    await tap('#help');await key('Escape');
    await key('Space');assert.equal(await page.evaluate(()=>state.playing),true);
    await key('Space');await key('1');
    for(const expected of [1,2,0]){
      await key('t');assert.equal(await page.evaluate(()=>state.light),expected);
    }
    await tap('#snap');
    for(const selector of ['#card','#raw']){
      const [download]=await Promise.all([page.waitForEvent('download',{timeout:5000}),tap(selector)]);
      const file=fs.readFileSync(await download.path());
      assert.equal(file.subarray(0,8).toString('hex'),'89504e470d0a1a0a');
      assert.ok(file.length>10000);
      const w=await page.evaluate(()=>canvas.width);
      assert.ok(selector==='#raw'?file.readUInt32BE(16)===w:file.readUInt32BE(16)>w);
      assert.ok(download.suggestedFilename().includes('松湾大桥'));
    }
    await tap('#photo .dismiss');
    console.log('离线交互、自动运镜、暂停、车速、拖动、键盘与两种 PNG 下载通过');
    for(const [width,height] of [[390,844],[320,568],[844,390],[640,360]]){
      await page.setViewportSize({width,height});
      await page.waitForFunction(w=>innerWidth===w,width);
      assert.ok(await page.evaluate(()=>[...document.querySelectorAll('header,#clean,main,nav button,#switch')].every(el=>{
        const b=el.getBoundingClientRect();return b.left>=0&&b.top>=0&&b.right<=innerWidth&&b.bottom<=innerHeight;
      })));
      await tap('#snap');
      assert.ok(await page.evaluate(()=>$('#card').getBoundingClientRect().bottom<=innerHeight));
      await key('Escape');
    }
    console.log('四种移动视口布局通过');
    // Read the central part of every sample without UI or window-frame edges.
    const mins=await page.evaluate(()=>{
      const sampler=document.createElement('canvas');
      sampler.width=64;sampler.height=40;
      const c=sampler.getContext('2d',{willReadFrequently:true});
      const counts=[[],[],[],[]];
      for(let shot=0;shot<4;shot++){
        state.shot=shot;
        for(let j=0;j<48;j++){
          state.s=Line.length*j/48;app.render(0);
          c.drawImage(canvas,0,0,64,40);
          const pixels=c.getImageData(9,8,46,22).data;
          const colors=new Set();
          for(let i=0;i<pixels.length;i+=4)colors.add((pixels[i]>>4)*256+(pixels[i+1]>>4)*16+(pixels[i+2]>>4));
          counts[shot].push(colors.size);
        }
      }
      return counts.map(a=>Math.min(...a));
    });
    console.log('全线 192 帧抽样，四种机位画面中央最少色块种类',mins);
    assert.ok(mins.every(i=>i>4));
    assert.deepEqual(errors,[]);
    console.log('浏览器检查完成，无外部请求和页面错误');
  }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
