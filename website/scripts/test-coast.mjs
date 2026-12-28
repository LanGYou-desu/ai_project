import {chromium} from 'playwright-core';
import express from 'express';
import {once} from 'node:events';
import {fileURLToPath} from 'node:url';
import {join} from 'node:path';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
const live=process.argv.includes('--live');
const local=express();
local.use('/api',(req,res)=>res.json({works:[],categories:[],posts:[],authenticated:false}));
local.use(express.static(fileURLToPath(new URL('../public/',import.meta.url))));
const server=local.listen(0,'127.0.0.1');
await once(server,'listening');
const browser=await chromium.launch(process.env.BROWSER_PATH?{executablePath:process.env.BROWSER_PATH}:{channel:process.platform==='win32'?'msedge':'chrome'});
const baseURL=live?'https://langyousaikyo.top':'http://127.0.0.1:'+server.address().port;
const page=await browser.newPage({baseURL,reducedMotion:'no-preference',viewport:{width:1440,height:850}});
if(live) page.setDefaultTimeout(60000);
const errors=[];
page.on('pageerror',ex=>errors.push(ex.message));
const wait=ms=>page.waitForTimeout(ms);
const canvas=page.locator('#breeze');
const hash=()=>canvas.evaluate(el=>el.toDataURL()).then(url=>createHash('sha256').update(url).digest('hex'));
const capture=async name=>{
  if(process.env.ARCHIVE_SHOTS) await page.screenshot({
    path:join(process.env.ARCHIVE_SHOTS,(live?'live':'local')+name+'.png'),clip:await canvas.boundingBox()
  });
};
try{
 await page.goto('/',{waitUntil:'domcontentloaded',timeout:60000});
 await page.waitForSelector('#themeButton');
 await page.waitForSelector('#wind');
 const popup=page.locator('#themeOptions');
 await page.click('#themeButton');
 await page.waitForTimeout(180);
 const box=await popup.boundingBox();
 assert.equal(await popup.locator('[role=option]').count(),10);
 assert(await popup.evaluate(el=>el.clientHeight===el.children[0].offsetHeight*5 && el.scrollHeight===2*el.clientHeight));
 await page.mouse.move(box.x+box.width-8,box.y+35);
 await page.mouse.down();
 await page.mouse.move(box.x+box.width-8,box.y+158,{steps:8});
 await page.mouse.up();
 assert(await popup.evaluate(el=>el.scrollTop===el.clientHeight));
 await page.keyboard.press('Home');
 await page.keyboard.press('Escape');

 for(const width of live?[1440,390]:[1440,390,1920]){
   await page.setViewportSize({width,height:840});
   for(const mode of ['night','rain','snow','forest','maple','festival','windmill','aurora','summer','sakura']){
    await page.click('#themeButton');
    await page.click('#themeOptions [data-value="'+mode+'"]');
    await page.waitForFunction(key=>document.documentElement.dataset.theme===key,mode);
    await page.evaluate(async()=>{
     const poster=new Image();
     poster.src=getComputedStyle(document.querySelector('.landscape')).backgroundImage.slice(5,-2);
     await poster.decode();
     if(!poster.src.includes('/'+document.documentElement.dataset.theme+'.') &&
        !poster.src.includes('/'+document.documentElement.dataset.theme+'-6516.')) throw Error(poster.src);
     if(innerWidth===1920 && poster.naturalWidth!==6516) throw Error('Missing HD panorama');
    });
    await page.waitForSelector('.scene-fade',{state:'detached'});
    const a=await hash();
    await capture(mode+width);
    await wait(170);
    assert.notEqual(a,await hash(),mode);
    const box=await canvas.boundingBox();
    await page.mouse.click(box.x+box.width*.53,box.y+box.height*.2);
    await wait(200);
    await page.click('#wind');
    const b=await hash();
    await wait(125);
    assert.equal(b,await hash());
    if(mode==='windmill'){
      // The sail angle should survive a resize, even on a paused scene.
      const originalWidth=await canvas.evaluate(el=>el.width);
      await page.setViewportSize({width:820,height:840});
      await page.waitForFunction(w=>document.querySelector('#breeze').width!==w,originalWidth);
      assert(await canvas.evaluate(el=>el.getContext('2d').getImageData(0,0,el.width,el.height).data.some(Boolean)));
      await page.setViewportSize({width,height:840});
      await page.waitForFunction(w=>document.querySelector('#breeze').width===w,originalWidth);
      assert.equal(await hash(),b,'paused windmill changed after resize');
    }
    await page.click('#wind');
    console.log(width,mode,'ok');
   }
 }
 await page.setViewportSize({width:1440,height:850});
 const change=mode=>page.selectOption('#theme',mode,{force:true});
 await change('night');
 await page.waitForSelector('.scene-fade');
 assert(await page.locator('.scene-fade').first().evaluate(el=>
   el.style.backgroundImage.includes('/sakura') && el.width===document.querySelector('#breeze').width));
 await change('rain');
 await change('snow');
 await page.waitForFunction(()=>document.documentElement.dataset.theme==='snow');
 await page.waitForSelector('.scene-fade',{state:'detached'});
 assert.equal(await page.evaluate(()=>localStorage.getItem('archive.theme')),'snow');
 await page.emulateMedia({reducedMotion:'reduce'});
 await page.waitForSelector('#wind',{state:'hidden'});
 assert(await canvas.evaluate(el=>!el.getContext('2d').getImageData(0,0,el.width,el.height).data.some(Boolean)));
 await change('sakura');
 await page.waitForFunction(()=>document.documentElement.dataset.theme==='sakura');
 assert.equal(await page.locator('.scene-fade').count(),0);
 await page.emulateMedia({reducedMotion:'no-preference'});
 await page.waitForSelector('#wind');
 await page.click('#top nav a[href="#works"]');
 await wait(270); const b=await hash();await wait(200);assert.equal(b,await hash());
 await page.click('#top nav a[href="#top"]');
 await wait(300);assert.notEqual(b,await hash());
 assert.deepEqual(errors,[]);
 console.log('motion accessibility and offscreen pause OK');
}finally{console.log(errors);await browser.close();server.close()}
