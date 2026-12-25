'use strict';
// Textures are drawn once at load. Physical wear is shared between the pigment,
// roughness and height channels. XY is the workbench, +Z points out of the dial.
function atelier(T,renderer,scene){
 const tau=Math.PI*2;let seed=1894;
 const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
 function canvas(n,h=n){let c=document.createElement('canvas');c.width=n;c.height=h;return c.getContext('2d')}
 function texture(c,raw=false){
  let t=new T.CanvasTexture(c.canvas);t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=Math.min(8,renderer.capabilities.getMaxAnisotropy());if(!raw)t.colorSpace=T.SRGBColorSpace;return t
 }
 function circle(c,r,color,w=1,x=0,y=0,fill=false){
  c.beginPath();c.arc(x,y,r,0,tau);if(fill){c.fillStyle=color;c.fill()}else{c.strokeStyle=color;c.lineWidth=w;c.stroke()}
 }
 function line(c,x,y,u,v,p,w=1){
  c.beginPath();c.moveTo(x,y);c.lineTo(u,v);c.strokeStyle=p;c.lineWidth=w;c.stroke()
 }
 function letters(c,t,x,y,size,col,font='Georgia',weight='normal'){
  c.textAlign='center';c.textBaseline='middle';c.fillStyle=col;c.font=weight+' '+size+'px '+font;c.fillText(t,x,y)
 }
 function radiate(c,count,draw){c.save();for(let i=0;i<count;i++){draw(i);c.rotate(tau/count)}c.restore()}
 function noise(n){
  const ctx=canvas(n);let img=ctx.createImageData(n,n);
  for(let i=0;i<n*n;i++){const v=rand()*255;img.data.set([v,v,v,255],i*4)}
  ctx.putImageData(img,0,0);return ctx
 }
 function grain(c,q=1){
  const n=c.canvas.width;c.save();
  for(const k of [8,32,90,260,700,n]){
   c.globalAlpha=(k===8?.21:k===n?.23:.14)*q;
   const src=noise(k).canvas;c.drawImage(src,0,0,n,c.canvas.height)
  }
  c.restore()
 }
 function surface(kind){
  const n=1024,c=canvas(n);c.fillStyle='#e3e3e3';c.fillRect(0,0,n,n);grain(c,.83);
  if(kind==='wood'){
   for(let j=0;j<5500;j++){
    let y=rand()*n,w=rand()*4,a=rand()*6,x=rand()*n;
    c.beginPath();
    for(let i=-6;i<=90;i++){
     const u=i*13,v=y+Math.cos(u*.009+y*.016)*6+Math.sin(u*.018+y*.04)*a+18*Math.exp(-((u-350)**2/30000+(y-600)**2/8000));
     c.lineTo(u,v)
    }
    c.lineWidth=w;c.strokeStyle=rand()<.5?'rgba(45,36,24,.14)':'rgba(240,213,170,.11)';c.stroke();
    line(c,x,y,x+rand()*165,y+rand()*4,'#21191231',rand()*1.5)
   }
  }else{
   for(let i=0;i<14000;i++){
    const x=rand()*n,y=rand()*n,r=rand()**5*125,a=rand()<.7?.11+rand()*.15:rand()*tau;
    line(c,x,y,x+Math.cos(a)*r,y+Math.sin(a)*r,rand()<.5?'#26242140':'#ffffff61',rand()*.98)
   }
   for(let i=0;i<2300;i++)circle(c,rand()**4*2+.1,'#150a0838',1,rand()*n,rand()*n,true)
  }
  return c
 }
 const wear=surface('metal'),fiber=surface('wood'),woodMap=texture(fiber),scratches=texture(wear,true),rough=texture(wear,true),flecks=texture(wear);
 const metal=(color,metalness=.85,r=.43,b=.009)=>new T.MeshStandardMaterial({color,metalness,roughness:r,map:flecks,roughnessMap:rough,bumpMap:scratches,bumpScale:b});
 const gold=metal(0xf5b862,.89,.42),edge=metal(0xffd384,.9,.31),brass=metal(0xb97838,.83,.49),
 bronze=metal(0x825033,.79,.56),steel=metal(0xaab6bb,.91,.36),black=metal(0x242c32,.72,.48),lacquer=metal(0x115158,.41,.42),
 navy=metal(0x102630,.42,.44),wine=metal(0x972a1a,.39,.39),rose=metal(0xef7841,.92,.32),
 wood=new T.MeshStandardMaterial({color:0x8a4320,map:woodMap,bumpMap:texture(fiber,true),bumpScale:.025,roughness:.48}),
 desk=wood.clone();desk.color.set(0x593225);
 const leather=metal(0x30382e,.09,.92,.024);
 const lume=new T.MeshStandardMaterial({color:0x28bfc4,metalness:.35,roughness:.17,emissive:0x13bcca,emissiveIntensity:1.6});
 const paper=new T.MeshStandardMaterial({color:0xc7a874,roughness:.89,map:flecks,bumpMap:scratches,bumpScale:.007});
 const ruby=new T.MeshStandardMaterial({color:0xde2713,metalness:.2,roughness:.12,emissive:0xc2200c,emissiveIntensity:.5});
 // An HDR reflection field. Tall cool windows, a warm lantern, dark ceiling rafters.
 const w=768,h=384,pixels=new Float32Array(w*h*4);
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){
  const u=x/w,v=y/h,lat=(v-.5)*Math.PI,lon=(u-.5)*tau;
  const a=Math.cos(lon)*Math.cos(lat),b=Math.sin(lat),z=Math.sin(lon)*Math.cos(lat);
  const sky=Math.max(0,z)*.48+.035;
  let cold=(b>.42&&z>.06&&z<.82&&Math.abs(a)<.68&&Math.abs(a)>.02&&Math.abs(z-.45)>.018)?3.4:0;
  cold+=Math.max(0,-a)**20*1.1;
  const hot=14*Math.max(0,a*.76+b*.52+z*.39)**36+(z>.7&&z<.92&&b<-.1&&a<.36?1.45:0);
  pixels.set([sky+hot+cold*.55,sky*.94+hot*.62+cold*.8,sky*.92+hot*.26+cold*1.16,1],4*(x+y*w))
 }
 const hdr=new T.DataTexture(pixels,w,h,T.RGBAFormat,T.FloatType);hdr.mapping=T.EquirectangularReflectionMapping;hdr.needsUpdate=true;
 const pmrem=new T.PMREMGenerator(renderer);scene.environment=pmrem.fromEquirectangular(hdr).texture;hdr.dispose();pmrem.dispose();
 function print(c,kind='dial'){
  const t=texture(c);
  return new T.MeshStandardMaterial({map:t,bumpMap:kind==='dial'?t:scratches,bumpScale:kind==='dial'?.014:.004,metalness:kind==='dial'?.57:.08,roughness:kind==='dial'?.44:.79,roughnessMap:rough})
 }
 const light='#ffda85',ink='#362218';
 function face(k,ro,ri){
  const n=1536,c=canvas(n),t=ro?768/ro:1,r=768,I=t*ri,mid=(r+I)/2,col=k===0?ink:light;
  c.fillStyle=['#d4a15b','#14444e','#172735','#102532','#21272a'][k];c.fillRect(0,0,n,n);
  c.save();c.translate(768,768);
  for(let i=0;i<1600;i++){
   const rad=rand()*768;c.beginPath();const a=rand()*tau;c.arc(0,0,rad,a,a+rand()*.9);
   c.strokeStyle=rand()>.5?'#fff9da22':'#0a060924';c.lineWidth=rand()*1.5;c.stroke()
  }
  for(const a of [r-12,r-20,I+10,I+17])circle(c,a,col,1.9);
  if(k<2){
   const shift=k?16:13;
   radiate(c,k?120:360,i=>{
    const m=k?10:30;
    line(c,0,-r+22,0,-r+(i%m===0?58:i%5===0?46:32),col,i%m===0?4:i%5===0?2.8:1.25)
   });
   radiate(c,12,i=>{
    const val=Vault.values[k][i].replace('°','');
    letters(c,val,0,-mid+shift,k?76:48,col,'Georgia','bold');
    c.save();c.rotate(tau/24);c.translate(0,-mid+shift);
    c.rotate(Math.PI/4);c.fillStyle=col;c.fillRect(-6,-6,12,12);c.restore()
   })
  }else if(k===2){
   radiate(c,8,i=>{
    circle(c,81,light,2,0,-mid);
    circle(c,73,'#0d141e',1,0,-mid,true);
    for(let y=-71;y<=71;y++){
     const d=Math.sqrt(71**2-y*y),edge=Math.cos(tau*i/8)*d;
     line(c,i<=4?edge:-d,-mid+y,i<=4?d:-edge,-mid+y,'#ffe5af',1.6)
    }
    c.rotate(Math.PI/8);letters(c,'✦',0,-mid,45,light,'serif');c.rotate(-Math.PI/8)
   })
  }else if(k===3){
   for(let j=0;j<5;j++)circle(c,230+j*112,'#b89255',2);
   radiate(c,96,i=>line(c,0,-736,0,-(i%6?696:654),light,i%6?3:8));
   radiate(c,16,i=>{
    let h=i%4?i%2?335:455:634;
    c.beginPath();c.moveTo(0,-h);c.lineTo(66,-139);c.lineTo(0,-79);c.fillStyle='#c99550';c.fill();
    c.beginPath();c.moveTo(0,-h);c.lineTo(-66,-139);c.lineTo(0,-79);c.fillStyle='#ffecaa';c.fill()
   })
  }else{
   radiate(c,72,i=>line(c,0,-744,0,i%9?-707:-612,light,i%9?3:8));
   radiate(c,8,i=>letters(c,String(i),0,-530,90,light))
  }
  c.restore();c.globalAlpha=.28;c.globalCompositeOperation='overlay';c.drawImage(wear.canvas,0,0,n,n);
  return print(c)
 }
 function label(txt,bg='#241e18',fg=light,n=93){
  const c=canvas(1024,180);c.fillStyle=bg;c.fillRect(0,0,1024,180);letters(c,txt,512,96,n,fg);
  return print(c)
 }
 function map(){
  const c=canvas(1536,1152);c.fillStyle='#e1ca97';c.fillRect(0,0,1536,1152);
  for(let i=0;i<24;i++){line(c,i*70,0,i*70,1152,'#8663437e');line(c,0,70*i,1536,70*i,'#8663437e')}
  for(let j=0;j<32;j++){
   c.save();c.translate(rand()*1536,rand()*1152);c.scale(.2+rand(),.3+rand());c.rotate(rand()*tau);
   const path=new Path2D();let a=rand()*6;
   for(let i=0;i<160;i++){const u=tau*i/160,r=90+28*Math.sin(u*3+a)+10*Math.cos(u*6)+rand()*13;path.lineTo(r*Math.sin(u),r*Math.cos(u))}
   path.closePath();c.strokeStyle='#805c3f';c.lineWidth=3;c.fillStyle='#baad7a';c.fill(path);c.stroke(path);
   for(let m=0;m<5;m++){c.scale(1.05,1.05);c.strokeStyle='#925b334f';c.lineWidth=1;c.stroke(path)}c.restore()
  }
  c.save();c.translate(292,312);for(let i=1;i<7;i++)circle(c,20*i,'#654d32',1);
  radiate(c,32,i=>{line(c,0,0,0,1800,'#5a4e3644');if(!(i%2)){c.beginPath();c.moveTo(0,-(i%4?60:166));c.lineTo(-12,0);c.lineTo(9,0);c.fillStyle=i%4?'#685134':'#573b28';c.fill()}});
  c.restore();letters(c,'M A R E    B O R E A L E',980,270,39,'#674634');
  letters(c,'Folio   17     ·     Soundings in Fathoms',460,1067,27,'#60432e');
  for(let j=0;j<570;j++)letters(c,1+Math.floor(rand()*75),rand()*1500,rand()*1100,12,'#65553f');
  c.strokeStyle='#855a35';c.lineWidth=4;c.strokeRect(28,28,1480,1096);c.strokeRect(38,38,1460,1076);
  c.globalCompositeOperation='multiply';c.globalAlpha=.5;c.drawImage(wear.canvas,0,0,1536,1152);return print(c,'paper')
 }
 return {rand,canvas,texture,metal,gold,edge,brass,bronze,steel,black,lacquer,navy,wine,rose,wood,desk,leather,lume,paper,ruby,print,face,label,map,letters,circle,line,radiate}
}
