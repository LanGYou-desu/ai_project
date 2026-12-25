'use strict';
const ballColors=['#f9f3db','#ffb912','#254cbd','#da201c','#63309c','#f55b12','#00705a','#851d2d','#0c0f14'];
function workshop(T,renderer,scene){
 let seed=793;
 const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
 function canvas(w,h=w){const c=document.createElement('canvas');c.width=w;c.height=h;return c.getContext('2d')}
 function tex(c,repeat=1,linear=false){
  const t=new T.CanvasTexture(c.canvas);t.wrapS=t.wrapT=T.RepeatWrapping;t.repeat.set(repeat,repeat);
  if(!linear)t.colorSpace=T.SRGBColorSpace;
  t.anisotropy=Math.min(8,renderer.capabilities.getMaxAnisotropy());return t
 }
 function circle(c,x,y,r,color){c.fillStyle=color;c.beginPath();c.arc(x,y,r,0,2*Math.PI);c.fill()}
 function grain(n){
  const c=canvas(n),img=c.createImageData(n,n);
  for(let y=0;y<n;y++)for(let x=0;x<n;x++){
   const i=(y*n+x)*4,v=135+rand()*112+Math.sin((x+y)*Math.PI*.72)*14;
   img.data.set([v,v,v,255],i)
  }
  c.putImageData(img,0,0);return c
 }
 // Warm bar lights, suspended rectangular luminaires and the turquoise table below.
 const width=1024,height=512,pixels=new Float32Array(width*height*4);
 for(let y=0;y<height;y++)for(let x=0;x<width;x++){
  const lon=(x/width-.5)*2*Math.PI,lat=(y/height-.5)*Math.PI;
  const a=Math.cos(lon)*Math.cos(lat),b=Math.sin(lat),z=Math.sin(lon)*Math.cos(lat);
  const u=a/Math.max(.001,z),v=b/Math.max(.001,z);
  const key=z>0&&Math.abs(u)<1.13&&Math.abs(v+.315)<.145&&Math.abs(u)>.035?10:0;
  const rim=z>0&&Math.abs(u)<.84&&Math.abs(v-.55)<.067?4:0;
  const base=z<-.045?.74*(1-Math.abs(z)*.68):.012;
  const tube=Math.abs(z-.18)<.028&&b>.2&&a<.84?6:0;
  const light=z>-.02&&z<.59&&a<-.34&&Math.sin(lon*19)>.76?3.2:0;
  const window=z>0&&z<.55&&b<-.56&&Math.abs(a-.34)<.07?1.68:0;
  pixels.set([key+rim*.63+base*.016+tube+light+.015+window*.1,
   key*.91+rim+base*.26+tube*.21+light*.42+.012+window,
   key*.75+rim*.9+base*.21+tube*.06+light*.17+.02+window],4*(x+y*width));pixels[4*(x+y*width)+3]=1
 }
 const hdr=new T.DataTexture(pixels,width,height,T.RGBAFormat,T.FloatType);hdr.mapping=T.EquirectangularReflectionMapping;hdr.needsUpdate=true;
 const pm=new T.PMREMGenerator(renderer);scene.environment=pm.fromEquirectangular(hdr).texture;hdr.dispose();pm.dispose();
 const fabric=grain(512),oak=grain(1024),wear=grain(512);
 for(let i=0;i<4200;i++){
  const y=rand()*1024;
  oak.beginPath();for(let x=0;x<=1024;x+=8)oak.lineTo(x,y+Math.sin(.012*x+y*.05)*5+Math.cos(x*.03+y*.07)*2);
  oak.strokeStyle=rand()<.5?'#2d120430':'#ffcf8430';oak.lineWidth=rand()*4;oak.stroke()
 }
 for(let i=0;i<11800;i++){
  const x=rand()*512,y=rand()*512;
  wear.beginPath();wear.moveTo(x,y);wear.lineTo(x+rand()*43,y+rand()*4);wear.lineWidth=.6;wear.strokeStyle='#51281727';wear.stroke();
  fabric.fillStyle=rand()>.5?'#fff9':'#0005';fabric.fillRect(x,y,1.5,.5)
 }
 const feltTex=tex(fabric,7),cloth=new T.MeshStandardMaterial({color:0x087067,map:feltTex,roughness:1,bumpMap:tex(fabric,7,true),bumpScale:.0015});
 const cushion=new T.MeshStandardMaterial({color:0x065a53,roughness:.94,bumpMap:tex(fabric,.38,true),bumpScale:.0013});
 const wood=new T.MeshPhysicalMaterial({color:0x722f19,map:tex(oak),roughness:.41,clearcoat:.47,clearcoatRoughness:.29,bumpMap:tex(oak,1,true),bumpScale:.007});
 const brass=new T.MeshStandardMaterial({color:0xd19b58,map:tex(wear),metalness:.81,roughness:.36,bumpMap:tex(wear,1,true),bumpScale:.005});
 const leather=new T.MeshStandardMaterial({color:0x211914,roughness:.57,bumpMap:tex(fabric,1,true),bumpScale:.012});
 const dark=new T.MeshStandardMaterial({color:0x0b0e10,roughness:.45,metalness:.37});
 const ivory=new T.MeshStandardMaterial({color:0xffe6ae,roughness:.36});
 const finish=tex(wear,2,true);
 function enamel(id){
  const c=canvas(1024,512),color=ballColors[id>8?id-8:id];
  c.fillStyle=ballColors[0];c.fillRect(0,0,1024,512);
  c.fillStyle=color;c.fillRect(0,id>8?145:0,1024,id>8?222:512);
  if(id)for(const x of [256,768]){
   circle(c,x,256,78,'#fff9e6');c.fillStyle='#121719';c.font='900 '+(id>9?86:115)+'px Arial';
   c.textAlign='center';c.textBaseline='middle';c.fillText(id,x,263);
   if(id===6||id===9)c.fillRect(x-20,309,40,5)
  }
  else for(const x of [256,768])for(const y of [128,256,384])circle(c,x,y,12,'#ba3029');
  for(let i=0;i<300;i++){
   const x=rand()*1024,y=rand()*512;c.beginPath();c.arc(x,y,5+rand()*69,rand()*5,rand()*5.4);c.strokeStyle='#8064530d';c.lineWidth=.5;c.stroke()
  }
  return new T.MeshPhysicalMaterial({map:tex(c),roughness:.172,roughnessMap:finish,clearcoat:1,clearcoatRoughness:.095,metalness:.035,envMapIntensity:1.45})
 }
 function fade(stops){
  const c=canvas(256),g=c.createRadialGradient(128,128,0,128,128,128);
  for(const [t,v] of stops)g.addColorStop(t,v);
  c.fillStyle=g;c.fillRect(0,0,256,256);return tex(c)
 }
 const ao=fade([[0,'#000000fa'],[.18,'#010505ed'],[.37,'#03101173'],[.56,'#00090d36'],[1,'#03131400']]);
 const halo=fade([[0,'#fff'],[.14,'#ffffffe0'],[.38,'#ffffff44'],[1,'#ffffff00']]);
 return {cloth,cushion,wood,brass,leather,ivory,dark,enamel,ao,halo,rand,tex,canvas}
}
