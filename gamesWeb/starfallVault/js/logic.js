'use strict';
const Vault=(()=>{
 const mod=(n,k)=>(n%k+k)%k,counts=[12,12,8];
 const values=[Array.from({length:12},(_,i)=>i*30+'°'),'XII I II III IV V VI VII VIII IX X XI'.split(' '),'新月 蛾眉月 上弦月 盈凸月 满月 亏凸月 下弦月 残月'.split(' ')];
 const labels=['方位圈','时辰圈','月相圈'],drives=['左轮','中轮','右轮'];
 const drive=[[1,-1,0],[0,1,-1],[0,0,1]];
 const stars=[[-1.76,-.62],[-1.46,.74],[-.52,1.64],[-.24,.24],[.31,-1.48],[1.25,-.73],[1.67,.45],[.7,1.38]];
 const starNames='锚 鲸 冠 羽 塔 舟 灯 眼'.split(' ');
 const route=[0,1,3,7,6,5,4];
 const words=['短','长'],code=[1,0,0,1,0,1];
 const newGame=()=>({version:1,chapter:0,rings:[0,0,4],gears:[5,2,6],trail:[],pulse:[],moves:0,hints:[0,0,0,0,0],end:-1});
 function load(data){
  const s=JSON.parse(data),idx=(a,b)=>Number.isInteger(a)&&a>=0&&a<b;
  const vector=(a,n,f)=>Array.isArray(a)&&a.length===n&&a.every(f);
  if(!s||s.version!==1||!idx(s.chapter,6)||!idx(s.moves,1e8)||!vector(s.rings,3,(v,i)=>idx(v,counts[i]))||!vector(s.gears,3,v=>idx(v,8))||!vector(s.hints,5,v=>idx(v,4))||!Array.isArray(s.trail)||s.trail.length>7||!s.trail.every((v,i)=>v===route[i])||!Array.isArray(s.pulse)||s.pulse.length>6||!s.pulse.every(v=>idx(v,2))||!idx(s.end+1,3)||typeof s.end!=='number'||(s.chapter===5)!==(s.end>=0))throw Error('存档格式无效');
  if(s.chapter<2&&s.trail.length||s.chapter<3&&s.pulse.length||s.chapter===0&&s.gears.join()!=='5,2,6')throw Error('存档跨越了未解锁的章节');
  for(let j=0;j<s.chapter&&j<4;j++)if(!complete(s,j))throw Error('存档进度无效');
  return s
 }
 function solution([a,b,c]){
  const left=mod(-a,8),middle=mod(left-b,8);
  return [left,middle,mod(middle-c,8)]
 }
 const complete=(s,n=s.chapter)=>[s.rings.join()==='8,9,2',s.gears.every(x=>x===0),s.trail.length===7,s.pulse.join()===code.join()][n];
 function move(s,op,n,d){
  let msg='';
  const c=s.chapter;
  if(c===5)return '旅程已结束';
  if(op==='hint'&&c<4){s.hints[c]=Math.min(3,s.hints[c]+1);return ''}
  if(op==='reset'&&c<4){
   const k=['rings','gears','trail','pulse'][c];s[k]=newGame()[k];return '已复位当前机关'
  }
  if(op==='verify'&&c<4){
   if(!complete(s))return ['这组读数没有打开机匣。请核对十二点方向的标记。','还有红宝石没有对准顶端的刻痕。','航线还没到达终点。','灯语校验失败。可以撤回上一拍。'][c];
   s.chapter++;return ''
  }
  if(op==='turn'&&c<=1&&[0,1,2].includes(n)&&Number.isInteger(d)&&d!==0&&Math.abs(d)<=12){
   if(!c)s.rings[n]=mod(s.rings[n]+d,counts[n]);
   else s.gears=s.gears.map((x,i)=>mod(x+drive[n][i]*d,8));
  }else if(op==='star'&&c===2){
   if(s.trail.length===7)return '航线已闭合，请确认';
   if(route[s.trail.length]!==n)return '星位不符，查看记录里的航线诗。';
   s.trail.push(n)
  }else if(op==='pulse'&&c===3&&[0,1].includes(n)){
   if(s.pulse.length===6)return '已录入六拍，请发送或撤回';
   s.pulse.push(n)
  }else if(op==='undo'&&(c===2||c===3))(c===2?s.trail:s.pulse).pop();
  else if(op==='finish'&&c===4&&[0,1].includes(n)){s.chapter=5;s.end=n}
  else return '此时无法操作';
  s.moves++;return msg
 }
 return {solution,newGame,load,move,complete,counts,values,labels,drives,stars,starNames,words}
})();
if(typeof module!=='undefined')module.exports=Vault;
