'use strict';
const {chromium}=require('playwright-core'),assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),url=require('node:url'),g=require('../js/engine');
(async()=>{
 const b=await chromium.launch({channel:process.env.BROWSER_CHANNEL||'msedge'});
 try{
  const p=await b.newPage({viewport:{width:1366,height:850},hasTouch:true});
  const issues=[];
  p.on('pageerror',e=>issues.push(e.message));p.on('request',r=>{if(/^https?:/.test(r.url()))issues.push(r.url())});
  p.setDefaultTimeout(5000);await p.context().setOffline(true);
  await p.goto(url.pathToFileURL(path.resolve(process.argv[2]||path.join(__dirname,'../index.html'))).href);
  const tap=(cmd,v)=>p.locator('[data-do="'+cmd+'"]'+(v==null?'':'[data-v="'+v+'"]')+':visible').first().tap();
  const state=()=>p.evaluate(k=>JSON.parse(localStorage.getItem(k+'.v1')),g.id);
  if(process.env.COVER)await p.screenshot({path:path.join(__dirname,'../preview.jpg'),quality:91,fullPage:true});
  await tap('help');await tap('close');
  await tap('card',0);await tap('card',0);await tap('card',0);await tap('end');await tap('card',0);await tap('card',0);
  assert.equal((await state()).stage,'loot');await p.locator('[data-do=pick]').first().tap();
  assert.equal((await state()).floor,2);await tap('camp');await tap('retire');await tap('again');assert.equal((await state()).runs,2);
  const saved=g.load(await state());await p.reload();assert.deepEqual(await state(),saved);
  await tap('files');const pending=p.waitForEvent('download');await tap('out');
  const file=await (await pending).path();assert.deepEqual(g.load(JSON.parse(fs.readFileSync(file))),saved);
  await tap('reset');await tap('replace');assert.deepEqual(await state(),g.start());
  await tap('files');await p.locator('#file').setInputFiles({name:'bad.json',mimeType:'application/json',buffer:Buffer.from('{}')});
  await p.getByText('无法载入',{exact:true}).waitFor();await tap('close');assert.deepEqual(await state(),g.start());
  await tap('files');await p.locator('#file').setInputFiles({name:'save.json',mimeType:'application/json',buffer:fs.readFileSync(file)});
  await tap('replace');assert.deepEqual(await state(),saved);
  for(const [width,height] of [[1366,850],[1024,720],[800,980],[390,844],[320,640]]){
   await p.setViewportSize({width,height});await tap('help');await tap('close');
   assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1&&document.querySelector('header').getBoundingClientRect().bottom<=document.querySelector('main').getBoundingClientRect().top),'布局 '+width)
  }
  await tap('card',0);await tap('end')
  g.load(await state());assert.deepEqual(issues,[]);console.log(g.id,'离线交互、存档导入导出、触屏及五种窗口尺寸通过');
 }finally{await b.close()}
})().catch(e=>{console.error(e.message);process.exitCode=1});
