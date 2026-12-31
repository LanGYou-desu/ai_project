'use strict';
const Paint=(()=>{
  const canvas=document.getElementById('world'), c=canvas.getContext('2d',{alpha:false});
  const cache={},sprites={},rects=[[68,9,208,321],[401,17,274,300],[771,17,233,309],[1126,20,241,306],[81,352,244,353],[436,356,222,349],[788,353,241,352],[1148,349,235,359],[37,725,299,354],[403,722,272,357],[755,716,288,364],[1124,730,300,349],[121,9,152,342],[445,9,203,342],[774,5,238,346],[1171,7,194,344],[99,369,191,344],[434,372,192,341],[775,369,217,348],[1118,366,265,347],[108,730,180,341],[410,728,231,341],[757,726,253,343],[1158,781,179,278]];
  const clamp=(x,a,b)=>Math.max(a,Math.min(x,b));
  function art(key){
    if(!cache[key]){const a=new Image();a.src=key.startsWith('yard')?'design/tiles/'+key+'.png':key.startsWith('map-')?'assets/maps/'+String(key.slice(4)).padStart(2,'0')+'-view.webp':key==='street'?'design/tiles/street.png':'assets/'+key+'.png';cache[key]=a}
    return cache[key];
  }
  ['cast','people','street'].forEach(art);
  let w,h,ratio,cam;
  function resize(){
    w=innerWidth;h=innerHeight;ratio=Math.min(devicePixelRatio||1,8192/w,4608/h);
    canvas.width=Math.round(w*ratio);canvas.height=Math.round(h*ratio);
    c.imageSmoothingEnabled=false;
  }
  resize();addEventListener('resize',resize);
  function crop(n,ctx,x,y,height,mirror=false){
    const img=art(n<12?'cast':'people'),[sx,sy,sw,sh]=rects[n],width=Math.round(height*sw/sh);
    if(!img.naturalWidth)return;
    const key=n+'-'+height;
    if(!sprites[key]){
      const temp=document.createElement('canvas');temp.width=width;temp.height=height;
      const b=temp.getContext('2d');b.imageSmoothingQuality='high';
      b.drawImage(img,sx,sy,sw,sh,0,0,width,height);sprites[key]=temp;
    }
    ctx.save();ctx.translate(Math.round(x),Math.round(y));if(mirror)ctx.scale(-1,1);
    ctx.drawImage(sprites[key],-Math.round(width*([.68,.6,.6,.61][n]||.5)),-height);ctx.restore();
  }
  function portrait(canvas,n){
    if(!canvas)return;
    const img=art(n<12?'cast':'people');
    if(!img.naturalWidth){img.addEventListener('load',()=>portrait(canvas,n),{once:true});return}
    crop(n,canvas.getContext('2d'),112,357,345);
  }
  function block(x,y,w,h,color){c.fillStyle=color;c.fillRect(Math.round(x),Math.round(y),Math.ceil(w),Math.ceil(h))}
  function oval(x,y,rx,ry,color){c.beginPath();c.ellipse(x,y,rx,ry,0,0,Math.PI*2);c.fillStyle=color;c.fill()}
  function sparkle(x,y,r,col){
    block(x-r,y-r/7,2*r,r/3,col);block(x-r/7,y-r,r/3,2*r,col);block(x-r/3,y-r/3,r*.7,r*.7,col);
  }
  function prop(key,x,y,lit){
    const gold='#ffcc68',dark='#2c2031',teal='#125051';
    c.save();c.translate(Math.round(x),Math.round(y));oval(0,0,20,4,'#25182a77');
    if(key==='item'||key==='shoe'){
      if(key==='item'){
        block(-8,-25,16,8,dark);block(-6,-23,12,6,gold);block(-18,-20,36,20,dark);
        block(-16,-18,32,15,'#943732');block(-16,-18,32,6,'#d36943');
        for(let i of [-13,9])block(i,-18,4,16,gold);block(-3,-12,6,7,gold);
      }else{
        block(-10,-18,13,18,dark);block(-10,-10,25,10,dark);block(-8,-16,9,11,'#ff5941');
        block(-8,-8,21,5,'#c83336');block(-9,-4,22,2,gold);block(-9,-16,11,3,'#fff2ce');
      }
    }else if(key==='rail'||key==='signal'||key==='finish'){
      block(-5,-54,10,54,dark);block(-3,-51,4,50,'#bc7339');block(-12,-6,24,6,dark);
      if(key==='rail'){
        block(-22,-52,44,25,dark);block(-20,-50,40,21,gold);block(-18,-48,36,17,teal);
        for(let i of [-11,-3,5]){block(i,-44,6,6,'#ffefaf');block(i+1,-37,4,3,gold)}
      }else{
        block(-13,-72,26,44,dark);block(-11,-70,22,40,gold);block(-9,-68,18,36,teal);
        oval(0,-59,7,7,lit?'#285863':'#ff5437');oval(0,-42,7,7,lit?'#76fff0':'#353044');
        block(-3,lit?-46:-63,4,4,'#fff9dc');
      }
    }
    c.restore();
  }
  const sw=8192,sh=4608,feet=[1984,3152,4320],size=172;
  let current=null,previous=null,preload=null,scenicFrame='';
  const view={x:4096,y:2304,zoom:1};
  function source(id){return 'assets/maps/'+String(id).padStart(2,'0')+'.webp'}
  function warm(id){
    if(current?.id===id||previous?.id===id||preload?.id===id)return;
    const image=new Image();
    const entry=preload={id,image,ready:false};
    image.decoding='async';image.src=source(id);
    image.decode().then(()=>entry.ready=true).catch(()=>entry.error=true);
  }
  function sceneImage(id){
    if(current?.id!==id){
      if(previous?.id===id)[current,previous]=[previous,current];
      else{warm(id);previous=w<640?null:current;current=preload;preload=null}
    }
    return current;
  }
  const pieces={item:[851,16,393,378,83],signal:[977,420,144,410,188],finish:[977,420,144,410,196],rail:[56,836,331,411,165],press:[495,420,284,412,168],plate:[123,420,195,411,146]};
  function instrument(q,x,y){
    const tiles=art('street'),entry=pieces[q.key];
    if(!entry||!tiles.naturalWidth)return prop(q.key,x,y,q.done);
    const [u,v,a,b,height]=entry,width=Math.round(a*height/b);
    oval(x,y,width*.57,7,'#2e1c2f73');
    c.drawImage(tiles,u,v,a,b,Math.round(x-width/2),y-height,width,height);
    if(q.key==='signal'||q.key==='finish'){
      const yy=y-height*(q.done?.52:.76),color=q.done?'#5dffb4':'#ff5746';
      oval(x,yy,12,12,color);sparkle(x-4,yy-3,5,'#fff6c8');
      const g=c.createRadialGradient(x,yy,8,x,yy,40);g.addColorStop(0,color+'90');g.addColorStop(1,color+'00');block(x-40,yy-40,80,80,g);
    }
    if(q.key==='rail'){
      c.fillStyle='#ffe898';c.textAlign='center';c.font='bold 16px serif';c.fillText('乘 车',x+17,y-92);
    }
    if(q.key==='item'||q.key==='plate'||q.key==='press')sparkle(x+9,y-height+8,8,q.done?'#95eebb':'#fff6cf');
  }
  function scene(p,t,face,moving,stride,scenic){
    const s=World.stops[p.id],entry=sceneImage(p.id),foot=feet[p.level];
    const loading=document.getElementById('loading');
    if(!entry.ready){
     loading.hidden=false;
     const msg=entry.error?'地图读取失败，请检查 '+source(p.id):s.name+'　·　正在铺设铁轨';
     if(loading.textContent!==msg)loading.textContent=msg;
    }else loading.hidden=true;
    const base=Math.min(w/sw,h/sh);
    const scale=scenic?base*view.zoom:Math.max(w/sw,h/(w<640?1110:964));
    const vw=w/scale,vh=h/scale;
    const center=(v,sz,len)=>sz>=len?(len-sz)/2:clamp(v-sz/2,0,len-sz);
    const left=Math.round(center(scenic?view.x:sw*p.x,vw,sw));
    const top=Math.round(scenic?center(view.y,vh,sh):foot-vh*(w<640?.71:.777));
    cam={left,top,sw,scale,foot,size,id:p.id,level:p.level,ready:entry.ready};
    const z=ratio*scale;
    const still=scenic&&entry.ready?[p.id,p.level,p.x,left,top,scale,w,h,ratio].join('/'):null;
    if(still&&scenicFrame===still)return [];
    scenicFrame=still;
    c.setTransform(z,0,0,z,-Math.round(left*z),-Math.round(top*z));
    if(scenic||!entry.ready)block(left,top,vw+1,vh+1,'#081f27');
    if(entry.ready){
      // Clip the backing raster before sampling. Both the street and sprites share z.
      const a=Math.max(0,left),b=Math.max(0,top),dx=Math.min(sw-a,Math.ceil(vw)+2),dy=Math.min(sh-b,Math.ceil(vh)+2);
      c.imageSmoothingEnabled=z<1;c.imageSmoothingQuality=scenic?'high':'medium';
      c.drawImage(entry.image,a,b,dx,dy,a,b,dx,dy);
    }
    const points=Rail.points(p),goal=Rail.goal(p),mark=[];
    if(!scenic)for(const q of points){
      if(q.floor!==p.level)continue;
      const x=Math.round(q.x*sw),onscreen=x>left-220&&x<left+vw+220;
      if(onscreen&&q.actor!==null){
        oval(x,foot,size*.26,size*.042,'#26112880');
        crop(q.actor,c,x,foot,Math.round(size*([10,23].includes(q.actor)?.86:1)),q.actor===5);
      }else if(onscreen&&(!q.done||q.key!=='item')){
        if(q.key==='shoe'){c.save();c.translate(x,foot);c.scale(1.6,1.6);prop('shoe',0,0,false);c.restore()}
        else instrument(q,x,foot);
      }
      const focus=goal.id===s.id&&goal.key===q.key;
      const y=foot-(q.actor!==null?size:q.key.startsWith('edge')?55:pieces[q.key]?.[4]||36)-22;
      if(onscreen&&!q.done&&!q.key.startsWith('edge')&&q.key!=='rail')sparkle(x,y+Math.sin(t*3)*3,9,focus?'#fff6a4':'#fffbe0');
      mark.push({...q,px:(x-left)*scale,py:(y-top)*scale,focus});
    }
    const x=Math.round(p.x*sw);
    oval(x,foot,size*.26,size*.043,'#29153180');
    const n=moving?[1,2,3,2][Math.floor(stride*9)%4]:0;
    crop(n,c,x,foot-(n===1||n===3?2:0),Math.round(size*(n?.942:1)),face<0);
    if(p.sparks>=12||p.records.length>=3){
      const xx=x-face*size*.48;oval(xx,foot-size*.55,9,9,'#ffaf3795');sparkle(xx,foot-size*.55+Math.sin(t*5)*5,8,'#fffecd');
    }
    if(scenic)return [];
    // Foreground overlaps the feet only. Leave a clear sight line to doors and actors.
    const ice=[5,17].includes(s.id),night=[3,8,10,18,20].includes(s.id)||p.level===2;
    const street=art('street');
    if(street.naturalWidth){
      for(let i=0;i<19;i++){
        if((i*7+p.id*3)%5>=2||[3,7,8,10,15,16,19].includes(p.id))continue;
        const xx=i*477+Math.round(115*Math.sin(i*17+p.id)-left*.06);
        if(xx<left-200||xx>left+vw+140||points.some(q=>q.floor===p.level&&Math.abs(q.x*sw-xx)<156))continue;
        const flowers=![2,5,8,14,17,19].includes(s.id)&&p.level!==2;
        const ww=flowers?116:105;
        c.drawImage(street,...(flowers?[837,867,413,379]:[422,880,394,360]),xx-54,foot-26,ww,99);
      }
    }
    const motes=ice?136:76;
    for(let i=0;i<motes;i++){
      const xx=left+((i*337-left*(1+i%4*.07)+t*(night?11:23)+27*Math.sin(i+t))%(vw+60)+(vw+60))%(vw+60)-30;
      const yy=top+((i*193+t*(ice?64:28))%vh);
      c.globalAlpha=.52+.4*Math.sin(i+2*t);
      if(night)sparkle(xx,yy,2+i%4,'#fff7b0');
      else if(ice)block(xx,yy,4,4,'white');
      else{block(xx,yy,7,3,s.id?'#fff3a3':'#ffbad9');block(xx+4,yy-2,4,3,'#fff3d6')}
    }
    c.globalAlpha=1;
    return mark;
  }
  function travel(r){
    const z=h/480,W=w/z,lead=W*.31,T=r.t,D=W*.36;
    c.setTransform(z*ratio,0,0,z*ratio,0,0);
    const bg=art('cover');
    if(bg.naturalWidth){
      const z=Math.max(W/1070,480/900);
      c.drawImage(bg,(1070-W/z)*(.45+r.t*.04),30,W/z,480/z,0,0,W,480);
    }
    else block(0,0,W,480,'#223c5a');
    block(0,0,W,480,'#10193d59');
    for(let j=0;j<2;j++){
      let y=180+154*j;
      for(let k=0;k<W+110;k+=96){
        const x=k-T*D%96;block(x,y+18,9,32,'#53303b');
        for(let a=0;a<6;a++)block(x+9*a,y+18-a*3,10,10,'#763941');
        block(x,y+7,96,13,'#322538');block(x,y+6,96,3,'#f9c376');
        for(let b=0;b<4;b++)block(x+b*24,y+11,5,5,'#915240');
      }
    }
    for(const a of r.stars){
      const x=lead+(a.at-T)*D,y=148+a.lane*154;
      if(a.hit===true)sparkle(x,y,Math.max(0,22-(T-a.at)*49),'white');
      else if(x>-20&&x<W+20){oval(x,y,17,17,'#6e351c');oval(x,y,14,14,'#ffa832');sparkle(x,y,11,'#fffbd4')}
    }
    const y=180+r.pos*154;
    c.translate(lead,y);const ink='#192336',brass='#f2ac47',green='#13705b';
    for(let i=0;i<10;i++){const a=(i/10+T*.83)%1;oval(10-165*a,-45-78*a,7+13*a,8+13*a,'#ffefd6b3')}
    for(let i=0;i<3;i++){
      const x=-45-88*i;block(x,-39,86,39,ink);block(x+3,-36,78,29,green);block(x+2,-12,80,3,brass);
      for(let j=0;j<4;j++)block(x+6+j*19,-32,14,14,'#ffefac');
      for(const off of [12,62]){oval(x+off,0,9,9,ink);oval(x+off,0,6,6,brass);oval(x+off,0,4,4,'#72262d')}
    }
    block(-11,-31,54,25,ink);block(-8,-28,48,17,green);block(7,-46,12,19,ink);block(5,-48,16,5,brass);block(-45,-43,37,5,brass);block(-42,-38,32,31,ink);block(-40,-36,28,27,green);block(-38,-33,20,14,brass);block(-36,-31,16,10,'#ffeaa1');block(-30,-31,2,10,ink);block(-54,-13,42,3,brass);
    for(let x of [1,26,36])block(x,-30,3,18,brass);
    for(let i=0;i<4;i++)block(40,-9+i*3,5+3*i,3,i%2?'#d49450':'#953526');oval(42,-20,6,6,'#fff8bc');oval(-5,0,10,10,ink);oval(-5,0,7,7,brass);
  }
  return {scene,crop,portrait,travel,art,clamp,view,warm,source,get cam(){return cam}};
})();
