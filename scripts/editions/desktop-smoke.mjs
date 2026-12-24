// Exercise the ZIPs using synthetic cases only. No user history, workspace files or account access.
import { chromium } from '../../website/node_modules/playwright-core/index.mjs';
import { execFileSync } from 'node:child_process';
import assert from 'node:assert/strict';
import vm from 'node:vm';

const raw=execFileSync(process.env.PYTHON || 'python',['-c',`
import os,json,pathlib,zipfile
root=pathlib.Path(os.environ.get('BUILD','.deploy/finish'))
files={}
for w in json.loads((root/'projects.json').read_text('utf8'))['works']:
    name=w['id']
    if name not in ('shellQuest','historyReader','theVanished','devsaga','aiCompiler'):continue
    with zipfile.ZipFile(root/'downloads'/w['download']) as z:
        for path in z.namelist():
            if path.startswith((name+'/public/',name+'/web/')) and path.endswith(('index.html','style.css','app.js','editor.js','explorer.js')):
                files[path.replace('/public/','/').replace('/web/','/')]=z.read(path).decode('utf8')
print(json.dumps(files))
`],{encoding:'utf8',maxBuffer:4e6});
const files=JSON.parse(raw);
const editor=files['aiCompiler/editor.js'];
const writes=[];
let release;
const model={text:'draft',getValue(){return this.text;}};
const tab={model,rel:'draft.py',baseline:'',dirty:true};
const ctx={window:{fs:{writeFile:async (_,text)=>{
  writes.push(text);
  if(writes.length===1)await new Promise(resolve=>{release=resolve;});
  return {ok:true};
}}},renderTabs(){},appendOutput(){}};
vm.runInNewContext(editor.slice(editor.indexOf('async function saveTab('),editor.indexOf('async function saveUntitledAs(')),ctx);
const saving=ctx.saveTab(tab);
model.text='revision';
const later=ctx.saveTab(tab);
await new Promise(resolve=>setImmediate(resolve));
assert.deepEqual(writes,['draft']);
release();
await Promise.all([saving,later]);
assert.deepEqual(writes,['draft','revision']);
assert.equal(tab.dirty,false);
assert.equal(tab.baseline,'revision');


const browser=await chromium.launch(process.env.BROWSER_PATH?{executablePath:process.env.BROWSER_PATH}:{channel:'msedge'});
try{
  {
    const page=await browser.newPage();
    page.setDefaultTimeout(5000);
    await page.addScriptTag({content:files['aiCompiler/explorer.js'].split('function closeTabsUnder')[0]});
    await page.addScriptTag({content:`
      const openTabs=[{rel:'src/demo.py'},{rel:'src2/keep.py'}];
      const currentLang='python', untitledModel={getValue:()=> 'note'};
      let previewRel='src/demo.py';
      window.fs={rename:async()=>({ok:true}),createFile:async(path,text)=>{
        window.created={path,text};return {ok:false,error:'EEXIST'};
      }};
      function appendOutput(_,msg){window.feedback=msg}
      function setOutputTab(){}
      function renderTabs(){}
      function renderTree(){}
    `+editor.slice(editor.indexOf('async function saveUntitledAs('),editor.indexOf('async function saveCurrent('))});
    const input=page.locator('dialog input');
    await page.evaluate(()=>{window.result=saveUntitledAs()});
    assert.equal(await input.inputValue(),'untitled.py');
    await input.press('Escape');
    await page.evaluate(()=>window.result);
    assert.equal(await page.evaluate(()=>window.created),undefined);
    await page.evaluate(()=>{window.result=saveUntitledAs()});
    await input.fill('../outside');
    await input.press('Enter');
    await page.getByText('请检查名称和路径分隔符。').waitFor();
    await input.fill('local.py');
    await input.press('Enter');
    await page.evaluate(()=>window.result);
    assert.deepEqual(await page.evaluate(()=>window.created),{path:'local.py',text:'note'});
    assert.match(await page.evaluate(()=>window.feedback),/EEXIST/);
    await page.evaluate(()=>{window.result=renameItem('src')});
    await input.fill('renamed');
    await input.press('Enter');
    await page.evaluate(()=>window.result);
    assert.deepEqual(await page.evaluate(()=>[...openTabs.map(t=>t.rel),previewRel]),['renamed/demo.py','src2/keep.py','renamed/demo.py']);
    await page.close();
    console.log('aiCompiler ok');
  }
  for(const id of ['shellQuest','historyReader','theVanished','devsaga']){
    const page=await browser.newPage({viewport:{width:1030,height:730},reducedMotion:'reduce'});
    const errors=[];
    page.setDefaultTimeout(6000);
    page.on('pageerror',e=>errors.push(e.message));
    let reads=0,requests=0,answers=0;
    const cmd={act:1,tasks:{},story:[],hintsUsed:0,solved:[],stats:{totalFlags:2},cwd:'/'};
    const clues={stats:{startedAt:7},speed:4,elapsed:300,attention:0,evidenceViewed:['report'],delivered:[{id:'ev-1',kind:'evidence',name:'report',file:'report'}]};
    await page.route('**/*',async route=>{
      const path=new URL(route.request().url()).pathname;
      const key=id+(path==='/'?'/index.html':path.replace(/^\/static\//,'/'));
      if(files[key])return route.fulfill({body:files[key],contentType:path==='/'?'text/html;charset=utf-8':path.endsWith('css')?'text/css':'text/javascript;charset=utf-8'});
      if(id==='devsaga'){
        const task={index:0,total:2};
        if(path==='/api/state')return route.fulfill({json:{state:{name:'Dev',xp:1,energy:10,stats:{},learned:[],achievements:[],finished:[]}}});
        if(path==='/api/achievements')return route.fulfill({json:{achievements:[]}});
        if(path==='/api/scenarios')return route.fulfill({json:{scenarios:[]}});
        if(path==='/api/start')return route.fulfill({json:{task,problems:['A','B'].map(id=>({id,title:id,starter:'draft '+id}))}});
        if(path==='/api/code/run'){
          await new Promise(resolve=>setTimeout(resolve,350));
          return route.fulfill({json:{task,total:1,passed:1}});
        }
      }
      if(path==='/api/history'){
        const n=++reads;
        if(n===2)await new Promise(resolve=>setTimeout(resolve,300));
        return route.fulfill({json:{date:'request-'+n,ending:'end',chapters:[{narrative:'example',time:'10:00',visits:1,domains:1},{narrative:'sample',time:'11:00',visits:2,domains:1}]}});
      }
      if(path==='/api/state')return route.fulfill({json:id==='shellQuest'?cmd:clues});
      if(path==='/api/exec'){
        const line=route.request().postDataJSON().line;
        if(++requests===1)await new Promise(resolve=>setTimeout(resolve,200));
        return route.fulfill({json:{code:0,state:cmd,cwd:'/log',output:line==='pwd'?'location':'changed'}});
      }
      if(path==='/api/view')return route.fulfill({json:{content:'23:55　进入\n00:06　离开'}});
      if(path==='/api/answer'){
        answers++;
        await new Promise(resolve=>setTimeout(resolve,120));
        return route.fulfill({json:{ok:true,correct:true,correctOption:'a',explain:'ok'}});
      }
      await route.fulfill({status:404});
    });
    await page.goto('http://127.0.0.1/');
    if(id==='devsaga'){
      const start=async()=>{
        await page.waitForSelector('#home-cards .dash');
        await page.evaluate(()=>startGame('algo_arena',{no:'1',prio:'1'}));
      };
      await start();
      await page.fill('#ta','version A');
      await page.click('#btn-run');
      await page.locator('#palette button').last().click();
      await page.waitForSelector('#palette button.passed');
      assert.equal(await page.inputValue('#ta'),'draft B');
      assert.equal(await page.isVisible('#results'),false);
      await page.fill('#ta','version B');
      await page.reload();
      await start();
      assert.equal(await page.inputValue('#ta'),'version A');
      await page.locator('#palette button').last().click();
      assert.equal(await page.inputValue('#ta'),'version B');
    }
    if(id==='shellQuest'){
      for(const line of ['cd log','pwd']){
        await page.fill('#termInput',line);
        await page.press('#termInput','Enter');
      }
      await page.getByText('location',{exact:true}).waitFor();
      assert.match(await page.textContent('#termOut'),/changedguest@archive-7:\/log> pwdlocation/);
      await page.fill('#termInput','unfinished');
      for(const key of ['ArrowUp','ArrowDown'])await page.press('#termInput',key);
      assert.equal(await page.inputValue('#termInput'),'unfinished');
    }
    if(id==='historyReader'){
      await page.locator('.reader-search input').waitFor();
      await page.locator('.preset').first().click();
      await page.waitForRequest('**/api/history*',{timeout:100}).catch(()=>{});
      await page.locator('.preset').last().click();
      await page.waitForFunction(()=>document.querySelector('#date').textContent==='request-3');
      await page.waitForTimeout(330);
      assert.equal(await page.textContent('#date'),'request-3');
      await page.fill('.reader-search input','example');
      assert.equal(await page.locator('.chapter:visible').count(),1);
      await page.fill('.reader-search input','');
      for(let i=0;i<2;i++)await page.getByText('加入对读',{exact:true}).first().click();
      assert.match(await page.textContent('#chapters section'),/访问差 \+1/);
    }
    if(id==='theVanished'){
      await page.click('.fitem');
      await page.click('#fileViewer button');
      await page.locator('.suspect button').first().click();
      await page.reload();
      await page.getByText('支持 · report',{exact:true}).waitFor();
      await page.click('#board summary');
      assert.match(await page.locator('#board details button').first().textContent(),/^23:55/);
      clues.checkpoint='gate';
      clues.delivered.push({kind:'checkpoint',id:'check-1',cid:'gate',question:'test',options:[{id:'a',label:'pass'},{id:'b',label:'other'}]});
      await page.waitForSelector('.cpOption');
      await page.evaluate(()=>document.querySelectorAll('.cpOption').forEach(el=>el.click()));
      await page.waitForSelector('#cpClose:visible');
      assert.equal(answers,1);
    }
    assert.deepEqual(errors,[]);
    console.log(id,'ok');
    await page.close();
  }
}finally{await browser.close();}
