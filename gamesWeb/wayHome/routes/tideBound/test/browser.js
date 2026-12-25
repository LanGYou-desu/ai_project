'use strict';
const {chromium}=require('playwright-core'),assert=require('node:assert/strict'),path=require('node:path'),fs=require('node:fs');
const {pathToFileURL}=require('node:url'),g=require('../js/engine');
(async()=>{
 const b=await chromium.launch({channel:process.env.BROWSER_CHANNEL||'msedge'});
 try{
  const page=await b.newPage({viewport:{width:1440,height:900},hasTouch:true}),errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  page.on('request',r=>{if(/^https?:/.test(r.url()))errors.push('network '+r.url())});
  page.setDefaultTimeout(4000);
  const source=process.argv[2]||path.resolve(__dirname,'../index.html');
  await page.context().setOffline(true);await page.goto(pathToFileURL(path.resolve(source)).href);
  const get=(cmd,arg)=>page.locator('[data-do="'+cmd+'"]'+(arg!=null?'[data-arg="'+arg+'"]':'')+':visible').last();
  const tap=(cmd,arg)=>get(cmd,arg).tap();
  const current=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('tidebound.save.v1')));
  const close=()=>page.locator('dialog [data-do="close"]').tap();
  async function shot(file){
   if(process.env.COVERS){
    await page.waitForFunction(()=>!document.querySelector('#toast').className);await page.waitForTimeout(250);
    await page.screenshot({path:path.join(process.env.COVERS,file+'.png'),fullPage:true})
   }
  }
  await shot('preview');
  await tap('tab',1);await tap('accept','0-0-0');await tap('port',2);await shot('voyage');await tap('sail');
  await tap('sell',0);await tap('confirm');await tap('tab',1);await tap('deliver','0-0-0');
  await tap('quest');await tap('claim');
  const first=await current();assert.equal(first.gold,693);
  await page.reload();assert.deepEqual(await current(),first);assert.equal(await page.locator('.here').innerText(),'风车湾');
  await tap('save');const down=page.waitForEvent('download');await tap('export');const file=await (await down).path();
  assert.deepEqual(g.restore(fs.readFileSync(file,'utf8')),first);
  await tap('reset');await tap('new');assert.equal((await current()).port,0);
  const load=async obj=>{await tap('save');await page.locator('#file').setInputFiles({name:'test.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(obj))})};
  await load({});await close();assert.equal((await current()).port,0);
  await load(first);await tap('load');assert.deepEqual(await current(),first);
  console.log('离线首航、委托、卖出、领取、刷新、导出、导入、重开通过');
  const late={...first,gold:380000,rep:800,ship:4,port:12};late.seen.fill(1);late.stores.fill(1);
  await load(late);await tap('load');await shot('north');
  await tap('guild');await tap('showFleet');await tap('fleet');await tap('plan',0);await tap('from','0-12');await tap('dispatch','0-12-19');await close();
  await tap('area');await tap('areaGo',3);await tap('port',19);await tap('sail');assert.equal((await current()).port,19);
  await tap('tab',2);await tap('survey');await close();await tap('home');await tap('buy',10);await tap('adjust',999);await tap('confirm');
  await tap('port',18);await tap('sail');assert.ok((await current()).event>=0);
  g.restore(JSON.stringify(await current()));await page.reload();await page.locator('#dialog').waitFor({state:'visible'});await page.keyboard.press('Escape');assert.ok(await page.locator('#dialog').isVisible());await tap('choice',0);
  assert.ok((await current()).fleet[0].runs>=1);
  console.log('分船建造及派遣、跨海、考察、满量买入、事件恢复通过');
  for(const [width,height] of [[1280,720],[880,750],[820,1024],[390,844],[320,640]]){
   await page.setViewportSize({width,height});await page.waitForTimeout(200);
   for(const cmd of ['log','album','list','cargo','save','quest','guild']){await tap(cmd);await close()}
   for(const tab of [0,1,2]){
    await tap('tab',tab);assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth&&panel.scrollWidth<=panel.clientWidth+1),'溢出 '+width+' tab '+tab)
   }
   await tap('home');await tap('port',17);await tap('home');
  }
  assert.deepEqual(errors,[]);console.log('桌面、平板和手机布局通过，无外部请求及页面异常')
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
