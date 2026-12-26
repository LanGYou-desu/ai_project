'use strict';
const {chromium}=require('playwright-core');
const assert=require('node:assert/strict');
const {pathToFileURL}=require('node:url');
const path=require('node:path');

(async()=>{
  const browser=await chromium.launch({channel:process.env.BROWSER_CHANNEL||'msedge',args:['--enable-unsafe-swiftshader']});
  const errors=[];
  try{
    const page=await browser.newPage({offline:true,viewport:{width:960,height:540}});
    page.on('pageerror',e=>errors.push(e.message));
    page.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,360));});
    page.on('request',r=>{if(/^https?:/.test(r.url()))errors.push(r.url());});
    const play=async()=>{
      try{await page.waitForFunction(()=>mode==='play',null,{timeout:9000});}
      catch(error){
        console.error(await page.evaluate(()=>[mode,document.activeElement.id,$('panel').innerText,mouseLocked]),errors);
        throw error;
      }
    };
    const press=k=>page.keyboard.press(k);
    const open=async()=>{await page.click('#start');await page.click('#panel button:first-of-type');await play();};
    const pose=async(z,yaw=0,pitch=0,x=0)=>page.evaluate(({z,yaw,pitch,x})=>{
      Object.assign(p,{x,z,yaw,pitch});target();return focusTarget;
    },{z,yaw,pitch,x});
    const door=async back=>{
      assert.equal(await pose(back?-1:-20,back?Math.PI:0),back?'back':'down');
      await press('e');await page.waitForFunction(()=>mode==='fade');await play();
    };
    const phone=async()=>{
      assert.equal(await pose(-15.4,Math.PI/2,-.6,-1.06),2);
      await press('e');await page.waitForSelector('#panel h2');
      assert.match(await page.textContent('#panel'),/小满/);
      await press('e');await play();
    };
    await page.goto(pathToFileURL(path.resolve(__dirname,'../index.html')).href);
    await open();
    await page.keyboard.down('w');
    await page.waitForFunction(()=>p.z<-3.5);
    await page.keyboard.up('w');
    await press('f');assert.equal(await page.evaluate(()=>p.torch),false);
    await press('p');await page.waitForSelector('#panel h2');
    await page.click('#panel button');await play();
    await door(true);
    assert.equal(await page.evaluate(()=>run.errors),1);
    for(const [i,z,angle,pitch] of [[0,-5.6,1.57,0],[1,-9.9,-1.57,-.86],[2,-15.4,1.57,0]]){
      assert.equal(await pose(z,angle,pitch),i);
      await press('e');await page.waitForSelector('#panel h2');await press('e');await play();
    }
    await door(false);
    await page.reload();await page.click('#resume');await play();
    assert.deepEqual(await page.evaluate(()=>[run.level,run.found]),[1,[0,1,2]]);
    for(let i=1;i<5;i++)await door(await page.evaluate(()=>!!run.route[run.level]));
    await pose(-1,Math.PI);await press('e');
    assert.equal(await page.evaluate(()=>mode),'play');
    await phone();await press('f');
    await page.waitForFunction(()=>mode==='fade');await play();
    assert.equal(await page.evaluate(()=>run.level),4);
    await door(await page.evaluate(()=>!!run.route[run.level]));
    const finish=async expected=>{
      await phone();
      await page.keyboard.down('s');
      await page.waitForFunction(()=>focusTarget==='back'||mode!=='play');
      await page.keyboard.up('s');await press('e');
      await page.waitForFunction(()=>mode==='dialog');
      assert.equal(await page.textContent('#panel h2'),expected);
      assert.equal(await page.evaluate(()=>load('run')),null);
    };
    await finish('雨停以后');
    await page.click('#panel button:first-of-type');await open();
    // Start the last encounter without memories to exercise the other ending.
    await page.evaluate(()=>{run.level=5;enter();});
    await finish('又一场雨');
    console.log('桌面离线版通过移动、暂停、误判、三段记忆、读档、追逐失败与两种结局检查');
    await page.close();
    const mobile=await browser.newPage({offline:true,hasTouch:true,isMobile:true,viewport:{width:390,height:844}});
    mobile.on('pageerror',e=>errors.push(e.message));
    await mobile.goto(pathToFileURL(path.resolve(__dirname,'../index.html')).href);
    await mobile.tap('#start');await mobile.tap('#panel button:first-of-type');
    await mobile.tap('#torch');
    assert.equal(await mobile.evaluate(()=>p.torch),false);
    await mobile.setViewportSize({width:844,height:390});
    await mobile.tap('#pause');await mobile.waitForSelector('#panel');
    assert.deepEqual(errors,[]);
    console.log('模拟触屏版通过启动、手电、横竖屏切换与暂停检查');
  }finally{await browser.close();}
})().catch(err=>{console.error(err);process.exitCode=1;});
