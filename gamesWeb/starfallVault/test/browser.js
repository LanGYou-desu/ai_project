'use strict';
// Optional end-to-end run with a locally installed playwright-core and Edge.
const {chromium}=require('playwright-core');
const {pathToFileURL}=require('node:url'),path=require('node:path'),assert=require('node:assert/strict');
(async()=>{
 const b=await chromium.launch({channel:process.env.BROWSER_CHANNEL||'msedge',args:['--enable-unsafe-swiftshader']});
 try{
  const p=await b.newPage({viewport:{width:1280,height:720},offline:true});
  const errors=[];
  p.on('pageerror',e=>errors.push(e.message));
  p.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,320))});
  p.on('request',r=>{if(/^https?:/.test(r.url()))errors.push('External request')});
  await p.goto(pathToFileURL(path.join(__dirname,'../index.html')).href);
  const state=()=>p.evaluate(()=>s);
  const press=(...list)=>p.evaluate(items=>items.forEach(k=>{
   const button=document.querySelector('button[data-act="'+k+'"]');
   if(!button)throw Error('Missing '+k);
   button.click()
  }),list);
  const ready=()=>p.waitForFunction(()=>app&&!app.locked&&!document.querySelector('#load'));
  const snap=async name=>{if(process.env.SHOTS)await p.screenshot({path:path.join(process.env.SHOTS,name+'.jpg'),quality:95})};
  await ready();await snap('initial');
  await p.mouse.click(470,168);
  assert.equal((await state()).rings[0],1);
  await p.mouse.move(470,168);await p.mouse.down();await p.mouse.move(575,185,{steps:3});await p.mouse.up();
  assert.equal((await state()).rings[0],0);
  await press('book','close','hint','close','focus','focus','up','center');
  assert.equal((await state()).hints[0],1);
  await press(...[4,3,2].flatMap((n,i)=>Array(n).fill('turn '+i+' -1')));
  assert.deepEqual((await state()).rings,[8,9,2]);
  await p.reload();await ready();
  assert.deepEqual((await state()).rings,[8,9,2]);
  await press('verify');await p.waitForTimeout(700);await ready();await snap('works');
  console.log('Ring interaction, journal, reload and lid OK');
  await p.mouse.click(364,343);
  assert.deepEqual((await state()).gears,[6,1,6]);
  await press(...[2,1,3].flatMap((n,i)=>Array(n).fill('turn '+i+' 1')),'verify');
  await p.waitForTimeout(600);await ready();
  await p.mouse.click(322,433);
  assert.deepEqual((await state()).trail,[0]);
  await press('star 2','star 1','undo','star 1','star 3','star 7','star 6','star 5','star 4');
  await p.waitForTimeout(300);await snap('trail');await press('verify');
  assert.equal((await state()).chapter,3);
  await p.waitForTimeout(450);await ready();
  await p.mouse.click(494,336,{delay:460});
  assert.deepEqual((await state()).pulse,[1]);
  await press('pulse 0','pulse 0','pulse 1','pulse 0','pulse 1','verify','finish 0');
  assert.equal((await state()).end,0);
  await snap('light');
  await press('replay','finish 1');assert.equal((await state()).end,1);
  await p.reload();await ready();assert.equal((await state()).end,1);await snap('dark');
  await press('restart','new');assert.equal((await state()).chapter,0);
  await p.setViewportSize({width:390,height:844});await p.waitForTimeout(400);
  assert(await p.evaluate(()=>document.querySelector('aside').scrollWidth<=document.querySelector('aside').clientWidth));
  await snap('mobile');
  await press('menu','quality','close','sound');
  assert(await p.evaluate(()=>!high&&!sound));
  assert.deepEqual(errors,[]);console.log('Gears, stars, hold input, endings, mobile and settings OK')
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
