'use strict';
const Trials=(()=>{
  // Three families of navigational instruments. The stored scrambles start from solved boards.
  const paths=['0125430','0412547630','01425874630'];
  const turns=[[0,1,4],[0,2,4,7],[0,1,2,4,5,8]];
  const directions=[[1,2,1,0,3,2,3,0,1],[0,2,3,1,1,3,2,0,2]];
  const edge=(a,b)=>Math.min(a,b)*10+Math.max(a,b);
  function toggle(b,n){
    for(let i=0;i<9;i++)if(Math.abs(i%3-n%3)+Math.abs((i/3|0)-(n/3|0))<=1)b[i]^=1;
  }
  function board(i){
    const kind=i%3,k=i/3|0;
    const b={i,kind,cells:Array(9).fill(1),sequence:[],edges:[],moves:[]};
    if(kind===0){
      const path=[...paths[k]].map(Number);
      b.edges=path.slice(1).map((n,j)=>edge(n,path[j]));
    }else if(kind===1) turns[k].forEach(n=>toggle(b.cells,n));
    else b.cells=directions[k].slice();
    return b;
  }
  function play(b,n){
    if(b.kind===0){
      const seq=b.sequence;
      if(!seq.length&&!b.edges.some(e=>e%10===n||Math.floor(e/10)===n))return false;
      if(seq.length){
        const e=edge(seq.at(-1),n);
        if(!b.edges.includes(e)||seq.some((v,i)=>i&&edge(seq[i-1],v)===e))return false;
      }
      seq.push(n);
    }else if(b.kind===1)toggle(b.cells,n);
    else b.cells[n]=(b.cells[n]+1)%4;
    b.moves.push(n);
    return true;
  }
  function hint(b){
    if(b.kind===2)return b.cells.findIndex(n=>n!==0);
    if(b.kind===1){
      const remain=new Set(turns[b.i/3|0]);
      for(const n of b.moves) remain.has(n)?remain.delete(n):remain.add(n);
      return [...remain][0];
    }
    function search(seq,edges){
      if(!edges.length)return true;
      for(let n=0;n<9;n++){
        const e=edge(seq.at(-1),n);
        if(!seq.length||edges.includes(e)){
          if(search([...seq,n],edges.filter(x=>x!==e)))return seq.length===b.sequence.length?n:true;
        }
      }
      return false;
    }
    const left=b.edges.filter(e=>!b.sequence.some((v,j)=>j&&edge(v,b.sequence[j-1])===e));
    const next=search(b.sequence,left);
    return next===false?-1:next;
  }
  const solved=b=>b.kind===0?b.sequence.length===b.edges.length+1:b.cells.every(n=>n===(b.kind===1?1:0));
  // Flight uses normalized lanes so the same route is playable at every aspect ratio.
  function flight(){return {t:0,x:.5,lights:0,hits:0,items:Array.from({length:32},(_,i)=>({
    t:2+i*.73,x:.5+.34*Math.sin(i*.91),wind:i%3===2,done:false
  }))}}
  function step(f,dt,axis){
    f.x=Math.max(.05,Math.min(.95,f.x+axis*dt*.86)); f.t+=dt;
    for(const item of f.items){
      if(item.done||item.t>f.t)continue;
      item.done=true;
      if(Math.abs(item.x-f.x)<(item.wind?.105:.12)){
        if(item.wind) f.hits++;else f.lights++;
        f.flash=item.wind?-1:1;f.until=f.t+.24;
      }
    }
    if(f.t>=26)return f.lights>=8&&f.hits<5?'win':'retry';
  }
  // Sail through the six seals in order. Wakes spiral out of the creature.
  function hunt(index){
    return {index,t:0,x:0,y:88,life:4,immune:0,count:0,shots:[],wave:0};
  }
  function ring(h){
    const a=[0,2.1,3.5,5.2,1.3,4.4][h.count]+h.index*.45;
    return {x:84*Math.cos(a),y:84*Math.sin(a)};
  }
  function sail(h,dt,dx,dy){
    h.t+=dt;h.immune-=dt;
    const speed=101*dt/Math.max(1,Math.hypot(dx,dy));
    h.x+=dx*speed;h.y+=dy*speed;
    const r=Math.max(1,Math.hypot(h.x,h.y)/104);h.x/=r;h.y/=r;
    if(h.t>h.wave*1.55+.65){
      const size=4+h.index;
      for(let k=0;k<size;k++){
        const t=h.wave*.48+k*Math.PI*2/size;
        h.shots.push({x:0,y:0,vx:Math.cos(t)*44,vy:Math.sin(t)*44});
      }
      h.wave++;
    }
    for(const a of h.shots){
      a.x+=a.vx*dt;a.y+=a.vy*dt;
      if(h.immune<=0&&Math.hypot(a.x-h.x,a.y-h.y)<12){
        h.life--;h.immune=1.4;
      }
    }
    h.shots=h.shots.filter(a=>Math.hypot(a.x,a.y)<113);
    if(!h.life)return 'retry';
    const target=ring(h);
    if(Math.hypot(target.x-h.x,target.y-h.y)<16)h.count++;
    if(h.count===6)return 'win';
  }
  return {hunt,ring,sail,board,edge,play,hint,solved,flight,step};
})();
if(typeof module!=='undefined') module.exports=Trials;
