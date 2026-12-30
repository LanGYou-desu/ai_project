'use strict';
const {chromium}=require(require.resolve('playwright-core',{paths:[__dirname+'/../../../website']}));
const assert=require('node:assert/strict'),path=require('node:path'),{pathToFileURL}=require('node:url');
const S=require('../js/world'),C=require('../js/carbon');
(async()=>{
  const browser=await chromium.launch(process.env.BROWSER_PATH?{executablePath:process.env.BROWSER_PATH}:{channel:process.platform==='win32'?'msedge':'chrome'});
  const page=await browser.newPage({viewport:{width:1280,height:720}});
  const errors=[];page.on('pageerror',e=>errors.push(e.message));page.setDefaultTimeout(4200);
  const key=k=>page.keyboard.press(k),choose=t=>page.getByRole('button',{name:t,exact:true}).click();
  const advance=async n=>{for(let i=0;i<n;i++)await key('e')};
  const snap=async n=>{if(process.env.SHOTS)await page.screenshot({path:path.join(process.env.SHOTS,n+'.png')})};
  const save=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('windFolio-v1')));
  async function visit(data,s){
    await page.reload();
    await page.evaluate(p=>localStorage.setItem('windFolio-v1',JSON.stringify(p)),{...data,x:s.x-5,y:s.y,track:s.id});
    await page.locator('#begin').click();await page.waitForSelector('#act:visible');
  }
  try{
    await page.goto(pathToFileURL(path.join(__dirname,'../index.html')).href);
    // Pre-update save, first two islands already completed. No morning or press keys.
    const base={...S.start(),ink:[0,1],talk:[0,1,2,3,4,5,6,7],heat:'port'};
    await visit(base,S.byId('n0'));await key('j');await choose('复写纸');
    await page.locator('#entries button:text-is("指路")').first().click();await key('g');
    await page.keyboard.down('Shift');
    await page.waitForFunction(()=>document.querySelector('#act').innerText.includes('东港引水员')&&!document.querySelector('#act').hidden,null,{timeout:14000});
    await page.keyboard.up('Shift');
    for(const i of [0,1,2]){
      if(i)await visit(await save(),C.points[i]);
      await key('e');await choose('问起那张领粮单');await advance(4);
      assert.equal((await save()).press.heard.length,i+1);
    }
    const state=await save();
    await visit({...state,ink:[0,1,2]},S.byId('s3'));
    await key('e');await choose('请白羽代绘');await advance(5);
    await choose('续借书');await choose('叠在灯上');await snap('carbon-move');
    await page.locator('#shiftSheet').focus();for(let j=0;j<7;j++)await key('ArrowRight');
    await page.waitForSelector('.compare:not(.sliding)');await page.waitForTimeout(1450);await snap('carbon');
    assert.equal((await save()).press.compared,true);await choose('收好原件');
    const both=await save();
    for(const edition of ['names','veil']){
      const full=edition==='names';
      await visit({...both,ink:[0,1,2,3,4]},S.byId('s5'));
      await key('e');await choose('请白羽代绘');await advance(6);
      if(full)await choose('改成具名');
      if(!full)await page.setViewportSize({width:390,height:820});
      await snap('proof-'+edition);
      await choose(full?'付印具名版':'付印遮名版');await advance(3);
      const printed=await save();assert.equal(printed.press.edition,edition);
      await visit(printed,C.points[0]);await key('e');await choose(full?'帮忙记账':'挂起白帆');await advance(3);
      const seen=await save();assert.equal(seen.press.reply,true);
      await key('j');await choose('复写纸');await snap('news-'+edition);await key('Escape');
      await visit({...seen,ink:[0,1,2,3,4,5,6,7]},S.byId('gate'));
      await key('e');await choose('与白羽同飞（辅助）');await advance(4);
      await snap('kitchen-'+edition);await choose('把帆角的拓片摊开');await advance(3);
      await choose('我八岁那年，风箱是谁开的？');await advance(3);
      await choose('接过笔');await choose('还清风债，群岛从此无风');await advance(2);
      assert.match(await page.locator('.copy h2').innerText(),/夜班/);await key('e');
      assert.match(await page.locator('.copy p').innerText(),full?/账簿/:/母亲签了自己的全名/);
      await key('Escape');await page.setViewportSize({width:1280,height:720});
    }
    await visit({...both,press:{heard:[]},ink:[0,1,2,3,4,5]},S.byId('s5'));
    await key('j');await choose('复写纸');await choose('核对笔迹');await choose('叠在灯上');await choose('请白羽压住纸角');
    await choose('去排版');await choose('先留稿');assert.equal((await save()).press.edition,null);
    assert.deepEqual(errors,[]);console.log('PASS investigation, old save, three interviews, two editions, both home visits and final questions');
  }catch(e){console.error(errors,await page.locator('body').innerText());throw e}
  finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
