'use strict';
const Clay=(()=>{
  const forms=[
    ['玉壶春',27,[4.25,4.96,6.98,8.68,9.23,8.93,7.94,6.34,4.58,3.34,2.91,3.12,4.11]],
    ['梅瓶',29,[4.7,5.19,5.33,5.62,6.11,6.86,7.71,8.37,8.87,8.7,7.29,3.09,3.04]],
    ['天球瓶',25,[4.47,6.38,8.34,9.47,9.78,9.42,8.34,6.37,3.39,2.46,2.4,2.42,2.54]],
    ['直筒',22,[5.87,6.67,6.76,6.78,6.77,6.71,6.65,6.63,6.66,6.76,6.95,7.18,7.41]],
    ['茶盏',10,[3.88,4,4.44,5.38,6.68,7.84,8.73,9.44,9.94,10.3,10.54,10.69,10.82]]
  ];
  const glazes=[
    ['月白','#f6f1db','#8db5ac','#163d40','#bd803a',.43],
    ['粉青','#aad5c6','#417f76','#134e4d','#d29741',.73],
    ['霁蓝','#244e80','#0d2449','#e3f4eb','#ebb667',.69],
    ['柿红','#be5134','#6a261b','#ffdec0','#f4bd69',.62],
    ['松石','#298986','#0c4d50','#f6eed5','#ebbc62',.8],
    ['乌金','#393336','#151418','#eecea0','#d5a345',.81]
  ];
  const motifs=['远山','竹影','飞鹤','海波','素面'];
  const clamp=(x,l,h)=>Math.max(l,Math.min(h,x));
  const N=108;
  function sample(arr,t){
    const p=clamp(t,0,1)*(arr.length-1),i=Math.floor(p),u=p-i;
    const b=arr[i],c=arr[i+1]??b;
    const m=((arr[i+1]??b)-(arr[i-1]??b))*.5,n=((arr[i+2]??c)-b)*.5;
    return (2*u+1)*(u-1)**2*b+(3-2*u)*u*u*c+u*(1-u)**2*m-u*u*(1-u)*n;
  }
  function make(form=0,glaze=0,motif=0){
    const [,height,nodes]=forms[form];
    return {form,height,profile:Array.from({length:N+1},(_,i)=>sample(nodes,i/N)),glaze,motif,mark:'陶然',seed:146};
  }
  function valid(a){
    return !!a&&Number.isInteger(a.form)&&!!forms[a.form]&&Number.isInteger(a.glaze)&&!!glazes[a.glaze]&&Number.isInteger(a.motif)&&!!motifs[a.motif]&&
      Number.isSafeInteger(a.seed)&&typeof a.mark==='string'&&Array.from(a.mark).length<=4&&
      Number.isFinite(a.height)&&a.height>=7&&a.height<=35&&Array.isArray(a.profile)&&a.profile.length===N+1&&
      a.profile.every(r=>Number.isFinite(r)&&r>=1.4&&r<=15);
  }
  function parse(source){
    const data=JSON.parse(source);
    if(data?.format!=='taoran-1'||!valid(data.vessel))throw new Error('无法识别这个陶器工程');
    const {form,height,profile,glaze,motif,mark,seed}=data.vessel;
    return {form,height,profile,glaze,motif,mark,seed};
  }
  function serialize(a){return JSON.stringify({format:'taoran-1',vessel:a});}
  function pull(profile,t,delta,width){
    const band=Math.max(4,width*N);
    const out=profile.map((r,i)=>{
      const f=(i-t*N)/band;
      const gain=Math.exp(-.5*f*f);
      return clamp(r+delta*gain,1.4,15);
    });
    // Soften folds only in the worked band and keep the original profile elsewhere.
    for(let j=0;j<3;j++){
      const q=out.slice();
      for(let i=1;i<N;i++){
        const w=Math.exp(-.25*((i-t*N)/band)**2);
        out[i]+=w*.25*(q[i-1]+q[i+1]-2*q[i]);
      }
    }
    return out;
  }
  function dims(a){
    const base=a.profile[0],foot=clamp(base*.85,1.2,12);
    return {foot,radius:Math.max(...a.profile),height:a.height,footH:.58,wall:.4};
  }
  // The section starts at the recessed foot, runs up the outside,
  // around a semicircular lip and down the inner wall to the floor.
  function section(a){
    const {foot,height,footH,wall}=dims(a),h=height-footH-wall/2;
    const rows=[];
    const row=(r,y,v,side)=>rows.push({r,y,v,side});
    row(0,.21,0,-1);row(foot-.45,.21,0,-1);row(foot-.32,.03,0,-1);
    row(foot-.24,0,0,-1);row(foot-.06,0,0,-1);row(foot,.06,0,-1);
    row(foot,.49,0,-1);row(foot+.055,.53,0,-1);
    row(a.profile[0],footH,0,-1);
    for(let i=0;i<=N;i++)row(a.profile[i],footH+h*i/N,i/N,1);
    const top=a.profile[N],lip=wall/2;
    for(let i=1;i<=12;i++){
      const q=i*Math.PI/12;
      row(top-lip+lip*Math.cos(q),height-lip+lip*Math.sin(q),1,1);
    }
    // Keep each inside radius paired with the outside at the same height,
    // including under a deep pinch. Duplicate the seams for independent UVs.
    const floor=Math.ceil(.45*N/h);
    for(let i=N;i>=floor;i--)row(a.profile[i]-wall,footH+h*i/N,i/N,0);
    const bottom=footH+h*floor/N;
    row(a.profile[floor]-wall-.23,bottom,0,0);row(0,bottom,0,0);
    return rows;
  }
  function mesh(a,segments=160,previous=null){
    const rows=section(a),count=rows.length*(segments+1);
    // Dragging changes positions and normals only while the ring count stays fixed.
    const reuse=previous?.segments===segments&&previous.side.length===count;
    const buffers=reuse?previous:{
      segments,pos:new Float32Array(count*3),normal:new Float32Array(count*3),
      uv:new Float32Array(count*2),side:new Float32Array(count),
      index:new (count<65536?Uint16Array:Uint32Array)((rows.length-4)*segments*6)
    };
    const {pos,normal,uv,side,index}=buffers;
    const sine=[],cosine=[];
    for(let i=0;i<=segments;i++){
      const angle=(i/segments-.5)*Math.PI*2;
      sine.push(i===0||i===segments?0:Math.sin(angle));cosine.push(Math.cos(angle));
    }
    let k=0;
    rows.forEach(({r,y,v,side:zone},j)=>{
      const after=rows[Math.min(rows.length-1,j+1)];
      // Both copies of a UV seam must share the same tangent, even on a flared rim.
      const left=rows[Math.max(0,j-(j>0&&rows[j-1].side!==zone?2:1))];
      const right=zone!==after.side?rows[j+2]:after;
      const l=Math.hypot(r-left.r,y-left.y)||1,h=Math.hypot(right.r-r,right.y-y)||1;
      const dx=(r-left.r)/l+(right.r-r)/h,dy=(y-left.y)/l+(right.y-y)/h;
      const len=Math.hypot(dx,dy)||1;
      for(let i=0;i<=segments;i++){
        const n=j*(segments+1)+i,s=sine[i],c=cosine[i];
        pos[n*3]=s*r;pos[n*3+1]=y;pos[n*3+2]=c*r;
        normal[n*3]=dy*s/len;normal[n*3+1]=-dx/len;normal[n*3+2]=dy*c/len;
        if(reuse)continue;
        uv[n*2]=i/segments;uv[n*2+1]=v;side[n]=zone;
        if(i===segments||j===rows.length-1||zone!==after.side)continue;
        const b=n+segments+1;
        if(r>0){index[k++]=n;index[k++]=n+1;index[k++]=b;}
        if(after.r>0){index[k++]=n+1;index[k++]=b+1;index[k++]=b;}
      }
    });
    return buffers;
  }
  function journal(init){
    let now=init;
    const past=[],future=[];
    function change(next){
      if(!valid(next)||JSON.stringify(next)===JSON.stringify(now))return false;
      past.push(now);if(past.length>60)past.shift();
      now=next;future.length=0;return true;
    }
    return {get value(){return now;},get canUndo(){return past.length>0;},get canRedo(){return future.length>0;},change,
      undo(){if(past.length){future.push(now);now=past.pop();}return now;},
      redo(){if(future.length){past.push(now);now=future.pop();}return now;}
    };
  }
  return {forms,glazes,motifs,N,make,pull,sample,section,dims,mesh,valid,journal,clamp,parse,serialize};
})();
if(typeof module!=='undefined')module.exports=Clay;
