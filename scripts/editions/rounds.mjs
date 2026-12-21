// Play through every mini-game from the shipped ZIP using only visible clues.
import {chromium} from '../../website/node_modules/playwright-core/index.mjs';
import {execFileSync} from 'node:child_process';
import assert from 'node:assert/strict';
import fs from 'node:fs';
const rounds=JSON.parse(fs.readFileSync(new URL('./rounds.json',import.meta.url)));

const scripts=JSON.parse(execFileSync(process.env.PYTHON||'python',['-c',String.raw`
import pathlib,zipfile,json
root=pathlib.Path('.deploy/remake')
sources={}
for w in json.loads((root/'projects.json').read_text(encoding='utf8'))['works']:
    if w['id'] not in json.loads(pathlib.Path('scripts/editions/rounds.json').read_text('utf8')):continue
    with zipfile.ZipFile(root/'downloads'/w['download']) as z:
        html=next(z.read(f).decode('utf8') for f in z.namelist() if f.endswith('.html') and b'installEdition(' in z.read(f))
        sources[w['id']]=html.split('<script>\n(()=>{')[-1].split('</script>')[0]
print(json.dumps(sources))
`],{encoding:'utf8',maxBuffer:3000000}));
assert.equal(Object.keys(scripts).length,18);
const browser=await chromium.launch(process.env.BROWSER_PATH?{executablePath:process.env.BROWSER_PATH}:{channel:'msedge'});
try {
const page=await browser.newPage({viewport:{width:360,height:660},reducedMotion:'reduce'});
const errors=[];
page.on('pageerror',err=>errors.push(err.message));
await page.route('http://localhost/**',r=>r.fulfill({contentType:'text/html',body:'<!doctype html><body></body>'}));
for(const [id,code] of Object.entries(scripts)){
  await page.goto('http://localhost/');
  await page.addScriptTag({content:'(()=>{'+code});
  const host=page.locator('#archive-edition');
  if(!await host.locator('dialog').isVisible())await host.locator('.tab').click();
  await host.locator('nav button').last().click();
  if(process.argv.includes('--images')) await page.screenshot({path:'.preview-test/round-'+id+'.png'});
  const result=await page.evaluate(async ([id,kind])=>{
    const root=document.querySelector('#archive-edition').shadowRoot;
    const arena=root.querySelector('.arena');
    const all=sel=>Array.from(arena.querySelectorAll(sel));
    const outputs=()=>all('output').map(e=>e.textContent);
    const buttons=()=>all('button');
    const click=name=>{
      const button=buttons().find(b=>b.textContent===name && !b.disabled);
      if(!button)throw Error(id+' button missing '+name);
      button.click();
    };
    if(arena.scrollWidth>arena.clientWidth+2)throw Error(id+' overflow');
    if(kind==='balance'){
      for(let i=0;i<12;i++){
        const [a,b,event]=outputs(), x=[a,b].map(v=>Number(v.split(' ')[1]));
        const side=['静电干扰','寒潮','线上回退','左翼来袭'].includes(event.split('\n')[1].split(' ')[0])?0:1;
        buttons()[x[side]>=5 && x[1-side]<=4?1-side:side].click();
      }
    } else if(kind==='timeline'){
      const calc=b=>{
        const [,h,m,flag,n]=b.textContent.match(/(\d\d):(\d\d)　(UTC\+|UTC-|快|慢|准时)(\d*)/);
        return Number(h)*60+Number(m)+(flag==='UTC-'||flag==='慢'?1:-1)*Number(n)*(flag.startsWith('UTC')?60:1);
      };
      buttons().slice(0,6).sort((a,b)=>calc(a)-calc(b)).forEach(b=>b.click());
    } else if(kind==='files'){
      for(let i=0;i<4;i++){
        const [from,to]=outputs()[0].split('\n')[1].split(' → ');
        const up=id==='shellQuest'?'cd ..':'返回';
        for(const path of [from,to]){
          while(buttons().some(b=>b.textContent===up))click(up);
          for(const folder of path.split('/'))click((id==='shellQuest'?'cd ':'')+folder);
          click(path===from?'取件':'放下');
        }
      }
    } else if(kind==='listen'){
      if(buttons()[1].textContent==='声音提示')buttons()[1].click();
      for(let n=3;n<7;n++){
        buttons()[0].click();
        const seq=[];
        while(buttons()[0].disabled){
          const [index,note]=outputs()[0].split('　');
          seq[Number(index.split(' ')[0])-1]=note;
          await new Promise(r=>setTimeout(r,80));
        }
        if(id==='soundArchaeology')seq.reverse();
        seq.forEach(click);
      }
    } else if(kind==='words'){
      for(let i=0;i<5;i++){
        const goal=outputs()[0].split('　')[1];
        if(id==='inkSaga'){
          const pair=['日月明','月月朋','木木林','人人从','亻木休','女马妈','言吾語','日青晴','日生星','田力男','鱼羊鲜','小土尘'].find(s=>s.endsWith(goal));
          click(pair[0]);click(pair[1]);
        } else {
          const rules={'加 na':x=>'na'+x,'a → e':x=>x.replaceAll('a','e'),'去尾':x=>x.slice(0,-1),'倒序':x=>[...x].reverse().join('')};
          const solve=(s,path=[])=>path.length===3?(s===goal?path:null):
            Object.keys(rules).filter(k=>!path.includes(k)).map(k=>solve(rules[k](s),[...path,k])).find(Boolean);
          solve(outputs()[1]).forEach(click);
        }
      }
    } else if(kind==='pattern'){
      const sample=outputs()[0].replaceAll('\n','');
      for(let j=0;j<5;j++)if(sample[j]==='■')click(''+(j+1));
      for(let i=1;i<5;i++)if(sample[5*i]!==sample[0])click('ABCDE'[i]);
    } else if(kind==='neurons'){
      const target=outputs()[0].replace(/[^●·]/gu,'');
      outer:for(let a=-3;a<=3;a++)for(let b=-3;b<=3;b++)for(let c=-3;c<=3;c++){
        if([...target].every((symbol,i)=>(symbol==='●')===(a*(i%5-2)+b*(2-Math.floor(i/5))+c>0))){
          [a,b,c].forEach((d,j)=>{for(let i=0;i<Math.abs(d);i++)buttons()[2*j+(d>0?1:0)].click();});
          break outer;
        }
      }
    } else if(kind==='cards'){
      for(let n=0;n<4;n++){
        const target=Number(outputs()[0].split(' ')[1]);
        const cards=buttons().slice(0,8).map(b=>Number(b.textContent));
        next:for(let i=0;i<8;i++)for(let j=0;j<8;j++)for(let k=0;k<8;k++)for(const m of [1,2]){
          if(new Set([i,j,k]).size<3||cards[i]*m+cards[j]+cards[k]!==target)continue;
          if(m===2)click('翻倍筹码');
          [i,j,k].forEach(x=>buttons()[x].click());
          click('结算');
          break next;
        }
      }
    } else if(kind==='permissions'){
      for(let i=0;i<6;i++){
        const task=outputs()[0];
        if(task.includes('照片')&&!task.includes('现场'))click('所选照片');
        if(/录音|语音/.test(task))click('麦克风');
        if(/拍摄|扫描/.test(task))click('相机');
        if(task.includes('当前文档'))click('当前文档写入');
        if(task.includes('位置'))click('本次位置');
        if(task.includes('天气'))click('无额外权限');
        click('签发授权');
      }
    } else if(kind==='route'){
      const cells=buttons();
      const boxes=cells.map((b,i)=>b.textContent==='◆'?i:-1).filter(i=>i>=0);
      const queue=[[0,0,[],0]], visited=new Set();
      while(queue.length){
        queue.sort((a,b)=>a[3]-b[3]);
        const [pos,flags,path,cost]=queue.shift();
        if(pos===24&&flags===3){path.forEach(i=>cells[i].click());break;}
        const key=pos*4+flags;
        if(visited.has(key))continue;
        visited.add(key);
        cells.forEach((b,i)=>{
          const d=Math.abs(i%5-pos%5)+Math.abs(Math.floor(i/5)-Math.floor(pos/5));
          if(d!==1||b.classList.contains('wall'))return;
          queue.push([i,flags|(boxes.includes(i)?1<<boxes.indexOf(i):0),[...path,i],cost+(b.textContent==='≋'?3:1)]);
        });
      }
    }
    return arena.querySelector('.good')?.textContent||arena.textContent.slice(-90);
  },[id,rounds[id][0]]);
  console.log(id,result);
  assert.match(result,/^通关/);
  assert.deepEqual(errors,[]);
}
}finally{await browser.close();}
