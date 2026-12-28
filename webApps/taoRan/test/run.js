'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const C=require('../js/clay.js');
let count=0;
function check(name,test){test();console.log('✓ '+name);count++;}
function close(a,b){assert.ok(Math.abs(a-b)<1e-5,a+' 与 '+b+' 不一致');}
const a=C.make();
check('五种器型的所有配色和纹饰都可用',()=>{
  assert.equal(C.forms.length,5);assert.equal(C.glazes.length,6);assert.equal(C.motifs.length,5);
  C.forms.forEach((_,f)=>C.glazes.forEach((_,g)=>C.motifs.forEach((_,m)=>assert.ok(C.valid(C.make(f,g,m))))));
});
check('曲线插值穿过每个控制点',()=>{
  C.forms.forEach(([,height,rad],j)=>{
    const b=C.make(j);
    rad.forEach((v,i)=>close(v,b.profile[i*9]));
    close(b.height,height);
  });
});
check('左右塑形保持原始数据独立',()=>{
  const prev=a.profile.slice(),next=C.pull(a.profile,.5,2,.12);
  assert.deepEqual(a.profile,prev);assert.ok(Math.abs(next[54]-prev[54]-2)<.1);
});
check('较大的塑形范围影响更多区域',()=>{
  const near=C.pull(a.profile,.5,3,.06),far=C.pull(a.profile,.5,3,.25);
  assert.ok(far[70]>near[70]);
});
check('收口和扩张都受安全半径限制',()=>{
  for(const t of [0,.1,.5,1])for(const n of [-300,300]){
    const profile=C.pull(a.profile,t,n,.08);assert.ok(C.valid({...a,profile}));
  }
});
check('向内和向外变形方向相反',()=>{
  assert.ok(C.pull(a.profile,.3,-2,.2)[32]<a.profile[32]);
  assert.ok(C.pull(a.profile,.3,2,.2)[32]>a.profile[32]);
});
check('所有预设在最大和最小高度时仍有内壁厚度',()=>{
  for(let f=0;f<C.forms.length;f++)for(const height of [7,35]){
    const b=C.make(f);b.height=height;
    for(const delta of [-15,15]){
      b.profile=C.pull(b.profile,.06,delta,.07);
      const rows=C.section(b);
      const outer=rows.filter(p=>p.side===1);
      const inner=rows.filter(p=>p.side===0&&p.v>0);
      for(const p of inner){
        const q=outer.find(r=>r.v===p.v);
        close(q.y,p.y);close(q.r-p.r,C.dims(b).wall);
      }
      close(Math.max(...rows.map(p=>p.y)),height);
    }
  }
});
for(let i=0;i<C.forms.length;i++){
  check(C.forms[i][0]+' 的网格、法线、UV 与三角形有效',()=>{
    const b=C.make(i),m=C.mesh(b),size=m.side.length;
    assert.equal(m.normal.length,3*size);assert.equal(m.uv.length,2*size);
    assert.ok(m.pos.every(Number.isFinite));
    assert.ok(m.uv.every(t=>t>=0&&t<=1));
    assert.ok(m.index.every(t=>t<size));
    for(let n=0;n<size;n++){
      const k=n*3;
      close(Math.hypot(m.normal[k],m.normal[k+1],m.normal[k+2]),1);
      if(n%161===0){
        for(let j=0;j<3;j++)close(m.pos[k+j],m.pos[k+480+j]);
        close(m.uv[n*2],0);close(m.uv[n*2+320],1);
      }
    }
    for(let j=0;j<m.index.length;j+=3){
      const u=m.index[j],v=m.index[j+1],w=m.index[j+2];
      assert.equal(m.side[u],m.side[v]);assert.equal(m.side[v],m.side[w]);
      const ax=m.pos[v*3]-m.pos[u*3],ay=m.pos[v*3+1]-m.pos[u*3+1],az=m.pos[v*3+2]-m.pos[u*3+2];
      const bx=m.pos[w*3]-m.pos[u*3],by=m.pos[w*3+1]-m.pos[u*3+1],bz=m.pos[w*3+2]-m.pos[u*3+2];
      assert.ok(Math.hypot(ay*bz-az*by,az*bx-ax*bz,ax*by-ay*bx)>1e-9);
    }
  });
}
check('口沿与圈足的分区接缝法线连续，塑形复用缓冲且与新网格一致',()=>{
  const before=C.mesh(a),b={...a,profile:C.pull(a.profile,.91,1,.12)};
  assert.equal(before.index.BYTES_PER_ELEMENT,2);
  const edited=C.mesh(b,160,before);
  assert.equal(edited,before);assert.deepEqual(edited,C.mesh(b));
  const rows=C.section(b);
  for(let j=1;j<rows.length;j++)if(rows[j-1].side!==rows[j].side){
    const n=j*161*3;
    for(let i=0;i<161*3;i++)close(edited.normal[n+i],edited.normal[n+i-483]);
  }
  assert.equal(C.mesh(a,300,edited).index.BYTES_PER_ELEMENT,4);
});
check('重复提交不会产生历史记录',()=>{
  const j=C.journal(a);assert.equal(j.change(C.make()),false);assert.equal(j.canUndo,false);
});
check('撤销后重做，另起修改会清空后续历史',()=>{
  const j=C.journal(a),b=C.make(1);j.change(b);
  assert.equal(j.undo(),a);assert.equal(j.redo(),b);j.undo();j.change(C.make(2));
  assert.ok(!j.canRedo);assert.equal(j.value.form,2);
});
check('最多保留 60 步历史',()=>{
  const j=C.journal(a);for(let i=0;i<80;i++)j.change({...a,seed:i});
  for(let i=0;i<60;i++)j.undo();assert.equal(j.value.seed,19);assert.equal(j.canUndo,false);
});
check('拒绝缺失字段、非法选项、超长印章和越界器型',()=>{
  for(const invalid of [null,{},false,{...a,form:12},{...a,glaze:-2},{...a,mark:'12345'},{...a,profile:[]},{...a,height:80},{...a,profile:a.profile.map(()=>NaN)}]){
    assert.ok(!C.valid(invalid));assert.throws(()=>C.parse(C.serialize(invalid)));
  }
});
check('可编辑工程往返保留曲线和中文落款',()=>{
  const b={...a,profile:C.pull(a.profile,.25,-1,.16),mark:'秋山'};
  assert.deepEqual(C.parse(C.serialize(b)),b);
  assert.throws(()=>C.parse('{"format":"taoran-2"}'));
});
const read=f=>fs.readFileSync(path.join(__dirname,'..',f),'utf8');
const html=read('index.html');
check('元素标识符不重复，图标引用均有效',()=>{
  const ids=Array.from(html.matchAll(/\bid="([^"]+)"/g),m=>m[1]);
  assert.equal(ids.length,new Set(ids).size);
  for(const [,id] of html.matchAll(/href="#([^"]+)"/g))assert.ok(ids.includes(id));
});
check('全部页面依赖可从项目内读取',()=>{
  const files=Array.from(html.matchAll(/(?:src|href)="([^#"][^"]*)"/g),m=>m[1]).filter(f=>!f.startsWith('data:'));assert.equal(files.length,7);
  for(const file of files){
    assert.doesNotMatch(file,/^\/|:|\.\./);assert.ok(read(file).length);
    if(file.endsWith('.js'))new vm.Script(read(file));
  }
});
console.log(count+' 项通过，0 项失败');
