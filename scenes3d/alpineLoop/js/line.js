'use strict';
const Line=(()=>{
  const stations=[
    {name:'松湾大桥',en:'Pine Viaduct'},
    {name:'花溪小镇',en:'Bloom Village'},
    {name:'雪岭湖',en:'Glacier Lake'},
    {name:'风车原',en:'Windmill Fields'}
  ];
  const straight=80,radius=28,side=straight/2+radius;
  const sector=straight+Math.PI*radius/2,length=4*sector;
  const mod=(v,m)=>((v%m)+m)%m;
  function random(seed) {
    return ()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
  }
  // Each quadrant begins with a straight, followed by a tangent circular bend.
  function point(s,offset=0){
    const v=mod(s+straight/2,length);
    const i=Math.floor(v/sector),t=v-i*sector;
    const a=Math.max(0,t-straight)/radius;
    const x=t<straight?t-straight/2:straight/2+radius*Math.sin(a);
    const z=straight/2+radius*Math.cos(a);
    const yaw=i*Math.PI/2+a,cos=Math.cos(yaw),sin=Math.sin(yaw);
    const u=[x,z,-x,-z][i],w=[z,-x,-z,x][i];
    return {x:u+sin*offset,z:w+cos*offset,yaw,dx:cos,dz:-sin,nx:sin,nz:cos};
  }
  function offset(x,z){
    return Math.hypot(Math.max(0,Math.abs(x)-40),Math.max(0,Math.abs(z)-40))-radius;
  }
  function section(s){return Math.floor(mod(s+sector/2,length)/sector);}
  function carriage(s){
    const front=point(s+3),back=point(s-3);
    return {x:(front.x+back.x)/2,z:(front.z+back.z)/2,yaw:Math.atan2(back.z-front.z,front.x-back.x)};
  }
  const shotNames=['随车航拍','靠窗座位','司机视角','沿线定机'];
  function director(s) {
    const t=mod(s+sector/2,sector)-sector/2;
    return t< -32?1:t< -19?2:t< -11?0:t<10?3:0;
  }
  function advance(s,speed,seconds){
    return mod(s+speed*seconds,length);
  }
  return {stations,straight,radius,side,sector,length,mod,random,point,offset,section,carriage,shotNames,director,advance};
})();
if(typeof module!=='undefined')module.exports=Line;
