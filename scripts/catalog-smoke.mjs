// Usage: node scripts/catalog-smoke.mjs .deploy/catalog [--live]
import {chromium} from '../website/node_modules/playwright-core/index.mjs';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
const live=process.argv.includes('--live');
const base=process.argv[2];
const catalog=JSON.parse(fs.readFileSync(path.join(base,'projects.json')));
const site='https://langyousaikyo.top';
const play=catalog.meta.playBase.replace(/\/$/,'');
const browser=await chromium.launch({channel:'msedge',args:['--enable-unsafe-swiftshader']});
const errors=[];
const snapshots=process.argv.includes('--images');
async function openPage(width,height){
  const page=await browser.newPage({viewport:{width,height},reducedMotion:'reduce'});
  page.setDefaultTimeout(18000);
  page.on('pageerror',e=>errors.push([page.url(),e.message.slice(0,140)]));
  page.on('response',r=>{if(r.status()>=400&&!r.url().includes('favicon.ico'))errors.push([r.status(),r.url()])});
  if(!live) await page.route('**/*',async route=>{
    const {origin,pathname}=new URL(route.request().url());
    if(origin!==site&&origin!==play)return route.abort();
    if(pathname==='/api/works')return route.fulfill({json:{...catalog,works:catalog.works.map(w=>({...w,builtin:true,categoryCn:catalog.categories.find(c=>c.id===w.category).cn,demoUrl:w.demo?play+'/'+w.demo:null,downloads:[]}))}});
    if(pathname.startsWith('/api/'))return route.fulfill({json:{posts:[],authenticated:false}});
    const root=origin===site?'website/public':path.join(base,'play');
    const file=path.join(root,pathname.endsWith('/')?pathname+'index.html':pathname);
    if(!fs.existsSync(file))return route.fulfill({status:404,body:''});
    await route.fulfill({path:file});
  });
  return page;
}
try {
  for(const [width,height] of [[390,844],[1440,940]]){
    const page=await openPage(width,height);
    await page.goto(site+'/?category=webgames#works',{waitUntil:'domcontentloaded'});
    await page.waitForSelector('#topics button');
    const cards=page.locator('#gallery .card');
    if(snapshots){
      await page.waitForTimeout(400);
      await page.evaluate(()=>window.scrollTo({top:document.querySelector('#works').offsetTop,behavior:'instant'}));
      await page.screenshot({path:path.join(base,'list-'+width+'.png')});
    }
    for(const {id} of catalog.categories){
      const cat=page.locator('[data-cat="'+id+'"]');
      if(await cat.getAttribute('aria-pressed')!=='true')await cat.click();
      const items=catalog.works.filter(w=>w.category===id);
      assert.equal(await cards.count(),items.length,id);
      const sections=new Set(items.map(w=>w.section));
      for(const label of sections){
        await page.locator('[data-section="'+label+'"]').click();
        const urls=await cards.locator('a').evaluateAll(nodes=>nodes.map(e=>e.getAttribute('href')).sort());
        assert.deepEqual(urls,items.filter(w=>w.section===label).map(w=>'#work/'+w.id).sort());
        assert.equal(new URL(page.url()).searchParams.get('section'),label);
        assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),id);
      }
    }
    const previous=await cards.locator('a').evaluateAll(nodes=>nodes.map(e=>e.getAttribute('href')));
    await page.reload({waitUntil:'domcontentloaded'});
    await page.waitForSelector('#topics [aria-pressed=true]');
    assert.deepEqual(await cards.locator('a').evaluateAll(nodes=>nodes.map(e=>e.getAttribute('href'))),previous);
    await page.click('[data-cat=""]');
    await page.fill('#search','tideHaven');
    assert.equal(await cards.count(),1);
    await cards.locator('a').click();
    await page.waitForSelector('dialog[open] .hot');
    await page.click('#close');
    await page.fill('#search','');
    assert.equal(await cards.count(),catalog.works.length);
    console.log(width,'category, topic, search, dialog, reload ok');
    await page.close();
  }
  for(const w of catalog.works.filter(w=>/-archive-\d+\.zip$/.test(w.runtimeDownload||w.download))){
    try{
      const page=await openPage(1152,720);
      await page.goto(play+'/'+w.demo,{waitUntil:'load',timeout:90000});
      await page.waitForTimeout(850);
      assert((await page.title()).trim(),w.id);
      console.log(w.id,await page.title());
      await page.close();
    }catch(e){errors.push([w.id,e.message.slice(0,130)])}
  }
  assert.deepEqual(errors,[]);
}finally{await browser.close()}
