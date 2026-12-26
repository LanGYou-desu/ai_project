'use strict';
const Rail=(()=>{
 const chapters=['春风山谷','金穗高原','初雪群峰'];
 const titles=['风铃站','青杏坡','蒲公英田','松针隧口','晴空信所','麦浪桥','旧日岔口','风车牧场','落叶驿','赤铜峡','结霜林','白鹭台','雾凇岭','长夜邮局','云端总站'];
 const notes=[
 '站长交给我一把小铜钥匙。它能打开十五年前封存的邮车，里面还躺着一袋没送完的信。',
 '第一封信只写着“寄给山上的人”。我把它交给卖杏子的婆婆。她摸着邮戳说，认得这趟车的司机。',
 '婆婆追到车门边，递来一张照片。年轻的母亲站在机车前，怀里抱着我。',
 '隧口没有人等车。风吹开了值班簿，末页写着“雪崩封路，司机折返，改为步行投递”。',
 '邮差拿出母亲留下的半张地图。她当年翻过山谷，把来不及送的信锁回了车里。',
 '桥头的木牌上有两行刻字。一行说“等路修好”，另一行说“我就来接你”。',
 '老扳道工认出了我的钥匙。他说母亲一直在山那边修铁路，每年都来问我们这一段通了没有。',
 '一群小孩跟着车跑。他们的老师拆开信，笑着说，这是她十五岁那年订的第一包花种。',
 '我在邮袋底翻到另一半地图。沿着折痕拼好，两道铅笔线在峡谷深处交叉。',
 '峡谷里忽然响起汽笛声。两长一短，是小时候母亲催我回家吃饭的暗号。',
 '山上的转盘还连着旧传动轴。转动这边，那端就跟着转。母亲管这叫隔着山握手。',
 '有人把一双新手套挂在信号灯上。里面的纸条写着“山顶很冷，别又把手冻了”。',
 '雾散后，我看见山对面亮起一排信号灯。一盏，两盏，像有人沿着铁道一路奔跑。',
 '只剩最后一封了。信封上是我小时候的字。“给未来的司机，你会把妈妈接回来吗？”',
 '站台上的人摘下帽子。我把最后一封信交给她，她把手放在我手上。我们一起拉响了回程的汽笛。'
 ];
 // Each surveyed line starts heading east. Revisited cells are fixed crossings.
 const surveys=["ENENEE","EENNESE","NEESEENE","ENNESSEENE","EENWWNEEEEE","EEENWSSEE","EEEENNWWSSSEEE","NNEESEESENNE","ENEEESWNNEE","EEEENWWSSENNNEE","ENENWNEEEE","EENESENNEE","EEENNWSSSEENE","EENWNEESEESENNE","NEEEENWWSSENNNEEE"];
 const dx=[1,0,-1,0],dz=[0,1,0,-1],key=(x,z)=>x+','+z;
 function level(n){
  const line=surveys[n],route=[];
  let x=0,z=0,entry=2;
  for(const d of line){
   const out='ESWN'.indexOf(d);
   route.push({x,z,entry,out});x+=dx[out];z+=dz[out];entry=out^2
  }
  const w=x,top=Math.min(...route.map(p=>p.z)),h=Math.max(...route.map(p=>p.z))-top+1;
  const start=-top,end=z-top,tiles=[],grid=new Map();
  function add(x,z,kind,r){
   const id=tiles.length;
   const tile={x,z,id,kind,r,period:kind==='X'?1:kind==='I'?2:4,group:id,mail:false};
   tiles.push(tile);grid.set(key(x,z),tile);return tile
  }
  for(const p of route){
   p.z-=top;
   const existing=grid.get(key(p.x,p.z));
   if(existing){
    if(existing.kind!=='I'||(p.entry^2)!==p.out||existing.r===p.out%2)throw Error('重叠轨道');
    existing.kind='X';existing.period=1;existing.r=0;continue
   }
   const straight=(p.entry^2)===p.out;
   add(p.x,p.z,straight?'I':'L',straight?p.out%2:(p.entry+1)%4===p.out?p.entry:p.out)
  }
  const movable=tiles.filter(t=>t.kind!=='X');
  if(n>=2)movable[Math.floor(movable.length*.48)].mail=true;
  if(n>=7)movable[Math.floor(movable.length*.79)].mail=true;
  if(n>=10){
   const curves=movable.filter(t=>t.kind==='L');
   for(let j=0;j<1+(n>=12);j++){
    let a=curves[j],b=curves[curves.length-1-j];a.gear=b.gear=j+1;b.group=a.id
   }
  }
  let seed=9487+n*391;
  const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  for(let j=0;j<h;j++)for(let i=0;i<w;i++){
   if(!grid.has(key(i,j))&&n>0&&rand()<Math.min(.7,.14+n*.052))add(i,j,rand()<.32?'I':'L',0)
  }
  const offsets=tiles.map(t=>n===0?[0,1,1,0,1,1][t.id]:Math.floor(rand()*t.period));
  const initial=tiles.map(t=>(t.r+t.period-offsets[t.group])%t.period);
  const l={n,w,h,start,end,tiles,grid,initial,chapter:chapters[Math.floor(n/5)],title:titles[n],note:notes[n]};
  l.par=solve(l,initial).length;
  return l
 }
 function turn(l,r,id){
  const t=l.tiles[id];
  if(!t||t.period===1)return r;
  return l.tiles.map((v,i)=>v.group===t.group?(r[i]+1)%v.period:r[i])
 }
 function exit(t,r,entry){
  if(t.kind==='X')return entry^2;
  if(t.kind==='I')return entry%2===r?entry^2:-1;
  if(entry===r)return (r+1)%4;
  return entry===(r+1)%4?r:-1
 }
 function trace(l,r){
  const path=[],seen=new Set(),left=new Set(l.tiles.filter(t=>t.mail).map(t=>t.id));
  let x=0,z=l.start,entry=2,t;
  while((t=l.grid.get(key(x,z)))){
   const out=exit(t,r[t.id],entry),code=t.id*4+entry;
   if(out<0||seen.has(code))break;
   seen.add(code);left.delete(t.id);path.push({x,z,entry,out,id:t.id});
   x+=dx[out];z+=dz[out];entry=out^2
  }
  const linked=x===l.w&&z===l.end;
  return {path,linked,ready:linked&&!left.size,left:[...left],stop:t?.id}
 }
 // Search legal routes, committing the rotation of a linked pair only once.
 function solve(l,r){
  const assigned=new Map(),seen=new Set(),mail=l.tiles.filter(t=>t.mail);
  let best=null;
  function visit(x,z,entry,ops){
   if(best&&ops.length>=best.length)return;
   if(x===l.w&&z===l.end){
    if(mail.every(t=>seen.has(t.id)))best=ops;
    return
   }
   const t=l.grid.get(key(x,z));
   if(!t)return;
   const code=t.kind==='X'?1000+t.id*4+entry:t.id;
   if(seen.has(code))return;
   seen.add(code);
   const saved=assigned.get(t.group);
   for(let k=0;k<t.period;k++){
    if(saved!==undefined&&k!==saved)continue;
    const out=exit(t,(r[t.id]+k)%t.period,entry);
    if(out<0)continue;
    assigned.set(t.group,k);
    visit(x+dx[out],z+dz[out],out^2,ops.concat(saved===undefined?Array(k).fill(t.id):[]));
    if(saved===undefined)assigned.delete(t.group)
   }
   seen.delete(code)
  }
  visit(0,l.start,2,[]);return best
 }
 function restore(data){
  const best=[],count=surveys.length;
  for(let i=0;i<count;i++){
   const v=data?.best?.[i];
   if(!Number.isInteger(v)||v<1||v>3)break;
   best.push(v)
  }
  const n=Number.isInteger(data?.n)&&data.n>=0&&data.n<=best.length&&data.n<count?data.n:Math.min(best.length,count-1);
  const l=level(n),ops=Array.isArray(data?.ops)?data.ops.filter(i=>Number.isInteger(i)&&l.tiles[i]?.period>1):[];
  return {best,n,ops,hint:!!data?.hint,muted:!!data?.muted}
 }
 const stars=(l,moves,hint)=>1+Number(!hint)+Number(moves<=l.par);
 return {level,turn,trace,solve,restore,stars,dx,dz,titles,chapters}
})();
if(typeof module!=='undefined')module.exports=Rail;
