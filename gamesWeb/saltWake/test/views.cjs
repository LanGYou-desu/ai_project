'use strict';
// Render repeatable camera positions without starting a game or touching player storage.
const {chromium}=require('../../../website/node_modules/playwright-core');
const path=require('node:path'),fs=require('node:fs'),assert=require('node:assert/strict');
(async()=>{
 const browser=await chromium.launch({channel:'msedge',args:['--enable-unsafe-swiftshader','--use-angle=swiftshader']});
 try{
  const page=await browser.newPage({viewport:{width:1280,height:720}}),errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  page.on('console',e=>{if(e.type()==='error')errors.push(e.text())});
  await page.goto(require('node:url').pathToFileURL(path.resolve(__dirname,'../index.html')).href);
  const dest=path.resolve(__dirname,'../../../output/saltWake-views');
  fs.mkdirSync(dest,{recursive:true});
  await page.evaluate(()=>{
   document.querySelector('#home').hidden=true;
   const view=document.querySelector('#view'),world=Landscape(view),s=Course.fresh(),v=Course.vehicle();
   let prev=-1;
   window.capture=([n,x,z,h,pitch,tide=null,time=2.4,high=true])=>{
    if(prev!==n){prev=n;world.build(Course.chart(n))}
    Object.assign(s,{n,x,z,h});v.time=time;v.wind=.4;
    world.resize(high);
    const projected=world.draw(s,v,{yaw:0,pitch},tide,false);
    if(tide!==null&&projected.some(p=>!Number.isFinite(p.x+p.y)))throw Error('invalid projection');
    return view.toDataURL('image/jpeg',.94).split(',')[1]
   }
  });
  const shots={start:[0,0,-760,0,0],bow:[0,-117,-575,1,.156],tide:[0,0,0,0,0,0],instruments:[0,0,-696,0,-.35],flight:[0,0,0,0,.09,2],reef:[0,0,0,0,.13,4],wharf:[3,-380,-742,0,.12],bone:[1,-160,-290,.2,.1],tower:[5,680,740,-.25,.1],eco:[0,0,-760,0,0,null,2.4,false]};
  for(const [name,cam] of Object.entries(shots)){
   if(process.argv.length>2&&!process.argv.includes(name))continue;
   const jpeg=Buffer.from(await page.evaluate(v=>window.capture(v),cam),'base64');
   assert.ok(jpeg.length>10000);fs.writeFileSync(path.join(dest,name+'.jpg'),jpeg);
   if(errors.length)throw Error(errors.join('\n'));
   console.log(name,jpeg.length)
  }
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
