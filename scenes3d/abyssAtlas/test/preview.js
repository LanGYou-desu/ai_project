'use strict';
// Render the preview directly from the offline WebGL canvas.
const fs=require('node:fs'),path=require('node:path'),url=require('node:url');
const {chromium}=require(require.resolve('playwright-core',{paths:[__dirname,path.join(__dirname,'../../../website')]}));
(async()=>{
 const b=await chromium.launch({channel:process.env.BROWSER_CHANNEL||'msedge',args:['--enable-unsafe-swiftshader']});
 try{
   const p=await b.newPage({viewport:{width:1600,height:960},offline:true,reducedMotion:'reduce'});
   await p.goto(url.pathToFileURL(path.resolve(__dirname,'../index.html')).href);
   await p.screenshot({path:'preview.jpg',quality:93});
   await p.setViewportSize({width:960,height:528});
   const result=await p.evaluate(()=>{
     const frames=[[2,0,'Ⅱ 上部'],[2,2,'Ⅱ 下部'],[4,0,'Ⅳ 上部'],[4,3,'Ⅳ 下部'],[6,0,'Ⅵ 上部'],[9,0,'Ⅵ 下部'],[7,0,'Ⅶ 入口'],[7,1,'Ⅶ 上部']];
     const c=document.createElement('canvas'),w=960,h=528;
     c.width=w*2+6;c.height=h*4+18;
     const ctx=c.getContext('2d');ctx.fillStyle='#141c20';ctx.fillRect(0,0,c.width,c.height);
     frames.forEach(([i,j,label],n)=>{
       gotoSpot(i,j);view.draw(3.5);
       ctx.save();ctx.translate(n%2*(w+6),Math.floor(n/2)*(h+6));ctx.drawImage(canvas,0,0);
       const g=ctx.createLinearGradient(0,h-110,0,h);
       g.addColorStop(0,'#101a1d00');g.addColorStop(1,'#101a1ddf');ctx.fillStyle=g;ctx.fillRect(0,h-110,w,110);
       ctx.fillStyle='#efcf8b';ctx.font='bold 22px Microsoft YaHei';ctx.fillText(label,32,h-31);
       ctx.fillStyle='#fff5da';ctx.font='bold 27px SimSun';ctx.fillText(i===9?guide[i].name:guide[i].views[j][0],148,h-30);
       ctx.restore();
     });
     return c.toDataURL('image/jpeg',.94).split(',')[1];
   });
   fs.writeFileSync('landscapes.jpg',Buffer.from(result,'base64'));
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});

