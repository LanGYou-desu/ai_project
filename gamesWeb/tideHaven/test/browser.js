'use strict';
const assert=require('node:assert/strict'),path=require('node:path'),{pathToFileURL}=require('node:url');
const {chromium}=require('playwright-core'),route=require('./routes');
(async()=>{
 const browser=await chromium.launch({channel:process.env.BROWSER_CHANNEL||'msedge',args:['--enable-unsafe-swiftshader']});
 try{
  const p=await browser.newPage({viewport:{width:1280,height:720},offline:true,hasTouch:true});
  const issues=[];
  p.setDefaultTimeout(24000);
  p.on('pageerror',e=>issues.push(e.message));
  p.on('console',m=>{if(m.type()==='error')issues.push(m.text().slice(0,300))});
  p.on('request',r=>{if(/^https?:/.test(r.url()))issues.push(r.url())});
  const el=cmd=>p.locator('dialog[open] [data-cmd="'+cmd+'"], body:not(:has(dialog[open])) main [data-cmd="'+cmd+'"]').first();
  const click=cmd=>el(cmd).click();
  const point=async i=>p.evaluate(id=>view.project(id),i);
  const build=async id=>{
   const [x,y]=await point(id);await p.mouse.click(x,y);
   assert.equal(await p.evaluate(()=>selected),id);
   await click('build')
  };
  await p.goto(pathToFileURL(path.join(__dirname,'../index.html')).href);
  await click('select farm');
  assert(await p.evaluate(()=>Haven.sites.every(o=>view.hit(...view.project(o.id))===o.id)));
  await build(6);
  await click('undo');
  assert.equal(await p.evaluate(()=>s.board[6]),null);
  await click('select farm');await build(6);await click('day');
  await p.reload();assert.equal(await p.evaluate(()=>s.letter),0);
  await click('choose 1');
  console.log('通过离线启动、地块拾取、建造撤回和来信恢复');
  // Drive the remaining days through the same buttons the player sees.
  const result=await p.evaluate(commands=>{
   const press=cmd=>{
    const host=dialog.open?dialog:ui;
    const b=host.querySelector('[data-cmd="'+cmd+'"]');
    if(!b||b.disabled)throw Error('Missing button '+cmd+' day '+s.day);
    b.click()
   };
   for(const [act,id,type] of commands){
    if(act==='build'){
     if(type==='upgrade')press('tower');
     else{
      press('select '+type);
      const hit=view.hit(...view.project(id));if(hit!==id)throw Error('Wrong plot '+hit+' for '+id);
      chooseSite(hit)
     }
     press('build')
    }else if(act==='choice')press('choose '+id);
    else press('day')
   }
   return [s.end,s.pop,s.board[Haven.tower].lv]
  },route(2).slice(3));
  assert.deepEqual(result,[2,40,3]);
  await click('photo');await click('night');
  const [download]=await Promise.all([p.waitForEvent('download'),click('download')]);
  assert.equal(download.suggestedFilename(),'tideHaven-18.png');assert.equal(await download.failure(),null);
  await click('photo');await click('menu');await click('switch');
  assert(await p.evaluate(()=>s.free));
  await p.setViewportSize({width:390,height:844});await p.waitForTimeout(330);
  await el('select home').tap();await el('top').tap();
  const [x,y]=await point(16);await p.touchscreen.tap(x,y);await el('build').tap();
  assert.equal(await p.evaluate(()=>s.board[16].type),'home');
  await p.reload();assert(await p.evaluate(()=>s.free&&s.board[16].type==='home'));
  await el('switch').tap();
  assert(await p.evaluate(()=>!s.free&&s.end===2&&dialog.open));
  await click('restart');await click('new');
  assert(await p.evaluate(()=>s.day===1&&ops.length===0));
  assert.deepEqual(issues,[]);
  console.log('通过 18 天、圆满结局、明信片下载、竖屏触控、独立存档和重置')
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
