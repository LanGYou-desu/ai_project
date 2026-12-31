'use strict';
// Bit masks start at north and turn clockwise. A spanning tree gives every box a solution.
const Circuit=(()=>{
  const names=['开窗','银梭','更漏','小舟','鸟巢','枝桠','引航','潮汛','千帆','戏梦','鼓点','落幕','鲸歌','炉心','焰花','屋宇','归途','万家灯'];
  function turn(mask){return ((mask<<1)&15)|(mask>>3)}
  function neighbor(i,d,n){
    const x=i%n,y=Math.floor(i/n);
    const nx=x+[0,1,0,-1][d],ny=y+[-1,0,1,0][d];
    return nx<0||nx>=n||ny<0||ny>=n?-1:ny*n+nx;
  }
  function reach({n,tiles}){
    const on=new Set([0]);
    for(const i of on)for(let d=0;d<4;d++){
      const j=neighbor(i,d,n);
      if(tiles[i]&(1<<d)&&tiles[j]&(1<<((d+2)%4)))on.add(j);
    }
    return on;
  }
  function make(id,saved){
    const rng=(typeof module==='undefined'?Ocean:require('./ocean')).random(4401+id*537);
    const n=3+Math.floor(id/4),key=Array(n*n).fill(0),seen=new Set([0]),edges=[];
    function visit(i){
      seen.add(i);
      for(let d=0;d<4;d++){
        const j=neighbor(i,d,n);
        if(j>=0&&!seen.has(j))edges.push([i,d,j]);
      }
    }
    visit(0);
    while(edges.length){
      const [i,d,j]=edges.splice(Math.floor(rng()*edges.length),1)[0];
      if(seen.has(j))continue;
      key[i]|=1<<d;key[j]|=1<<((d+2)%4);visit(j);
    }
    const tiles=key.map((k,i)=>{
      const rotations=[k,turn(k),turn(turn(k)),turn(turn(turn(k)))];
      const start=rotations[Math.floor(rng()*4)];
      return rotations.includes(saved?.[i])?saved[i]:start;
    });
    return {id,n,key,tiles};
  }
  function hint(p){
    const i=p.tiles.findIndex((m,i)=>p.key[i]!==m);
    if(i>=0)p.tiles[i]=p.key[i];return i;
  }
  return {names,turn,make,hint,reach};
})();
if(typeof module!=='undefined')module.exports=Circuit;
