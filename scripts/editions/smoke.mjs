// Run after build.py. No writes to accounts, games or production servers.
import {chromium} from '../../website/node_modules/playwright-core/index.mjs';
import fs from 'node:fs';
import path from 'node:path';
import http from 'node:http';
import assert from 'node:assert/strict';

const base=process.env.BUILD||'.deploy/finish';
const live=process.argv.includes('--live');
const selected=process.argv.slice(2).filter(x=>!x.startsWith('--'));
const mime={html:'text/html;charset=utf-8',js:'text/javascript',mjs:'text/javascript',css:'text/css',svg:'image/svg+xml',png:'image/png',json:'application/json',wasm:'application/wasm',glb:'model/gltf-binary'};
const server=http.createServer((req,res)=>{
  const file=decodeURIComponent(new URL(req.url,'http://localhost').pathname).replace(/^\//,'').replace(/\/$/,'/index.html');
  if (!file.includes('..') && !file.includes('\\')) {
    for (const dir of [base+'/play','website/storage/play']){
      const found=path.join(dir,file);
      if(!fs.statSync(found,{throwIfNoEntry:false})?.isFile()) continue;
      res.setHeader('content-type',mime[path.extname(file).slice(1)]||'application/octet-stream');
      fs.createReadStream(found).pipe(res);
      return;
    }
  }
  res.writeHead(404).end();
});
if(!live) await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
const url=live?'https://play.langyousaikyo.top':'http://127.0.0.1:'+server.address().port;
const browser=await chromium.launch({executablePath:process.env.BROWSER_PATH,channel:process.env.BROWSER_PATH?undefined:'msedge',args:['--enable-unsafe-swiftshader','--use-angle=swiftshader']});
try {
 for(const w of JSON.parse(fs.readFileSync('website/data/projects.json')).works){
  // The static collection has its own catalog-smoke.mjs suite.
  if(w.download.includes('-archive-'))continue;
  if(!w.demo || (selected.length && !selected.includes(w.id)))continue;
  const page=await browser.newPage({viewport:{width:860,height:580},reducedMotion:'reduce'});
  page.setDefaultTimeout(w.category==='three'?45000:15000);
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message.slice(0,110)));
  page.on('response',r=>{if(r.status()>=400 && !r.url().includes('favicon'))errors.push(r.status()+' '+r.url().slice(0,120))});
  try {
    await page.goto(url+'/'+w.id+'/?edition=studio',{waitUntil:'domcontentloaded',timeout:40000});
    if(w.id==='viceBayHorizon'){
      await page.waitForSelector('#game-container canvas',{timeout:40000});
      await page.locator('#btn-play').click({timeout:35000});
      await page.waitForSelector('#hud',{state:'attached'});
      if(process.argv.includes('--drive')){
        await page.keyboard.down('w');
        await page.waitForSelector('#interact-prompt:not(.hidden)',{timeout:55000});
        await page.keyboard.press('f');
        await page.waitForFunction(()=>/海湾冲刺.*[1-9]\d* m/.test(document.querySelector('#hud output')?.textContent),null,{timeout:30000});
        await page.keyboard.up('w');
      }
      assert.equal(await page.locator('#start-screen').evaluate(el=>el.classList.contains('hidden')),true);
    } else if(w.id==='neonVice'){
      await page.click('#btnStart');
      await page.evaluate(()=>window.NVGame.skipCinematic());
      await page.waitForFunction(()=>window.NVGame.getState().mode==='play');
      if(process.argv.includes('--drive')){
        await page.keyboard.press('e');
        await page.waitForFunction(()=>window.NVGame.getState().inCar);
        await page.keyboard.down('w');
        // Turn west out of the parking lot onto the motel road.
        await page.waitForFunction(()=>window.NVGame.getState().car.y>=1860);
        await page.keyboard.down('d');
        await page.waitForFunction(()=>{const a=window.NVGame.getState().car.angle;return a<0||a>=3.10;});
        await page.keyboard.up('d');
        await page.waitForFunction(()=>[...document.querySelectorAll('output')].some(e=>!e.hidden&&e.textContent.includes('无碰撞连击')),null,{timeout:30000});
        await page.keyboard.up('w');
        await page.keyboard.down('s');
        await page.waitForFunction(()=>Number(localStorage.getItem('neon.clean-run'))>=1);
        await page.keyboard.up('s');
      }
    } else {
      if(w.id==='naiwaModel'){
        await page.click('#start');
        await page.waitForSelector('#stage canvas',{timeout:55000});
        await page.getByText('白模',{exact:true}).click();
        assert.equal(await page.locator('#materials [aria-pressed=true]').textContent(),'白模');
      }
      if(w.id==='carShowroom') await page.locator('#overlay').waitFor({state:'hidden',timeout:55000});
      if(w.id==='stillwater') await page.waitForFunction(()=>window.__app?.ready,null,{timeout:60000});
      if (w.id==='carShowroom') {
        await page.click('#finishMenu');
        await page.click('#finish');
        assert.match(await page.textContent('#finish'),/缎面/);
        await page.click('#sweep');
        assert.equal(await page.getAttribute('#sweep','aria-pressed'),'true');
        await page.click('#sweep');
        await page.click('#exploded');
        assert.equal(await page.getAttribute('#exploded','aria-pressed'),'true');
        await page.click('#exploded');
      }
      if (w.id==='naiwaModel') {
        await page.locator('#bloom').evaluate(el=>{el.value='10';el.dispatchEvent(new Event('input'))});
        await page.click('#stand');
        assert.equal(await page.getAttribute('#stand','aria-pressed'),'false');
        await page.click('#stand');
        await page.locator('#cut').evaluate(el=>{el.value='55';el.dispatchEvent(new Event('input'))});
        await page.locator('#pose').evaluate(el=>{el.value='75';el.dispatchEvent(new Event('input'))});
        await page.click('#wave');
        assert.equal(await page.getAttribute('#wave','aria-pressed'),'true');
        await page.waitForTimeout(300);
        await page.click('#reset');
        assert.equal(await page.inputValue('#pose'),'0');
        assert.equal(await page.getAttribute('#wave','aria-pressed'),'false');
        assert.equal(await page.inputValue('#cut'),'100');
        assert.equal(await page.inputValue('#bloom'),'68');
      }
      if(w.id==='rainMart'){
        await page.locator('.drinks button').first().click();
        await page.getByRole('button',{name:'柚子',exact:true}).click();
        await page.getByRole('button',{name:'取出柚子',exact:true}).click();
        await page.getByRole('button',{name:'咖啡',exact:true}).waitFor();
        await page.getByRole('button',{name:'返回街角',exact:true}).click();
        const cat=page.getByRole('button',{name:'看店猫',exact:true});
        await cat.click();
        await page.getByRole('button',{name:'摸摸头',exact:true}).click();
        await page.keyboard.press('Escape');
        await cat.waitFor();
      }
      if(w.id==='aetherGarden'||w.id==='hoshifuruHakoniwa'){
        const subject=w.id==='aetherGarden'?'ray':'cable';
        const view=page.locator('.view-button[data-view="'+subject+'"]');
        await view.click();
        await page.waitForTimeout(2100);
        assert(await view.evaluate(el=>el.classList.contains('is-active')));
        await view.click();
        await page.waitForTimeout(2100);
        if(w.id==='aetherGarden'){
          await page.keyboard.press('6');
          await page.waitForSelector('[data-view="koi"].is-active');
          await page.waitForTimeout(650);
          const pond=page.locator('#scene');
          const bounds=await pond.boundingBox();
          await pond.click({position:{x:bounds.width*.56,y:bounds.height*.52}});
          const result=await page.evaluate(()=>{
            const {koi,islands}=window.__AETHER__.world;
            const rings=islands.main.group.children.filter(m=>m.renderOrder===12);
            return [koi.length,rings.length,rings.some(m=>Math.abs(m.position.z)>.001)];
          });
          assert.deepEqual(result,[3,3,true]);
        }
        await page.locator('.view-button[data-view="overview"]').click();
      }
      if(w.id==='hakureiShrine'){
        await page.waitForSelector('html[data-ready=true]');
        const buttons=page.locator('.shrine-views button');
        assert.equal(await buttons.count(),5);
        for(const i of [1,2,3,4,0]){
          await buttons.nth(i).click();
          assert.equal(await buttons.nth(i).getAttribute('aria-pressed'),'true');
        }
      }
      if(w.id==='hakoniwaTown'){
        await page.click('#btnWalk');
        assert.equal(await page.getAttribute('#btnWalk','aria-pressed'),'true');
        const route=page.locator('#nextWalk');
        const names=new Set();
        for(let i=0;i<7;i++){
          names.add(await route.textContent());
          await route.click();
        }
        assert.equal(names.size,7);
        await page.click('#btnWalk');
        const shops=new Set();
        for(let i=0;i<3;i++){
          await page.click('#btnMarket');
          shops.add(await page.textContent('#btnMarket'));
          assert(await route.isHidden());
        }
        assert.equal(shops.size,3);
        await page.click('#btnHarbour');
        assert.equal(await page.getAttribute('#btnHarbour','aria-pressed'),'true');
        assert.equal(await page.evaluate(()=>window.H.sloops.length),2);
        const pinch=await page.locator('#scene').evaluate(c=>{
          const send=(event,id,x)=>c.dispatchEvent(new PointerEvent(event,{pointerId:id,clientX:x,clientY:100}));
          const start=H.orbit.radiusT;
          // Synthetic events do not grant browser pointer capture.
          const capture=c.setPointerCapture;
          c.setPointerCapture=()=>{};
          try {
            send('pointerdown',1,10);send('pointerdown',2,100);
            send('pointermove',2,190);send('pointercancel',2,190);send('pointerup',1,10);
            return H.orbit.radiusT<start && !H.orbit.dragging;
          } finally {c.setPointerCapture=capture;}
        });
        assert(pinch);
        await page.keyboard.press('Escape');
        assert.equal(await page.getAttribute('#btnWalk','aria-pressed'),'false');
      }
      if(w.id==='tokyoCelCity'){
        await page.click('[data-preset="wheel"]');
        await page.waitForFunction(()=>window.__CITY.rig.activePreset==='wheel');
        await page.click('[data-preset="station"]');
        await page.waitForFunction(()=>window.__CITY.rig.activePreset==='station');
      }
      if(['lingua','lastBroadcast'].includes(w.id)){
        const fallback=await page.evaluate(id=>{
          const storage=window[id].storage;
          const key='write-fallback-test';
          storage.set(key,'before');
          const original=Storage.prototype.setItem;
          try{
            Storage.prototype.setItem=()=>{throw new Error('quota')};
            const result=storage.set(key,'new');
            return [result,storage.get(key)];
          }finally{
            Storage.prototype.setItem=original;
            storage.remove(key);
          }
        },w.id==='lingua'?'LINGUA':'LB');
        assert.deepEqual(fallback,[false,'new']);
      }
      if(w.id==='lingua'){
        if(await page.isVisible('#btnIntroOk')) await page.click('#btnIntroOk');
        await page.click('#freeze-words');
        await page.click('#only-diff');
        assert.equal(await page.locator('#tab-words tbody .wordrow').count(),0);
        const readView=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('lingua-pos')));
        await page.locator('#treeLegend button').first().click();
        await page.locator('#epochSlider').evaluate(el=>{el.value=0;el.dispatchEvent(new Event('input'))});
        const from=await readView();
        assert(await page.locator('#tab-words tbody .wordrow').count()>0);
        await page.click('#swap-pin');
        await page.reload();
        const to=await readView();
        assert.equal(to.pin.id,from.branch);
        assert.equal(to.pin.epoch,0);
        assert.equal(to.branch,from.pin.id);
        assert.equal(to.cursor,from.pin.epoch);
        assert.equal(await page.getAttribute('#only-diff','aria-pressed'),'true');
        await page.evaluate(()=>Object.defineProperty(navigator,'clipboard',{value:{writeText:async value=>window.testLink=value}}));
        await page.click('#btnSave');
        await page.click('#btnShare');
        const link=await page.evaluate(()=>window.testLink);
        const original=page.url();
        await page.click('#clear-pin');
        await page.goto(link);
        assert.equal(await page.getAttribute('#only-diff','aria-pressed'),'true');
        await page.goto(original);
        assert.equal(await page.locator('#swap-pin').count(),0);
        await page.locator('#gallery .g-item').first().evaluate(item=>item.click());
        assert.deepEqual((await readView()).pin,to.pin);
        await page.click('#clear-pin');
        await page.click('[data-tab="sandbox"]');
        await page.fill('#sbWords','冰:gelwa:nature');
        await page.click('#sbApply');
        await page.click('#btnSave');
        await page.reload();
        await page.click('[data-tab="sandbox"]');
        assert.match(await page.inputValue('#sbWords'),/gelwa/);
        await page.fill('#sbWords','');
        await page.click('#sbApply');
        await page.locator('#gallery .g-item').first().evaluate(item=>item.click());
        assert.match(await page.inputValue('#sbWords'),/gelwa/);
      }
      if(w.id==='netime'){
        await page.click('#introStart');
        await page.waitForSelector('#loadingOverlay.hidden',{state:'attached'});
        const search='http://www.chinanet-news.com/search?q='+encodeURIComponent('广播');
        await page.fill('#urlBar',search);
        await page.press('#urlBar','Enter');
        await page.click('#btnHome');
        await page.click('#btnBack');
        assert.equal(await page.inputValue('#urlBar'),search);
        const notes=async()=>{
          if(await page.isVisible('#btnRightDrawer'))await page.click('#btnRightDrawer');
          await page.click('button[data-tab="notes"]');
        };
        await notes();
        await page.fill('#notesInput','线索 · 波段 7');
        await page.reload();
        await notes();
        assert.equal(await page.inputValue('#notesInput'),'线索 · 波段 7');
        assert.equal(await page.inputValue('#urlBar'),search);
        await page.press('#notesInput','Control+Enter');
        await page.fill('#noteSearch','no match');
        assert.equal(await page.locator('.note-item').count(),0);
        await page.fill('#noteSearch','狐搜');
        await page.click('.note-del');
        await page.click('#noteUndo');
        assert.equal(await page.textContent('.note-text'),'线索 · 波段 7');
        await page.evaluate(()=>{Storage.prototype.setItem=()=>{throw new Error('quota');};});
        await page.fill('#notesInput','unpersisted');
        await page.click('#btnNote');
        assert.match(await page.textContent('#noteStatus'),/写入失败/);
        assert.equal(await page.textContent('#saveState'),'未保存');
        await page.click('[data-revisit] >> nth=0');
        // Simulate a late-game save with the last era open and the signal still locked.
        await page.evaluate(()=>{
          window.NetPuzzle.state.eraUnlocked['2025']=true;
          window.NETimeApp.go('http://archive.netvoice.cn/signal/unlocked');
        });
        await page.getByText('请先在信号页输入口令。',{exact:true}).waitFor();
        assert.equal(await page.inputValue('#urlBar'),search);
      }
      if(w.id==='loom'){
        const original=await page.inputValue('#editor');
        await page.selectOption('#loom-edit','shift');
        const shifted=await page.inputValue('#editor');
        assert.notEqual(shifted,original);
        await page.click('#weave-undo');
        assert.equal(await page.inputValue('#editor'),original);
        await page.click('#weave-redo');
        assert.equal(await page.inputValue('#editor'),shifted);
        await page.click('#weave-undo');
        await page.selectOption('#loom-edit','invert');
        assert(await page.isDisabled('#weave-redo'));
        await page.click('#weave-undo');
        const blank='warp 16 / weft 16\nliftplan\n'+Array.from({length:16},(_,i)=>'  '+(i+1)+': -').join('\n');
        await page.locator('#editor').evaluate((el,text)=>{
          el.value=text;el.dispatchEvent(new Event('input'));
        },blank);
        await page.check('#chk-paint');
        assert(await page.locator('#archive-edition').isHidden());
        await page.selectOption('#paint-symmetry','4');
        await page.click('#zoom-in');
        const zoom=await page.textContent('#zoom-label');
        const r=await page.locator('#fabric').boundingBox();
        const cs=1.25*Math.min(30,(Math.min(r.width,r.height)-28)/16);
        const y=r.y+r.height/2-cs*.5;
        await page.mouse.move(r.x+r.width/2-cs*5.5,y);
        await page.mouse.down();
        await page.mouse.move(r.x+r.width/2-cs*.5,y);
        await page.mouse.up();
        const woven=await page.inputValue('#editor');
        for(const row of [8,9])assert(woven.includes(row+': 3 4 5 6 7 8 9 10 11 12 13 14'),woven.slice(-200));
        assert.equal(await page.textContent('#zoom-label'),zoom);
        await page.click('#weave-undo');
        assert.equal(await page.inputValue('#editor'),blank);
        // The same four-way stroke using only two touch samples, followed by a pinch.
        await page.locator('#fabric').evaluate(canvas=>{
          const rect=canvas.getBoundingClientRect();
          const cs=Math.min(30,(Math.min(rect.width,rect.height)-28)/16);
          const send=(type,...xs)=>{
            const touches=xs.map((x,identifier)=>new Touch({target:canvas,identifier,
              clientX:rect.left+rect.width/2+x*cs,clientY:rect.top+rect.height/2-.5*cs}));
            canvas.dispatchEvent(new TouchEvent(type,{touches,bubbles:true,cancelable:true}));
          };
          send('touchstart',-5.5);
          send('touchmove',-.5);
          send('touchstart',-.5,2);
          send('touchmove',-.5,3);
          send('touchend',-.5);
          send('touchend');
        });
        assert.equal(await page.inputValue('#editor'),woven);
        assert(parseInt(await page.textContent('#zoom-label'))>100);
        await page.click('#weave-undo');
        assert.equal(await page.inputValue('#editor'),blank);
        await page.uncheck('#chk-paint');
        await page.locator('#editor').evaluate(el=>{
          el.value='';
          el.dispatchEvent(new Event('input'));
        });
        await page.reload();
        assert.equal(await page.inputValue('#editor'),'');
      }
      if(w.id==='ecoArk'){
        await page.click('[data-act="sandbox"]');
        await page.click('#sbGo');
        const initial = await page.textContent('#clock');
        await page.click('#btnPause');
        await page.waitForFunction(value=>document.querySelector('#clock').textContent!==value, initial);
        await page.click('#btnPause');
        const saved = await page.textContent('#clock');
        await page.click('#btnMenu');
        await page.click('[data-exit="save"]');
        await page.reload();
        await page.click('[data-act="continue"]');
        await page.waitForSelector('.modal-overlay',{state:'detached'});
        assert.equal(await page.textContent('#clock'),saved);
        await page.click('#btnPause');
        await page.waitForFunction(value=>document.querySelector('#clock').textContent!==value, saved);
        await page.click('#btnMenu');
        await page.click('[data-exit="discard"]');
        await page.click('[data-act="continue"]');
        await page.waitForSelector('.modal-overlay',{state:'detached'});
        assert.equal(await page.textContent('#clock'),saved);
      }
      if(w.id==='lastBroadcast'){
        await page.evaluate(()=>localStorage.setItem('lb-vol','0'));
        await page.reload();
        assert.equal(await page.inputValue('#vol'),'0');
        if(await page.isVisible('#btnIntroOk')) await page.click('#btnIntroOk');
        const news=async()=>{
          await page.click('[data-act="menu:news"]');
          await page.click('[data-act="news:neutral"]');
        };
        await page.locator('#relay [data-band]').filter({hasText:'求援'}).click();
        await news();
        await page.reload();
        await page.click('#btnContinue');
        await page.click('#crank');
        await news();
        assert.equal(await page.evaluate(()=>JSON.parse(localStorage.getItem('lb-save')).game.flags.rescues.reduce((a,b)=>a+b,0)),1);
        assert.equal(await page.locator('#crank').count(),0);
      }
      if(w.id==='synapse'){
        await page.locator('#hp-batch').evaluate(el=>{
          el.value='-1';
          el.dispatchEvent(new Event('change'));
        });
        assert.equal(await page.inputValue('#hp-batch'),'1');
        await page.click('#btn-train');
        await page.waitForSelector('#recover-best:enabled');
        await page.click('#save-fork');
        await page.click('#load-fork');
        assert.match(await page.textContent('#fork-info'),/Δ 0\.0000/);
        await page.click('#recover-best');
        const best=await page.textContent('#recover-best');
        assert.equal(parseInt(await page.textContent('#st-epoch')),Number(best.split('·').pop()));
      }
      if(w.id==='stellarPost'){
        await page.locator('.wish').first().evaluate(el=>el.click());
        assert.equal(await page.locator('svg line[stroke-dasharray="2 5"]').count(),2);
        await page.getByText('连入星图',{exact:false}).click();
        await page.locator('.wish').nth(1).evaluate(el=>el.click());
        await page.getByText('连入星图',{exact:false}).click();
        assert.equal(await page.locator('svg line[stroke-width="1.4"]').count(),1);
        await page.getByText('巡游',{exact:true}).click();
        await page.getByText('暂停 1/2',{exact:true}).waitFor();
        await page.locator('.wish').first().evaluate(el=>{if(!el.classList.contains('is-open'))throw Error('播放顺序异常');});
        await page.getByRole('button',{name:'下一封星信'}).click();
        assert(await page.locator('.wish').nth(1).evaluate(el=>el.classList.contains('is-open')));
        await page.getByRole('button',{name:'上一封星信'}).click();
        assert(await page.locator('.wish').first().evaluate(el=>el.classList.contains('is-open')));
        await page.getByText('撤销',{exact:true}).click();
        assert.equal(await page.locator('svg line[stroke-width="1.4"]').count(),0);
        await page.keyboard.press('Escape');
      }
      if(w.id==='cyberAcademy'){
        await page.fill('#input','review plan');
        await page.press('#input','Enter');
        await page.waitForFunction(()=>document.querySelector('#output').textContent.includes('本次复习'));
      }
      if(w.id==='imaginedWeather'){
        assert.equal(await page.locator('svg[aria-label^="气温曲线"]').count(),1);
        await page.getByText('午夜',{exact:true}).click();
        assert.equal(await page.getByText('午夜',{exact:true}).getAttribute('aria-pressed'),'true');
        await page.getByText('实况',{exact:true}).click();
        await page.click('#archive-button');
        await page.getByLabel('与当前天气交汇',{exact:false}).check();
        await page.getByLabel('选中档案的气团比例').evaluate(el=>{el.value=30;el.dispatchEvent(new Event('input'));});
        await page.locator('.archive-card').last().click();
        await page.waitForFunction(()=>JSON.parse(localStorage.getItem('yhj.archive.v2'))[0].description.includes('70% / 30%'));
      }
      if(w.id==='personalOs'){
        await page.locator('.desktop').waitFor();
        await page.locator('.dock button[title="文件"]').click();
        await page.getByRole('button',{name:'新建文件夹',exact:true}).click();
        const input=page.locator('input.rename');
        await input.fill('StudioA');
        await input.press('Enter');
        await page.locator('.row .name').filter({hasText:'StudioA'}).dblclick();
        await page.getByText('固定当前目录',{exact:true}).click();
        await page.getByLabel('上一级',{exact:true}).click();
        await page.locator('.row .name').filter({hasText:'StudioA'}).click();
        await page.keyboard.press('F2');
        await input.fill('StudioB');
        await input.press('Enter');
        const pins=await page.evaluate(()=>JSON.parse(localStorage.getItem('files.quickPlaces.v1')));
        assert(pins[0].endsWith('/StudioB'));
        await page.getByLabel('按名称筛选当前目录').fill('StudioA');
        await page.getByText('没有匹配的文件或文件夹',{exact:true}).waitFor();
        await page.getByLabel('清空筛选').click();
        await page.locator('.row .name').filter({hasText:'StudioB'}).waitFor();
      }
      if(w.id==='lumenBay'){
        await page.click('#enterMuted');
        await page.locator('#enterMuted').waitFor({state:'hidden'});
        const {x,y}=await page.locator('#city').evaluate(el=>{
          const rect=el.getBoundingClientRect();
          const scale=Math.max(rect.width/el.width,rect.height/el.height);
          const pos=window.Lumen.city._ferryPosition();
          return {x:rect.left+rect.width/2+(pos.x-el.width/2)*scale,
            y:rect.top+rect.height/2+(pos.y-10-el.height/2)*scale};
        });
        await page.mouse.click(x,y);
        assert(await page.evaluate(()=>Number.isFinite(window.Lumen.city.ferrySignal)));
      }
      const host = page.locator('#archive-edition');
      await host.locator('.tab').click({timeout:60000});
      await host.locator('dialog[open]').waitFor();
      if(await host.locator('.tab').textContent()==='支线'){
        await host.locator('nav button').last().click();
        await host.locator('.arena button').first().waitFor();
        await host.locator('nav button').first().click();
        for(let j=0;j<3;j++){
          await host.locator('main>button').first().click();
          await host.locator('main>button').last().click();
        }
        await host.getByText('再玩一轮').waitFor();
      } else if(['stellarPost','imaginedWeather'].includes(w.id)){
        await host.getByText('换一个场景').click();
        const draft=await host.locator('textarea').inputValue();
        assert(draft.length>3);
        await host.getByText('填入作品').click();
        assert.equal(await page.locator(w.id==='stellarPost'?'#wish-text':'#feeling-input').inputValue(),draft);
      } else if(w.id==='personalOs'){
        await host.locator('textarea').fill('test note');
        assert.equal(await page.evaluate(()=>JSON.parse(localStorage.getItem('archive.edition.personalOs')).text),'test note');
      } else if(w.id==='bikeArt'){
        await host.locator('main>button').first().click();
        await page.waitForURL(/bike.*html/);
        await host.locator('.tab').click();
        await host.getByText('暂停 / 继续').click();
        assert(await page.locator('svg').first().evaluate(svg=>svg.animationsPaused()));
      } else if(w.category==='three'||w.id==='lumenBay'){
        await host.locator('main>button').first().click();
        await host.getByText('银盐',{exact:true}).click();
        const capture=host.getByText('保存画面');
        await capture.click({trial:true});
        const download = page.waitForEvent('download',{timeout:45000}).catch(()=>null);
        await capture.click();
        if(!await download)errors.push('capture '+await host.locator('.note').textContent());
      }
    }
    if (process.argv.includes('--images') || ['viceBayHorizon','neonVice','naiwaModel'].includes(w.id))
      await page.screenshot({path:'.preview-test/edition-'+w.id+'.png'});
  }catch(e){errors.push(e.message.slice(0,480));}
  finally {await page.close();}
  console.log(w.id,errors.length?JSON.stringify(errors.slice(0,4)):'ok');
  if(errors.length)process.exitCode=1;
 }
}finally {await browser.close();server.close();}
