'use strict';
function dustMap(T){
 const n=512,bytes=new Uint8Array(n*n*4),rnd=Flight.rng(238);
 for(let y=0;y<n;y++)for(let x=0;x<n;x++){
  let a=0;
  for(let k=4;k<=256;k*=2){
   const X=x*k/n,Y=y*k/n,i=X|0,j=Y|0,u=Flight.smooth(0,1,X-i),v=Flight.smooth(0,1,Y-j);
   const h=(p,q)=>Flight.hash(p%k+k,q%k);
   a+=(Flight.mix(Flight.mix(h(i,j),h(i+1,j),u),Flight.mix(h(i,j+1),h(i+1,j+1),u),v)-.5)*Math.pow(4/k,.33)
  }
  const value=Flight.clamp(.5+a*.38,0,1);
  bytes.set([value*255,rnd()*255,Math.abs(a)*255,255],4*(y*n+x))
 }
 const map=new T.DataTexture(bytes,n,n);map.wrapS=map.wrapT=T.RepeatWrapping;map.generateMipmaps=true;
 map.minFilter=T.LinearMipmapLinearFilter;map.magFilter=T.LinearFilter;map.needsUpdate=true;return map
}
function desert(T,scene,id,air,map){
 const {terrain,noise,mix,rng}=Flight,rnd=rng(214+id);
 const group=new T.Group();scene.add(group);
 const player={value:new T.Vector3()};
 const mat=new T.ShaderMaterial({
  uniforms:{...air.uniforms,player,haze:{value:air.haze}},
  vertexShader:`
   attribute float shadeFactor;varying vec3 p,n;varying float light;
   void main(){
    vec4 w=vec4(position,1.); n=normal;
    #ifdef USE_INSTANCING
     w=instanceMatrix*w;n=normalize(mat3(instanceMatrix)*normal);
    #endif
    p=w.xyz;light=shadeFactor;gl_Position=projectionMatrix*viewMatrix*w;
   }`,
  fragmentShader:`
   uniform sampler2D tex;
   uniform vec3 shade,haze,sun,player,horizon;
   uniform float phase;
   varying vec3 p,n;varying float light;
   void main(){
    vec3 v=cameraPosition-p;
    float d=length(v);
    vec3 norm=normalize(n);
    float cliff=1.-smoothstep(.38,.91,norm.y);
    vec2 a=p.xz*.012;
    float layer=p.y*.67+2.6*sin(.024*p.x+.012*p.z)+3.*texture2D(tex,a*.15).r;
    vec2 b=vec2((p.x-p.z)*.01,layer*.033);
    float strata=texture2D(tex,b*.51).r*.7+texture2D(tex,b*2.).r*.3;
    vec3 s=texture2D(tex,p.xz*.023+vec2(.013,.018)*p.y).rgb;
    vec3 f=texture2D(tex,p.xz*.129+vec2(.035,.13)*p.y).rgb;
    float grit=(s.r-.5)*.44+(s.g-.5)*.17+(f.r-.5)*.19+(f.g-.5)*.2;
    vec3 albedo=mix(vec3(.76,.395,.218),vec3(.99,.68,.413),texture2D(tex,a*.41).r);
    albedo=mix(albedo,mix(vec3(.291,.146,.125),vec3(.97,.52,.282),strata),cliff*.95);
    albedo*=1.+grit+.065*cos(layer*4.7)*cliff;
    if(phase==3.)albedo=mix(albedo,vec3(.78,.87,.91)*(1.+grit),smoothstep(.5,.93,norm.y)*.92);
    vec3 L=normalize(vec3(.83,.5,-.55));
    float sunlit=clamp(dot(norm,L)+grit*.5,0.,1.)*light;
    vec3 c=albedo*(vec3(.17,.185,.25)+sun*sunlit*1.24)+shade*(.22+.32*norm.y);
    vec2 diff=(player.xz-p.xz)-vec2(1.25,-.82)*max(player.y-p.y,0.);
    c*=1.-.48*exp(-dot(diff,diff)/38.);
    vec3 fog=mix(haze,horizon,smoothstep(320.,1100.,d));
    float hazeFactor=1.-exp(-d*(phase==2.?.0036:.00218));
    c=mix(c,fog,hazeFactor);
    gl_FragColor=vec4(c,1.);
   }`
 });
 const columns=[];
 for(let x=-860;x<861;x+=Math.abs(x)>340?14:Math.abs(x)>210?6:2.75)columns.push(x);
 const grids=[],w=columns.length;
 const rock=new T.DodecahedronGeometry(1,0);
 for(let i=0;i<rock.attributes.position.count;i++){
  const p=rock.attributes.position;
  p.setY(i,Math.floor(p.getY(i)*4)/4)
 }
 rock.computeVertexNormals();
 const tmp=new T.Object3D();
 const shadow=(x,y,s)=>{
  let obstruction=-1000;
  for(let i of [7,18,38,76,124,193,273])obstruction=Math.max(obstruction,(terrain(x+i,s+i*.66,id)-y)/i);
  return .16+.84*Flight.smooth(.02,.25,.64-obstruction)
 };

 function chunk(k){
  if(grids[k+6])return;
  const start=k*192,rows=64,verts=new Float32Array((rows+1)*w*3),idx=[],shade=new Float32Array(verts.length/3);
  for(let j=0;j<=rows;j++)for(let i=0;i<w;i++){
   const x=columns[i],s=start+j*3,y=terrain(x,s,id),q=i+j*w;
   verts.set([x,y,-s],3*q);
   if(i%3===0||i===w-1)shade[q]=shadow(x,y,s);
   if(i&&j)idx.push(q-w-1,q-w,q,q-w-1,q,q-1)
  }
  for(let i=0;i<shade.length;i++)if(!shade[i]){
   const x=i%w;shade[i]=mix(shade[i-x%3],shade[i+Math.min(3-x%3,w-x-1)],(x%3)/3)
  }
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.BufferAttribute(verts,3));geo.setAttribute('shadeFactor',new T.BufferAttribute(shade,1));
  geo.setIndex(idx);geo.computeVertexNormals();
  const part=new T.Group();part.add(new T.Mesh(geo,mat));group.add(part);
  const rand=rng(731+id*31+k);
  const count=1500,stones=new T.InstancedMesh(rock.clone(),mat,count);
  const darkness=new Float32Array(count);
  for(let i=0;i<count;i++){
   const s=start+192*rand(),x=Flight.center(s,id)+(rand()-.5)*318;
   const y=terrain(x,s,id),size=.065+Math.pow(rand(),5)*(Math.abs(x-Flight.center(s,id))>64?6.5:1.32);
   tmp.position.set(x,Math.min(y,terrain(x-1.1,s,id),terrain(x+1.1,s,id))-.24*size,-s);tmp.scale.set(size*(1+rand()),size*(.29+rand()*.57),size);
   tmp.rotation.set(rand()*.32,rand()*6,rand()*.49);tmp.updateMatrix();stones.setMatrixAt(i,tmp.matrix);
   darkness[i]=shadow(x,y,s)*.78
  }
  stones.geometry.setAttribute('shadeFactor',new T.InstancedBufferAttribute(darkness,1));part.add(stones);grids[k+6]=part;
 }
 let current=-3,expanded=false;
 function update(f,inspect=false){
  const now=Math.floor(f.s/192);
  if(now!==current||expanded!==inspect){expanded=inspect;
   current=now;
   for(let k=now-(inspect?5:1);k<=now+5;k++)chunk(k);
   grids.forEach((o,i)=>o.visible=i-6>=now-(inspect?5:1)&&i-6<=now+5)
  }
  player.value.set(f.x,f.y,-f.s)
 }
 return {update,group}
}

// Repeat a small set of weathered tracking stations on outcrops beyond the flight corridor.
function surveyStations(T,scene,f){
 const unit=new T.Group(),tmp=new T.Object3D(),blocks=[];
 const shell=0xb6a697,frame=0x3d4246,warning=0xb54b24;
 function block(x,y,z,w,h,d,tint,rx=0,rz=0){
  tmp.position.set(x,y,z);tmp.scale.set(w,h,d);tmp.rotation.set(rx,0,rz);tmp.updateMatrix();
  blocks.push([tmp.matrix.clone(),new T.Color(tint)])
 }
 block(0,-5,0,15,24,13,frame);
 block(0,6,0,16,2.1,15,shell);
 block(0,9,0,11,6,10,frame);
 block(0,12,0,13,1.7,12,warning);
 for(let side of [-1,1]){
  block(side*5,7.8,0,1,3.7,11,shell);
  block(side*2,23,0,.59,23,.66,frame,0,.115*side);
  for(let i=0;i<6;i++){
   block(0,13.5+i*3.76,0,6-i*.53,.38,.54,shell);
   block(0,15.2+i*3.76,0,.25,5-i*.15,.32,frame,0,side*(.97-i*.097));
   block(side*(.63+i*.78),9.7,5.031,.52,1.06,.2,0xffbf65)
  }
 }
 block(0,34,0,6.71,1.3,5,frame);
 block(0,36,0,3.6,3,3.6,warning);
 block(0,42,0,.51,13,.45,shell);
 block(0,49,0,.91,1.84,.91,warning);
 for(let i=0;i<7;i++)block(-3,29-i*.83,0,1.3,.49,.81,i%2?warning:shell);
 for(let side of [-1,1]){
  block(side*12,-1,0,7,12,11,frame);
  block(side*12,5,0,8,.7,12,shell);
  for(let j=0;j<5;j++)block(side*12,7,-4+j*2,7,.28,1.91,0x163954,0,.24*side);
 }
 const mesh=new T.InstancedMesh(new T.BoxGeometry(),new T.MeshStandardMaterial({roughness:.7,metalness:.26}),blocks.length);
 blocks.forEach(([m,c],i)=>{mesh.setMatrixAt(i,m);mesh.setColorAt(i,c)});
 unit.add(mesh);
 const dish=new T.Mesh(new T.SphereGeometry(5.5,22,10,0,Math.PI*2,0,1.21),new T.MeshStandardMaterial({color:0xd1c5af,side:T.DoubleSide}));
 dish.scale.y=.54;dish.rotation.z=1.01;dish.position.set(-3,37,0);unit.add(dish);
 const point=new T.Mesh(new T.SphereGeometry(.81,10,6),new T.MeshBasicMaterial({color:0xff3914}));
 point.position.y=50;unit.add(point);
 const relays=[];
 for(let i=0;i<10;i++){
  const s=268+i*409,x=Flight.center(s,f.id)+(i%2?-1:1)*109;
  const base=unit.clone();base.position.set(x,Flight.terrain(x,s,f.id)+3,-s);
  base.rotation.y=i%2?.48:-.48;
  scene.add(base);relays.push(base)
 }
 return (s,t)=>relays.forEach(o=>{
  const d=-o.position.z-s;
  o.visible=d>-50&&d<860;o.children[2].visible=t%1.7<.77
 })
}
