'use strict';
// Simulate held keys on a fixed clock. Only GPU submission and wall time are skipped.
const {chromium}=require('../../../website/node_modules/playwright-core');
const bundle=require('../build');
async function scenario(){
 settings.quality=false;settings.quiet=true;
 await act('new');
 let steps=0,fights=0;
 const check=(b,label)=>{if(!b)throw Error([label,s.n,mode,action,focus,s.x,s.z,s.phase,JSON.stringify(guide())].join(' '))};
 const expect=m=>check(mode===m,'expected '+m);
 function go(i){
  focus=i;align();
  for(let j=0;j<2200;j++){
   const g=guide(),n=R.ground(c,s,s.phase).node;
   if(n&&actors[n.i].active){
    const v=actors[n.i];fights++;
    for(let k=0;k<6&&v.active;k++){
     s.h=R.angle(s,v);s.pitch=0;lastCast=-1;update(0);cast();update(0)
    }
    check(!v.active,'combat');align()
   }
   if(g.change){lastShift=-1;change();align();continue}
   if(g.here&&g.d<4.4){stop();update(0);check(action==='use','interaction');act('use');return}
   keys.w=true;keys.shift=true;steps++;update(window.stepSize)
  }
  check(false,'stuck')
 }
 for(let n=0;n<7;n++){
  expect('intro');act('close');act('use');expect('speech');act('answer');expect('reply');act('close');
  for(let i=0;i<3;i++){
   go(R.goal(s,c));expect('scene');act('close')
  }
  go(8);expect('memory');act('close');
  go(9);expect('trial');act('hint');act('retry');
  for(let j=0;j<20&&!R.solve(trial);j++)act('pick'+R.tip(trial));
  act('verdict');expect('verdict');
  if(n<6){act('choose'+n%2);expect('choice');act('city'+(n+1))}
  else act('final');
  check(R.read(read(slot)),'save')
 }
 for(let i=0;i<3;i++){
  expect('final');act('end'+i);expect('end');check(R.read(read(slot)).ending===i,'ending');act('close');act('log');act('final')
 }
 act('cities');act('city0');act('close');act('map');act('pin8');act('jump');check(s.n===0&&s.home===8,'revisit');
 return {steps,fights}
}
(async()=>{
 const browser=await chromium.launch({channel:'msedge',args:['--enable-unsafe-swiftshader','--use-angle=swiftshader']});
 try{
  const page=await browser.newPage({viewport:{width:900,height:540}});
  const html=bundle().replace('renderer.clear();renderer.render(scene,camera);','return;')
   .replace('title();requestAnimationFrame(frame)',()=> 'title();window.testRun='+scenario.toString());
  await page.route('http://localhost/',r=>r.fulfill({contentType:'text/html; charset=utf-8',body:html}));
  await page.goto('http://localhost/');
  console.log('PASS seven cities, children, battles, seals, endings and return',await page.evaluate(dt=>{window.stepSize=dt;return testRun()},Number(process.argv[2]||.05)))
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
