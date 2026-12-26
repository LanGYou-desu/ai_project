'use strict';
const {chromium}=require('playwright-core');
const assert=require('node:assert/strict');
const {pathToFileURL}=require('node:url');
const path=require('node:path');

(async()=>{
  const browser=await chromium.launch({channel:process.env.BROWSER_CHANNEL||'msedge',args:['--enable-unsafe-swiftshader','--mute-audio']});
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
    // Stress the complete audio graph without sending samples to a speaker.
    const peaks=await page.evaluate(async()=>{
      const original=window.AudioContext;
      async function render(volume,quiet){
        const off=new OfflineAudioContext(2,2*48000,48000);
        window.AudioContext=function(){return off;};
        const sound=soundscape();
        sound.volume(volume);sound.start();
        for(let i=0;i<24;i++){
          for(const cue of ['step','knock','phone','wrong','appear','door','torch','read'])sound.play(cue);
        }
        sound.tension(1.33);
        if(quiet)sound.silence(true);
        const recorded=await off.startRendering();
        let max=0;
        for(let ch=0;ch<2;ch++)for(const v of recorded.getChannelData(ch))max=Math.max(max,Math.abs(v));
        return max;
      }
      try{return [await render(1,false),await render(.5,false),await render(0,false),await render(1,true)];}
      finally{window.AudioContext=original;}
    });
    assert.ok(peaks[0]>.025&&peaks[0]<=.16001&&peaks[1]>.01&&peaks[1]<=.08001,JSON.stringify(peaks));
    assert.deepEqual(peaks.slice(2),[0,0]);
    console.log('离线混音峰值、音量、静音与故障静音检查通过');
    await page.reload();
    await open();
    // Sample the actual framebuffer before the compositor clears it. Use the
    // same camera and time with flicker disabled as a control for film grain.
    const light=await page.evaluate(()=>{
      const canvas=$('view'),gl=canvas.getContext('webgl2')||canvas.getContext('webgl');
      const pixels=new Uint8Array(8*8*4);
      function sample(camera,t,steady){
        world.draw({...p,torch:false,...camera},t,{...options,steady});
        gl.readPixels(canvas.width/2-4,canvas.height/2-4,8,8,gl.RGBA,gl.UNSIGNED_BYTE,pixels);
        let sum=0;
        for(let i=0;i<pixels.length;i+=4)sum+=pixels[i]+pixels[i+1]+pixels[i+2];
        return sum/(3*64);
      }
      const ratio=(camera,t)=>sample(camera,t,false)/sample(camera,t,true);
      const tube={z:-9.4,pitch:Math.atan2(2.847-1.56,.84)};
      const wall={z:-10.3,yaw:Math.PI/2,pitch:0};
      return {
        tube:[4,4.11,4.217,4.345,4.55].map(t=>ratio(tube,t)),
        wall:ratio(wall,4.11),nearDoor:ratio({...wall,z:-5.6},4.11),
        torch:sample({...wall,torch:true},4.11,false)-sample(wall,4.11,false)
      };
    });
    const [before,dip,rebound,dipAgain,after]=light.tube;
    assert.ok(before>.99&&dip<.65&&rebound>.99&&dipAgain<.8&&after>.99,JSON.stringify(light));
    assert.ok(light.wall>.72&&light.wall<.98&&light.nearDoor>.99&&light.torch>10,JSON.stringify(light));
    console.log('灯管两次闪烁、回亮、墙面保光、远处照明与手电检查通过');
    const initialVolume=await page.evaluate(()=>options.volume);
    await press('m');assert.equal(await page.evaluate(()=>options.volume),0);
    await press('m');assert.equal(await page.evaluate(()=>options.volume),initialVolume);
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
    await page.click('#panel button:first-of-type');await open();
    await pose(-8,0,-.1);
    for(const fault of ['restored','lost','blank']){
      const restore=fault==='restored';
      await page.evaluate(fault=>{
        window.oldView=$('view');
        const gl=oldView.getContext('webgl2')||oldView.getContext('webgl');
        if(fault==='blank'){
          world.draw=()=>{gl.clearColor(0,0,0,1);gl.clear(gl.COLOR_BUFFER_BIT);};
          return;
        }
        window.loss=gl.getExtension('WEBGL_lose_context');
        loss.loseContext();
      },fault);
      await page.waitForSelector('#recovery',{timeout:6000});
      const state=()=>page.evaluate(()=>[clock,p.z,p.yaw,run.level,run.errors]);
      const paused=await state();
      await page.keyboard.down('w');await page.waitForTimeout(180);await page.keyboard.up('w');
      assert.deepEqual(await state(),paused);
      if(restore)await page.evaluate(()=>loss.restoreContext());
      await page.waitForFunction(()=>!recovering,null,{timeout:6000});
      if(await page.evaluate(()=>mode==='dialog'))await page.click('#panel button');
      await play();
      assert.deepEqual(await page.evaluate(()=>{
        world.draw(p,clock,options);
        return [$('view')===oldView,options.lite,world.blank(),p.z];
      }),[restore,true,false,-8]);
    }
    await page.keyboard.down('w');await page.waitForFunction(()=>p.z<-8.5);await page.keyboard.up('w');
    console.log('WebGL 中断、原画布恢复、超时重建、连续黑帧、原地继续与移动检查通过');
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
