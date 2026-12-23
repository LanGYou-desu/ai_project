import {chromium} from '../../website/node_modules/playwright-core/index.mjs';
import assert from 'node:assert/strict';
const b=await chromium.launch({channel:process.env.BROWSER_CHANNEL||'msedge',args:['--enable-unsafe-swiftshader']});
try{
 const p=await b.newPage({offline:true,viewport:{width:1340,height:800}});
 const errors=[];
 p.on('pageerror',e=>{errors.push(e.message);console.log(e.message.slice(0,210))});
 p.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,200))});
 p.setDefaultTimeout(8000);
 await p.goto(new URL(process.argv[2]||'fieldArchive.html',import.meta.url).href);
 const snap=async n=>{if(process.env.SNAP)await p.screenshot({path:process.env.SNAP+n+'.jpg',quality:90})};
 await snap('choice');
 const frame=async name=>{
   await p.waitForFunction(n=>!busy&&active&&active.name.startsWith('field-'+n),name);
   const f=p.frames().find(f=>f.name().startsWith('field-'+name));await f.waitForFunction(()=>typeof g==='object'&&g!=null);
   return f;
 };
 const click=async(f,j=1)=>f.click('#actions button:nth-child('+j+')');
 await p.click('#cave');const c=await frame('cave');
 await c.click('#begin');await click(c);await click(c);
 await p.mouse.move(400,400);await p.mouse.move(470,420);
 assert(await c.evaluate(()=>Math.abs(orbit)>.01));
 await p.keyboard.press('g');await p.keyboard.press('m');await click(c);
 await c.evaluate(()=>{if(document.pointerLockElement)document.exitPointerLock();pause()});
 await click(c,4);await c.click('#selection');
 await p.waitForFunction(()=>!busy&&!active);
 await p.click('#mountain');
 let f=await frame('mountain');
 for(let i=0;i<2;i++){
   if(i===0)await f.click('#wander');else {await p.keyboard.press('m');await click(f,3)}
   await click(f,7);await click(f,i+4);
   await p.waitForTimeout(300);
   const yaw=await f.evaluate(()=>g.yaw);
   await p.mouse.move(605,390);await p.mouse.move(745,380);
   assert(await f.evaluate(yaw=>Math.abs(g.yaw-yaw)>.04,yaw));
   await f.evaluate(i=>{focusOn(ecology.tarns[i]);keys.add('KeyW');keys.add('ShiftLeft')},i);
   await f.waitForFunction(()=>lakeState?.inWater,null,{timeout:12000});
   await f.evaluate(()=>{keys.clear();keys.add('KeyC')});
   await p.waitForTimeout(190);assert(await f.evaluate(()=>!g.sink));
   await f.evaluate(()=>{keys.clear();keys.add('KeyW');keys.add('ShiftLeft')});
   await f.waitForFunction(()=>lakeState?.central&&lakeState.d<2,null,{timeout:15000});
   await f.evaluate(()=>keys.clear());await snap('center'+i);
   await p.keyboard.down('c');await f.waitForFunction(()=>g.sink>.46);await snap('sink'+i);
   const v=await frame('egg');await p.keyboard.up('c');
   assert(await v.evaluate(()=>!home&&g.id>=0&&g.id<5&&lakeJump&&read('save')?.id===g.id));
   console.log('Lake',i,'=>',await v.evaluate(()=>route.name));
   await p.waitForTimeout(700);await snap('jump'+i);
   await p.keyboard.press('Escape');await v.getByText('返回湖岸',{exact:true}).click();
   f=await frame('return');
   assert(await f.evaluate(i=>g.spot===3+i,i));
 }
 assert.deepEqual(errors,[]);console.log('Selection, free mouse look, both lakes, random cave and return passed');
}finally{await b.close()}
