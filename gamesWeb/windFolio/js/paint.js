/* Pixel primitives, reusable sprites and cached islands. Everything is drawn at game resolution. */
'use strict';
const Paint=(()=>{
  const {cos,sin,PI,round,floor}=Math, TAU=2*PI;
  const canvas=document.querySelector('#scene'), cache=new Map(), maps=new Map();
  let c=canvas.getContext('2d'),W,H,ox,oy,T,night=0,scenic=false,zoom=1;
  function view(clean,scale=1){
    scenic=clean;
    if(zoom!==scale){zoom=scale;resize()}
  }
  const ink='#26304b',gold='#ffcf58',snow='#fffbe1',wood='#94503a';
  function resize(){
    // Camera units describe the field of view, never the resolution of the display.
    const scale=Math.max(1.14,Math.min(innerWidth/872,innerHeight/490))*zoom;
    W=round(innerWidth/scale);H=round(innerHeight/scale);
    const ratio=Math.min(window.devicePixelRatio||1,7680/innerWidth,4320/innerHeight);
    canvas.width=round(innerWidth*ratio);canvas.height=round(innerHeight*ratio);
    c.setTransform(canvas.width/W,0,0,canvas.height/H,0,0);
    c.imageSmoothingEnabled=false;
    cache.clear();
  }
  resize();addEventListener('resize',resize);
  function box(x,y,w,h,col){c.fillStyle=col;c.fillRect(round(x),round(y),round(w),round(h))}
  function oval(x,y,a,b,col){
    for(let j=-b;j<=b;j++){const r=round(a*Math.sqrt(1-j*j/(b*b)));box(x-r,y+j,2*r+1,1,col)}
  }
  function line(x,y,X,Y,col,w=1){
    const d=Math.max(1,Math.ceil(Math.max(Math.abs(x-X),Math.abs(y-Y))));
    for(let i=0;i<=d;i++)box(x+(X-x)*i/d,y+(Y-y)*i/d,w,w,col);
  }
  function star(x,y,col,r=3){box(x-r,y,r*2+1,1,col);box(x,y-r,1,2*r+1,col);box(x-1,y-1,3,3,col)}
  function glow(x,y,r,color){
    const g=c.createRadialGradient(x,y,0,x,y,r);
    g.addColorStop(0,color);g.addColorStop(1,'transparent');box(x-r,y-r,r*2,r*2,g);
  }
  function layer(w,h,fn){
    const old=c,el=document.createElement('canvas');el.width=w;el.height=h;
    c=el.getContext('2d');fn();c=old;return el;
  }
  // Draw the raised surfaces and side faces at half-unit precision.
  function stamp(key,x,y,fn){
    if(!cache.has(key))cache.set(key,layer(120,120,()=>{c.translate(60,100);fn()}));
    c.drawImage(cache.get(key),round(x)-30,round(y)-50,60,60);
  }
  function facet(color,...coords){
    c.beginPath();
    for(let i=0;i<coords.length;i+=2)c.lineTo(coords[i],coords[i+1]);
    c.closePath();c.fillStyle=color;c.fill();
  }
  function relic(open){
    oval(4,0,26,7,'#43213652');oval(0,-1,20,5,'#43213689');
    facet('#42243a',-21,-21,-15,-30,20,-30,23,-23,23,-6,15,2,-21,2);
    facet('#803c31',15,-17,21,-23,21,-7,15,-1);
    box(-19,-18,33,18,'#713328');box(-18,-15,31,5,'#b4562b');box(-18,-9,31,6,'#934226');
    for(const x of [-18,8]){box(x,-17,4,16,'#d59033');box(x,-17,1,15,snow)}
    facet(open?ink:'#d98437',-20,-18,-14,-28,18,-28,14,-18);
    if(!open){
      box(-19,-20,34,4,'#ac4725');
      for(const x of [-18,8]){facet(gold,x,-16,x,-21,x+6,-29,x+10,-29,x+4,-20,x+4,-16);box(x+3,-26,4,2,snow)}
    }
    box(-20,-16,35,3,gold);box(-19,-16,31,1,snow);
    box(-7,-16,9,9,ink);box(-6,-15,7,7,gold);box(-4,-14,3,4,ink);
  }
  function pillar(a,on){
    const gem=on?'#73ffec':gold,edge='#533341';
    oval(6,-1,30,9,'#41244459');oval(0,-2,23,7,'#3016346b');
    for(let i=0;i<3;i++){
      const r=26-i*5,y=-7-i*7;
      oval(0,y+3,r,8,edge);oval(0,y+1,r-1,8,'#a76746');
      oval(0,y-1,r-1,7,'#f4bb73');oval(0,y-3,r-1,7,'#ffe6a2');
      oval(1,y-3,r-5,5,i===2?ink:'#a76746');
      for(let x=-r+6;x<r-3;x+=10)box(x,y+5,2,4,edge);
    }
    facet(edge,-12,-26,-14,-64,0,-81,14,-64,12,-26,0,-22);
    facet('#a55d37',0,-76,12,-63,10,-28,0,-24);
    facet('#ffe5a3',0,-76,-12,-63,-10,-28,0,-24);
    facet(ink,-8,-60,0,-70,8,-60,7,-32,0,-29,-7,-32);
    facet(a.roof,0,-66,6,-58,5,-33,0,-31);
    facet(gem,0,-61,6,-51,0,-39,-6,-51);
    facet(snow,0,-60,0,-46,-4,-51);
    box(-1,-38,3,5,gem);star(0,-72,snow,3);
  }
  // Each town has a dedicated landscape. Each outer sheet holds four islets.
  const images=Array.from({length:12},(_,i)=>{
    const el=new Image();el.src='assets/'+(i?'land'+i:'chart0')+'.webp';return el;
  });
  const market=new Image();
  market.onload=()=>maps.delete(0);
  market.src='assets/land0.webp';

  // Register the detailed market against the original coast using the mill,
  // bakery, mosaic, tree trunks and cottage doors as texture coordinates.
  function marketLayer(){
    const xs=[0,185,390,570,765,950,1090,1250,1390,1536];
    const ys=[0,145,245,425,525,655,832,985,1024];
    const grid=[
      [266,163,382,169,521,165,641,167,768,180,892,184,974,179,1078,188,1160,176,1253,175],
      [269,264,385,262,520,271,640,267,769,269,892,281,976,286,1075,281,1165,282,1258,274],
      [269,328,387,319,521,345,647,343,772,340,892,346,976,349,1072,349,1164,347,1258,344],
      [269,439,385,436,518,465,642,458,766,472,889,466,973,470,1071,471,1155,464,1253,469],
      [269,513,388,523,514,535,636,536,760,536,887,536,973,538,1073,535,1162,535,1251,531],
      [263,620,390,630,522,626,639,633,765,635,885,622,972,627,1065,625,1159,623,1254,621],
      [265,748,385,757,520,749,642,755,760,755,880,757,970,741,1070,752,1180,768,1270,755],
      [269,850,388,846,520,858,639,857,762,855,884,850,975,851,1084,856,1185,852,1272,846],
      [269,877,389,871,521,882,639,882,763,878,884,877,975,879,1086,881,1186,877,1273,872]
    ];
    const tiles=layer(1536,1024,()=>{
      c.drawImage(market,0,0);
      c.globalCompositeOperation='destination-in';
      for(const horizontal of [true,false]){
        const g=c.createLinearGradient(0,0,horizontal?1536:0,horizontal?0:1024);
        for(const f of [0,.012,.988,1])g.addColorStop(f,f===0||f===1?'transparent':'#fff');
        c.fillStyle=g;c.fillRect(0,0,1536,1024);
      }
    });
    // Two affine triangles per cell. A tiny overlap prevents alpha cracks.
    function triangle(i,j,d){
      const x=xs[i],y=ys[j],k=2*i;
      const a=grid[j][k],b=grid[j][k+1];
      const u=grid[j][k+d*2]-a,v=grid[j][k+1+d*2]-b;
      const s=grid[j+d][k]-a,t=grid[j+d][k+1]-b;
      const dx=xs[i+d]-x,dy=ys[j+d]-y;
      c.save();c.translate(a,b);c.transform(u/dx,v/dx,s/dy,t/dy,0,0);
      c.beginPath();c.moveTo(-d,-d);c.lineTo(dx+2*d,-d);c.lineTo(-d,dy+2*d);c.closePath();c.clip();
      c.drawImage(tiles,-x,-y);c.restore();
    }
    for(let j=1;j<ys.length;j++)for(let i=1;i<xs.length;i++){
      triangle(i-1,j-1,1);triangle(i,j,-1);
    }
  }
  function coast(l){
    if(maps.has(l.i))return maps.get(l.i);
    const img=images[l.chart];
    if(!img.naturalWidth)return null;
    const xs=l.outline.map(q=>(q.x-l.base.x)/l.scale);
    const ys=l.outline.map(q=>(q.y-l.base.y)/l.scale);
    const margin=l.i>8?3:36;
    const x0=Math.floor(Math.min(...xs))-margin,y0=Math.floor(Math.min(...ys))-margin;
    const w=Math.ceil(Math.max(...xs))+margin-x0,h=Math.ceil(Math.max(...ys))+margin-y0;
    const art=layer(w,h,()=>{
      c.translate(-x0,-y0);
      c.imageSmoothingEnabled=false;
      c.beginPath();xs.forEach((x,j)=>c.lineTo(round(x),round(ys[j])));c.closePath();
      c.lineJoin='round';c.lineWidth=margin*2;c.stroke();c.fill();
      c.globalCompositeOperation='source-in';
      c.drawImage(img,0,0);
    });
    // Preserve the coast at its native sample rate even on lower-density displays.
    const detail=l.i===0&&market.naturalWidth?layer(1536,1080,()=>{
      c.scale(1.5,1.5);c.translate(-256,-160);
      c.imageSmoothingEnabled=false;
      marketLayer();
    }):null;
    const item={art,origin:l.pos(x0,y0),scale:l.scale,detail,x0,y0};
    if(maps.size>=4)maps.delete(maps.keys().next().value);
    maps.set(l.i,item);return item;
  }
  // One texel-to-world transform for each landscape, its actors and its foreground.
  function grid(m,detail=false){
    const sx=canvas.width/W,sy=canvas.height/H;
    const x=round((m.origin.x-ox)*sx)/sx,y=round((m.origin.y-oy)*sy)/sy;
    if(!detail)return {x,y,unit:m.scale};
    return {x:x+(256-m.x0)*m.scale,y:y+(160-m.y0)*m.scale,unit:m.scale/1.5};
  }
  function texture(img,g,u=0,v=0,flip=false){
    c.save();
    c.translate(g.x+u*g.unit,g.y+v*g.unit);
    c.scale(flip?-g.unit:g.unit,g.unit);
    // Near 1:1 a fractional camera pixel should not soften the entire scene.
    c.imageSmoothingEnabled=g.unit*canvas.width/W<.94;
    c.drawImage(img,0,0);c.restore();
  }
  function scenery(l,m){
    texture(m.art,grid(m));
    if(m.detail)texture(m.detail,grid(m,true));
  }
  function actorGrid(level,x,y){
    const m=level&&maps.get(level.i);
    if(!m)return {x:0,y:0,unit:1};
    if(m.detail){
      const g=grid(m,true);
      if(x>=g.x&&x<g.x+m.detail.width*g.unit&&y>=g.y&&y<g.y+m.detail.height*g.unit)return g;
    }
    return grid(m);
  }
  function foreground(l,m,p,draw){
    for(const mask of l.front){
      const {shape,depth,minX,maxX,minY,maxY}=mask;
      if(maxX<ox||minX>ox+W||maxY<oy||minY>oy+H)continue;
      // The background already contains these objects. Only composite again
      // when a character or prop can actually be behind this silhouette.
      const overlaps=(x,y)=>y<depth&&x>minX-22&&x<maxX+22&&y>=minY-5&&y<=maxY+52;
      if(!overlaps(p.x,p.y)&&!overlaps(p.x-25,p.y+5)&&!overlaps(p.x+25,p.y+5)
          &&!l.locals.some(t=>overlaps(t.x,t.y))
          &&!Sea.sites.some(t=>t.land===l.i&&overlaps(t.x,t.y)))continue;
      draw.push([depth-oy,()=>{
        c.save();c.beginPath();
        for(const q of shape)c.lineTo(q.x-ox,q.y-oy);
        c.closePath();c.clip();
        // Retain the player's silhouette when a canopy covers most of the body.
        if(Nav.inside(mask,p.x,p.y-16))c.globalAlpha=.48;
        scenery(l,m);c.restore();
      }]);
    }
  }
  function settlement(a,p,draw,lamps,visible){
    const l=a.level,m=coast(l);
    if(!m)return;
    scenery(l,m);foreground(l,m,p,draw);
    for(const t of l.lamps)if(visible(t.x-ox,t.y-oy))lamps.push([t.x-ox,t.y-oy]);
    for(const t of l.locals){
      const u=t.x-ox,v=t.y-oy;
      if(visible(u,v))draw.push([v,()=>person(u,v,t.id,false,t.x>l.x?-1:1,40,l)]);
    }
    for(const d of l.docks){
      const x=d.x-ox,y=d.y-oy;
      if(!visible(x,y))continue;
      const j=y-21+sin(T*3)*2;
      if(scenic){if(p.heat==='port'&&a.i===0)lamps.push([x,j]);continue}
      oval(x,j,8,8,ink);oval(x,j-1,7,7,'#1b6480');
      box(x-5,j+1,11,1,snow);box(x-3,j+2,7,1,snow);
      for(let i=0;i<5;i++)box(x,j-5+i,1+i,1,gold);
      box(x-1,j-4,1,4,snow);
      if(p.heat==='port'&&a.i===0){glow(x,j,35,'#ffbf4ab5');star(x+10,j-6,gold,4);lamps.push([x,j])}
    }
    if(a.i===0&&p.heat==='window'){
      const pane=l.pos(1031,359);glow(pane.x-ox,pane.y-oy,26,'#ffbc4bcc');
      star(pane.x-ox,pane.y-oy+sin(T*3)*3,snow,4);
    }
    // Drifting chimney smoke, steam, spray, fireflies, petals and snow.
    if(!a.i||a.i===4||a.i===5){
      const q=l.pos(...[[1074,286],null,null,null,[1026,143],[834,43]][a.i]);
      for(let j=0;j<10;j++){
        const u=(T*.32+j*.1)%1;
        oval(q.x-ox+u*19+sin(u*6)*4,q.y-oy-u*43,round(2+u*6),round(2+u*4),'rgba(255,246,225,'+(.4-u*.4)+')');
      }
    }
    if(a.i===0||a.i===1||a.i===8){
      const falls=a.i===0?[[1157,62],[1249,229]]:a.i===1?[[639,386],[990,386],[249,194]]:[[378,248],[397,374]];
      for(const [x,y] of falls){
        const q=l.pos(x,y);
        for(let k=0;k<28;k++){
          const u=(T*1.8+k*.133)%1;
          box(q.x-ox+sin(k*38)*11,q.y-oy+u*31,1,2+u*4,'#d2ffff90');
        }
      }
    }
    if(a.i===3||a.i===6||a.i===5||a.i===7||a.i===8){
      for(let k=0;k<125;k++){
        const x=a.x-ox+(k*171+T*13)%800-400,y=a.y-oy+(k*123+T*(a.i===6?-6:12)+60000)%510-255;
        const col=['','','','#ffb5cb','','#fffdff','#82fff9','#ff8744','#ead2ff'][a.i];
        box(x+sin(k+T)*6,y,2,2,col);
        if(a.i===6||a.i===8)glow(x+sin(k+T)*6,y,8,col+'77');
      }
    }
  }
  // Every frame is registered to its supporting foot instead of the centre of its cell.
  const cast=new Image();cast.src='assets/overhead.webp';
  const feet=[[166,291],[476,301],[790,289],[1104,300],[169,589],[483,590],[782,584],[1112,561],
    [151,914],[472,921],[775,916],[1102,918],[158,1231],[467,1234],[779,1232],[1099,1231]];
  function sprite(n,x,y,size,mirror,g){
    if(!cast.naturalWidth)return;
    const sx=round(n%4*313.5),sy=round((n>>2)*313.5);
    // Cache a frame in map pixels. A higher screen DPR enlarges the whole scene equally.
    const px=round(size/g.unit),key='sprite'+n+'-'+px;
    if(!cache.has(key))cache.set(key,layer(px,px,()=>{
      const sample=layer(px*2,px*2,()=>c.drawImage(cast,sx,sy,313,313,0,0,px*2,px*2));
      c.drawImage(sample,0,0,px,px);
    }));
    const [fx,fy]=feet[n];
    const u=round((x-g.x)/g.unit),v=round((y-g.y)/g.unit);
    texture(cache.get(key),g,u-(mirror?-1:1)*round((fx-sx)*px/313),v-round((fy-sy)*px/313),mirror);
  }
  function person(x,y,id,walk,face,size=45,level){
    const frame=walk?floor(T*9)%4:0;
    const pose=face===2?2:face===0?0:4;
    const g=actorGrid(level,x,y),r=size*.255;
    const u=round((x-g.x)/g.unit),v=round((y-g.y)/g.unit);
    const pad=round(size/2/g.unit),key='shadow'+pad;
    if(!cache.has(key))cache.set(key,layer(2*pad,2*pad,()=>{
      c.translate(pad,pad);c.scale(1/g.unit,1/g.unit);
      c.fillStyle='#3921394d';c.beginPath();c.ellipse(3,1,r+2,r*.4,0,0,TAU);c.fill();
      c.fillStyle='#23183480';c.beginPath();c.ellipse(0,0,r*.78,r*.24,0,0,TAU);c.fill();
    }));
    texture(cache.get(key),g,u-pad,v-pad);
    sprite(id?id+7:pose+frame%2,x,y,size,face===-1,g);
  }
  function pet(x,y,level){
    const g=actorGrid(level,x,y);
    oval(x,y,7,2,'#281e4255');sprite(sin(T*7)>.45?7:6,x,y-1+sin(T*4)*2,25,false,g);
  }
  // Painted at two texels per world unit, with the hull's waterline at (0,0).
  function cutter(){
    const tar='#241f38',bronze='#af622f',rim='#fbc875',cream='#fff5d3',red='#b22d42';
    c.translate(68,126);
    const rope=(x,y,u,v)=>line(x,y,u,v,'#613836',1);
    // Rigging and the boom, visible through the gap between sails.
    for(const x of [-48,53])rope(-5,-99,x,-23);
    line(-8,-21,55,-33,tar,4);line(-8,-21,54,-33,rim,2);
    box(-9,-106,7,98,tar);box(-7,-106,4,98,bronze);box(-7,-106,1,98,rim);
    oval(-6,-107,4,4,tar);oval(-6,-107,3,3,rim);box(-7,-109,2,2,cream);
    // The smaller, red headsail.
    for(let j=0;j<60;j++){
      const x=-13-round(j*.58+4*sin(j*.054)),w=-11-x,y=-89+j;
      box(x-2,y,w+3,1,tar);
      box(x,y,w,1,j>55?bronze:'#941f39');
      box(x,y,round(w*.69),1,j>55?rim:j<51?'#e3483e':red);
      box(x,y,2,1,j<52?'#fc8a4d':cream);
      if(j===49||j===55)box(x,y,w,1,rim);
    }
    // Curved panels of the mainsail.
    for(let j=0;j<68;j++){
      const y=-98+j,u=j/68,bow=round(sin(u*PI)*7);
      const x=-3+bow,w=4+round(Math.sqrt(u)*39);
      box(x-2,y,w+4,1,tar);
      box(x,y,w,1,j<3||j>64?bronze:j>56?red:'#d19263');
      if(j<3||j>64)continue;
      box(x+1,y,w-4,1,j>56?'#e84e3c':'#ffe2a0');
      box(x+2,y,round((w-6)*.8),1,j>56?'#ff854f':cream);
      box(x+w-5,y,1,1,rim);
      if(j===54||j===57)box(x,y,w,1,bronze);
      if(j===55)box(x,y,w,1,cream);
    }
    // Eight-point wind rose in lacquer, a turquoise cabochon at its centre.
    facet(red,20,-79,23,-68,33,-65,23,-62,20,-51,17,-62,8,-65,17,-68);
    oval(20,-65,6,6,bronze);oval(20,-65,5,5,rim);oval(20,-65,4,4,tar);
    oval(20,-65,3,3,'#39b9ba');box(18,-67,2,2,cream);
    for(const dx of [-1,1])for(const dy of [-1,1])box(20+dx*6,-65+dy*6,2,2,bronze);
    // Stern cabin, glass lantern, hull and rails.
    box(-43,-31,21,15,tar);box(-40,-28,16,8,'#86452e');
    for(const x of [-39,-31]){box(x,-27,5,5,rim);box(x,-27,3,3,cream)}
    facet(tar,-49,-28,-41,-38,-24,-38,-17,-28);
    facet('#37618b',-46,-30,-40,-36,-25,-36,-21,-30);
    box(-41,-36,15,2,'#76cee2');
    facet(tar,-53,-24,-28,-18,10,-15,46,-23,56,-32,60,-30,48,-7,26,0,-28,0,-45,-7);
    facet('#88402d',-49,-21,-19,-16,18,-14,52,-23,45,-9,24,-3,-28,-3,-43,-9);
    facet('#cc6c35',-48,-21,0,-14,49,-19,42,-13,-17,-9,-41,-12);
    for(let x=-42;x<=46;x++){
      const y=-14-round(x*x*.0039);
      box(x,y,1,2,tar);box(x,y-3,1,3,rim);box(x,y-3,1,1,cream);
      if(x%10===0){box(x,y-7,2,5,tar);box(x,y-7,2,2,gold)}
      if((x+36)%12===0){oval(x,y+5,3,3,bronze);oval(x,y+5,2,2,tar);box(x,y+4,1,1,'#8cffff')}
    }
    line(40,-19,55,-31,rim,2);star(55,-30,gold,4);star(55,-31,snow,2);
    box(-5,-28,4,7,tar);box(-5,-27,3,4,cream);
  }
  function boat(x,y,dir){
    if(!cache.has('cutter'))cache.set('cutter',layer(136,132,cutter));
    c.save();c.translate(round(x),round(y+sin(T*4)));if(dir<0)c.scale(-1,1);
    oval(2,1,29,5,'#002c538c');
    for(let k=0;k<10;k++){
      const u=sin(k+T*4);
      box(-14+u*6,2+k*2,27-k*2,1,k%3?'#f6e1a35e':'#182e5d7a');
    }
    c.drawImage(cache.get('cutter'),-34,-63,68,66);
    for(let j=0;j<20;j++){
      const y=-52+sin(T*5-j*.34)*1.45+j*.13,h=j>13?5-(j-13)*.52:5;
      box(-4-j,y-1,1,h+2,'#6b2332');box(-4-j,y,1,h,j%9<6?'#fa4739':'#be2334');box(-4-j,y,1,1,'#ffab67');
    }
    for(let k=0;k<12;k++)box(-23+k*4,1+sin(T*4+k)*1.4-k%2,3,1,k%3?'#85ecfa':'#fffac7');
    c.restore();
  }
  function wake(x,y,dx,dy,large){
    const len=Math.hypot(dx,dy);
    if(!len)return;
    const ux=dx/len,uy=dy/len;
    for(let k=0;k<68;k++){
      const f=(k*.137+T*1.66)%1,dist=f*(large?101:77),side=(k%2?1:-1)*((large?21:7)+Math.sqrt(f)*20+sin(k*32)*5);
      const u=x-ux*dist-uy*side,v=y-uy*dist+ux*side*.64;
      box(u,v,2+4*(1-f),k%3?1:2,f>.72?'#abe3ee55':k%4?'#99edfac4':'#ffffee');
    }
  }
  function manta(x,y,z){
    c.save();c.translate(round(x),round(y));c.scale(z,z);
    for(let i=-64;i<=64;i++){
      const q=Math.abs(i)/64,r=round(12*Math.cos(q*PI*.92)-11+sin(T*2)*q*6);
      const h=round((1-q)*23);
      box(i,r,1,h+2,'#142958');box(i,r+1,1,h,'#325195');
      box(i,r+2,1,2,'#7aceef');box(i,r+h-2,1,1,gold);
      if(i%9===0)box(i,r+5,1,2,snow);
    }
    for(let i=0;i<37;i++)box(sin(i*.12+T*2)*i*.25,22+i,2,1,'#263264');
    star(0,10,gold,6);c.restore();
  }
  function creature(i,x,y,size=1){
    c.save();c.translate(round(x),round(y+sin(T*2)*2));c.scale(size,size);
    oval(0,5,61,18,'#00265966');
    for(let k=0;k<20;k++){
      const a=k*TAU/20,drift=sin(k*2+T*3)*3;
      box(61*cos(a)+drift,6+17*sin(a),5+drift,1,'#aaeff7a1');
    }
    if(i===0){
      // Raised flukes, an ivory pleated throat and a constellation worked in gold.
      c.save();c.translate(-36,round(-6+sin(T*3)*2));
      facet(ink,10,0,-2,-3,-12,-20,-27,-26,-23,-13,-18,-9,-32,-8,-24,0,-12,3,-6,1,9,11);
      facet('#4379be',10,2,-4,-2,-14,-19,-25,-24,-21,-14,-12,-7,-28,-7,-20,0,-10,1,-6,-1,8,8);
      line(-24,-23,-12,-10,'#92e7ef',2);line(-25,-5,-13,0,'#72d6e8',2);
      c.restore();
      oval(6,-5,46,23,ink);oval(6,-5,45,22,'#23447c');
      oval(10,-7,41,20,'#315da1');oval(15,-11,34,16,'#4581c9');
      oval(13,-19,25,7,'#599cd8');oval(18,-21,15,3,'#84cce9');
      oval(13,7,34,10,'#b78676');oval(14,7,32,9,'#f0ca91');
      oval(20,6,26,8,'#ffefc2');
      for(let n=0;n<7;n++)line(6+n*6,7,3+n*6,15-Math.abs(3-n),'#cb996d');
      oval(10,-2,40,10,'#274678');oval(9,-4,40,10,'#386ab2');
      for(let k=0;k<24;k++){
        const a=k*2.27;
        box(-9+sin(a)*19,-9+cos(k*4.2)*7,1+k%2,1,'#8bd8eb');
      }
      for(let k=0;k<4;k++){
        line(-17+9*k,-14+k%2*5,-8+9*k,-9-k%2*5,'#ffd681');
        star(-17+9*k,-14+k%2*5,snow,2);
      }
      star(19,-14,gold,5);star(19,-14,snow,3);
      oval(33,-3,5,5,'#fff1bc');oval(33,-3,4,5,ink);box(33,-5,2,2,snow);box(31,-1,2,2,'#4269ac');
      box(34,5,12,1,ink);line(45,5,50,1,ink);
      c.save();c.translate(-6,8);c.rotate(sin(T*3)*.1);
      facet(ink,1,-5,-14,-5,-33,3,-42,12,-27,13,-11,8);
      facet('#4887c9',0,-4,-13,-4,-32,4,-39,11,-27,11,-11,6);
      line(-37,10,-18,4,'#90e4f8',2);star(-14,1,gold,2);c.restore();
      for(let n=0;n<20;n++){
        const u=(n*.05+T)%1;
        box(-7+u*(n%2?1:-1)*n,-26-u*65*(1-u),2,3,'#dbffff');
      }
    }else if(i===1){
      for(let k=0;k<=65;k++){
        const u=k*.09+T*.6,X=cos(u)*45,Y=sin(u)*27,r=4+floor(k*.09);
        oval(X,Y,r+1,r+1,ink);oval(X,Y,r,r,'#36b5a7');oval(X,Y-4,r>>1,3,gold);
        if(k===65){
          oval(X,Y,15,11,ink);oval(X,Y,14,10,'#3fba9b');
          for(const d of [-1,1]){
            line(X+6*d,Y-7,X+17*d,Y-20,gold,3);box(X+6*d,Y,3,4,snow);
            line(X+d*8,Y+7,X+d*21,Y+13,gold);
          }
        }
      }
    }else{
      for(const d of [-1,1])oval(-4,19*d,36,9,'#559082');
      oval(39,2,18,11,'#305b6c');oval(39,0,17,10,'#76bf91');box(47,-3,3,4,ink);
      oval(-7,-2,41,23,ink);oval(-7,-4,41,22,'#96703c');oval(-7,-8,39,20,'#e1b658');
      for(let k=-2;k<=2;k++)oval(k*14-7,-4,6,9,'#98664d');
      for(let j=-1;j<=1;j++){
        const u=j*14-7,v=-31+(j?7:0);
        box(u-6,v,13,16,'#f4d6a5');oval(u,v,7,6,'#307abb');
        box(u-1,v+5,3,6,ink);star(u,v-7,gold,2);
      }
    }
    c.restore();
  }
  function arena(h){
    T=h.t;ox=0;oy=T*19;waves();box(0,0,W,H,'#09235360');
    c.save();c.translate(round(W/2),round(H/2)+8);
    const s=Math.min(W/242,H/269);c.scale(s,s);
    for(let k=0;k<120;k++)box(cos(k*TAU/120)*109,sin(k*TAU/120)*109,2,2,'#97fff3');
    creature(h.index,0,0,.74);
    const a=Trials.ring(h);
    glow(a.x,a.y,24,'#ffde55');
    for(let i=0;i<26;i++)box(a.x+cos(i*.242+T)*14,a.y+sin(i*.242+T)*14,2,2,gold);
    star(a.x,a.y,snow,6);
    for(const b of h.shots){
      oval(b.x,b.y,6,6,'#7d2352');oval(b.x,b.y,5,5,'#ff3042');star(b.x,b.y,snow,2);
    }
    c.globalAlpha=h.immune>0&&sin(T*22)<0?.36:1;
    c.translate(round(h.x),round(h.y));c.scale(.5,.5);boat(0,11,1);
    c.restore();
  }
  // A repeating field with independent frequencies for the deep swells and the
  // broken lines of foam. The underlying colours never move with the camera.
  let seaTile;
  function seaBed(){
    if(seaTile)return seaTile;
    seaTile=layer(768,512,()=>{
      const surface=c.createImageData(768,512),pixels=surface.data;
      const palette=[[8,80,133],[6,94,149],[6,105,158],[5,114,165],[3,123,171],[2,130,174],[3,137,175],[4,145,179],[7,152,181],[11,161,183],[19,172,190],[26,180,199],[35,188,201]];
      for(let row=0;row<512;row++){
        const y=TAU*row/512;
        for(let x=0;x<768;x++){
          const u=x*TAU/768,v=y+.048*sin(5*u+3*y)+.021*sin(15*u-7*y)+.008*sin(41*u+y);
          const swell=sin(u+v)+.72*sin(2*v-2*u)+.54*sin(3*u+5*v)+.38*sin(11*v-u);
          const ridge=sin(6*u+17*v)+.6*sin(13*u-21*v)+.47*sin(26*v+3*u);
          const band=round(5+2.1*swell+.58*ridge+(ridge>1.75?1.2:0));
          const rgb=palette[Math.max(0,Math.min(band,palette.length-1))],ix=(row*768+x)*4;
          pixels[ix]=rgb[0];pixels[ix+1]=rgb[1];pixels[ix+2]=rgb[2];pixels[ix+3]=255;
        }
      }
      c.putImageData(surface,0,0);
    });
    return seaTile;
  }
  // A low-resolution turquoise shelf blends the baked foam into the open
  // sea. Only the shelf has a soft edge, the island art stays pixel sharp.
  const shelves=new Map();
  function shallows(){
    for(const a of Sea.lands){
      const l=a.level,x=l.base.x-ox,y=l.base.y-oy;
      if(x>W+130||y>H+130||x+l.width<-130||y+l.height<-130)continue;
      if(!shelves.has(l.i)){
        shelves.set(l.i,layer(Math.ceil(l.width/4)+72,Math.ceil(l.height/4)+72,()=>{
          c.beginPath();
          for(const q of l.outline)c.lineTo(36+(q.x-l.base.x)/4,36+(q.y-l.base.y)/4);
          c.closePath();c.lineJoin='round';
          c.fillStyle=c.strokeStyle=l.i===0?'#028cb7':'#0188b2';
          c.fill();
          // Exponential feather without a hard outside stroke at a texture boundary.
          for(let n=24;n>0;n--){
            c.lineWidth=(l.i>8?1.35:2.3)*n;
            c.globalAlpha=(25-n)/100+.19*(1-n/24)**2;
            c.stroke();
          }
        }));
      }
      const shelf=shelves.get(l.i);
      c.drawImage(shelf,round(x)-144,round(y)-144,shelf.width*4,shelf.height*4);
    }
  }
  function waves(world=false){
    const tile=seaBed();
    for(let x=floor(ox/768)*768-ox;x<W;x+=768)
      for(let y=floor(oy/512)*512-oy;y<H;y+=512)c.drawImage(tile,round(x),round(y),768,512);
    if(world)shallows();
    for(let j=-2;j<H/13+2;j++)for(let i=-2;i<W/37+2;i++){
      const v=j+floor(oy/13),u=i+floor(ox/37),n=sin(v*213+u*79)*337;
      const x=u*37-ox+n%19+sin(T+n)*3,y=v*13-oy+n%8;
      const l=8+sin(n+T*1.8)*7;
      box(x,y,l,1,n>0?'#b5fffc5a':'#00458251');
      if(n>155){
        box(x+3,y-1,l*.48,1,'#bfffff48');
        box(x+l+3,y+2,l*.36,1,'#a9edff85');
      }
      if(sin(T*2+n)>.993&&n>0){star(x,y,snow,2);box(x-6,y,11,1,'#d7fffeb5')}
    }
    for(let i=0;i<6;i++){
      const u=(i*337+T*19-ox+12800)%1280;
      const v=(i*193+sin(T*.7+i)*9-oy+8100)%810;
      if(u>W+55||v>H+35)continue;
      for(let n=0;n<6;n++){
        const x=u-n*10+sin(i*n)*10,y=v+sin(n*53)*13+sin(T*3+n)*2;
        box(x,y,6,2,'#023d716e');box(x-2,y+sin(n+T*6),2,2,'#07356f5a');
      }
    }
  }
  function sunlight(px,py,light,lamps,radius){
    const dusk=Math.max(0,1-Math.abs(light)*2.3);
    if(dusk>0){
      const g=c.createLinearGradient(0,0,W,H*.6);
      g.addColorStop(0,'rgba(255,177,56,'+dusk*.29+')');
      g.addColorStop(.64,'rgba(241,92,64,'+dusk*.1+')');
      g.addColorStop(1,'rgba(98,43,103,'+dusk*.16+')');
      box(0,0,W,H,g);
    }
    if(night>0){
      // Cut pools of light into the dusk instead of whitening the sprite underneath.
      if(!cache.has('shade'))cache.set('shade',layer(W,H,()=>{}));
      const screen=c,shade=cache.get('shade');c=shade.getContext('2d');
      c.clearRect(0,0,W,H);box(0,0,W,H,'rgba(9,16,68,'+night*.64+')');
      c.globalCompositeOperation='destination-out';
      glow(px,py-19,radius,'#000000e8');
      for(const [x,y] of lamps)glow(x,y,56+sin(T*4+x)*3,'#000000dc');
      c.globalCompositeOperation='source-over';c=screen;
      c.drawImage(shade,0,0);
      c.save();c.globalAlpha=night;
      for(const [x,y] of lamps){
        glow(x,y,48,'#ff912b70');glow(x,y,13,'#ffce62bd');star(x,y,'#fffbbf',2);
      }
      c.restore();
    }
  }
  function itemIcon(id){
    return layer(24,24,()=>{
      const brass='#bb642c',red='#ea5147',cyan='#68eef8',blue='#4094bd';
      if(id==='key'){
        line(8,14,16,6,brass,3);line(8,14,16,6,gold,2);
        for(const v of [5,8])line(v,22-v,v+3,25-v,gold,2);
        line(4,18,10,12,gold,2);oval(16,7,5,5,brass);oval(16,6,5,4,gold);
        oval(16,6,3,2,ink);star(12,5,snow,2);
      }else if(id==='stamp'||id==='seal'){
        if(id==='seal')for(const d of [-1,1])for(let k=0;k<3;k++)
          line(12+d*3,14+k,12+d*(10-k),7+k*3,snow,2);
        box(10,7,5,10,brass);box(11,8,2,8,gold);oval(12,6,4,4,brass);
        oval(12,5,3,3,id==='stamp'?red:cyan);box(11,3,2,2,snow);
        oval(12,17,8,3,brass);box(4,16,17,2,gold);box(6,19,13,2,red);
      }else if(id==='bell'){
        oval(12,5,3,3,brass);oval(12,5,2,2,ink);oval(12,19,2,2,gold);
        oval(12,13,6,7,brass);oval(11,12,5,6,gold);box(5,13,14,4,brass);
        box(6,12,11,4,gold);box(8,9,2,6,snow);box(4,16,17,3,brass);box(4,16,17,1,snow);star(18,7,cyan,2);
      }else if(id==='lantern'){
        oval(12,5,3,3,gold);oval(12,5,2,2,ink);box(6,7,13,12,brass);
        box(7,8,11,10,blue);oval(12,14,4,4,cyan);star(12,13,snow,3);
        for(const y of [6,18])box(5,y,15,2,gold);
        for(const x of [8,16])box(x,7,1,12,gold);
      }else{
        box(2,6,20,14,brass);box(2,5,20,13,snow);
        if(id==='ticket'){
          box(3,6,18,11,blue);box(14,6,1,11,cyan);
          for(let y=6;y<17;y+=3)box(17,y,3,2,snow);
          for(const x of [6,11]){oval(x,10,2,2,gold);oval(x,14,1,1,gold)}
        }else{
          for(const d of [-1,1])line(12,13,12+d*9,6,brass);
          oval(12,13,3,3,red);box(11,12,3,2,gold);
        }
      }
    });
  }
  const hidden=Object.values(Letters.rooms).map(room=>{
    const img=new Image();img.src='assets/'+room.art+'.webp';return img;
  });
  function envelope(x,y,active){
    const h=y-14+round(2*sin(T*3+x));
    if(active)glow(x,h,18,'#ffc54cb0');
    box(x-8,h-5,17,11,ink);box(x-7,h-4,15,9,active?snow:'#bbd7e1');
    line(x-7,h-4,x,h+1,wood);line(x,h+1,x+7,h-4,wood);
    box(x-1,h,3,3,active?'#ec3e36':'#4675af');
  }
  function interior(p,room,walk,face){
    const q=p.letters,l=room.level,img=hidden[-room.i-1],draw=[];
    function camera(pos,extent,span){
      const range=Math.max(0,(extent-span)/2);
      return round(Math.max(-range,Math.min(range,pos))-span/2);
    }
    T=p.time;ox=camera(q.x,l.width,W);oy=camera(q.y,l.height,H);
    box(0,0,W,H,'#09152c');
    if(!img.naturalWidth)return room;
    const m={art:img,origin:l.base,scale:l.scale};
    maps.set(l.i,m);scenery(l,m);foreground(l,m,q,draw);
    const x=q.x-ox,y=q.y-oy;
    draw.push([y,()=>person(x,y,0,walk,face,45,l)]);
    draw.push([y+5,()=>pet(x+(face===-1?24:-24),y+5,l)]);
    draw.sort((a,b)=>a[0]-b[0]).forEach(d=>d[1]());
    maps.delete(l.i);
    for(let j=0;j<56;j++){
      const u=(j*89+T*6)%l.width-l.width/2-ox,v=(j*71+sin(j+T)*6)%l.height-l.height/2-oy;
      if(sin(T*2+j)>.35)star(u,v,j%2?gold:snow,1);
    }
    const next=Letters.next(p);
    for(const t of scenic?[]:room.points){
      const u=t.x-ox,v=t.y-oy;
      if(t===next||['exit','back','gate'].includes(t.id))envelope(u,v-24,t===next);
      else if(!q.clues.includes(t.id))star(u,v-22+sin(T*3)*2,gold,3);
    }
    if(q.choice&&q.room==='ferry'){
      for(let j=0;j<12;j++){
        const t=T*1.4+j*4.8,u=sin(t*.53)*165-ox,v=-174-oy+cos(t*.83)*40;
        for(const d of [-1,1])oval(u+d*(2+sin(t*6)),v,2,2,q.choice==='sea'?gold:'#ffaecc');
      }
    }
    return room;
  }
  // The moving shadow crosses the very same square the player just walked.
  function noon(t){
    const k=Math.min(1,t/5),rise=Math.min(1,t/2);
    box(0,0,W,H,'rgba(18,26,74,'+(.16+.38*Math.sin(k*PI))+')');
    c.save();c.translate(W*(1.52-2.12*k),H*(.74-.62*k));c.rotate(-1.25);
    const r=Math.min(W,H)*.82;
    c.scale(r,r);c.fillStyle='#08132ea8';c.beginPath();c.moveTo(0,-.29);
    for(const d of [1,-1]){
      const lift=.12*Math.sin(2*t);
      if(d===1){
        c.bezierCurveTo(.29,-.3,.53,-.03,1,lift);
        c.bezierCurveTo(.58,.21,.42,.4,.05,.37);
        c.quadraticCurveTo(-.03,.53,.12,1.23);
        c.quadraticCurveTo(-.07,.59,-.05,.37);
      }else{
        c.bezierCurveTo(-.42,.4,-.58,.21,-1,lift);
        c.bezierCurveTo(-.53,-.03,-.29,-.3,0,-.29);
      }
    }
    c.fill();c.restore();
    for(let j=0;j<76;j++){
      const x=(j*87+W*.1+sin(j+t)*13)%W,y=H-(j*213+t*(20+j%55))%H;
      c.globalAlpha=rise*(.4+.4*sin(j+t*4));
      if(j%4)line(x,y,x+1,y+4+j%16,'#9affff');
      else star(x,y,snow,2);
    }
    c.globalAlpha=1;
    if(t>2)envelope(W/2,H*.38-(1-Math.min(1,(t-2)/3))*H*.4,true);
  }
  function render(p,walk,face,boost,crossing=null,dx=0,dy=0){
    if(p.letters?.room)return interior(p,Letters.rooms[p.letters.room],walk,face);
    T=p.time;ox=round(p.x-W/2);oy=round(p.y-H/2);
    const px=round(p.x-ox),py=round(p.y-oy),land=Sea.landAt(p.x,p.y);
    const light=cos((T-20)*TAU/210);night=Math.max(0,-light);
    waves(true);
    const draw=[],lamps=[],marks=[];
    const visible=(x,y)=>x>-85&&y>-25&&x<W+85&&y<H+138;
    for(const a of Sea.lands){
      const X=a.x-ox,Y=a.y-oy;
      if(Math.abs(X-W/2)>W/2+(a.small?232:672)||Math.abs(Y-H/2)>H/2+(a.small?182:490))continue;
      settlement(a,p,draw,lamps,visible);
    }
    for(const s of Sea.sites){
      const x=s.x-ox,y=s.y-oy,done=Sea.finished(p,s);
      if(!visible(x,y))continue;
      if(s.type==='beast'){
        if(!done){creature(s.index,x,y);marks.push([x,y-60,s])}
        continue;
      }
      draw.push([y,()=>{
        if(s.type==='npc')person(x,y,s.land+1,false,-1,45,Sea.lands[s.land].level);
        if(s.type==='relic')relicAt();
        if(s.type==='seal'||s.type==='gate'){
          stamp('stone'+s.land+done,x,y,()=>pillar(Sea.lands[s.land],done));
          star(x,y-51+sin(T*3)*2,done?'#80ffe1':gold,4);
          if(s.type==='gate')manta(x,y-94+sin(T*2)*3,.83);
        }
        function relicAt(){stamp('box'+done,x,y,()=>relic(done))}
      }]);
      if(!done&&(!Tale.active(p)||s.id===Tale.target(p).id))marks.push([x,y-(s.type==='npc'?53:s.type==='relic'?25:65),s]);
    }
    draw.push([py,()=>{
      if(boost)glow(px,py-5,23,'#ffeda599');
      if(!land){
        if(walk)wake(px,py,dx,dy,p.rescued.includes(0));
        if(p.rescued.includes(0)){creature(0,px,py,.57);person(px,py-11,0,false,face)}
        else boat(px,py,face);
      }else person(p.x-ox,p.y-oy,0,walk,face,45,land.level);
    }]);
    if(land)draw.push([py+5,()=>pet(p.x-ox+(face===-1?25:-25),p.y-oy+5,land.level)]);
    draw.sort((a,b)=>a[0]-b[0]).forEach(d=>d[1]());
    sunlight(px,py,light,lamps,p.letters?.items.includes('lantern')?150:76);
    if(!scenic&&land?.i===0&&Letters.visible(p)){
      const {x,y}=Letters.door;
      if(p.track==='letterDoor'||Sea.distance(p,Letters.door)<98)envelope(x-ox,y-oy,true);
      else star(x-ox,y-oy-6,snow,2);
    }
    if(!scenic&&land&&p.press&&Carbon.open(p)){
      const i=Carbon.points.findIndex(t=>t.land===land.i);
      if(i!==-1){
        const t=Carbon.points[i],x=t.x-ox,y=t.y-oy-49+sin(T*3)*2;
        if(p.track===t.id||(!i&&p.press.edition&&!p.press.reply))envelope(x,y,true);
        else if(!p.press.heard.includes(i))star(x,y,gold,3);
      }
    }
    for(const [x,y,s] of scenic?[]:marks){
      const j=round(y+sin(T*4)*2);
      if(s.type==='npc'){
        oval(x,j,6,7,ink);box(x-1,j-4,3,5,gold);box(x-1,j+3,3,2,gold);
      }else star(x,j,snow,3);
    }
    for(let k=0;k<44;k++){
      const x=(k*337+T*(7+k%10)-ox*.32+3000)%W,y=(k*k*737+T*5+sin(T+k)*6-oy*.42+3000)%H;
      if(land)box(x,y,2,1,land.i===3?'#ffbacd':night>.5?gold:'#ffffdfba');
      else if(k%7===1){line(x-4,y,x,y+2,snow);line(x,y+2,x+4,y,snow)}
    }
    if(!land&&Math.floor(T/14)%3===1)manta(W-(T%14)*W/12,H*.25+sin(T)*9,.6);
    if(!scenic&&Tale.active(p)&&p.morning.flavor&&land?.i===0){
      for(const t of Tale.jobs)if(!p.morning.signed.includes(t.k)){
        const x=t.x-ox,y=t.y-oy-45+sin(T*4)*2;
        oval(x,y,9,5,wood);oval(x,y-1,8,4,gold);
        for(let d=-1;d<=1;d++)line(x+4*d-1,y-4,x+4*d+1,y-1,snow);
      }
    }
    if(crossing!=null)noon(crossing);
    return land;
  }
  function fly(f){
    T=f.t;ox=0;oy=-T*130;waves();box(0,0,W,H,'#302575a8');
    for(let i=0;i<88;i++)box(i*371%W,(i*953+T*160)%H,1,10,'#c8dfff77');
    manta(W/2,40,1+T/45);
    for(const a of f.items){
      const y=(.79+(T-a.t)*.39)*H,x=W*a.x;
      if(y<0||y>H||a.done)continue;
      if(a.wind){
        for(let j=0;j<12;j++)oval(x+sin(T*6+j)*W*.066,y+j-5,round(W*.04),6,'#852d60');
        line(x-7,y-7,x+6,y+6,'#ff8a80',3);line(x-7,y+7,x+6,y-6,'#ff8a80',3);
      }else{glow(x,y,22,'#ffe246');star(x,y,snow,7)}
    }
    const x=f.x*W,y=H*.79;
    box(0,y,W,1,'#ffffee55');box(x-.11*W,y,W*.22,2,'#ffdb80');
    manta(x,y-13,.34);person(x,y-3,0,false,2);
    if(f.until>T)box(0,0,W,H,f.flash<0?'#ff323253':'#fff5c33b');
  }
  return {render,fly,arena,images,cast,market,coast,hidden,itemIcon,view};
})();
