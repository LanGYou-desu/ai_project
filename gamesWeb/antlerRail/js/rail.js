'use strict';
const Rail=(()=>{
  const W=typeof module==='undefined'?World:require('./world');
  const D=typeof module==='undefined'?Proofs:require('./proofs');
  const add=(list,id)=>{if(!list.includes(id))list.push(id)};
  const fresh=()=>({id:0,x:.357,step:0,mud:null,visited:[0],met:[],items:[],live:[],deeds:{},secrets:[],endings:[],sparks:0,miles:0,target:null,favors:[],fast:false,level:1,plates:[],records:[],rulings:{},heard:[],badges:[],relics:[],delivered:[],explored:[],street:null});
  const valid=id=>Number.isInteger(id)&&id>=0&&id<W.stops.length;
  function restore(raw){
    let p;
    try{p=JSON.parse(raw)}catch{return null}
    if(!p||!valid(p.id)||!Number.isFinite(p.x)||p.x<0||p.x>1||!Number.isInteger(p.step)||p.step<0||p.step>4)return null;
    const a=fresh();
    for(const k of ['records','plates','heard','badges','relics','delivered','explored'])if(p[k]===undefined)p[k]=[];
    for(const k in a)if(Array.isArray(a[k])&&!Array.isArray(p[k]))return null;
    if(![0,1,2].includes(p.level)||p.step<4)p.level=1;
    if(!p.rulings||typeof p.rulings!=='object'||Array.isArray(p.rulings))p.rulings={};
    if(!['badges','relics','delivered','explored'].every(k=>p[k].every(valid)))return null;
    if(!p.street||!Number.isFinite(p.street.x)||!Number.isFinite(p.street.y))p.street=null;
    if(!p.plates.every(valid)||!p.records.every(valid)||!p.heard.every(valid))return null;
    for(const [k,v] of Object.entries(p.rulings))if(!/^[0-6]$/.test(k)||![0,1].includes(v))return null;
    if(!p.items.every(valid)||!p.live.every(i=>Number.isInteger(i)&&i>=1&&i<=6)||new Set(p.live).size!==p.live.length)return null;
    if(p.step<4&&p.id!==0)return null;
    if(p.deeds&&(typeof p.deeds!=='object'||Array.isArray(p.deeds)))return null;
    return {...a,...p,deeds:p.deeds||{}};
  }
  function lock(p,id){
    if(!valid(id))return '线路不可用';
    if(p.step<4&&id!==0)return '先办完杏灯站的早班';
    if(id===8&&(!p.items.includes(19)||p.live.length<2))return '带上第零车厢的检修灯，接通两城信号';
    if(id===9&&(!p.items.includes(8)||!p.secrets.includes(8)))return '在沉车井问询巡道机，寻找逆齿钥匙';
    if(id===10&&(!p.secrets.includes(9)||!p.items.includes(9)||p.live.length<6))return '听完琥珀书窟的录音，带上乳牙化石，接通六城';
    return '';
  }
  const reverse=[11,13,14,15,16,17,18,20,9,8,null,0,19,1,2,3,4,5,6,12,7];
  const canBridge=p=>p.live.length===6&&p.secrets.includes(10)&&p.items.includes(20)&&Object.keys(p.deeds).length===6;
  const chapter=p=>p.step<4?'早班失物':p.endings.length?'归途拾遗':['那双旧鞋','那双旧鞋','背面的乘客','背面的乘客','迁徙之夜','迁徙之夜','最后一次发车'][p.live.length];
  function points(p,id=p.id){
    const s=W.stops[id],main=id>0&&id<7;
    const list=[];
    const point=(key,x,label,actor=null,done=false)=>{list.push({id,key,x,label,actor,done,floor:1})};
    if(id===0){
      point('talk',.279,'站长 · 莳婆',4,p.step===4);
      if(p.step<=1)point('shoe',.659,'长椅下的童鞋');
      point('fix',.821,'鞋匠 · 祈',5,p.step>2);
    }else{
      const helped=id>10||id===7?p.met.includes(id):p.secrets.includes(id);
      point('talk',[0,.179,.225,.27,.33,.316,.246,.339,.361,.264,.513][id]||(id>=13&&id<=18?.65:.32),s.npc,s.sprite,main?p.met.includes(id):helped);
      if(main)point('signal',.693,'调度信号机',null,p.live.includes(id));
      if(id===7)point('finish',.648,'极顶道岔',null,!!p.endings.length);
    }
    if(p.step===4){
      point('item',id===0?.072:id>=13&&id<=18?.307:id%3===1?.868:.817,p.items.includes(id)?s.item:'遗落的行李',null,p.items.includes(id));
      point('rail',id===0?.511:.508,'查看列车线路');
      if(id===10)list.find(t=>t.key==='rail').x=.204;
      W.neighbors[id].forEach((to,i)=>point('edge'+i,i?.965:.035,'步行 · '+(lock(p,to)?'未明岔路':W.stops[to].name)));
    }
    if(p.step===4)list.push(...D.sites(p,id));
    return list;
  }
  function find(p,id,key){return points(p,id).find(q=>q.key===key)}
  function goal(p){
    if(p.step<4)return find(p,0,['talk','shoe','fix','talk'][p.step]);
    if(p.target&&valid(p.target.id)&&!lock(p,p.target.id)){
      const pin=find(p,p.target.id,p.target.key);if(pin)return pin;
    }
    if(p.level!==1){
      if(!p.plates.includes(p.id))return find(p,p.id,'plate');
      if(!p.records.includes(p.id))return find(p,p.id,'press');
    }
    const open=[p.id,1,2,3,4,5,6].find(i=>i>=1&&i<=6&&!p.live.includes(i));
    if(open)return find(p,open,p.met.includes(open)?'signal':'talk');
    if(!p.endings.length)return find(p,7,'finish');
    const fresh=W.stops.find(a=>!p.visited.includes(a.id)&&!lock(p,a.id));
    return fresh?find(p,fresh.id,'talk'):find(p,0,'talk');
  }
  function arrive(p,id,x=.433,level=1){
    if(lock(p,id))return false;
    p.id=id;p.x=x;p.level=level;add(p.visited,id);return true;
  }
  // Reversible punches. Hints are breadth-first, so even an arbitrary move can be undone.
  const moves=[[0,5],[0,3,4],[0,1,5],[0,1,3],[1,2,3,4],[0,1,4]];
  function affected(id,k){
    const d=(id-1)%3;
    return Array.from({length:6},(_,j)=>j).filter(j=>d===0?Math.abs(k%3-j%3)+Math.abs(Math.floor(k/3)-Math.floor(j/3))===1||j===k:d===1?j===k||j===5-k||j===(k+1)%6:j%3===k%3||Math.floor(j/3)===Math.floor(k/3));
  }
  function punch(id,v,k){return affected(id,k).reduce((n,j)=>n^(1<<j),v)}
  const board=id=>moves[id-1].reduce((v,k)=>punch(id,v,k),63);
  function solution(id,v){
    const todo=[[v,[]]],seen=new Set([v]);
    for(const [current,path] of todo){
      if(current===63)return path;
      for(let k=0;k<6;k++){
        const t=punch(id,current,k);
        if(!seen.has(t)){seen.add(t);todo.push([t,[...path,k]])}
      }
    }
    return null;
  }
  function imprint(p){
    return p.level===1&&p.id>=1&&p.id<=6&&p.live.includes(p.id)&&Math.abs(p.x-.693)<=.015&&!p.favors.includes(p.id);
  }
  const sideReady=(p,i)=>i>=1&&i<=6&&p.live.includes(i)&&p.items.includes(i+12)&&p.deeds[i]==null;
  function pattern(from,to){
    let n=313*from+741*to+235;
    return Array.from({length:10},(_,j)=>{n=(n*137+911)%65521;return {at:1.65+j*.82,lane:n%2,hit:null}});
  }
  return {reverse,add,fresh,valid,restore,lock,canBridge,chapter,points,find,goal,arrive,affected,punch,board,solution,sideReady,imprint,pattern};
})();
if(typeof module!=='undefined')module.exports=Rail;
