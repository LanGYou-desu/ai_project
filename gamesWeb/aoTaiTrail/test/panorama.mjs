// Optional browser regression test. Run after node build.js.
import {chromium} from '../../../website/node_modules/playwright-core/index.mjs';
import assert from 'node:assert/strict';
import fs from 'node:fs';
const browser=await chromium.launch({channel:process.env.BROWSER_CHANNEL||'msedge',args:['--enable-unsafe-swiftshader']});
try{
  const p=await browser.newPage({viewport:{width:1200,height:700},offline:true});
  const errors=[];
  p.on('pageerror',e=>errors.push(e.message));
  p.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,350))});
  p.setDefaultTimeout(15000);
  await p.goto(new URL('../aoTaiTrail.html',import.meta.url).href);
  const key=k=>p.keyboard.press(k);
  const tick=()=>p.evaluate(()=>new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(()=>done()))));
  await p.click('#wander');
  await p.getByText('林地与湖畔观景点',{exact:true}).click();
  await p.getByRole('button',{name:/太白红杉林/}).click();
  await tick();
  assert(await p.evaluate(()=>eyes&&!actor.root.visible&&Math.abs(camera.position.y-height(g.x,g.z)-1.64)<.005));
  await key('e');
  assert.equal(await p.textContent('#dialogTitle'),'太白红杉林');
  await p.click('#actions button:first-child');
  await key('v');await tick();
  assert(await p.evaluate(()=>actor.root.visible&&!eyes));
  await key('v');await key('p');await tick();
  const frozen=()=>p.evaluate(()=>[g.x,g.z,g.clock,g.heat]);
  const start=await frozen();
  await p.keyboard.down('w');await tick();await p.keyboard.up('w');
  assert.deepEqual(await frozen(),start);
  const direction=await p.evaluate(()=>g.yaw);
  await p.mouse.move(410,310);await p.mouse.down();await p.mouse.move(605,331);await p.mouse.up();
  assert(await p.evaluate(old=>g.yaw>old,direction));
  await p.evaluate(y=>{g.yaw=y+Math.PI*2},direction);await tick();
  assert(await p.evaluate(()=>camera.getWorldDirection(V()).z<-.97));
  const download=p.waitForEvent('download');
  await p.click('#capture');
  const file=await download,bytes=fs.readFileSync(await file.path());
  assert(bytes.length>100000);
  const dimensions=await p.evaluate(async src=>{
    const img=new Image();img.src=src;await img.decode();
    return [img.width,img.height];
  },'data:image/jpeg;base64,'+bytes.toString('base64'));
  assert.deepEqual(dimensions,[3072,1536]);
  if(process.argv[2])await file.saveAs(process.argv[2]);
  await key('Escape');await tick();
  assert(await p.evaluate(()=>!panoramic&&!blocked()));
  const sample=()=>p.evaluate(()=>scene.children.filter(o=>o.geometry?.instanceCount&&o.geometry.attributes.anchor)
    .map(o=>o.geometry.attributes.anchor.data.array.slice(0,8).join('|')).sort());
  const original=await sample();
  await p.evaluate(()=>{g.z-=180});await tick();
  await p.evaluate(()=>{g.z+=180});await tick();
  assert.deepEqual(await sample(),original);
  for(const i of [0,1,2,3,4]){
    await p.evaluate(i=>visitSpot(i),i);await tick();
    assert(await p.evaluate(()=>{
      const r=new THREE.Raycaster(V(g.x,4000,g.z),V(0,-1,0));
      const hit=r.intersectObject(ground)[0];
      return hit&&Math.abs(hit.point.y-height(g.x,g.z))<.15;
    }));
    if(i>2)assert(await p.evaluate(()=>{
      const ray=new THREE.Raycaster(camera.position,camera.getWorldDirection(V()));
      const item=ray.intersectObjects(scene.children)[0];
      return item&&Math.abs(item.point.y-ecology.tarns[g.spot-3].level)<.1;
    }));
  }
  await p.evaluate(()=>{enter(start());const pt=points(0)[0];g.x=pt.x;g.z=pt.z+1.8});
  await key('j');await tick();
  assert(await p.evaluate(()=>eyes&&instrument.open));
  await key('j');await key('e');
  await p.getByText('打开补给箱',{exact:true}).click();
  await p.getByText(/保温内胆　/).click();await tick();
  assert(await p.evaluate(()=>g.cacheUsed&&g.liner>0&&read('save').cacheUsed));
  await key('m');await p.waitForSelector('#topo');
  assert.deepEqual(errors,[]);
  console.log('Offline camera, panorama, stable terrain tiles and lake views passed.');
}finally{await browser.close()}
