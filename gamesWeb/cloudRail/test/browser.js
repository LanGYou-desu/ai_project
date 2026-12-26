'use strict';
const {chromium}=require('playwright-core'),assert=require('node:assert/strict');
const path=require('node:path'),url=require('node:url');
(async()=>{
 const browser=await chromium.launch({channel:process.env.BROWSER_CHANNEL||'msedge',args:['--enable-unsafe-swiftshader']});
 try{
  const page=await browser.newPage({offline:true,viewport:{width:1200,height:740},hasTouch:true});
  const issues=[];
  page.on('pageerror',e=>issues.push(e.message));
  page.on('console',m=>{if(m.type()==='error')issues.push(m.text().slice(0,250))});
  page.on('request',r=>{if(/^https?:/.test(r.url()))issues.push(r.url())});
  const cmd=id=>page.locator('[data-cmd="'+id+'"]').first().click({timeout:15000});
  const point=i=>page.evaluate(i=>view.project(i),i);
  await page.goto(url.pathToFileURL(path.resolve(__dirname,'../index.html')).href);
  await cmd('volume');await cmd('help');await cmd('close');
  await cmd('go');assert.equal(await page.evaluate(()=>busy),false);
  const p=await point(1);
  await page.mouse.click(p.x,p.y);await cmd('undo');await cmd('hint');
  await page.mouse.click(p.x,p.y);await page.reload();
  assert.deepEqual(await page.evaluate(()=>[data.ops,data.hint,data.muted]),[[1],true,true]);
  await cmd('reset');await cmd('top');await cmd('top');
  for(const id of await page.evaluate(()=>Rail.solve(l,r))){
   const a=await point(id);await page.mouse.click(a.x,a.y)
  }
  await cmd('go');
  await page.locator('.reward').waitFor({timeout:30000});
  assert.equal(await page.locator('.reward .gold').count(),3);
  console.log('离线启动、提示、撤销、存档、重置、鼠标解题、发车到站通过');
  await cmd('next');await page.setViewportSize({width:390,height:844});
  const a=await point(2);await page.touchscreen.tap(a.x,a.y);
  assert.deepEqual(await page.evaluate(()=>data.ops),[2]);
  await cmd('map');await cmd('level 0');await cmd('switch 0');
  assert.equal(await page.evaluate(()=>l.n),0);
  // Exercise all projection/picking paths and run the actual level transition handlers.
  // Use the fast-forward control for the remaining animated trips.
  for(const [width,height] of [[390,844],[844,390],[1280,720]]){
   await page.setViewportSize({width,height});
   const errors=await page.evaluate(()=>{
    let bad=[];
    for(let n=0;n<15;n++){
     openLevel(n);
     for(let i=0;i<2;i++){
      const line=document.querySelector('.prompt').getBoundingClientRect().top;
      for(const t of l.tiles){
       const {x,y}=view.project(t.id);
       if(view.pick(x,y)!==t.id||x<0||x>innerWidth||y<0||y>line)bad.push([n,i,t.id,x,y,line])
      }
      view.overhead()
     }
    }
    return bad
   });
   assert.deepEqual(errors.slice(0,3),[],width+' '+JSON.stringify(errors.slice(0,3)));
   console.log(width+' × '+height+' 全站双视角拾取通过')
  }
  await page.evaluate(()=>openLevel(1));
  for(let i=1;i<15;i++){
   await page.evaluate(()=>{
    for(const id of Rail.solve(l,r))turn(id);
    if(!route.ready)throw Error('station '+l.n);
    command('go');command('go')
   });
   await page.locator('dialog[open] .reward').waitFor({timeout:18000});
   assert.equal(await page.locator('.reward .gold').count(),3);
   if(i<14)await cmd('next')
  }
  await cmd('journal');
  assert.equal(await page.locator('dialog h3').count(),15);
  await page.reload();await cmd('map');
  assert.equal(await page.locator('.levels .gold').count(),45);
  assert.deepEqual(issues,[]);console.log('竖屏触控、换乘、终章手记与 45 星存档通过')
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
