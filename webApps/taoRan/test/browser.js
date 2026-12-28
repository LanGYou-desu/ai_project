'use strict';
const {chromium}=require('playwright-core');
const assert=require('node:assert/strict');
const {pathToFileURL}=require('node:url');
const path=require('node:path'),fs=require('node:fs');
(async()=>{
  const browser=await chromium.launch({channel:process.env.BROWSER_CHANNEL||'msedge',args:['--enable-unsafe-swiftshader']});
  try{
    const p=await browser.newPage({viewport:{width:1360,height:860},hasTouch:true});
    const issues=[];
    p.setDefaultTimeout(25000);
    p.on('pageerror',e=>issues.push(e.message));
    p.on('console',m=>{if(m.type()==='error')issues.push(m.text().slice(0,400));});
    p.on('request',r=>{if(/^https?:/.test(r.url()))issues.push(r.url());});
    await p.context().setOffline(true);
    await p.goto(pathToFileURL(process.argv[2]?path.resolve(process.argv[2]):path.resolve(__dirname,'../index.html')).href);
    const tap=selector=>p.locator(selector).tap();
    const current=()=>p.evaluate(()=>book.value);
    const start=await current();
    assert.equal(await p.isDisabled('#undo'),true);
    const bounds=await p.locator('#pot').boundingBox();
    const x=bounds.x+bounds.width/2+70,y=bounds.y+bounds.height*.54;
    await p.mouse.move(x,y);await p.mouse.down();await p.mouse.move(x+48,y,{steps:5});await p.mouse.up();
    const after=await current();
    assert.ok(after.profile.some((r,i)=>r-start.profile[i]>1));
    await tap('#undo');assert.deepEqual(await current(),start);
    await tap('#redo');assert.deepEqual(await current(),after);
    await tap('#restore');assert.deepEqual(await current(),start);
    await tap('#look');
    await p.mouse.move(x,y);await p.mouse.down();await p.mouse.move(x+230,y+40);await p.mouse.up();
    assert.deepEqual(await current(),start);
    await tap('#turn');assert.ok(await p.evaluate(()=>spinning));
    await tap('#reset');assert.ok(await p.evaluate(()=>!spinning));
    await tap('#sculpt');
    for(let i=0;i<5;i++){
      await tap('#forms button:nth-child('+(i+1)+')');
      await tap('#motifs button:nth-child('+(i+1)+')');
      assert.equal((await current()).form,i);
      assert.equal((await current()).motif,i);
    }
    for(let i=0;i<6;i++){
      await tap('#glazes button:nth-child('+(i+1)+')');assert.equal((await current()).glaze,i);
    }
    await tap('#forms button:nth-child(2)');
    await tap('#glazes button:nth-child(3)');
    await tap('#motifs button:nth-child(3)');
    await p.fill('#mark','云中');await p.keyboard.press('Enter');
    await p.locator('#height').press('ArrowRight');
    const chosen=await current();
    assert.equal(chosen.height,29.5);assert.equal(chosen.mark,'云中');
    await tap('#save');await tap('#save');
    assert.equal(await p.evaluate(()=>shelf.length),1);
    await tap('#random');assert.notEqual((await current()).form,chosen.form);
    const random=await current();await p.reload();assert.deepEqual(await current(),random);
    await tap('#shelf');await tap('article > button');assert.deepEqual(await current(),chosen);
    console.log('断网运行、塑形、撤销与重做、全部器型釉色纹饰、落款、暂存和收藏通过');
    let project;
    for(const ext of ['glb','png','json']){
      await tap('#export');
      const [download]=await Promise.all([p.waitForEvent('download'),tap('#'+ext)]);
      const bytes=fs.readFileSync(await download.path());
      if(ext==='png'){
        assert.equal(bytes.toString('hex',0,8),'89504e470d0a1a0a');
        assert.equal(bytes.readUInt32BE(16),2400);assert.equal(bytes.readUInt32BE(20),3000);
      }else if(ext==='json'){
        assert.deepEqual(JSON.parse(bytes).vessel,chosen);
        project=bytes;
      }else{
        assert.equal(bytes.toString('ascii',0,4),'glTF');assert.equal(bytes.readUInt32LE(8),bytes.length);
        const end=20+bytes.readUInt32LE(12),doc=JSON.parse(bytes.toString('utf8',20,end));
        assert.ok(Math.abs(doc.accessors[0].max[1]-.295)<1e-5);
        assert.equal(doc.accessors[3].componentType,5123);
        assert.equal(doc.bufferViews[3].byteLength,doc.accessors[3].count*2);
        const offset=end+8+doc.bufferViews[doc.images[0].bufferView].byteOffset;
        assert.equal(bytes.toString('hex',offset,offset+8),'89504e470d0a1a0a');
      }
      if(process.env.SAMPLE_DIR)await download.saveAs(path.join(process.env.SAMPLE_DIR,download.suggestedFilename()));
      console.log(ext,bytes.length,'字节，导出通过');
    }
    await tap('#shelf');await tap('.cardRow button');await tap('.cardRow button');await tap('#dismiss');
    assert.equal(await p.evaluate(()=>shelf.length),0);
    await tap('#random');await tap('#shelf');
    const upload=buffer=>p.locator('#loadFile').setInputFiles({name:'test.json',mimeType:'application/json',buffer});
    await upload(Buffer.from('{}'));await p.waitForSelector('#warning');
    await upload(project);await p.waitForSelector('dialog',{state:'hidden'});
    assert.deepEqual(await current(),chosen);
    for(const [width,height] of [[390,844],[320,568],[844,390],[1024,768]]){
      await p.setViewportSize({width,height});
      await tap('#random');await tap('#save');await tap('#shelf');await tap('#dismiss');
      const ok=await p.evaluate(()=>[...document.querySelectorAll('header,.toolbar,#export,#save,#pot,aside')].every(el=>{
        const b=el.getBoundingClientRect();return b.left>=-1&&b.right<=innerWidth+1&&b.bottom<=innerHeight+1&&b.top>=-1;
      }));
      assert.ok(ok,width+' × '+height);
    }
    console.log('移除收藏、移动端与桌面端布局通过');
    assert.deepEqual(issues,[]);
  }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
