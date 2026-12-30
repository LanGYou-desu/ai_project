'use strict';
// Count the submitted triangles in the main perspective and the lantern pass only.
const {chromium}=require('../../../website/node_modules/playwright-core');
const fs=require('node:fs'),path=require('node:path');
(async()=>{
 const browser=await chromium.launch({channel:'msedge',args:['--enable-unsafe-swiftshader','--use-angle=swiftshader']});
 try{
  for(const file of process.argv.slice(2).length?process.argv.slice(2):[path.resolve(__dirname,'../index.html')]){
   const page=await browser.newPage({viewport:{width:1366,height:768}});
   const html=fs.readFileSync(file,'utf8').replace('renderer.autoClear=false;',`
    renderer.autoClear=false;
    const render=renderer.render.bind(renderer);
    renderer.render=(subject,eye)=>{
     render(subject,eye);
     if(eye.isPerspectiveCamera)window.stats.push({triangles:renderer.info.render.triangles,calls:renderer.info.render.calls})
    };`);
   await page.route('http://localhost/',r=>r.fulfill({body:html,contentType:'text/html; charset=utf-8'}));
   await page.goto('http://localhost/');
   console.log(file,await page.evaluate(()=>{
    const w=Realm(document.querySelector('canvas')),s=Trail.fresh(),c=Trail.region(0);
    w.build(c,s);const report=[];
    for(const high of [true,false]){
     window.stats=[];w.resize(high);w.draw(s,c,c.nodes.map(()=>({active:false})),1.8,0,{});
     if(stats.length!==2||stats.some(v=>!v.triangles))throw Error('Missing render statistics');
     report.push({high,world:stats[0],lamp:stats[1]})
    }
    return report
   }));await page.close()
  }
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
