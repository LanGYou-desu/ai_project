'use strict';
// Optional smoke test. No physical camera is accessed.
const {chromium}=require('playwright-core');
const {pathToFileURL}=require('node:url');
const path=require('node:path');
const fs=require('node:fs/promises');
const assert=require('node:assert/strict');
async function main(){
  const browser=await chromium.launch({
    ...(process.env.BROWSER_PATH?{executablePath:process.env.BROWSER_PATH}:{channel:'msedge'}),
    args:['--enable-unsafe-swiftshader']
  });
  try {
    const p=await browser.newPage({viewport:{width:1360,height:840}});
    p.setDefaultTimeout(18000);
    const errors=[];
    p.on('pageerror',e=>errors.push(e.message));
    p.on('request',r=>{if(/^https?:/.test(r.url()))errors.push(r.url());});
    await p.addInitScript(()=>{
      Object.defineProperty(navigator.mediaDevices,'getUserMedia',{configurable:true,value:async()=>{
        throw new DOMException('Test refusal','NotAllowedError');
      }});
    });
    const snap=async name=>{
      if(process.env.SHOTS)await p.screenshot({path:path.join(process.env.SHOTS,'isle'+name+'.jpg'),quality:95});
    };
    await p.goto(pathToFileURL(path.join(__dirname,'../index.html')).href);
    const click=s=>p.locator(s).click();
    const saved=()=>p.evaluate(()=>JSON.parse(localStorage.getItem('pocketIsles.v1.0')||'[]'));
    await p.waitForSelector('nav button[aria-pressed=true]');
    assert.equal(await p.evaluate(()=>!!window.IslandVision),false);
    assert.equal(await p.locator('nav button').count(),3);
    await snap('day');
    await click('#edit');
    await click('#paints button:nth-child(2)');
    await p.mouse.click(655,589);
    await p.waitForTimeout(260);
    assert.equal((await saved())[0]?.color,'#ffb938','Place a yellow block in the water');
    await snap('build');
    await click('#undo');
    assert.equal((await saved()).length,0);
    await click('#redo');
    assert.equal((await saved()).length,1);
    await click('#clear');
    assert.equal((await saved()).length,0);
    await click('#undo');
    await click('#done');
    await click('nav button:nth-child(2)');
    await click('#edit');
    assert.ok(await p.isDisabled('#clear'));
    await click('#done');
    await click('nav button:nth-child(1)');
    await p.reload();
    await click('#edit');
    assert.ok(await p.isEnabled('#clear'));
    await click('#erase');
    await p.mouse.click(655,583);
    assert.equal((await saved()).length,0);
    await click('#done');
    await click('nav button:nth-child(2)');
    await snap('mill');
    await click('#time');await click('nav button:nth-child(3)');
    await snap('night');
    await click('#spin');await click('#zoomIn');
    await p.mouse.move(555,430);await p.mouse.down();await p.mouse.move(605,474);await p.mouse.up();
    assert.equal(await p.getAttribute('#spin','aria-pressed'),'false');
    await click('#reset');
    await click('#explode');await p.waitForTimeout(1450);
    await snap('split');
    await click('#explode');
    const file=p.waitForEvent('download');
    await click('#snapshot');
    const png=await fs.readFile(await (await file).path());
    assert.equal(png.toString('ascii',1,4),'PNG');
    assert.equal(png.readUInt32BE(16),1360);
    assert.equal(png.readUInt32BE(20),840);
    await click('#hand');await click('#enable');
    await p.waitForFunction(()=>document.querySelector('#message').textContent.includes('未获授权'));
    assert.ok(await p.isHidden('#preview'));
    console.log('浏览器离线加载、搭建存档、撤销、擦除、视角控制、导出和拒绝授权通过');
    if(process.env.OPEN_HAND && process.env.FIST){
      const images=await Promise.all([process.env.OPEN_HAND,process.env.FIST].map(async file=>
        'data:image/jpeg;base64,'+await fs.readFile(file,'base64')));
      await p.evaluate(async images=>{
        const frames=await Promise.all(images.map(async src=>{
          const image=new Image();image.src=src;await image.decode();return image;
        }));
        const canvas=document.createElement('canvas');
        canvas.width=640;canvas.height=480;
        const ctx=canvas.getContext('2d');
        window.showFist=false;

        Object.defineProperty(navigator.mediaDevices,'getUserMedia',{configurable:true,value:async()=>{
          const stream=canvas.captureStream(18);
          window.mockTrack=stream.getVideoTracks()[0];
          const timer=setInterval(()=>{
            if(mockTrack.readyState==='ended'){clearInterval(timer);return;}
            const img=frames[showFist?1:0];
            const k=Math.min(640/img.width,480/img.height);
            ctx.fillStyle='#eee';ctx.fillRect(0,0,640,480);
            ctx.drawImage(img,(640-img.width*k)/2,(480-img.height*k)/2,img.width*k,img.height*k);
          },58);
          return stream;
        }});
      },images);
      await click('#hand');await click('#enable');
      await p.waitForSelector('#explode[aria-pressed=true]');
      console.log('张手测试帧已触发散开');
      await p.evaluate(()=>window.showFist=true);
      await p.waitForSelector('#explode[aria-pressed=false]');
      console.log('握拳测试帧已触发重组');
      await click('#stop');
      assert.equal(await p.evaluate(()=>mockTrack.readyState),'ended');
      assert.ok(await p.isHidden('#preview'));
    }else{
      await p.evaluate(async()=>{
        const model=await Hands.load();
        model.detectForVideo(document.querySelector('#sky'),performance.now());
      });
      console.log('本地模型加载与推理通过。未指定手势样图，跳过视频帧测试。');
    }
    for(const [width,height] of [[390,844],[320,568],[768,1024],[667,375],[1024,640]]){
      await p.setViewportSize({width,height});
      await p.waitForTimeout(250);
      const check=async selector=>{
        const hidden=await p.evaluate(s=>[...document.querySelectorAll(s)].filter(button=>{
          const rect=button.getBoundingClientRect();
          return !button.contains(document.elementFromPoint(rect.x+rect.width/2,rect.y+rect.height/2));
        }).map(b=>b.id||b.title||b.textContent),selector);
        assert.deepEqual(hidden,[],width+'px obscured '+hidden);
      };
      await check('nav button,#snapshot,#time,#hand,#explode,#guide,aside button');
      await snap(width);
      await click('#edit');
      await check('#tools button,#edit');
      await snap(width+'edit');
      await click('#done');
    }
    assert.deepEqual(errors,[]);
    console.log('五种视口检查通过');
  }finally{await browser.close();}
}
main().catch(e=>{console.error(e);process.exitCode=1;});
