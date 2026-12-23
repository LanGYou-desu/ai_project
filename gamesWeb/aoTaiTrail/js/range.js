'use strict';
const sun=place(scene,new T.DirectionalLight(0xffd7a0,2.4),60,35,-80);
const fill=place(scene,new T.HemisphereLight(0xcbe6ff,0x88796e,1.55));
const frost={value:0},clock={value:0},lightDir={value:V(.28,.117,-1).normalize()};
scene.fog=new T.FogExp2(0xffe6c0,.00018);
// Shadows are rendered onto a transparent duplicate of the nearby DEM surface.
renderer.shadowMap.enabled=true;
renderer.shadowMap.type=T.PCFSoftShadowMap;
sun.castShadow=true;
Object.assign(sun.shadow.camera,{left:-13,right:13,bottom:-13,top:13,near:1,far:95});
sun.shadow.camera.updateProjectionMatrix();
sun.shadow.mapSize.set(1024,1024);sun.shadow.bias=-.00016;sun.shadow.normalBias=.026;
scene.add(sun.target);
const shade=new T.ShadowMaterial({color:0x060c19,opacity:.38,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1});
let receiver;
const grain=texture(512,(c,n)=>{
  const image=c.createImageData(n,n),random=seeded(872);
  for(let i=0;i<n*n*4;i+=4){
    image.data[i]=image.data[i+1]=image.data[i+2]=random()*255;image.data[i+3]=255;
  }
  c.putImageData(image,0,0);
});
grain.wrapS=grain.wrapT=T.RepeatWrapping;
const air=`
uniform float storm,time;
uniform sampler2D grain;
uniform vec3 sun;
varying vec3 pos;
float noise(vec2 p){return texture2D(grain,p/512.).x;}
float fractal(vec2 p){
  return .47*noise(p)+.25*noise(p*2.11)+.16*noise(p*4.21)+.08*noise(p*9.)+.04*noise(p*18.);
}
vec3 haze(vec3 ray){
 float l=pow(max(0.,dot(ray,sun)),6.);
 return mix(mix(vec3(.78,.817,.85),vec3(1.,.77,.52),l),vec3(.58,.67,.73),storm);
}
`;
const sky=mesh(scene,new T.SphereGeometry(8600,44,24),new T.ShaderMaterial({
  uniforms:{storm:frost,time:clock,grain:{value:grain},sun:lightDir},
  side:T.BackSide,depthWrite:false,
  vertexShader:`varying vec3 pos;void main(){pos=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
  fragmentShader:air+`
  void main(){
    vec3 d=normalize(pos);
    float h=max(d.y,0.);
    float s=max(dot(d,sun),0.);
    vec3 color=mix(haze(d),mix(vec3(.12,.34,.51),vec3(.15,.24,.35),storm),1.-exp(-4.7*h));
    vec2 p=d.xz/(h+.028)*vec2(2.4,4.6)+vec2(time*.047,0.);
    float n=fractal(p)+.16*fractal(p*5.);
    float layer=smoothstep(.51,.75,n)*smoothstep(.0,.135,h);
    color=mix(color,mix(vec3(.51,.56,.64),vec3(1.,.86,.69),pow(s,5.)+.27)*(1.32-n*.51),layer*.94);
    color+=vec3(1.,.59,.26)*(pow(s,18.)*.33+pow(s,240.)*.61+pow(s,2100.)*.6+smoothstep(.99962,.99968,s)*2.)*(1.-storm);
    gl_FragColor=vec4(color,1.);
  }`
}));
// A low-pass version of the class mask provides a continuous distant canopy.
function landTexture(){
  const a=new Uint8Array(2016*656*4);
  for(let j=0;j<656;j++)for(let i=0;i<2016;i++){
    const off=(j*2016+i)*4;
    for(let y=0;y<3;y++)for(let x=0;x<3;x++){
      const c=coverCells[(Math.floor(j/.3)+y)*6720+Math.floor(i/.3)+x];
      if(c===10)a[off]+=28;
      if(c===30)a[off+1]+=28;
      if(c===60)a[off+2]+=28;
    }
    a[off+3]=255;
  }
  const map=new T.DataTexture(a,2016,656,T.RGBAFormat);
  map.magFilter=map.minFilter=T.LinearFilter;map.needsUpdate=true;return map;
}
const landscape=new T.ShaderMaterial({
 uniforms:{storm:frost,time:clock,grain:{value:grain},sun:lightDir,habitat:{value:landTexture()},contact:{value:null},center:{value:null}},
 vertexShader:`varying vec3 pos,norm;void main(){norm=normal;pos=position;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}`,
 fragmentShader:air+`
 varying vec3 norm;uniform sampler2D habitat,contact;uniform vec2 center;
 void main(){
  vec3 v=pos-cameraPosition;float dist=length(v);vec3 d=v/dist;
  vec2 p=pos.xz;
  float patches=fractal(p*.029);
  float grit=fractal(p*3.8)*.55+fractal(p*32.)*.45;
  float f=fractal(p*.42)*.45+patches*.38+grit*.17;
  vec3 n=normalize(norm);
  vec3 stone=mix(vec3(.124,.151,.19),vec3(.53,.44,.33),smoothstep(.31,.66,f));
  vec2 raster=vec2(1530.-p.y/25.67,160.+p.x/30.82);
  vec3 cover=texture2D(habitat,(raster+vec2(patches-.5,grit-.5)*1.38)/vec2(2016.,656.)).rgb;
  vec3 grass=mix(vec3(.143,.217,.092),vec3(.558,.527,.22),smoothstep(.27,.73,patches*.63+f*.37));
  grass*=.8+.24*fractal(p*.88);
  float canopy=fractal(p*.29+patches*4.);
  vec3 wood=mix(vec3(.041,.095,.08),vec3(.261,.309,.144),smoothstep(.29,.73,canopy));
  float meadow=cover.g*smoothstep(.46,.94,n.y)*(1.-smoothstep(.55,.73,f))*(1.-.57*smoothstep(3600.,3760.,pos.y));
  vec3 albedo=mix(mix(stone,grass,meadow),wood,cover.r);
  float ice=smoothstep(.72,.91,f+.24*(n.y-.84)+.39*storm+.00032*(pos.y-3550.));
  albedo=mix(albedo,vec3(.92,.94,.95),ice);
  float light=smoothstep(-.22,.74,dot(n,normalize(sun+vec3(0.,.24,0.)))+(f-.5)*.54);
  vec3 c=albedo*mix(vec3(.37,.48,.66),vec3(1.36,1.044,.75),light*(1.-storm*.72));
  float shadow=texture2D(contact,.5+(p-center)/96.).a*(1.-smoothstep(29.,42.,dist));
  c*=(.23+1.32*grit)*(1.-shadow*vec3(.77,.71,.61));
  float fog=1.-exp(-dist*(.00022+storm*storm*.011));
  fog=max(fog,smoothstep(5700.,8500.,dist));
  float edge=min(min(raster.x,2015.-raster.x),min(raster.y,655.-raster.y));
  fog=max(fog,1.-smoothstep(4.,22.,edge));
  c=mix(c,haze(d),fog);
  gl_FragColor=vec4(c,1.);
 }`
});
let ground,landmarkStage,site,markers=[],baseX=Infinity,baseZ=Infinity;
function terrain(x,z){
  baseX=x;baseZ=z;
  const coords=[],ids=[];
  const column=Math.round(1530-z/dz),row=Math.round(160+x/dx);
  const u0=Math.max(0,column-354),u1=Math.min(2015,column+354),v0=Math.max(0,row-305),v1=Math.min(655,row+305);
  // A single continuous mesh, with coarser sampling in the distance.
  const axis=(a,b,o)=>{
    const out=[];for(let k=a;k<=b;k+=Math.abs(k-o)<36?1:Math.abs(k-o)<105?2:4)out.push(k);return out;
  };
  const cols=axis(u0,u1,column),rows=axis(v0,v1,row),w=cols.length;
  // Reserve the full regular grid before appending the fine shoreline vertices.
  for(const b of rows)for(const a of cols)coords.push((b-160)*dx,dem[b*2016+a],(1530-a)*dz);
  for(let j=0;j<rows.length;j++)for(let i=0;i<w;i++){
    const a=cols[i],b=rows[j],k=j*w+i;
    if(!i||!j)continue;
    const x=(b-160)*dx,z=(1530-a)*dz;
    if(x< -265||x>465||z<290||z>663){
      ids.push(k-w-1,k-1,k-w,k-w,k-1,k);continue;
    }
    const step=16;
    for(let r=0;r<=step;r++)for(let s=0;s<=step;s++){
      const m=coords.length/3;
      const u=x-(b-rows[j-1])*dx*(1-r/step),v=z+(a-cols[i-1])*dz*(1-s/step);
      coords.push(u,height(u,v),v);
      if(r&&s)ids.push(m-step-2,m-1,m-step-1,m-step-1,m-1,m);
    }
  }
  if(ground){ground.geometry.dispose();scene.remove(ground)}
  ground=mesh(scene,geometry(coords,ids),landscape);
  if(receiver)scene.remove(receiver);
  receiver=mesh(scene,ground.geometry,shade);
  receiver.receiveShadow=true;
}
function signpost(root,x,y,z,textValue,color=0xe9b45f){
  rod(root,0x5f4935,[x,y,z],[x,y+1.05,z],.035,.025);
  block(root,color,x,y+1.07,z,.28,.13,.025);
  label(root,textValue,x,y+1.23,z,.86);
}
function landmarkFeatures(g){
  if(landmarkStage){clearGroup(landmarkStage);scene.remove(landmarkStage)}
  landmarkStage=group(scene);
  const p=points(g.i),rand=seeded(711+g.i*91);
  // Each chapter gets a recognisable physical treatment rather than a generic marker.
  if(g.i===0){
    signpost(landmarkStage,p[0].x+2,height(p[0].x+2,p[0].z),p[0].z,'导航架',0xd35b39);
    for(let i=0;i<7;i++){
      const x=p[0].x+(rand()-.5)*12,z=p[0].z+(rand()-.5)*12,y=height(x,z);
      oval(landmarkStage,0x6d7267,x,y+.08,z,.25+rand()*.25,.12,.18+rand()*.16);
    }
  }else if(g.i===1){
    // The water-hole camp is a level meadow with a small spring beside the rocks.
    const x=p[2].x+10,z=p[2].z-12,y=height(x,z);
    for(let i=0;i<9;i++){
      const a=i*pi*2/9,xx=x+Math.cos(a)*(3+rand()*2),zz=z+Math.sin(a)*(3+rand()*2);
      oval(landmarkStage,0x667b54,xx,height(xx,zz)+.08,zz,.75,.13,.36);
    }

    signpost(landmarkStage,x+2,y,z,'水窝子营地',0x5ea9a2);
  }else if(g.i===2){
    // Aircraft Ridge is represented by three consecutive wind-carved rock ribs.
    for(let i=0;i<3;i++){
      const x=p[2].x+(i-1)*9,z=p[2].z-i*16,y=height(x,z);
      const rib=mesh(landmarkStage,new T.DodecahedronGeometry(1.8,1),0x565e58,x,y+1,z);rib.scale.set(1.9,.7,.62);rib.rotation.z=.2*i;
      signpost(landmarkStage,x+2,y,z,'梁'+(i+1)+'峰',0x947e52);
    }
  }else if(g.i===3){
    // 2800 camp has the small conifer patch and a low windbreak described in field notes.
    const x=p[2].x,z=p[2].z,y=height(x,z);
    for(let i=-2;i<=2;i++)block(landmarkStage,0x6f6655,x+i*1.1,y+.22,z+1.2,.94,.42,.34);
    signpost(landmarkStage,x-2,y,z-1,'2800营地',0xd39d4c);
  }else if(g.i===4){
    // Nine stepped blocks recall the glacial stone sea before Taibai Liang.
    for(let i=0;i<9;i++){
      const x=p[2].x+(i-4)*2.5,z=p[2].z+Math.sin(i*.7)*3,y=height(x,z);
      const rock=mesh(landmarkStage,new T.DodecahedronGeometry(.95+rand()*.45,1),i%3?0x69675f:0x83796b,x,y+.42,z);
      rock.scale.set(1.4,.7,1.12);rock.rotation.set(rand(),rand(),rand());rock.castShadow=true;
    }
    signpost(landmarkStage,p[2].x-7,height(p[2].x-7,p[2].z),p[2].z,'九重石海',0x8a8172);
  }else{
    const x=p[2].x,z=p[2].z;
    const y=height(x,z);
    for(let i=0;i<7;i++){
      const xx=x+(rand()-.5)*4,zz=z+(rand()-.5)*4,yy=height(xx,zz);
      const cairn=mesh(landmarkStage,new T.DodecahedronGeometry(.31+rand()*.12),0x777167,xx,yy+.2+i*.14,zz);
      cairn.scale.set(1.3,.62,.9);cairn.rotation.y=rand()*pi;
    }
    signpost(landmarkStage,x-3,y,z,'拔仙台',0xd35b39);
  }
}
function camp(g){
  if(site){clearGroup(site);scene.remove(site)}
  site=group(scene);
  markers=points(g.i).map(({x,z},i)=>{
    const p=group(site,x,height(x,z),z),c=0xf55119;
    p.quaternion.setFromUnitVectors(V(0,1,0),V(height(x-.5,z)-height(x+.5,z),1,height(x,z-.5)-height(x,z+.5)).normalize());
    if(i===2){
      const v=[],idx=[];
      for(let j=0;j<=24;j++){
        const t=j*pi/24;
        for(let k=0;k<=14;k++){
          const y=k/14,a=v.length/3;
          v.push(1.68*Math.cos(t)*(1-.29*Math.sin(y*pi)),1.72*Math.sin(t)*(.73+.27*Math.sin(y*pi)),(y-.5)*3);
          if(j&&k)idx.push(a-16,a-15,a,a-16,a,a-1);
        }
      }
      mesh(p,geometry(v,idx),new T.MeshStandardMaterial({color:c,side:T.DoubleSide}));
      for(const s of [-1,1]){
        oval(p,c,0,0,1.5*s,1.67,1.24,.02);
        oval(p,0x292a2a,0,0,1.54*s,.91,1.074,.02);
        for(const t of [-1,1])rod(p,0xfbb85e,[1.27*t,.74,s*1.5],[2.3*t,-.12,s*2],.012);
        if(s===1)for(const y of [0,.5,1]){
          const pts=Array.from({length:12},(_,j)=>{
            const t=j*pi/11;return [1.7*Math.cos(t)*(1-.29*Math.sin(y*pi)),1.75*Math.sin(t)*(.73+.27*Math.sin(y*pi)),(y-.5)*3];
          });
          cable(p,0x23272c,.029,...pts);
        }
      }
    }else{
      block(p,0x272f36,0,.28,0,.61,.5,.41);
      block(p,c,0,.51,0,.63,.13,.43);
      for(let s of [-1,1])block(p,0xa5abaa,s*.2,.36,.219,.065,.12,.018);
      if(!i){
        rod(p,0x232323,[0,.54,0],[.05,2.35,0],.026,.01);
        block(p,c,.33,2.1,0,.59,.26,.02);
      }
    }
    p.userData.glow=halo(p,i===1?0x55ebff:0xffad44,0,i===2?2.1:i===0?2.35:.77,0,1.18);
    p.traverse(o=>{if(o.isMesh)o.castShadow=true});
    return p;
  });
  landmarkFeatures(g);
}
const snow=particles(1550,.084,0xffffff);
const shadow=mesh(scene,new T.PlaneGeometry(1.64,2.14),new T.MeshBasicMaterial({map:soft,color:0x0a101c,transparent:true,depthWrite:false,opacity:.87}));
function mountainFrame(g,t,home){
  if(Math.hypot(baseX-g.x,baseZ-g.z)>330)terrain(g.x,g.z);
  vegetation.update(g.x,g.z);
  if(landmarkStage)landmarkStage.visible=!home;
  shadow.visible=home||(!eyes&&!panoramic);
  const storm=home?0:g.free?g.climate||0:[.035,.76,.22,.96,.57,.08][g.i];
  clock.value=t;frost.value=storm;
  sky.position.copy(camera.position);
  sun.intensity=2.45-storm*1.8;
  scene.fog.density=.0002+storm*storm*.011;
  scene.fog.color.set(0xffe4bd).lerp(new T.Color(0x92aaba),storm);
  const h=height(g.x,g.z);
  sun.position.set(g.x+11,h+17,g.z-27);sun.target.position.set(g.x,h,g.z);
  shade.opacity=.48-storm*.4;
  shadow.position.set(g.x,h+.045,g.z);
  shadow.quaternion.setFromUnitVectors(V(0,0,1),V(height(g.x-.5,g.z)-height(g.x+.5,g.z),1,height(g.x,g.z-.5)-height(g.x,g.z+.5)).normalize());
  if(site)site.visible=!home&&!g.free;
  for(const marker of markers)marker.userData.glow.visible=!panoramic;
  if(markers.length)markers[1].visible=!g.found.includes(g.i);
  snow.obj.visible=storm>.45;
  if(snow.obj.visible){
    const a=snow.a,rain=g.i===4&&!g.free;
    for(let i=0;i<a.count;i++)a.setXYZ(i,g.x+(i*13.75+t*4)%24-12,h+10-(i*39.37+t*(rain?12:2.32))%18,g.z+(i*31.15+t*.56)%25-12);
    a.needsUpdate=true;
  }
}

