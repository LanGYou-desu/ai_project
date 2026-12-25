'use strict';
const {chromium}=require('playwright-core'),path=require('node:path'),fs=require('node:fs'),url=require('node:url'),assert=require('node:assert/strict');
const {complete}=require('./run');
const C=require('../js/crossing'),A=require('../js/archive')(C,C.ids.map(id=>require('../routes/'+id+'/js/engine')));
(async()=>{
 const browser=await chromium.launch({channel:process.env.BROWSER_CHANNEL||'msedge'});
 try{
 const p=await browser.newPage({viewport:{width:1300,height:930},hasTouch:true});
 const errors=[];p.on('pageerror',e=>errors.push(e.message));p.on('request',r=>{if(/^https?:/.test(r.url()))errors.push(r.url())});
 p.setDefaultTimeout(4500);await p.context().setOffline(true);
 await p.goto(url.pathToFileURL(path.resolve(process.argv[2]||path.join(__dirname,'../index.html'))).href);
 const action=(cmd,i)=>p.locator('[data-action="'+cmd+'"]'+(i===undefined?'':'[data-k="'+i+'"]')+':visible').first().tap();
 const stored=()=>p.evaluate(()=>JSON.parse(localStorage.getItem('wayHome.v1')));
 const file=data=>p.locator('#input').setInputFiles({name:'wayHome.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(data))});
 const shoot=async name=>{if(process.env.COVER)await p.screenshot({path:path.resolve(__dirname,'../'+name+'.jpg'),quality:90,fullPage:true})};
 assert.ok(await p.evaluate(()=>Array.from(document.images).every(img=>img.naturalWidth>0)));
 await shoot('preview');await action('guide');await action('close');await action('final');await p.getByText('共同终章 · 信物册').waitFor();await action('close');
 for(const [i,id] of C.ids.entries()){
  await p.locator('[data-route="'+id+'"]').tap();
  const f=p.frameLocator('iframe');
  const tap=(cmd,v)=>f.locator('[data-do="'+cmd+'"]'+(v==null?'':'[data-'+(i===3?'arg':'v')+'="'+v+'"]')+':visible').first().tap();
  const story=(k,v)=>f.locator('[data-story="'+k+'"]'+(v==null?'':'[data-value="'+v+'"]')+':visible').first().tap();
  await story('read');await story('exit');
  if(i===0){await tap('gather');await story('work');await story('make',0);await story('exit');await tap('day');await story('work');await story('give');await story('exit')}
  if(i===1){for(let j=0;j<3;j++)await tap('card',0);await story('work');await story('rune',0);await tap('end');await tap('card',0);await tap('card',0)}
  if(i===2){await story('work');await story('book',0);await story('exit');
   for(let j=0;j<4;j++){await tap('run');await tap('skip');if(!(await stored()).routes[id].story.ticket)break}}
  if(i===3){
   await story('work');for(let j=0;j<16;j++){await story('probe',j);if((await stored()).routes[id].story.salvage[0])break}
   await story('exit');await tap('port',2);await tap('sail',2)
  }
  await story('read');await story('choose',0);await story('log');await story('memory',0);await story('exit');
  assert.deepEqual((await stored()).routes[id].story.path,[0]);await p.reload();await f.locator('#campaign').waitFor();
  await p.locator('#back').tap();await p.locator('[data-route="'+id+'"] .progress span').getByText('1 / 8').waitFor();
  console.log(id,'首章与跨路线存档通过')
 }
 const first=await stored();assert.deepEqual(A.paths(first),[[0],[0],[0],[0]]);
 await action('save');await file({id:'invalid'});await p.getByText('无法载入',{exact:true}).waitFor();await action('close');assert.deepEqual(first,await stored());
 const save=complete([1,0,2,0]);
 for(const id of C.ids){
  await action('save');await file(save.routes[id]);await action('confirm')
 }
 assert.deepEqual(save,await stored());await action('final');await shoot('finale');
 const scenes=A.active(save).scenes;
 for(let last=0;last<=1;last++){
  if(last===1){
   await p.setViewportSize({width:360,height:780});await action('askReplay');await action('again')
  }
  for(let j=0;j<4;j++){
   const seq=scenes[j].solution;
   if(j===2)await action('mark',(seq[0]+1)%16);
   for(let k=0;k<seq.length;k++){
    await action('mark',seq[k]);
    if(!j&&!k){await p.reload();await action('final')}
   }
   assert.ok(await p.evaluate(()=>paper.scrollWidth<=paper.clientWidth+1));
   await action('next')
  }
  await action('end',last);assert.equal(A.active(await stored()).state.ending,last);
  await p.getByText(C.resolution(A.paths(save),last).title,{exact:true}).waitFor()
 }
 await action('close');await action('save');
 const dl=p.waitForEvent('download');await action('export');const exported=JSON.parse(fs.readFileSync(await(await dl).path()));
 assert.deepEqual(exported,await stored());await file(exported);await action('confirm');assert.deepEqual(exported,await stored());
 assert.deepEqual(errors,[]);console.log('共同终章、两种终局、总存档、触屏与断网运行通过')
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
