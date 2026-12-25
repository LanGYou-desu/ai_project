'use strict';
const assert=require('node:assert/strict');
const Music=require('../js/music');
const Shoal=require('../js/shoal');
const fs=require('node:fs');
const path=require('node:path');
let count=0;
function check(name,fn){
  try{fn();count++}catch(e){console.error(name);throw e}
}

for(const [w,h] of [[1920,1080],[390,844],[768,1024],[1024,768],[2560,1080]]){
  check('画面铺满，落点可逆 '+w+' × '+h,()=>{
    const frame=Shoal.frame(w,h);
    for(const [x,y] of [[0,0],[w,h],[w/2,h*.3]]){
      const [u,v]=frame.invert(x,y);
      assert.ok(u>=-1e-6&&u<=Shoal.W+1e-6&&v>=-1e-6&&v<=Shoal.H+1e-6);
      const [a,b]=frame.project(u,v);
      assert.ok(Math.hypot(a-x,b-y)<1e-6);
    }
  });
}
check('独立鱼群',()=>{
  const a=Shoal.spawn(),b=Shoal.spawn();
  assert.equal(a.length,7);
  assert.deepEqual(a,b);
  Shoal.advance(a,0,.03);
  assert.notDeepEqual(a,b);
});
check('只吸引最近两尾鱼',()=>{
  const fish=Shoal.spawn();
  Shoal.summon(fish,fish[3].x,fish[3].y);
  assert.ok(fish[3].target);
  assert.equal(fish.filter(f=>f.target).length,2);
});
check('游动、转向和追逐均有边界',()=>{
  const fish=Shoal.spawn();
  for(let i=0;i<3600;i++){
    if(i%413===0)Shoal.summon(fish,0,941);
    Shoal.advance(fish,i/30,1/30);
    for(const f of fish){
      assert.ok(f.x>0&&f.x<Shoal.W&&f.y>0&&f.y<Shoal.H);
      assert.ok(Number.isFinite(f.angle)&&f.speed>0&&f.speed<=155);
    }
  }
  assert.ok(fish.every(f=>!f.target));
});
check('水面两端',()=>{
  assert.equal(Music.index(1),14);
  assert.equal(Music.index(-1),0);
});
check('五音循环',()=>{
  for(let i=0;i<15;i++)assert.equal(Music.label((i+.5)/15),'宫商角徵羽'[i%5]);
});
check('各采样随落指位置升高',()=>{
  Music.tones.forEach((_,v)=>{
    for(let i=0;i<14;i++)assert.ok(Music.rate((i+.5)/15,v)<Music.rate((i+1.5)/15,v));
  });
});
const take={title:'拾音',voice:2,length:1,events:[{x:.1,y:.8,t:0},{x:.6,y:.3,t:.35}]};
check('录音往返',()=>assert.deepEqual(Music.read(JSON.stringify([take])),[take]));
check('损坏的本地数据',()=>{
  for(const s of ['[','{}','null','[null]'])assert.deepEqual(Music.read(s),[]);
});
check('拒绝无效曲目信息',()=>{
  for(const props of [{clip:1},{length:46},{voice:3},{title:null},{voice:-1},{events:[]}]){
    assert.ok(!Music.valid({...take,...props}));
  }
});
check('落点、时间和顺序校验',()=>{
  for(const e of [{x:2},{t:1},{y:-1},{t:NaN}]){
    assert.ok(!Music.valid({...take,events:[{...take.events[0],...e}]}));
  }
  assert.ok(!Music.valid({...take,events:take.events.slice().reverse()}));
});
check('存储上限',()=>assert.equal(Music.read(JSON.stringify(Array(10).fill(take))).length,8));
check('导出保留余音',()=>assert.ok(Music.duration(take,[{duration:3}],0)>take.length));
check('播放示范曲保持原长',()=>assert.equal(Music.duration({clip:4,length:13},[],2),13));
check('立体声 WAV 头与左右声道交错',()=>{
  const b=Buffer.from(Music.wav({length:2,sampleRate:44100,getChannelData:i=>i?[0,-1]:[1,0]}));
  assert.equal(b.toString('ascii',0,4),'RIFF');
  assert.equal(b.readUInt32LE(4),b.length-8);
  assert.equal(b.readUInt16LE(22),2);
  assert.equal(b.readUInt32LE(24),44100);
  assert.equal(b.readUInt32LE(40),8);
  assert.deepEqual([44,46,48,50].map(i=>b.readInt16LE(i)),[31000,0,0,-31000]);
});
check('离线资源完整',()=>{
  const root=path.resolve(__dirname,'..');
  const html=fs.readFileSync(path.join(root,'index.html'),'utf8');
  for(const [,url] of html.matchAll(/(?:href|src)="([^"#]+)"/g)){
    assert.ok(fs.existsSync(path.join(root,url)),url);
  }
  const samples=fs.readFileSync(path.join(root,'assets/samples.js'),'utf8');
  const data=JSON.parse(samples.slice(samples.indexOf('['),samples.lastIndexOf(']')+1));
  assert.equal(data.length,Music.tones.length+Music.demos.length);
  for(const src of data)assert.ok(Buffer.from(src,'base64').length>4000);
});
console.log(count+' 项通过，0 项失败');
