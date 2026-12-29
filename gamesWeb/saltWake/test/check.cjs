'use strict';
// Exercise the controller with deterministic station arrivals. The production bundle has no test API.
const {chromium}=require('../../../website/node_modules/playwright-core');
const path=require('node:path'), assert=require('node:assert/strict');
(async()=>{
 const browser=await chromium.launch({channel:'msedge',args:['--enable-unsafe-swiftshader','--use-angle=swiftshader']});
 const errors=[];
 try{
 const page=await browser.newPage({viewport:{width:960,height:560}});
 page.on('console',m=>{if(m.type()==='error')errors.push(m.text())});
 page.on('pageerror',e=>errors.push(e.message));
 const html=require('../build')().replace('home();requestAnimationFrame(frame)',`
  window.probe={get state(){return s},get menu(){return menu},
   arrive(id){
    const o=id===-2?c.lost:id===-1?c.note:c.sites[id];
    s.x=o.x;s.z=o.z-(id<0?19:90);s.h=0;
    refresh(0);
    if(near!==o)throw Error('no prompt '+id);
    use()
   },
   sight(i){
    const p=centers[i];
    if(!p)throw Error('no projection '+i);
    const a=[0,.48,-.49,1.05,-1.03,1.62][(i+tide*5)%6];
    look.yaw=a;look.pitch=0;refresh(0);
    const q=centers[i];
    if(!q.front||q.x<0||q.y<0||q.x>innerWidth||q.y>innerHeight)throw Error('outside '+JSON.stringify(q));
    seal(find(q.x,q.y,innerHeight*.17))
   },
   lock(){for(let i=0;i<board.tiles.length;i++)for(let j=0;j<3&&board.tiles[i]!==board.solution[i];j++)act('tile'+i)},
   act
  };home()`);
 await page.route('http://localhost/salt',r=>r.fulfill({contentType:'text/html; charset=utf-8',body:html}));
 await page.goto('http://localhost/salt');await page.click('[data-act=new]');await page.waitForSelector('#sheet .main');
 for(let n=0;n<6;n++){
  await page.evaluate(n=>{
   const {act,arrive,sight}=probe;
   if(probe.state.n!==n)throw Error('wrong region');
   act('close');act('map');act('radio');arrive(-2);act('close');arrive(-1);act('close');
   for(let i=0;i<3;i++){
    arrive(i);for(const k of Post.letters[n*3+i][4])sight(k);
    if(probe.menu!=='letter')throw Error('letter '+i);
    act('reply'+(n%2))
   }
   act('lock')
  },n);
  if(n===0||n===5)await page.screenshot({path:path.resolve(__dirname,'../../../output/saltLock'+n+'.jpg')});
  await page.evaluate(()=>{probe.lock();if(!document.querySelector('[data-act=open]'))throw Error('unsolved');probe.act('open')});
  console.log('PASS region',n+1)
 }
 const results=await page.evaluate(()=>{
  const s=probe.state;
  if(probe.menu!=='final')throw Error('missing finale');
  const choices=[1,2,0].map(id=>{
   if(!id)s.answers.fill(1);
   probe.act('final');
   document.querySelector('[data-act=end'+id+']').click();
   return s.ending
  });
  return [s.locks,s.notes.filter(Boolean).length,s.rescued.filter(Boolean).length,...choices]
 });
 assert.deepEqual(results,[6,6,6,1,2,0]);assert.deepEqual(errors,[]);
 console.log('PASS campaign and endings')
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
