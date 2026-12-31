'use strict';
// Native 8K platform maps. Run from game root. No input landscape is resized.
const path=require('node:path'),fs=require('node:fs');
const {createCanvas,loadImage}=require(require.resolve('@napi-rs/canvas',{paths:[__dirname,'../../output/antlerRail/render']}));
const sharp=require(require.resolve('sharp',{paths:['../../website',__dirname]}));
const {stops}=require('../js/world');
const W=8192,H=4608,rows=[1984,3152,4320];
const atlas={},sprites={};
const sheets=['depot','mill','foundry','stars','winter','trees','garden','stalls','street'];
// 4-bit alphanumeric terrain keys in reading order, A..Z, a..f. Street props start at g.
const keys='ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmno';
async function importTiles(){
 let j=0;
 for(const name of sheets){
  const src='design/tiles/'+name+'.png',im=atlas[name]=await loadImage(src);
  const {data,info}=await sharp(src).ensureAlpha().raw().toBuffer({resolveWithObject:true});
  const {width:w,height:h}=info,n=name==='street'?3:2;
  if(name==='trees'){
   // Alpha test for foliage. Discard the partially transparent sheet backing.
   for(let i=3;i<data.length;i+=4)data[i]=Math.max(0,Math.min(255,(data[i]-200)*7));
   const texture=atlas[name]=createCanvas(w,h),ctx=texture.getContext('2d');
   const tile=ctx.createImageData(w,h);tile.data.set(data);ctx.putImageData(tile,0,0);
  }
  // Find transparent gutters near cell boundaries. Keep asymmetric roofs / foliage intact.
  function split(a,b,vertical){
    const lim=vertical?h:w,cuts=[0];
    for(let i=1;i<n;i++){
      let best=Infinity,k=0;
      for(let t=Math.floor((i-.18)*lim/n);t<(i+.18)*lim/n;t++){
        let val=Math.abs(t-i*lim/n)*.03;
        for(let l=a;l<b;l++)if(data[4*(vertical?t*w+l:l*w+t)+3]>42)val++;
        if(val<best){k=t;best=val}
      }
      cuts.push(k);
    }
    cuts.push(lim);return cuts;
  }
  const yy=name==='trees'?[0,622,h]:split(0,w,true);
  for(let r=0;r<n;r++){
   const xx=name==='trees'?[0,627,w]:split(yy[r],yy[r+1],false);
   for(let k=0;k<n;k++){
    let x0=w,x1=0,y0=h,y1=0;
    for(let y=yy[r];y<yy[r+1];y++)for(let x=xx[k];x<xx[k+1];x++){
      if(data[4*(y*w+x)+3]<90)continue;
      x0=Math.min(x0,x);x1=Math.max(x1,x);y0=Math.min(y0,y);y1=Math.max(y1,y);
    }
    const id=keys[j++];sprites[id]={name,x:x0,y:y0,w:x1-x0+1,h:y1-y0+1};
   }
  }
 }
}
// A station B patisserie C house D clock  E mill F pagoda G lantern H theatre
// I furnace J gear K bell L engine  M telescope N library O glass P shrine
// Q chalet R church S tent T gate U cherry V fruit W purple X spruce
// Y bamboo Z mushroom a lotus b maple c ticket d fruit cart e florals f canopy
// g lamp h bench i cases j post k gramophone l signal m sign n crates o planter
const themes=[
 ['sky','ACDUVe','DVAUBfUAcUBVe','CBVcde','ffe488','2d7182'],
 ['river','FEYV','YYEGYFUYEGYEF','GdYEV','e64a32','204958'],
 ['fire','IKJb','IJbKJLIJbKIJK','IKJL','f89041','563340'],
 ['astral','MNPW','NWMTPMNWMPWNM','NMZP','eecb7b','30346b'],
 ['jade','OaVY','YVOaWOaYOVWae','aOZeY','ffa8c3','155d5a'],
 ['snow','QXRS','QXRQXSXXQRSQX','XTQX','78eaff','345689'],
 ['rose','FGHW','bHFGeHUGFHbGH','GWdeH','f44e74','822f4c'],
 ['sun','PRUW','RTPUWKPRTDPWU','cTKW','fff2bd','67789b'],
 ['deep','ZTZJ','ZTJZLTZZIZTLZ','ZJTL','69fff9','17475f'],
 ['amber','NIKb','bNKNTbNJMNbKN','NJIb','ffbd3c','803f26'],
 ['lilac','PaTW','aWPTaUWTPaWUa','aOZWP','d1fff9','523c86'],
 ['peach','BCUV','BVeCUBdUCVcBe','VGBb','ffac6f','94503c'],
 ['meadow','VCEU','VdCEVdBVeEVUe','VdYEC','fff26c','736239'],
 ['forest','EYGa','YYGYEVYcYFYYE','YaZV','d6ff9e','196459'],
 ['brass','LJIK','LJIJKTJLJIKIJ','JILT','ffd062','356067'],
 ['dusk','NRWM','RWMNWbNMWNPNM','NWPZ','fad4e8','533e77'],
 ['dawn','aOWP','aYaOaUaYaOWae','aZYW','ff91b1','546e8c'],
 ['aurora','XSTQ','XXSXQXXSXRSQX','XQST','74ffde','284377'],
 ['night','GdFU','bFdGHdUGFdHeG','GdHc','ff5b56','792e54'],
 ['wine','LcAf','LAfcLcfALfLAc','LcfJ','ffcc85','63293d'],
 ['gold','KbTP','bKTbKPDKTbTKb','KTIb','ffcd6a','722c38']
];
// Zenith, horizon, ridge shadow, valley, distant white, cloud shadow.
const hues={
 sky:'1266cc 9df1ff 315894 69bcc5 fffbec a0d0ff',river:'247ce6 a6fffd 33649c 4297ae fffff5 96cbff',
 fire:'561631 ffc773 793135 9e5244 ffe18b d26042',astral:'090b38 7067c6 251345 4c4679 fff7dc 574eaf',
 jade:'1683ad b9ffdd 236386 4db697 fffdee 83e7d4',snow:'325ab5 e0ffff 5b78bc 88a6da fffbfc abc7ff',
 rose:'933ca0 ffc583 6b356f b45576 ffe2b1 e487b8',sun:'3f79d7 fff9c4 9580a5 8ea4d3 ffffff a0c6fd',
 deep:'030c2c 018dbd 041240 124578 37ffe6 266591',amber:'60273b ffce46 742436 955533 fff692 f89022',
 lilac:'301365 eea9ff 5845a1 9c68ad fffdd8 9775d8',peach:'4086c4 ffda90 896086 a1b379 fffbe6 fcae9d',
 meadow:'008bbe fffcc9 326b7e 8cb562 ffffe5 9cdfea',forest:'0b6965 cbffd3 1c4e5d 48a07c fffbdf 61c490',
 brass:'153145 f69e5b 39263c 744145 fee18d 8a5363',dusk:'20113e ba688d 391b51 88507f ffa97d 7b4984',
 dawn:'6d7bdb ffdfbc 596b9a 80aed1 ffffff e6aec9',aurora:'051844 07c9bf 0f254e 267397 9ffff1 2376ab',
 night:'100f44 9d3794 1b1644 592970 ffcc71 622f86',wine:'6d173d ffaa66 411b41 92405a ffe782 de5a47',
 gold:'701e52 ffcd4b 64224d b14449 ffed7e f06545'
};
function blend(a,b,t){
 const n=parseInt(a.slice(1),16),m=parseInt(b.slice(1),16);
 return '#'+[16,8,0].map(q=>Math.round(((n>>q)&255)*(1-t)+((m>>q)&255)*t).toString(16).padStart(2,'0')).join('');
}
const cap=(n,l,h)=>Math.max(l,Math.min(h,n));
function draw(id){
 const canvas=createCanvas(W,H),c=canvas.getContext('2d');c.imageSmoothingEnabled=false;
 let seed=75915+id*55373;
 const rand=()=>((seed=(Math.imul(1664525,seed)+1013904223)>>>0)/4294967296);
 const pick=a=>a[Math.floor(rand()*a.length)];
 const [theme,high,mid,low,trim,wall]=themes[id];
 const [sky,haze,ridge,valley,sun,fluff]=hues[theme].split(' ').map(t=>'#'+t);
 const lamp='#'+trim,roof='#'+wall,ink=blend(roof,'#090616',.72);
 const dark=[3,8,10,15,17,18].includes(id),frost=[5,17].includes(id),coal=[2,8,9,14,19].includes(id);
 const boards=[0,1,4,5,11,12,13,17,18,19].includes(id);
 function box(x,y,w,h,col){c.fillStyle=col;c.fillRect(Math.round(x),Math.round(y),Math.ceil(w),Math.ceil(h))}
 function line(x,y,u,v,size,col){
  c.lineWidth=size;c.strokeStyle=col;c.beginPath();c.moveTo(x,y);c.lineTo(u,v);c.stroke();
 }
 function orb(x,y,r,col){
  c.fillStyle=col;c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.fill();
 }
 function glow(x,y,r,col){
  const g=c.createRadialGradient(x,y,1,x,y,r);g.addColorStop(0,col);g.addColorStop(1,col.slice(0,7)+'00');box(x-r,y-r,r*2,r*2,g);
 }
 function grad(y,h,colors,x=0,w=W){
  const g=c.createLinearGradient(0,y,0,y+h);
  colors.forEach((a,i)=>g.addColorStop(i/(colors.length-1),a));box(x,y,w,h,g);
 }
 function stamp(k,x,y,z=1,mirror=false,opacity=1){
  const s=sprites[k];if(!s||!s.w)throw Error(k);
  const w=Math.round(s.w*Math.min(z,1)),h=Math.round(s.h*Math.min(z,1));
  c.save();c.globalAlpha=opacity;c.translate(Math.round(x),Math.round(y));
  if(mirror)c.scale(-1,1);
  c.drawImage(atlas[s.name],s.x,s.y,s.w,s.h,-(w>>1),-h,w,h);c.restore();
  return {w,h};
 }
 function star(x,y,r,col){box(x-1,y-r,2,r*2,col);box(x-r,y-1,r*2,2,col);if(r>4)box(x-2,y-2,5,5,col)}
 function noise(span,amount){
   const a=Array.from({length:Math.ceil(W/span)+5},()=>rand()*amount);
   return x=>{const v=x/span,i=Math.floor(v),s=v-i;return a[i]+(a[i+1]-a[i])*(s*s*(3-2*s))};
 }
 function clouds(base,height){
  const shades=[fluff,blend(fluff,sun,.32),blend(fluff,sun,.7),sun];
  for(let j=0;j<18;j++){
   const cx=rand()*W,cy=base-rand()*height,scale=.36+rand()*.72;
   const lobes=Array.from({length:50},(_,i)=>{
     const x=rand()*740-370;
     return [x,((1-Math.abs(x)/390)**1.3)*(28+rand()*119)+rand()*23,10+rand()*49]
   });
   for(let i=0;i<=3;i++){
    const s=shades[i],shift=scale*(3-i)*16;
    for(const [x,h,r] of lobes){
     const y=cy-scale*h+shift,w=scale*r;
     orb(cx+x*scale,y,w,s);box(cx+x*scale-w,y,w*2,Math.max(1,cy+shift-y),s);
    }
    for(let k=0;k<11;k++)box(cx+scale*(rand()-.5)*1100,cy+shift+rand()*48,rand()*scale*228,rand()*6,s);
   }
   for(let k=0;k<43;k++)orb(cx+scale*(rand()-.5)*680,cy+rand()*12,rand()*43*scale,shades[2]);
  }
 }
 function mountain(y,amp,n){
  const height=[noise(560,amp),noise(172,amp*.37),noise(53,amp*.16),noise(16,amp*.055),noise(4,6)];
  const col=blend(ridge,fluff,.62-.24*n),top=blend(col,sun,frost?.83:.34);
  for(let x=0;x<W;x+=2){
   let d=height.reduce((v,f)=>v+f(x),0),a=y-d,side=height[1](x)>height[1](x+6);
   box(x,a,2,d+5,col);
   box(x,a,2,3+Math.pow(d/amp,3)*(side?22:6)*(.42+.12*Math.sin(x*.08)+rand()*.05),top);
   if(side&&rand()>.67)box(x,a+rand()*18,2,rand()*5,top);
  }
 }
 function town(ground,scale,alpha){
  const col=blend(ridge,haze,alpha),shade=blend(col,sky,.2),lit=blend(sun,haze,.36);
  for(let i=0;i<120;i++){
   const x=rand()*W,s=scale*(.6+rand()*.6),tall=rand()<.18,w=Math.round((tall?48:80+rand()*83)*s),h=Math.round((tall?180+rand()*270:40+rand()*125)*s),y=ground-h;
   box(x,y,w,h,col);box(x,y,w*.23,h,shade);
   const pitch=tall?2.1:.32;
   for(let b=0;b<w*.5;b+=2)box(x+b-6,y-b*pitch,w-2*b+12,Math.ceil(2*pitch)+2,shade);
   if(tall){box(x+w*.5,y-w*1.48,2,w*.62,shade);star(x+w*.5,y-w*1.48,4,lit)}
   for(let u=x+8;u<x+w-6;u+=13)for(let v=y+9;v<ground-9;v+=21)if(rand()>.48)box(u,v,5,10,rand()>.44?lit:shade);
  }
 }
 function aqueduct(y,d,color){
  const width=Math.round(d*.14),pale=blend(color,sun,.3);
  for(let x=-d/2;x<W;x+=d){
   box(x,y,width,d*1.1,color);
   box(x+6,y,5,d*1.1,pale);
   const rad=(d-width)/2;
   for(let i=0;i<rad*2;i+=2){
    let dh=rad-Math.sqrt(Math.max(0,i*(2*rad-i)));
    box(x+width+i,y,2,dh+22,color);box(x+width+i,y+dh+17,2,3,pale);
   }
   box(x-width*.17,y+rad+10,width*1.34,12,color);box(x-width*.17,y+rad+12,width*1.34,2,pale);
  }
  for(let i=0;i<W;i+=24)box(i,y-18,3,19,color);
  box(0,y-19,W,4,color);box(0,y,W,4,pale);
 }
 function greenery(x,y,r){
  let deep=coal?ink:blend(ridge,'#0c462f',.5),light=coal?roof:blend(valley,'#cee447',.53);
  const colors=[deep,blend(deep,light,.47),light,frost?'#e2fbff':blend(light,sun,.39)];
  for(let n=0;n<58;n++){
    const a=rand()*r*2-r,b=Math.sqrt(r*r-a*a)*rand()*.66,k=x+a,m=y-b;
    const z=4+rand()*11;
    box(k-z,m,2*z,b+3,colors[0]);box(k-z*.72,m-z*.6,z*1.44,z,colors[1]);
    for(let j=0;j<7;j++){const u=k-z+rand()*z*2,v=m-z+rand()*z*1.9;orb(u,v,rand()*4+1,colors[pick([0,1,1,2,2,3])]);if(!coal&&rand()<.07)star(u,v,rand()*3+2,pick(['#ffe569','#ffa38d','#fff3d5']))}
  }
 }
 function flags(x,y,span,drop){
   let prev=y;
   for(let a=4;a<span;a+=4){
    const u=x+a,b=y+Math.sin(Math.PI*a/span)*drop;
    line(u-4,prev,u,b,3,ink);
    if(a%48===0){
     if(dark||coal){
      line(u,b,u,b+20,2,ink);orb(u,b+25,6,'#ffc15f');orb(u-1,b+24,3,'#fffedc');
      glow(u,b+25,29,'#ffa7338c');
     }else{
      const v=pick([roof,lamp,'#de4538','#fff6b0','#26a8b2']);
      for(let j=0;j<37;j+=2)box(u-17+j*.65,b+j,34-.9*j,3,v);
     }
    }
    prev=b;
   }
 }
 function rail(y){
   for(let x=0;x<W;x+=54){
     box(x,y-82,6,82,ink);box(x,y-80,2,80,lamp);
     if(x%216===0){box(x-5,y-98,16,98,roof);orb(x+3,y-98,9,ink);orb(x+1,y-100,6,lamp)}
     line(x+5,y-35,x+27,y-66,3,roof);line(x+27,y-66,x+54,y-35,3,roof);
   }
   box(0,y-84,W,9,ink);box(0,y-83,W,2,lamp);box(0,y-35,W,5,ink);
 }
 function deck(y,level){
   const stone=blend(frost?'#e9fcff':coal?'#97847b':boards?'#edaf65':'#e6cfa7',roof,dark?.45:coal?.38:.21);
   const metal=blend(ink,roof,.7);
   const top=y-49,step=boards?17:30;
   box(0,top,W,340,ink);
   for(let j=0;j<6;j++){
    const v=top+step*j;
    for(let x=-rand()*230;x<W;){
     let w=boards?254+rand()*280:90+rand()*140;
     box(x+1,v,w-2,step-2,blend(stone,metal,rand()*.2));
     box(x+2,v,w-4,2,blend(stone,sun,.56));
     box(x+1,v+step-3,w-3,1,metal);
     for(let a=0;a<22;a++)box(x+rand()*w,v+rand()*(step-2),rand()*(boards?60:12),1,rand()<.5?'#ffffcc60':'#240e3626');
     for(const offset of [6,w-7]){box(x+offset,v+6,3,3,metal);box(x+offset,v+6,2,1,sun)}
     x+=w;
    }
   }
   const edge=y+76;
   box(0,edge,W,240,ink);
   for(let j=0;j<6;j++){
    for(let x=-65*(j%2);x<W;x+=130){
     const u=edge+42+j*31;
     box(x+2,u,127,29,blend(ink,roof,rand()*.52+.14));box(x+2,u,127,2,roof);
     for(let k=0;k<9;k++)box(x+rand()*105,u+rand()*28,rand()*22,3,'#00000028');
    }
   }
   for(let x=0;x<W;x+=144){
     box(x+1,edge,141,32,metal);box(x+1,edge,141,4,lamp);box(x+5,edge+7,130,17,ink);
     box(x+10,edge+10,120,11,roof);
     for(let j=14;j<141;j+=28)box(x+j,edge+14,6,4,lamp);
     if(x%576===0){
       box(x-38,edge+31,76,220,ink);box(x-29,edge+32,58,220,metal);
       for(let k=-21;k<25;k+=10)box(x+k,edge+40,3,208,ink);
       box(x-49,edge+40,98,20,roof);box(x-49,edge+42,98,4,lamp);
     }
   }
   grad(edge+60,165,['#04092800',ink]);
   if([0,4,10,11,12,13,16].includes(id)){
     for(let j=0;j<39;j++){
      const x=rand()*W;greenery(x,edge+52,32+rand()*77);
      for(let k=0;k<15;k++){
       const a=x+(rand()-.5)*88,l=rand()*124;
       for(let v=0;v<l;v+=7){
        box(a+Math.sin(v*.15)*4,edge+50+v,8,9,pick(['#1d5340','#49733a','#8f9d3f']));
        if(rand()<.08)star(a,edge+52+v,4,pick([lamp,sun,'#ffc4d0']));
       }
      }
     }
   }
   grad(y-49,54,['#28112755','#27102c00']);
   if(level===2)grad(y+184,104,[ink,'#0c0a19']);
 }
 function scenery(level){
   const y=rows[level],base=level?y-886:0,fg=y-43;
   c.save();c.beginPath();c.rect(0,base,W,y-base+288);c.clip();
   grad(base,y-base,[level===2?ink:sky,level===2?ridge:blend(sky,haze,.5),haze,haze]);
   const sx=1300+rand()*5560,sy=level?y-600:530;
   if(![3,8,10,15,19,20].includes(id)){
     glow(sx,sy,level?360:870,sun+'cc');orb(sx,sy,level?78:184,sun);
   }
   require('./districts.cjs').district({id,c,level,y,base,fg,W,rand,box,grad,orb,glow,line,stamp,star,pick,sky,haze,ridge,sun,valley,fluff,lamp,roof,ink,blend,rail,greenery,aqueduct,flags,town,mountain,clouds,deck});
   c.restore();
 }
 for(let i=0;i<3;i++)scenery(i);
 return canvas;
}
module.exports={draw,importTiles,sprites,rows,W,H};
async function architecture(id){
 const n=Math.floor(id/3),name='land'+n;
 if(atlas[name])return;
 const file='design/tiles/'+name+'.png';
 atlas[name]=await loadImage(file);
 const {data,info:{width:w,height:h}}=await sharp(file).ensureAlpha().raw().toBuffer({resolveWithObject:true});
 let lines=[];
 for(let y=0;y<h;y++){
   let count=0;
   for(let x=0;x<w;x++)if(data[(y*w+x)*4+3]>104)count++;
   lines.push(count);
 }
 const seams=[0];
 for(let row=1;row<=2;row++){
   let at=0,best=Infinity;
   for(let y=Math.round((row-.24)*h/3);y<(row+.24)*h/3;y++){
     const score=lines[y]+Math.abs(y-row*h/3)*.01;
     if(score<best){best=score;at=y}
   }
   seams.push(at);
 }
 seams.push(h);
 for(let r=0;r<3;r++){
   let a=seams[r],b=seams[r+1];
   while(a<b&&lines[a]<9)a++;
   while(b>a&&lines[b-1]<9)b--;
   if(b-a<h*.19)throw Error('Invalid facade '+name);
   sprites['@'+(3*n+r)]={name,x:0,y:a,w,h:b-a};
 }
}
async function build(id){
 await architecture(id);
 if(!Number.isInteger(id)||!stops[id])throw Error('Unknown map');
 const name=String(id).padStart(2,'0'),dest='assets/maps/'+name;
 const canvas=draw(id);
 const pixels=sharp(canvas.data(),{raw:{width:W,height:H,channels:4}});
 const info=await pixels.clone().webp({lossless:true,effort:1}).toFile(dest+'.webp');
 await pixels.clone().extract({left:2048,top:2390,width:3072,height:1024}).resize(1024).webp({quality:90}).toFile(dest+'-view.webp');
 console.log(id,stops[id].name,info.width,info.height,info.size);
}
if(require.main===module)(async()=>{
 await importTiles();
 for(const id of process.argv.slice(2).map(Number))await build(id);
})().catch(e=>{console.error(e);process.exitCode=1});
