// Use a single deterministic frame to compare an occluded player with a control.
// This works from file:// even when reading the game canvas itself is prohibited.
'use strict';
const path=require('node:path'),assert=require('node:assert/strict');
const {pathToFileURL}=require('node:url');
const deps={paths:[path.resolve(__dirname,'../../../website')]};
const {chromium}=require(require.resolve('playwright-core',deps));
const sharp=require(require.resolve('sharp',deps));
const S=require('../js/world'),N=require('../js/navigation');

function sample(l){
  for(const f of l.front){
    for(let y=Math.min(f.depth-2,f.maxY);y>=f.minY+5;y-=2){
      for(let x=f.minX+2;x<f.maxX;x+=2){
        if(!N.road(l,x,y)||!N.inside(f,x,y-4)||N.inside(f,x,y-24))continue;
        if(!N.inside(f,x+2,y-4)||!N.inside(f,x-2,y-4))continue;
        if(S.sites.some(s=>s.land===l.i&&S.distance({x,y},s)<18))continue;
        return {x,y};
      }
    }
  }
  assert.fail('No reachable foreground on island '+l.i);
}
(async()=>{
  const browser=await chromium.launch(process.env.BROWSER_PATH?{executablePath:process.env.BROWSER_PATH}:{channel:process.platform==='win32'?'msedge':'chrome'});
  try{
    const page=await browser.newPage({viewport:{width:1280,height:720}});
    const errors=[];
    page.on('pageerror',e=>errors.push(e.message));
    await page.goto(pathToFileURL(path.join(__dirname,'../index.html')).href);
    await page.evaluate(async()=>{
      document.querySelector('#title').hidden=true;
      document.querySelector('#audio').hidden=true;
      await Promise.all([...Paint.images,Paint.market,Paint.cast].map(x=>x.decode()));
    });
    const dimensions=await page.evaluate(()=>[...Paint.images,Paint.market].map(x=>[x.naturalWidth,x.naturalHeight]));
    assert.deepEqual(dimensions,Array(13).fill([1536,1024]));
    async function frame(i,point,show){
      await page.evaluate(({i,point,show})=>{
        const l=Nav.towns[i],front=l.front;
        if(!show)l.front=[];
        try{Paint.render({...Sea.start(),...point},false,0,false)}
        finally{l.front=front}
      },{i,point,show});
    }
    const pixels=async()=>sharp(await page.screenshot({clip:{x:627,y:317,width:26,height:48}})).raw().toBuffer();
    for(const l of N.towns){
      const pos=sample(l);
      await frame(l.i,pos,false);const flat=await pixels();
      await frame(l.i,pos,true);const visible=await pixels();
      let changes=0;
      for(let k=0;k<flat.length;k+=3)if(Math.abs(flat[k]-visible[k])>12)changes++;
      assert.ok(changes>=6,'Foreground missing at '+l.i+' '+JSON.stringify(pos));
      if(process.env.SHOTS){
        await frame(l.i,{x:l.x,y:l.y},true);
        await page.screenshot({path:path.join(process.env.SHOTS,'town'+l.i+'-new.png')});
      }
    }
    // Capture the actual texel scale on the game canvas for the plaza, main
    // island streets and outer islets. The heroine must match the local map.
    for(const [width,height] of [[1920,1080],[7680,4320]]){
      await page.setViewportSize({width,height});
      await page.waitForFunction(()=>document.querySelector('#scene').width===innerWidth);
      const samples=await page.evaluate(()=>{
        const ctx=document.querySelector('#scene').getContext('2d'),draw=ctx.drawImage;
        const rows=[];
        try{
          for(const i of [0,4,10]){
            const {x,y,level}=Sea.lands[i],m=Paint.coast(level),terrain=m.detail||m.art;
            let step;
            const actors=[];
            ctx.drawImage=function(img,...args){
              const ratio=Math.abs(this.getTransform().a);
              if(img===terrain)step=ratio;
              if(img.width<120&&args.length===2)actors.push(ratio);
              return draw.call(this,img,...args);
            };
            Paint.render({...Sea.start(),x,y},false,0,false);
            rows.push([step,actors]);
          }
        }finally{ctx.drawImage=draw}
        return rows;
      });
      for(const [step,actors] of samples)assert.ok(step>0&&actors.filter(v=>v===step).length>=3);
    }
    assert.deepEqual(errors,[]);
    console.log('PASS 21 reachable foreground masks, 13 map textures and matching actor grids at 1080p and 8K');
  }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
