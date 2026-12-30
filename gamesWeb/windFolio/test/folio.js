'use strict';
const {chromium}=require(require.resolve('playwright-core',{paths:[__dirname+'/../../../website']}));
const assert=require('node:assert/strict'),path=require('node:path'),{pathToFileURL}=require('node:url');
const S=require('../js/world');
(async()=>{
  const browser=await chromium.launch(process.env.BROWSER_PATH?{executablePath:process.env.BROWSER_PATH}:{channel:process.platform==='win32'?'msedge':'chrome'});
  const page=await browser.newPage({viewport:{width:1280,height:720}});
  const errors=[];page.on('pageerror',e=>errors.push(e.message));page.setDefaultTimeout(4500);
  const key=k=>page.keyboard.press(k);
  const snap=async n=>{if(process.env.SHOTS)await page.screenshot({path:path.join(process.env.SHOTS,n+'.png')})};
  const boot=async data=>{
    await page.reload();
    await page.evaluate(p=>localStorage.setItem('windFolio-v1',JSON.stringify(p)),data);
    await page.reload();await page.locator('#begin').click();
    await page.evaluate(()=>Promise.all([Paint.cast,Paint.market,...Paint.images].map(img=>img.decode())));
    await page.waitForTimeout(80);
  };
  try{
    await page.goto(pathToFileURL(path.join(__dirname,'../index.html')).href);
    const start={...S.start(),ink:[0,1,2,3],talk:[0,1,2,3],time:17};
    await boot(start);await snap('plaza');
    await key('Escape');await snap('options');
    await page.locator('button:has-text("观景模式")').click();
    assert.equal(await page.locator('#hud').isVisible(),false);
    await key('=');await page.mouse.wheel(0,-90);await page.waitForTimeout(120);await snap('zoom');
    await page.locator('#scene').click();assert.ok(await page.locator('#hud').isVisible());
    await key('h');await key('Escape');assert.ok(await page.locator('#hud').isVisible());
    const dock=S.lands[0].level.docks.reduce((a,b)=>a.x>b.x?a:b);
    await boot({...start,x:dock.sea.x,y:dock.sea.y});await snap('cutter');
    await page.keyboard.down('d');await page.waitForTimeout(760);await snap('sailing');await page.keyboard.up('d');
    await boot({...start,time:117});await snap('lanterns');
    await key('Escape');await page.getByText('回到标题',{exact:true}).click();await snap('return');
    await page.locator('#begin').click();
    for(const [width,height] of [[1280,720],[844,390],[768,1024],[390,820],[320,640]]){
      await page.setViewportSize({width,height});await page.waitForTimeout(180);
      const fits=await page.evaluate(()=>document.querySelector('#place').getBoundingClientRect().right<document.querySelector('#tools').getBoundingClientRect().left);
      assert.ok(fits,'overlapping controls '+width);
      if(width===390)await snap('pocket');
      for(const [k,name] of [['j','journal'],['m','sea']]){
        await key(k);await page.waitForTimeout(80);
        const panel=page.locator('#panel');
        const box=await panel.boundingBox();
        assert.ok(box.x>=0&&box.y>=0&&box.x+box.width<=width+1&&box.y+box.height<=height+1);
        assert.ok(await panel.evaluate(el=>el.scrollWidth<=el.clientWidth+1),'overflow at '+width+' '+k);
        if(k==='j'){
          await page.getByRole('button',{name:'复写纸',exact:true}).click();
          assert.ok(await page.locator('#entries').evaluate(el=>el.scrollWidth<=el.clientWidth+1),'entries '+width);
        }
        if(width===390||width===1280)await snap(name+width);
        await key(k);
      }
    }
    const mobile=await browser.newPage({viewport:{width:390,height:820},hasTouch:true,isMobile:true});
    mobile.on('pageerror',e=>errors.push(e.message));
    await mobile.goto(pathToFileURL(path.join(__dirname,'../index.html')).href);
    await mobile.evaluate(p=>localStorage.setItem('windFolio-v1',JSON.stringify(p)),start);
    await mobile.locator('#begin').tap();await mobile.locator('#option').tap();
    await mobile.locator('button:has-text("观景模式")').tap();
    const drawScale=()=>mobile.evaluate(()=>document.querySelector('#scene').getContext('2d').getTransform().a);
    const old=await drawScale();
    const touch=await mobile.context().newCDPSession(mobile);
    for(const [type,gap] of [['touchStart',40],['touchMove',90],['touchEnd',0]]){
      await touch.send('Input.dispatchTouchEvent',{type,touchPoints:gap?[{x:195-gap,y:410},{x:195+gap,y:410}]:[]});
    }
    assert.ok(await drawScale()>old);await mobile.locator('#scene').tap();
    assert.ok(await mobile.locator('#hud').isVisible());await mobile.close();
    assert.deepEqual(errors,[]);console.log('PASS watch, chart, journal, scenic zoom, touch pinch, five window sizes and resume');
  }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
