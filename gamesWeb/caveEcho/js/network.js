'use strict';
// Metres, +Y up. Eagle's Nest is restored to a single plan coordinate
// system: downstream was digitised with both horizontal axes reversed.
const Network=(()=>{
  const atlasData=typeof module==='object'?require('./atlas'):atlas;
  const extra=typeof module==='object'?require('./surveys'):surveys;
  const diff=(p,q)=>[p[0]-q[0],p[1]-q[1],p[2]-q[2]];
  const add=(p,q,k=1)=>[p[0]+k*q[0],p[1]+k*q[1],p[2]+k*q[2]];
  const dot=(p,q)=>p[0]*q[0]+p[1]*q[1]+p[2]*q[2];
  const mag=a=>Math.hypot(...a),dist=(a,b)=>mag(diff(a,b));
  const unit=a=>a.map(x=>x/(mag(a)||1));
  const limit=(x,a,b)=>Math.max(a,Math.min(b,x));
  const names=['雅各布井','迪翁泉','下游','上游','洛克伍德','超级大厅','王座巨石'];
  const colors=['#f9c363','#f9c363','#fdca73','#74ddff','#91efaa','#fca4ba','#e3c0fd'];
  // NSS-CDS, same scale and labels as atlas.js. The Super Room
  // outline is sampled toward the 277/280 ft annotations. The short
  // Throne station lies inside the Entrance Room, not a separate cave.
  function pixels(rows){
    const m=9.45*200*.3048/1320;
    return rows.map(([x,y,ft,w])=>[(y-419)*m,ft*.3048,(x-683)*m,w*m,Math.min(18,w*m*.69)]);
  }
  function create(id){
    const labels=[...names],palette=[...colors],paths={},nodes=[],edges=[],marks=[],lookup=new Map();
    function path(k,rows,skip=0){
      let length=0;
      const list=[];
      for(const [i,a] of rows.entries()){
        const sign=k===2||k===4?-1:1;
        const p=[a[0]*sign,-a[1],-a[2]*sign];
        const key=p.map(n=>n.toFixed(3)).join();
        let node=lookup.get(key);
        if(!node){
          node={id:nodes.length,p,links:[],w:a[3]/2,h:a[4]/2};
          nodes.push(node);lookup.set(key,node);
        }
        const prev=list.at(-1);
        if(i){
          const delta=diff(p,prev.node.p),len=mag(delta);
          if(i>skip){
            const dir=unit(delta),right=Math.hypot(dir[0],dir[2])<1e-6?[1,0,0]:unit([ -dir[2],0,dir[0] ]);
            const up=[-right[2]*dir[1],right[2]*dir[0]-right[0]*dir[2],right[0]*dir[1]];
            const e={a:prev.node,b:node,k,i:i-1,len,dir,right,up,s:length};
            edges.push(e);node.links.push(e);prev.node.links.push(e);
          }
          length+=len;
        }
        list.push({node,s:length});
      }
      paths[k]=list;
    }
    const survey=extra[id-5];
    if(survey){
      labels[id]=survey.name;palette[id]='#ffc675';path(id,survey.path);
      const row=i=>{
        const n=Array.isArray(i)?paths[i[0]][i[1]].node:paths[id][i].node;
        return [n.p[0],-n.p[1],-n.p[2],n.w*2,n.h*2];
      };
      survey.arms.forEach(([title,i,points,end],j)=>{
        labels[j+10]=title;palette[j+10]=colors[3+j%4];
        path(j+10,[row(i),...points,...(end==null?[]:[row(end)])]);
      });
    }else if(id<2)path(id,atlasData[id].path);
    else{
      path(2,atlasData[2].path);path(3,atlasData[3].path);path(4,atlasData[4].path,9);
      path(5,[atlasData[3].path[12],...pixels([[1006,393,249,22],[996,427,259,34],[983,457,270,42],[967,478,277,33],[949,489,280,13]])]);
      path(6,[atlasData[2].path[0],...pixels([[659,437,128,44],[620,464,138,42]])]);
    }
    const start=nodes[0];
    const mark=(k,i,name)=>marks.push({k,i,node:paths[k][i].node,name});
    if(survey)survey.marks.forEach(a=>mark(...a));
    else if(id===0){
      mark(0,3,'井口转折');mark(0,7,'第三层井道');mark(0,12,'第四层狭口');mark(0,18,'低顶长廊');mark(0,23,'第五层');mark(0,27,'测图边界');
    }else if(id===1){
      mark(1,6,'斜坡');mark(1,9,'深槽');mark(1,13,'上升井');mark(1,16,'浅廊');mark(1,22,'第二狭口');mark(1,29,'上缘测站');
    }else{
      mark(2,4,'下游入口');mark(2,9,'洛克伍德岔口');mark(2,14,'吉姆室');mark(2,19,'半月室');mark(2,24,'梦之室');
      mark(3,8,'兰迪室');mark(3,12,'花园岔口');mark(3,19,'上游回弯');mark(3,22,'上游测线末段');
      mark(4,17,'洛克伍德宽廊');mark(4,24,'洛克伍德末段');mark(5,4,'超级大厅');mark(6,2,'王座巨石');
    }
    function nearest(p){
      let best=Infinity,out;
      for(const e of edges){
        const v=diff(p,e.a.p),s=limit(dot(v,e.dir),0,e.len);
        const center=add(e.a.p,e.dir,s),d=dist(center,p);
        if(d>=best)continue;
        best=d;
        const t=s/e.len;
        out={e,s,d,center,w:e.a.w*(1-t)+e.b.w*t,h:e.a.h*(1-t)+e.b.h*t};
      }
      return out;
    }
    // Local guide arrows use the measured graph, never write player position.
    const routes=new Map();
    function flood(target){
      const costs=nodes.map(()=>Infinity),toward=[],queue=[target];
      costs[target.id]=0;
      for(let i=0;i<queue.length;i++){
        const n=queue[i];
        for(const e of n.links){
          const to=e.a===n?e.b:e.a,v=costs[n.id]+e.len;
          if(v<costs[to.id]){costs[to.id]=v;toward[to.id]=n;queue.push(to)}
        }
      }
      routes.set(target.id,{costs,toward});
    }
    function guide(p,target){
      if(!routes.has(target.id))flood(target);
      const {costs,toward}=routes.get(target.id);
      const {e,s,center,d}=nearest(p);
      let next=s+costs[e.a.id]<e.len-s+costs[e.b.id]?e.a:e.b;
      const length=Math.hypot(d,dist(center,next.p))+costs[next.id];
      if(dist(center,next.p)<1.25&&toward[next.id])next=toward[next.id];
      const focus=d>2.4?add(center,unit(diff(next.p,center)),Math.min(2.1,dist(next.p,center))):next.p;
      return {focus,length,next};
    }
    return {id,start,paths,nodes,edges,marks,guide,nearest,labels,palette,survey};
  }
  // Sample the union of swept elliptical sections. Both collision and
  // surface nets use the very same lattice, including the branching seams.
  function volume(net){
    const step=net.survey?.step||[.15,.17,.84][Math.min(net.id,2)];
    const lo=[Infinity,Infinity,Infinity],hi=lo.map(()=>-Infinity);
    const bounds=net.edges.map(e=>{
      const r=Math.max(e.a.w,e.a.h,e.b.w,e.b.h)*1.13+step*2;
      const low=[],high=[];
      for(let j=0;j<3;j++){
        low[j]=Math.floor((Math.min(e.a.p[j],e.b.p[j])-r)/step);
        high[j]=Math.ceil((Math.max(e.a.p[j],e.b.p[j])+r)/step);
        lo[j]=Math.min(lo[j],low[j]);hi[j]=Math.max(hi[j],high[j]);
      }
      return {low,high,e};
    });
    const [nx,ny,nz]=hi.map((v,i)=>v-lo[i]+1),plane=nx*ny;
    const data=new Float32Array(plane*nz).fill(-step*3);
    const [ox,oy,oz]=lo.map(v=>v*step);
    for(const {low,high,e} of bounds){
      const {a,b,dir:t,right:r,up:u,len}=e;
      const x0=low[0]-lo[0],x1=high[0]-lo[0];
      for(let z=low[2]-lo[2];z<=high[2]-lo[2];z++){
        const dz=oz+z*step-a.p[2];
        for(let y=low[1]-lo[1];y<=high[1]-lo[1];y++){
          const dy=oy+y*step-a.p[1],k=z*plane+y*nx;
          for(let x=x0;x<=x1;x++){
            const dx=ox+x*step-a.p[0],s=dx*t[0]+dy*t[1]+dz*t[2];
            const h=limit(s/len,0,1),w=a.w+(b.w-a.w)*h,v=a.h+(b.h-a.h)*h;
            const across=(dx*r[0]+dz*r[2])/w,up=(dx*u[0]+dy*u[1]+dz*u[2])/v;
            const rad=Math.min(w,v),end=(s-len*h)/rad;
            const q=across*across+up*up+end*end;
            if(q>5)continue;
            // Modulate the interpolated section without moving the shot centre.
            // Fine ripples are added in a separate pass below.
            let f=(1-Math.sqrt(q))*rad;
            if(q>.25&&q<2.1){
              const wx=x*step,wy=y*step,wz=z*step;
              const band=Math.sin(wy*3.9+.61*Math.sin(wx*.64+wz*.42));
              const ridge=.54*Math.sin(wx*1.12+wz*.75+Math.sin(wy*2.7))
                +.28*Math.cos(.66*wz-.92*wx+wy*.73)+.18*band;
              // A flatter bed, broken roof and variable wall fluting within
              // the estimated envelope. Both render and collision use this field.
              const floor=up<0?Math.min(1,-up)*Math.abs(across):0;
              const rib=net.id===5?Math.sin(wz*1.49+wy*.39):band;
              const shelf=Math.abs(across)*(.52*ridge+.23*rib-.25*Math.abs(band));
              const relief=limit(.65*ridge+shelf+.48*floor,-1,1);
              f+=Math.min(1.32,rad*.225)*relief*limit((q-.25)*2.4,0,1);
            }
            if(f>data[k+x])data[k+x]=f;
          }
        }
      }
    }
    // Shallow, bounded relief. Restriction clearances survive the roughening.
    for(let z=0,j=0;z<nz;z++)for(let y=0;y<ny;y++)for(let x=0;x<nx;x++,j++){
      if(Math.abs(data[j])>step*1.75)continue;
      data[j]+=step*(.19*Math.sin(x*.72+y*.31+z*.17)+.22*Math.sin(y*1.23+Math.sin(z*.78)+x*.29)+.075*Math.cos(z*2.71-x*1.5));
    }
    function field(p){
      const x=(p[0]-ox)/step,y=(p[1]-oy)/step,z=(p[2]-oz)/step;
      if(x<0||y<0||z<0||x>=nx-1||y>=ny-1||z>=nz-1)return -10;
      const i=x|0,j=y|0,k=z|0,tx=x-i,ty=y-j,tz=z-k;
      const base=i+j*nx+k*plane;
      const interp=n=>(1-tx)*data[n]+tx*data[n+1];
      const slice=n=>(1-ty)*interp(n)+ty*interp(n+nx);
      return slice(base)*(1-tz)+slice(base+plane)*tz;
    }
    function meshData(){
      const verts=[],faces=[],ids=new Int32Array(plane*2),shift=[1,nx,plane];
      const vs=[0,1,nx,nx+1,plane,plane+1,plane+nx,plane+nx+1];
      const crosses=[];
      for(let a=0;a<8;a++)for(let axis=0;axis<3;axis++)if(!(a&(1<<axis)))crosses.push([a,a+(1<<axis),axis]);
      for(let z=0;z<nz-1;z++)for(let y=0;y<ny-1;y++)for(let x=0;x<nx-1;x++){
        const j=x+nx*y+z*plane,start=data[j];
        if(start< -2.8*step&&data[j+1]<0&&data[j+nx]<0&&data[j+plane]<0&&data[j+plane+nx+1]<0&&data[j+nx+1]<0&&data[j+plane+1]<0&&data[j+plane+nx]<0)continue;
        const inside=start>0;
        let k=1;while(k<8&&(data[j+vs[k]]>0)===inside)k++;
        if(k===8)continue;
        let sx=0,sy=0,sz=0,n=0;
        for(const [a,b,axis] of crosses){
          const v=data[j+vs[a]],w=data[j+vs[b]];
          if((v>0)===(w>0))continue;
          const d=v/(v-w);
          sx+=(a&1)+(axis===0?d:0);sy+=((a>>1)&1)+(axis===1?d:0);sz+=(a>>2)+(axis===2?d:0);n++;
        }
        const id=verts.length/3;
        ids[j%ids.length]=id;
        verts.push(ox+step*(x+sx/n),oy+step*(y+sy/n),oz+step*(z+sz/n));
        for(let axis=0;axis<3;axis++){
          if((data[j+shift[axis]]>0)===inside)continue;
          const b=shift[(axis+1)%3],c=shift[(axis+2)%3];
          const v=ids[(j-b)%ids.length],w=ids[(j-b-c)%ids.length],u=ids[(j-c)%ids.length];
          if(inside)faces.push(id,v,w,id,w,u);else faces.push(id,u,w,id,w,v);
        }
      }
      return {verts,faces};
    }
    return {field,meshData,step};
  }
  return {create,volume,names,colors,dist,mag,unit,diff,add,dot,limit};
})();
if(typeof module==='object')module.exports=Network;

