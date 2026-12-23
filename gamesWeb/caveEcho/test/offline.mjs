// Optional integration test. Advance the simulation in fixed steps between
// UI interactions. No station jumps, no gas or battery refills.
import assert from 'node:assert/strict';
import {chromium} from '../../../website/node_modules/playwright-core/index.mjs';
const browser=await chromium.launch({channel:process.env.BROWSER_CHANNEL||'msedge',args:['--enable-unsafe-swiftshader']});
try{
 const p=await browser.newPage({offline:true,viewport:{width:1280,height:720}});
 const errors=[];
 p.on('pageerror',e=>errors.push(e.message));
 p.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,550))});
 p.setDefaultTimeout(22000);
 const key=k=>p.keyboard.press(k),btn=(j=1)=>p.click('#actions button:nth-child('+j+')');
 const tick=()=>p.evaluate(()=>new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(()=>done()))));
 await p.goto(new URL('../caveEcho.html',import.meta.url).href);
 // Simulate the previous edition's distance-based save at the same URL.
 await p.evaluate(()=>{
   const old=dive(2,1);
   delete old.pos;delete old.yaw;delete old.pitch;
   save('save',{...old,s:14,beacons:[8,12],passed:[8],gas:77,clouds:[{s:14,t:0,k:.3}]});
 });
 await p.reload();
 await p.click('#resume');await tick();
 assert(await p.evaluate(()=>g.id===2&&g.kit===1&&g.beacons[1].length===3&&g.passed[0]===0&&read('save').pos.length===3));
 await p.evaluate(()=>save('save',null));await p.reload();
 await p.click('#source');await btn(2);await btn();await btn(6);await btn();await btn(7);
 await p.click('#begin');
 for(let i=0;i<5;i++){
   await btn(i+1);
   if(i%2)await btn(2);
   await btn(3);await btn();await btn();await tick();
   assert(await p.evaluate(id=>g.id===id&&!avatar.root.visible&&camera.position.distanceTo(V(...g.pos))<.06,i));
   if(i===0){
     await p.mouse.move(540,390);const angle=await p.evaluate(()=>orbit);await p.mouse.move(813,369);
     assert(await p.evaluate(previous=>Math.abs(orbit-previous)>.7,angle));await key('g');await key('j');await tick();
     assert(await p.evaluate(()=>raised&&orbit===g.yaw));
     await key('j');await key('b');await key('z');await key('q');await key('x');
     assert(await p.evaluate(()=>g.quiet&&g.backup&&g.echo>0&&g.beacons.length===1));
     await key('j');await tick();
     assert(await p.evaluate(()=>raised&&document.body.classList.contains('wrist')&&!$('hint').textContent&&soundFan(g).front>0));
     await key('j');
     await key('Escape');await tick();if(!await p.isVisible('#modal'))await key('Escape');await p.getByText('保存并返回首页',{exact:true}).click();await p.click('#resume');await tick();
     assert(await p.evaluate(()=>g.backup&&g.quiet&&g.beacons.length===1));
     await key('b');await key('z');
   }
   await key('m');await btn(2);await btn();
   for(let j=0;j<3;j++){
     const success=await p.evaluate(()=>{
       for(let t=0;t<6000&&!g.over;t++){
         aim(g,fix(g).focus);orbit=g.yaw;vertical=g.pitch;
         swim(g,{f:1},.05);
         if(aligned(g)&&distance(g)<1.4)return true;
       }
       return false;
     });
     assert(success);await tick();await key('e');await btn();await btn();
     if(j===1){await btn(i===4?2:1);await btn()}
   }
   const res=await p.evaluate(()=>{
     for(let t=0;t<6000&&!g.over;t++){
       aim(g,fix(g).focus);orbit=g.yaw;vertical=g.pitch;swim(g,{f:1},.05);
     }
     return [g.over,g.gas,g.proof,g.crisis,g.archive];
   });
   console.log(i,res);
   await p.waitForSelector('#modal:visible');
   assert.equal(await p.textContent('#dialogTitle'),'完整档案');
   assert(res[3]);await btn();
   const answer=await p.evaluate(()=>route.question[3]);
   if(i===0){await btn(2-answer);await btn()}
   await btn(1+answer);
   assert.equal(await p.textContent('#dialogTitle'),'展签已核定');await btn(2);
 }
 await btn(6);await p.reload();await p.click('#source');
 assert.equal(await p.textContent('#dialogTitle'),'展览开放');
 await btn(7);
 await p.setViewportSize({width:393,height:852});
 await p.click('#begin');await btn(5);await btn();await p.click('#center');await p.click('#pause');await p.getByText('切换主灯 / 备灯',{exact:true}).click();
 assert(await p.evaluate(()=>g.backup));
 await p.click('#book');await p.locator('#actions').getByText('返航',{exact:true}).click();await btn();
 await p.waitForSelector('#modal:visible');assert.equal(await p.textContent('#dialogTitle'),'提前撤回');
 await btn(2);await btn(6);await p.click('#wander');await btn(4);await btn();await tick();
 assert(await p.evaluate(()=>g.free&&g.id===5));
 await key('m');await btn(2);await btn(4);await btn();
 assert(await p.evaluate(()=>g.track===3));
 const before=await p.evaluate(()=>[...g.pos]);
 await p.keyboard.down('d');await tick();await p.keyboard.up('d');
 assert(await p.evaluate(p=>g.pos[0]>p[0],before));
 await p.evaluate(()=>{g.gas=.001});await p.waitForSelector('#modal:visible');
 assert.equal(await p.textContent('#dialogTitle'),'气源耗尽');await btn();
 assert(await p.evaluate(()=>g.free&&g.id===5&&g.gas>95));
 // A fresh run signs a station, comes back and unlocks the first page.
 const voyage=async outbound=>p.evaluate(outbound=>{
    for(let t=0;t<7000&&!g.over;t++){
      if(outbound&&aligned(g))return true;
      aim(g,fix(g).focus);orbit=g.yaw;vertical=g.pitch;
      swim(g,{f:1},.05);
    }
    return g.over==='探洞归来';
 },outbound);
 assert(await voyage(true));await key('e');await key('t');await btn();
 assert(await voyage(false));await p.waitForSelector('#modal:visible');
 assert((await p.textContent('article')).includes('两块蓝色'));
 assert(await p.evaluate(()=>read('visits')[5].includes(0)));
 assert.deepEqual(errors,[]);
 console.log('Offline run passed. All five entries, archive, controls, resume, retreat and narrow layout.');
}finally{await browser.close()}
