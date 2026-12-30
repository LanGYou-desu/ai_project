'use strict';
const {chromium}=require('../../../website/node_modules/playwright-core'),fs=require('node:fs'),path=require('node:path');
(async()=>{
 const browser=await chromium.launch({channel:'msedge',args:['--enable-unsafe-swiftshader','--use-angle=swiftshader']});
 try{
  const p=await browser.newPage({viewport:{width:1366,height:768}});
  const errors=[];
  p.on('pageerror',e=>errors.push(e.message));p.on('console',e=>{if(e.type()==='error')errors.push(e.text())});
  await p.goto(require('node:url').pathToFileURL(path.resolve(__dirname,'../index.html')).href);
  await p.evaluate(()=>{
   const canvas=document.querySelector('canvas'),w=Realm(canvas);
   window.capture=(n,i,d,h,pitch,x,z,high=true)=>{
    const s=Trail.fresh(),c=Trail.region(n);s.n=n;s.phase=d;
    if(i!==0)Trail.warp(s,c,i);
    s.h=h;s.pitch=pitch;if(x!==undefined)Object.assign(s,{x,z});
    const actors=c.nodes.map(k=>i===4&&k.enemy&&k.i===i?{active:true,x:k.x,z:k.z-1.8,y:2.21}:{active:false});
    w.build(c,s);w.resize(high);w.draw(s,c,actors,1.8,0,{});
    const gl=canvas.getContext('webgl2')||canvas.getContext('webgl');
    if(gl.getError()!==gl.NO_ERROR)throw Error('WebGL error in '+n);
    return canvas.toDataURL('image/jpeg',.94).split(',')[1]
   }
  });
  const out=path.resolve(__dirname,'../../../output/sunHart',process.env.HART_VIEWS||'.');fs.mkdirSync(out,{recursive:true});
  for(let [id,data] of Object.entries({armor:[4,4,0,0,.16],child:[0,8,1,0,.18],chapel:[0,1,0,0,.31],gate:[0,0,0,.68,.25,2,-4],port:[0,0,0,-.59,.16,0,22],vault:[0,9,0,.42,.65],bell:[0,9,0,0,.32],mirror:[3,9,0,0,.32],throne:[4,9,0,0,.32],diadem:[5,9,0,0,.32],keeper:[0,0,0,-.24,-.12,-1,-1.3],crossing:[0,0,0,.23,.088,0,22],crown:[6,7,0,.21,.7],low:[0,0,0,0,.147,0,-7,false],meadow:[0,0,0,0,.147],night:[0,0,1,0,.147],tower:[2,9,0,0,.32],garden:[1,0,0,.44,.19],clock:[2,0,0,-.55,.19],fire:[4,0,0,-.68,.26],dream:[5,0,1,.53,.21],winter:[3,0,0,.42,.19],final:[6,7,0,.1,.12]})){
   if(process.argv.length>2&&!process.argv.includes(id))continue;
   const jpg=await p.evaluate(v=>capture(...v),data);
   if(errors.length)throw Error(errors.join('\n'));fs.writeFileSync(path.join(out,id+'.jpg'),Buffer.from(jpg,'base64'));console.log('PASS',id)
  }
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
