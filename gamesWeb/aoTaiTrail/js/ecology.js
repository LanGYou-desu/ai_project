'use strict';
// Local metres. The DEM samples are points, WorldCover samples are cells.
const ecology=(()=>{
  const cells=typeof module==='object'?require('./cover'):coverCells;
  const H=typeof module==='object'?require('./engine').height:height;
  const cellX=30.82*.3,cellZ=25.67*.3;
  const row=x=>(x/30.82+160)/.3, col=z=>(1530-z/25.67)/.3;
  function cover(x,z){
    const a=Math.floor(row(x)),b=Math.floor(col(z));
    return a<0||a>=2187||b<0||b>=6720?0:cells[a*6720+b];
  }
  function smooth(a,b,x){const t=Math.max(0,Math.min(1,(x-a)/(b-a)));return t*t*(3-2*t)}
  function hash(x,z){
    let a=Math.imul(x,1597334677)^Math.imul(z,3812015801);
    a=Math.imul(a^(a>>>16),2246822519);
    return ((a^(a>>>13))>>>0)/4294967296;
  }
  function noise(x,z){
    const i=Math.floor(x),j=Math.floor(z),s=smooth(0,1,x-i),t=smooth(0,1,z-j);
    return (hash(i,j)*(1-s)+hash(i+1,j)*s)*(1-t)+(hash(i,j+1)*(1-s)+hash(i+1,j+1)*s)*t;
  }
  // Density in stems per hectare, actual height in metres. A continuous
  // transition between fir, larch and windswept timberline on wooded pixels.
  function stand(h,u){
    const fir=1-smooth(2780,3090,h),exposure=smooth(3180,3520,h);
    return {
      density:(494+662*fir)*(1-.65*exposure)*(1-smooth(3470,3600,h)),
      h:(8+4*u+fir*(2+4*u))*(1-exposure)+(1.65+2.3*u)*exposure,
      fir,exposure
    };
  }
  function patch(x,z){
    const h=H(x,z),c=cover(x,z);
    if(!c||c===80)return {c,h,grass:0,shrub:0,stone:0};
    const slope=Math.hypot(H(x+4,z)-H(x-4,z),H(x,z+4)-H(x,z-4))/8;
    const n=noise(x*.053,z*.053)*.64+noise(x*.248,z*.248)*.36;
    const stone=c===60?.91:Math.min(1,.035+.82*smooth(.57,.81,n)+.46*smooth(.3,.88,slope)+.36*smooth(3610,3760,h));
    const shrub=(1-stone)*smooth(.45,.74,noise(x*.11+11,z*.11))*(1-smooth(3500,3710,h));
    const grass=(1-stone)*(c===10?.41:.94)*(1-.72*shrub)*(.59+.41*noise(z*.32,x*.32));
    const blade=c===10?.19:.17+.30*smooth(.25,.75,noise(x*.09,z*.09));
    return {c,h,grass,shrub,stone,blade};
  }
  // Use the measured water pixels, not circles around the chapter goal.
  const tarns=[
    {name:'大爷海',a:2738.85,b:154.05,level:3594.6},
    {name:'二爷海',a:2743.05,b:170.7,level:3646.4}
  ].map(l=>({...l,x:(l.b-160)*30.82,z:(2760-l.a)*25.67}));
  const vistas=[
    ['冷杉林缘',2486,317,0,3],
    ['太白红杉林',2495,238,0,4],
    ['风剪林线',2697,228,.08,5],
    ['大爷海',2739,156,-1.66,5],
    ['二爷海',2743,169,1.55,5]
  ].map(([name,a,b,yaw,i])=>({name,x:(b-160)*30.82,z:(2760-a)*25.67,yaw,i}));
  return {cover,stand,patch,noise,hash,smooth,cellX,cellZ,row,col,tarns,vistas};
})();
if(typeof module==='object')module.exports=ecology;

