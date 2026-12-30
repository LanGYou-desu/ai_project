'use strict';
const {chromium}=require(require.resolve('playwright-core',{paths:[__dirname+'/../../../website']}));
const assert=require('node:assert/strict'),path=require('node:path'),{pathToFileURL}=require('node:url');
const S=require('../js/world'),L=require('../js/letters'),N=require('../js/navigation');
const legacy=S.start();L.restore(legacy);assert.equal(L.visible(legacy),false);
assert.equal(L.travel(legacy,'ferry','back'),false);
assert.ok(N.route(legacy,L.door,N.towns[0]).length);
for(const r of Object.values(L.rooms))for(const a of r.points)for(const b of r.points){
  assert.ok(N.road(r.level,a.x,a.y));
  const route=N.route(a,b,r.level),q={...a};
  assert.ok(route.length);
  for(const t of route){
    N.move(q,t.x-q.x,t.y-q.y,r.level);
    assert.ok(S.distance(q,t)<.05,a.id+' → '+b.id);
  }
}
(async()=>{
  const browser=await chromium.launch(process.env.BROWSER_PATH?{executablePath:process.env.BROWSER_PATH}:{channel:process.platform==='win32'?'msedge':'chrome'});
  const page=await browser.newPage({viewport:{width:1280,height:720}});
  const errors=[];page.on('pageerror',e=>{console.log(e.message);errors.push(e.message)});
  const key=k=>page.keyboard.press(k),click=s=>page.locator(s).first().click();
  const choose=s=>click('button:text-is("'+s+'")');
  const save=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('windFolio-v1')));
  const snap=async name=>{if(process.env.SHOTS)await page.screenshot({path:path.join(process.env.SHOTS,name+'.png')})};
  async function reach(label,guide=true){
    if(guide)await key('g');
    await page.keyboard.down('Shift');
    await page.waitForFunction(text=>!document.querySelector('#act').hidden&&document.querySelector('#act').innerText.includes(text)&&document.querySelector('#target').innerText.includes('引路'),label,{timeout:11500});
    await page.keyboard.up('Shift');
    console.log(label);
  }
  async function mapTo(label){
    await key('m');await choose(label);await reach(label,false);await key('e');
  }
  page.setDefaultTimeout(3800);
  try{
    await page.goto(pathToFileURL(path.resolve(__dirname,'../index.html')).href);
    await click('#begin');
    await require('./morning')(page,{portFirst:true});
    await key('j');await click('#tabs button:last-child');await choose('追踪长椅');
    await reach('长椅');await key('e');await choose('走进信封');
    await page.evaluate(()=>Promise.all(Paint.hidden.map(x=>x.decode())));
    await key('m');await snap('post-plan');await key('m');
    await reach('烛光书桌');await key('e');await key('e');
    await page.reload();await click('#begin');
    assert.equal((await save()).letters.room,'post');
    await reach('逆走邮钟');await snap('post');await key('e');
    for(const v of '日月星')await choose(v);
    assert.match(await page.locator('#print').innerText(),/退件/);
    for(const v of '星月日')await choose(v);
    await key('e');
    await mapTo('蜡封木箱');await key('e');
    await reach('青铜门');await key('e');await choose('转动钥匙');
    await reach('玻璃票亭');await key('e');await key('e');
    await mapTo('水下的铃声');await key('e');
    await reach('花树长椅');await key('e');await key('e');
    await reach('最后一班船');await snap('ferry');await key('e');
    const before=await save();
    for(const [choice,label] of [['home','写给妈妈'],['sea','让全群岛听见']]){
      if(choice==='sea'){
        await page.reload();
        await page.evaluate(s=>localStorage.setItem('windFolio-v1',JSON.stringify(s)),before);
        await click('#begin');await key('e');
      }
      await choose(label);await key('e');await key('e');
      const s=await save();
      assert.equal(s.letters.choice,choice);assert.equal(s.letters.items.length,7);
      assert.equal(new Set(s.letters.items).size,7);
    }
    await key('j');await snap('letterbook');assert.equal(await page.locator('.keepsake canvas').count(),7);
    await choose('查看托付');await choose('盖戳寄出');await choose('交给纸船');await key('e');await key('Escape');
    assert.deepEqual((await save()).delivered,[0]);
    await page.setViewportSize({width:390,height:820});
    await key('m');await snap('secret-phone');await key('m');
    await page.setViewportSize({width:1280,height:720});
    await mapTo('退信局阶梯');
    await mapTo('地面出口');
    const end=await save();assert.equal(end.letters.room,null);
    assert.ok(S.distance(end,L.door)<35);assert.deepEqual(end.visited,[0]);
    assert.deepEqual(errors,[]);
    console.log('PASS secret routes, clock, retry, resume, optional items, two letters, mail and return');
  }catch(err){
    console.log(await page.locator('body').innerText(),await save());throw err;
  }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
