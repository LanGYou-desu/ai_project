'use strict';
const Nav=(()=>{
  const voices=typeof module==='undefined'?Voices:require('./voices');
  const levels=typeof module==='undefined'?Levels:require('./levels');
  const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
  const towns=[];
  function inside(l,x,y){
    if(Math.abs(x-l.x)>600||Math.abs(y-l.y)>473)return false;
    const p=l.outline;
    let on=false;
    for(let i=0,j=p.length-1;i<p.length;j=i++){
      const a=p[i],b=p[j];
      if((a.y>y)!==(b.y>y)&&x<(b.x-a.x)*(y-a.y)/(b.y-a.y)+a.x)on=!on;
    }
    return on;
  }
  function road(l,x,y){
    if(Math.abs(x-l.x)>600||Math.abs(y-l.y)>473)return false;
    return l.lines.some(({a,dx,dy,d,r})=>{
      const u=Math.max(0,Math.min(1,((x-a.x)*dx+(y-a.y)*dy)/d));
      return (x-a.x-u*dx)**2+(y-a.y-u*dy)**2<=r*r;
    });
  }
  const water=(x,y)=>x>=-3210&&x<=3210&&y>=-2630&&y<=2520&&!towns.some(l=>inside(l,x,y)||road(l,x,y));
  function build(s,a,i,scale){
      const pos=(x,y)=>({x:a.x+(x-s.center[0])*scale,y:a.y+(y-s.center[1])*scale});
      const pairs=arr=>Array.from({length:arr.length/2},(_,j)=>pos(arr[j*2],arr[j*2+1]));
      const lines=[];
      for(const [w,...arr] of s.roads){
        const pts=pairs(arr);
        pts.slice(1).forEach((b,j)=>{
          const a=pts[j],dx=b.x-a.x,dy=b.y-a.y;
          lines.push({a,dx,dy,d:dx*dx+dy*dy,r:Math.max(11,w*scale)});
        });
      }
      const chart=i>8?9+Math.floor((i-9)/4):i,base=pos(0,0);
      const l={...base,x:a.x,y:a.y,base,scale,i,chart,lines,pos,lamps:pairs(s.lamps),
        locals:(s.locals||[]).map(([x,y,id],k)=>({...pos(x,y),id,type:'local',land:i,lines:voices[i][k],name:voices[i][k][0]})),outline:pairs(s.outline||[]),
        docks:(s.docks||[]).map(([x,y,sx,sy],k)=>({...pos(x,y),pier:k,land:i,sea:pos(sx,sy),type:'dock',name:a.name+' · '+(k+1)+'号泊位'}))};
      l.front=(s.foreground||[]).map(([depth,...coords])=>{
        const shape=pairs(coords),xs=shape.map(q=>q.x),ys=shape.map(q=>q.y);
        return {shape,outline:shape,x:l.x,y:l.y,depth:pos(0,depth).y,minX:Math.min(...xs),maxX:Math.max(...xs),minY:Math.min(...ys),maxY:Math.max(...ys)};
      });
      l.width=1536*scale;l.height=1024*scale;
      return l;
  }
  function init(lands,sites){
    towns.length=0;
    levels.forEach((s,i)=>{
      const a=lands[i],l=build(s,a,i,i>8?.45:.68),pos=l.pos;
      a.level=l;towns.push(l);
      for(const site of sites.filter(t=>t.land===i)){
        if(site.type==='relic')Object.assign(site,pos(...s.chest));
        if(site.type==='seal'||site.type==='gate')Object.assign(site,pos(...s.seal));
      }
    });
  }
  const at=(x,y)=>towns.find(l=>road(l,x,y));
  function restore(p){
    const blocked=towns.find(l=>inside(l,p.x,p.y)&&!road(l,p.x,p.y));
    if(blocked){p.x=blocked.x;p.y=blocked.y}
    p.version=2;
  }
  function move(p,dx,dy,l=at(p.x,p.y)){
    const ok=l?(x,y)=>road(l,x,y):water;
    const n=Math.ceil(Math.hypot(dx,dy)/3)||1;
    dx/=n;dy/=n;
    for(let j=0;j<n;j++){
      if(ok(p.x+dx,p.y+dy)){p.x+=dx;p.y+=dy}
      else if(dx&&ok(p.x+dx,p.y))p.x+=dx;
      else if(dy&&ok(p.x,p.y+dy))p.y+=dy;
      else break;
    }
  }
  const nearest=(points,p)=>points.reduce((a,b)=>dist(a,p)<dist(b,p)?a:b);
  function dock(p){
    const town=at(p.x,p.y);
    if(town)return town.docks.find(d=>dist(p,d)<44);
    const d=nearest(towns.flatMap(l=>l.docks),p);
    if(dist(p,d)<118||dist(p,d.sea)<42)return d;
  }
  // A* over terrain-specific grids. Smooth out intermediate points only when the whole chord is clear.
  function segment(a,b,ok,step){
    const n=Math.ceil(dist(a,b)/Math.min(step,1));
    for(let i=1;i<n;i++)if(!ok(a.x+(b.x-a.x)*i/n,a.y+(b.y-a.y)*i/n))return false;
    return true;
  }
  function route(a,b,l){
    const ok=l?(x,y)=>road(l,x,y):water,k=l?8:38;
    if(segment(a,b,ok,k/3))return [b];
    const start={x:a.x,y:a.y,g:0,f:0},open=[start],scores=new Map();
    let guard=0;
    while(open.length&&guard++<26000){
      let best=0;
      for(let i=1;i<open.length;i++)if(open[i].f<open[best].f)best=i;
      const q=open[best];open[best]=open.at(-1);open.pop();
      if(dist(q,b)<k*2&&segment(q,b,ok,k/4)){
        const path=[b];
        for(let t=q;t;t=t.parent)path.push({x:t.x,y:t.y});
        const out=[];
        for(let j=path.length-1;j>0;){
          let v=0;
          while(v<j-1&&!segment(path[j],path[v],ok,k/4))v++;
          out.push(path[v]);j=v;
        }
        return out;
      }
      for(let u=-1;u<=1;u++)for(let v=-1;v<=1;v++){
        if(!u&&!v)continue;
        const x=q.x+k*u,y=q.y+k*v,key=Math.round(x)*10000+Math.round(y);
        const g=q.g+k*(u*v?Math.SQRT2:1);
        if((scores.get(key)??Infinity)<=g||!ok(x,y)||!ok((q.x+x)/2,(q.y+y)/2))continue;
        if(l&&!segment(q,{x,y},ok,1))continue;
        scores.set(key,g);
        open.push({x,y,g,f:g+dist({x,y},b)*1.11,parent:q});
      }
    }
    return [];
  }
  function plan(p,s){
    const from=at(p.x,p.y),to=towns[s.land];
    if(from&&from===to)return route(p,s,from);
    if(from)return route(p,nearest(from.docks,s),from);
    if(to){
      const d=nearest(to.docks,p);
      return route(p,{...d.sea,dock:d},null);
    }
    return route(p,s,null);
  }
  return {init,build,at,inside,road,water,move,restore,plan,route,dock,segment,towns};
})();
if(typeof module!=='undefined')module.exports=Nav;
