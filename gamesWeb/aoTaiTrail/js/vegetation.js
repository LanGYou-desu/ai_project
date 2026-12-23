'use strict';
// Generate all views from the same world-space tiles. The camera only decides
// which off-screen tiles to cull. A shared instance buffer layout carries
// anchor, width, height, rotation, tint, wind phase and distance fade.
const vegetation=(()=>{
  const TAU=2*pi,{smooth,noise,stand,patch,cover}=ecology;
  const shapes={},layers=[],basis=V();
  function atlasTexture(draw,n=512){
    const tex=texture(n,(c,N)=>{c.scale(N/512,N/512);draw(c,seeded(23671))});
    tex.anisotropy=Math.min(4,renderer.capabilities.getMaxAnisotropy());
    return tex;
  }
  // Individual curved blades, seed heads and branching leaves form the
  // middle-distance clusters. The foreground also has solid bent geometry.
  const meadow=atlasTexture((c,r)=>{
    for(let i=0;i<420;i++){
      const x=52+r()*384,h=(.15+.84*r())*(1-.32*Math.abs(x-256)/220),w=1+r()*6;
      const lean=(x-256)*.52+(r()-.5)*145;
      const y=506-h*469;
      c.fillStyle=['#f8e7a8','#d4c884','#fff0af','#e8da91','#a9b963'][i%5];
      c.beginPath();c.moveTo(x-w,512);c.quadraticCurveTo(x+lean*.23,375-h*166,x+lean,y);
      c.quadraticCurveTo(x+lean*.23+w,375-h*152,x+w,512);c.fill();
      if(i%13===0){
        for(let j=0;j<7;j++){
          c.beginPath();c.ellipse(x+lean-j*lean*.011,y+j*3,2.1,5,.6*(j%2?1:-1),0,TAU);c.fill();
        }
      }
    }
  },256);
  const bush=atlasTexture((c,r)=>{
    for(let i=0;i<65;i++){
      const x=r()*404+54,y=35+r()*264+Math.abs(256-x)*.6;
      c.beginPath();c.moveTo(190+r()*132,512);c.lineTo(x,y);c.lineWidth=3+r()*5;c.strokeStyle='#705035';c.stroke();
      for(let k=0;k<25;k++){
        const a=r()*TAU,d=r()*65;
        c.fillStyle=['#cfce83','#718a43','#54703a','#9cab5c','#b9b566'][k%5];
        c.beginPath();c.ellipse(x+Math.cos(a)*d,y+Math.sin(a)*d,6+r()*5,13+r()*10,a,0,TAU);c.fill();
      }
    }
  });
  const flowers=atlasTexture((c,r)=>{
    for(let i=0;i<10;i++){
      const x=45+r()*410,y=65+r()*255;
      c.beginPath();c.moveTo(256,512);c.lineTo(x,y);c.strokeStyle='#869038';c.lineWidth=5;c.stroke();
      for(let j=0;j<6;j++){
        const a=j*pi/3;
        c.fillStyle=i%3?'#e0d3ff':'#fff8d0';c.beginPath();c.ellipse(x+Math.cos(a)*14,y+Math.sin(a)*14,16,9,a,0,TAU);c.fill();
      }
      c.fillStyle='#ffcd53';c.beginPath();c.arc(x,y,7,0,TAU);c.fill();
    }
  },256);
  // Recursive conifer silhouette used at a distance and for fine outer shoots.
  function needles(c,r,x,y,dx,dy,level){
    const shade=level===2?'#5a5d3e':['#a5ad71','#808e5a','#bac088','#a6ae69','#788653'][Math.floor(r()*5)];
    c.strokeStyle=shade;c.lineWidth=level===2?3.4:level?2.7:1.66;
    c.beginPath();c.moveTo(x,y);c.lineTo(x+dx,y+dy);c.stroke();
    if(!level)return;
    const branches=level===2?19:8;
    for(let j=0;j<branches;j++){
      const t=(j+r())/branches,k=(1.25-t)*(.12+.21*r());
      const a=(r()-.48)*1.4;
      needles(c,r,x+dx*t,y+dy*t,dx*k*.68-dy*a,dy*k+Math.abs(dx)*a*(level===2?.33:.61)-2,level-1);
    }
  }
  const evergreen=atlasTexture((c,r)=>{
    c.fillStyle='#544533';c.beginPath();c.moveTo(246,512);c.lineTo(254,4);c.lineTo(266,512);c.fill();
    for(let i=0;i<106;i++){
      const t=i/106,y=428-t*415;
      const w=(.32+.66*r())*239*Math.pow(1-t,.72);
      needles(c,r,255,y,w*(i%2?1:-1),w*(.16+.17*r()-.38*t),2);
    }
  });
  // A tapered branch with secondary shoots. Both planes follow the same
  // radial axis so the side profile remains visible from below.
  const bough=atlasTexture((c,r)=>{
    c.beginPath();c.moveTo(0,259);c.quadraticCurveTo(242,286,498,197);
    c.strokeStyle='#715539';c.lineWidth=6;c.stroke();
    for(let i=0;i<43;i++){
      const t=i/43,x=t*485,y=260+55*t-111*t*t;
      const span=(1-t)*(.46+r()*.54)*196+16;
      needles(c,r,x,y,(.32+.49*r())*span,span*(i%2?1:-1),2);
    }
  });
  const twig=geometry([0,0,0,1,0,0,0,1,0,1,1,0, 0,.5,-.29,1,.5,-.29,0,.5,.29,1,.5,.29],
    [0,1,2,1,3,2,4,5,6,5,7,6]);
  twig.setAttribute('uv',new T.Float32BufferAttribute([0,0,1,0,0,1,1,1,0,0,1,0,0,1,1,1],2));
  function cards(n){
    const positions=[],uv=[],ids=[];
    for(let j=0;j<n;j++){
      const a=j*pi/n,s=.5*Math.sin(a),c=.5*Math.cos(a),k=j*4;
      positions.push(-c,0,-s,c,0,s,-c,1,-s,c,1,s);
      uv.push(0,0,1,0,0,1,1,1);
      ids.push(k,k+1,k+2,k+1,k+3,k+2);
    }
    const geo=geometry(positions,ids);
    geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));return geo;
  }
  // Curve the middle-distance tufts, keeping the visible roots irregular.
  function curvedTuft(){
    const ps=[],ids=[],uv=[];
    for(let i=0;i<2;i++)for(let j=0;j<=5;j++){
      const t=j/5,u=t-.5,v=.13*Math.sin(5*u+i*2.5),k=ps.length/3;
      for(let y=0;y<=1;y++){
        ps.push(i?v-y*.09:u,y,i?u:v+y*.11);
        uv.push(t,y);
      }
      if(j)ids.push(k-2,k,k-1,k,k+1,k-1);
    }
    const geo=geometry(ps,ids);
    geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
    return geo;
  }
  function blades(){
    const ps=[],ids=[],r=seeded(84053);
    for(let j=0;j<22;j++){
      const a=r()*TAU,d=r()*.32,w=.014+r()*.023,h=.47+r()*.53,bend=.14+r()*.63,k=ps.length/3;
      for(const t of [0,.52,1]){
        const m=d+t*t*bend;
        for(const sign of [-1,1]){
          const b=w*sign*(1-t*.97);
          ps.push(m*Math.cos(a)+b*Math.sin(a),h*t*(1.-.42*t*t*bend),m*Math.sin(a)-b*Math.cos(a));
        }
      }
      ids.push(k,k+1,k+2,k+1,k+3,k+2,k+2,k+3,k+4,k+3,k+5,k+4);
    }
    return geometry(ps,ids);
  }
  const chunkMap=cards(2);
  const trunk=new T.CylinderGeometry(.003,.018,1,10,8,true).translate(0,.5,0);
  const wood=trunk.attributes.position;
  for(let i=0;i<wood.count;i++){
    const h=wood.getY(i),a=i%11;
    const f=1+Math.exp(-h*22)*(.53+.25*Math.sin(a*2.51327));
    wood.setX(i,wood.getX(i)*f+.004*Math.sin(h*5.4));
    wood.setZ(i,wood.getZ(i)*f);
  }
  trunk.computeVertexNormals();
  const stone=new T.DodecahedronGeometry(.57);
  // Shadowed base and back-lit tips read at eye height, independently of
  // card orientation. The same distance functions work for panorama faces.
  function shape(name,geo,map,near,far,sway,type=0){
    const mat=new T.ShaderMaterial({
      uniforms:{art:{value:map},grain:{value:grain},time:clock,storm:frost,sun:lightDir,
        span:{value:new T.Vector2(near,far)},bend:{value:sway}},
      defines:{CUTOUT:map?1:0,KIND:type},side:T.DoubleSide,
      vertexShader:`
      attribute vec4 anchor,form,tint;
      varying vec2 st;
      varying vec3 pos,vCol,vN;
      varying float tip,fade;
      uniform vec2 span;uniform float time,bend,storm;
      void main(){
        float d=length(cameraPosition-anchor.xyz);
        fade=(1.-smoothstep(span.y*.74,span.y,d));
        if(span.x>0.)fade*=smoothstep(span.x*.67,span.x,d);
        mat2 rot=mat2(form.y,form.z,-form.z,form.y);
        if(fade<.001){gl_Position=vec4(0.,0.,2.,1.);return;}
        vec3 p=position;
        vN=normal;vN.xz=rot*vN.xz;
        tip=clamp(p.y,0.,1.);
        #if KIND==2
          p*=1.22-.39*abs(p);
          p.y+=.095*sin(p.x*14.+form.w)*sin(p.z*16.)+.19*p.x*sin(form.w);
          p.x+=.09*p.y*cos(form.w*3.);
          p.z*=.7+.27*sin(form.w*51.);
          tip=clamp(p.y+.47,0.,1.);
        #endif
        float size=fade;
        #if KIND==4
          p.xz*=.54+.46*smoothstep(27.,56.,d);
        #elif KIND==6
          tip=p.x;
          p.y-=p.x*(.12+.42*sin(form.w*5.));
        #elif KIND==5
          tip=p.x;
          p.y-=.5+p.x*(.12+.42*sin(form.w*5.));
        #endif
        p.xz=rot*p.xz*anchor.w*size;
        p.y*=form.x*size;
        float wave=sin(time*1.85+anchor.x*.48+anchor.z*.38)+.43*sin(3.7*time+form.w);
        p.x+=bend*tip*tip*(.42+wave*.48+storm)*form.x;
        pos=p+anchor.xyz;st=uv;vCol=tint.rgb;
        gl_Position=projectionMatrix*viewMatrix*vec4(pos,1.);
      }`,
      fragmentShader:air+`
      varying vec3 vCol,vN;varying vec2 st;varying float tip,fade;
      uniform sampler2D art;
      void main(){
        vec3 ray=pos-cameraPosition;
        float d=length(ray);
        vec3 color=vCol;
        #if CUTOUT==1
          vec4 tex=texture2D(art,st);
          if(tex.a<.37)discard;
          color*=tex.rgb;
        #endif
        float sunward=pow(max(0.,dot(normalize(ray),sun)),4.);
        #if KIND==2
          float veins=fractal(vec2(pos.x+pos.z*.56,pos.y+.29*pos.z)*15.);
          vec3 facet=normalize(cross(dFdx(pos),dFdy(pos)));
          float light=dot(facet,normalize(sun+vec3(0.,.53,0.)));
          vec2 stoneUV=vec2(pos.x*.7+pos.z,pos.y+pos.x*.37);
          float mineral=fractal(stoneUV*54.);
          float split=1.-smoothstep(.013,.077,abs(sin(stoneUV.y*17.+veins*1.9)));
          float moss=smoothstep(.57,.74,fractal(stoneUV*4.)+.17*(mineral-.5))*smoothstep(.15,.7,facet.y);
          color=mix(color,vec3(.42,.44,.245),moss*.78);
          color*=(.52+.63*mineral+.32*tip)*(1.-.38*split);
          color*=mix(vec3(.46,.57,.78),vec3(1.45,1.21,.97),smoothstep(-.2,.87,light))*(.55+veins*.87);
          color=mix(color,vec3(.78,.83,.9),smoothstep(.86,1.,tip+storm*.32)*storm);
        #elif KIND==3
          float bark=fractal(vec2(pos.x+pos.z*.77,pos.y*.12)*52.);
          float grooves=smoothstep(.37,.61,bark);
          float direct=max(.0,dot(normalize(vN),sun));
          color*=mix(vec3(.34,.37,.43),vec3(1.51,1.34,1.23),grooves)*(.66+.67*direct);
          color+=vec3(.13,.15,.073)*smoothstep(.58,.72,fractal(pos.xz*17.+pos.y*3.))*(1.-tip);
        #else
          color*=mix(vec3(.29,.30,.34),vec3(1.14,1.04,.91),pow(tip,.8));
          color+=vec3(.29,.18,.049)*tip*sunward;
          color=mix(color,vec3(.77,.84,.9),storm*storm*smoothstep(.34,.99,tip)*.66);
        #endif
        color*=.88+.12*cos(pos.x*.72+pos.z*.93);
        float fog=1.-exp(-d*(.00022+storm*storm*.011));
        gl_FragColor=vec4(mix(color,haze(normalize(ray)),fog),1.);
      }`
    });
    shapes[name]={geo,mat};
  }
  shape('blade',blades(),null,0,11.9,.19);
  shape('tuft',curvedTuft(),meadow,8,45,.153);
  shape('sward',chunkMap,meadow,32,96,.117);
  shape('flower',chunkMap,flowers,0,29,.1);
  shape('shrub',cards(3),bush,0,84,.061);
  shape('chip',new T.IcosahedronGeometry(.56,0),null,0,14,0,2);
  shape('rock',stone,null,0,95,0,2);
  shape('stem',trunk,null,0,72,0,3);
  shape('crown',chunkMap,evergreen,0,475,.006,4);
  shape('spray',twig,bough,0,58,.019,5);
  function batch(){
    const store={};
    function add(name,x,y,z,w,h,a,r,g,b,phase){
      (store[name]??=[]).push(x,y,z,w,h,Math.cos(a),Math.sin(a),phase,r,g,b,0);
    }
    function finish(){
      const objects=[];
      for(const [key,values] of Object.entries(store)){
        const {geo,mat}=shapes[key];
        const geom=new T.InstancedBufferGeometry();
        geom.index=geo.index;
        for(const k in geo.attributes)geom.setAttribute(k,geo.attributes[k]);
        const data=new T.InstancedInterleavedBuffer(Float32Array.from(values),12,1);
        for(const [j,k] of ['anchor','form','tint'].entries())
          geom.setAttribute(k,new T.InterleavedBufferAttribute(data,4,4*j));
        geom.instanceCount=values.length/12;
        const box=new T.Box3();
        for(let i=0;i<values.length;i+=12)box.expandByPoint(basis.fromArray(values,i));
        box.expandByScalar(key==='crown'||key==='stem'||key==='spray'?21:3);
        geom.boundingSphere=box.getBoundingSphere(new T.Sphere());
        const item=mesh(scene,geom,mat);
        item.userData.range=mat.uniforms.span.value.y;
        objects.push(item);
      }
      return objects;
    }
    return {add,finish};
  }
  function lawn(x,z,size,r,{add}){
    const n=size<=8?23:3.2;
    for(let i=0;i<size*size*n;i++){
      const u=x+r()*size,v=z+r()*size,p=patch(u,v),j=r();
      if(j>p.grass)continue;
      const a=r()*TAU,h=p.blade*(.67+r()*.59),k=(.56+r()*.28)*(p.c===10?.72:1);
      const dry=smooth(.42,.76,noise(u*.08,v*.08));
      const red=k*(.65+dry*.46),green=k*(.86+dry*.14),blue=k*(.39+dry*.26);
      if(size<=8){
        add('blade',u,p.h-.022,v,.415,h*1.19,a,red,green,blue*.7,r()*TAU);
        if(r()<.009)add('flower',u,p.h-.01,v,.21,h+.06,a,1.1,1.1,1.16,r()*TAU);
      }else{
        add('tuft',u,p.h-.04,v,.66+r()*.52,h*1.13,a,red,green+.08,blue+.08,r()*TAU);
      }
    }
  }
  function gravel(x,z,size,r,{add}){
    for(let i=0;i<size*size*.74;i++){
      const u=x+r()*size,v=z+r()*size,p=patch(u,v),a=r()*TAU;
      if(ecology.hash(Math.floor(u*31),Math.floor(v*31))<p.grass){
        const dry=smooth(.42,.76,noise(u*.08,v*.08));
        add('sward',u,p.h-.065,v,2.16,p.blade*1.31,a,.44+dry*.3,.7+dry*.11,.39,a);
      }
      if(p.shrub>.08&&r()<p.shrub*1.74){
        const h=(.3+.78*r())*(1-.58*smooth(3250,3580,p.h));
        add('shrub',u,p.h-.085,v,h*2.05,h,a,.72,.8,.68,r()*TAU);
      }
      if(p.c!==80&&r()<p.stone+.06){
        const s=.08+(r()**2)*(.32+1.54*p.stone),l=.26+r()*.21;
        add('rock',u,p.h-.032,v,s,s*(.35+.48*r()),a,l,l*.966,l*.92,r()*TAU);
      }
    }
  }
  function chips(x,z,size,r,{add}){
    for(let i=0;i<size*size*1.65;i++){
      const u=x+r()*size,v=z+r()*size,p=patch(u,v);
      if(p.c===80||r()>p.stone*.92)continue;
      const s=.03+.2*r()**3,a=r()*TAU,l=.22+.32*r();
      add('chip',u,p.h-.002,v,s,s*(.42+.36*r()),a,l,l*.93,l*.8,r()*TAU);
    }
  }
  function trees(x,z,size,r,{add}){
    // One jittered sample per 2.86 m square. The acceptance probability
    // represents the local stem density in a fully wooded hectare.
    for(let j=0;j<28;j++)for(let i=0;i<28;i++){
      const u=x+(i+.13+.74*r())*size/28,v=z+(j+.13+.74*r())*size/28;
      if(cover(u,v)!==10)continue;
      const y=height(u,v),s=stand(y,r());
      const slope=Math.hypot(height(u+3,v)-height(u-3,v),height(u,v+3)-height(u,v-3))/6;
      if(r()>s.density/1225*(1-smooth(.46,1.09,slope)))continue;
      const a=r()*TAU,h=s.h,w=h*(.38+.17*r()+s.exposure*.32);
      const fir=r()<s.fir,k=.51+.35*r();
      const red=k*(fir?.39:.71),green=k*(fir?.72:.89),blue=k*(fir?.79:.59);
      add('crown',u,y-.19,v,w,h+.19,a,red,green,blue,r()*TAU);
    }
  }
  // A solid tapering core underneath each near bough, sharing the angle
  // and droop of the needle sprays. Far trees retain the existing cards.
  const limb=new T.CylinderGeometry(.002,.012,1,5,1,true).translate(0,.5,0).rotateZ(-pi/2);
  shape('limb',limb,null,0,29,0,6);
  function branches(x,z,size,r,{add}){
    
    trees(x,z,size,r,{add:(_,u,y,v,w,h,a,red,green,blue,phase)=>{
      const random=seeded(phase*1e7);
      add('stem',u,y-.13,v,Math.min(10,h*.96),h,a,.34,.226,.152,0);
      for(let j=0;j<42;j++){
        const t=.157+j*.0197+random()*.022,b=a+j*2.4+random()*.53;
        const reach=w*Math.pow(1-t,.79)*(.4+random()*.29);
        if(j<33)add('limb',u,y+t*h,v,reach,reach*.52,b,.32,.21,.136,phase+j);
        add('spray',u,y+t*h,v,reach,reach*(.37+random()*.31),b,red*1.18,green*1.22,blue*1.21,phase+j);
      }
    }});
  }
  // A stable grid per level. Reuse shared archetypes when tiles leave range.
  function level(size,radius,build,seed){
    const cache=new Map();
    let oldX,oldZ;
    layers.push((x,z)=>{
      const tx=Math.floor(x/size),tz=Math.floor(z/size);
      if(tx===oldX&&tz===oldZ)return;
      oldX=tx;oldZ=tz;
      for(const [k,tile] of cache){
        if(Math.abs(tile.a-tx)<=radius&&Math.abs(tile.b-tz)<=radius)continue;
        for(const obj of tile.objects){scene.remove(obj);obj.geometry.dispose()}
        cache.delete(k);
      }
      for(let a=tx-radius;a<=tx+radius;a++)for(let b=tz-radius;b<=tz+radius;b++){
        const k=a+','+b;
        if(cache.has(k))continue;
        const random=seeded(Math.imul(a,471619)^Math.imul(b,943831)^seed);
        const buf=batch();build(a*size,b*size,size,random,buf);
        cache.set(k,{a,b,objects:buf.finish()});
      }
    });
  }
  level(8,2,chips,1631);level(6,2,lawn,3101);level(16,3,lawn,3691);level(32,3,gravel,3750);
  level(80,1,branches,719);level(80,6,trees,719);
  // Fit the surface to the satellite water mask in polar samples. The
  // surrounding terrain and the walkable shore use the same outline.
  for(const lake of ecology.tarns){
    const radial=Array.from({length:96},(_,i)=>{
      const a=TAU*i/96;
      let d=0;
      while(d<85 && cover(lake.x+d*Math.cos(a),lake.z+d*Math.sin(a))===80)d+=.6;
      return d;
    });
    const vertices=[lake.x,lake.level,lake.z],indices=[];
    lake.radius=radial.map((v,i)=>(radial[(i+94)%96]+2*radial[(i+95)%96]+3*v+2*radial[(i+1)%96]+radial[(i+2)%96])/9);
    lake.radius.forEach((d,i)=>{
      const a=TAU*i/96;
      vertices.push(lake.x+d*Math.cos(a),lake.level,lake.z+d*Math.sin(a));indices.push(0,i+1,1+(i+1)%96);
    });
    mesh(scene,geometry(vertices,indices),new T.ShaderMaterial({
      uniforms:{grain:{value:grain},storm:frost,sun:lightDir,time:clock},
      side:T.DoubleSide,
      vertexShader:'varying vec3 pos; void main(){pos=position;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}',
      fragmentShader:air+`
      void main(){
        vec3 ray=pos-cameraPosition;
        vec3 d=normalize(ray);
        vec2 p=pos.xz*vec2(1.45,7.5);
        float n=fractal(p+time*.7)+fractal(p*.28-time*.38)-1.;
        float f=pow(clamp(1.+d.y+n*.13,0.,1.),4.);
        vec3 surface=mix(vec3(.024,.22,.225),vec3(.46,.73,.81),f)+n*.13;
        surface+=vec3(1.,.8,.49)*pow(max(0.,dot(reflect(d,normalize(vec3(n*.05,1.,n*.14))),sun)),180.);
        gl_FragColor=vec4(mix(surface,haze(d),1.-exp(-length(ray)*(.00022+storm*storm*.011))),1.);
      }`
    }));
  }
  // Bake a small neighbourhood of contact shadows in ground coordinates.
  // Snapping to whole texels keeps the pattern fixed while turning or walking.
  const map=texture(512,()=>{}),c=map.image.getContext('2d');
  map.flipY=false;map.generateMipmaps=false;map.minFilter=T.LinearFilter;
  const center=new T.Vector2(Infinity,Infinity);
  landscape.uniforms.contact.value=map;
  landscape.uniforms.center.value=center;
  const trunks=[];
  function localShade(x,z){
    const X=Math.round(x/12)*12,Z=Math.round(z/12)*12;
    if(X===center.x&&Z===center.y)return;
    center.set(X,Z);trunks.length=0;
    c.setTransform(1,0,0,1,0,0);c.clearRect(0,0,512,512);
    c.setTransform(512/96,0,0,512/96,256,256);
    for(const obj of scene.children){
      const tree=obj.material===shapes.crown.mat,rock=obj.material===shapes.rock.mat;
      if(!tree&&!rock&&obj.material!==shapes.shrub.mat)continue;
      const data=obj.geometry.attributes.anchor.data.array;
      c.globalAlpha=tree?.94:rock?.93:.72;
      for(let i=0;i<data.length;i+=12){
        const u=data[i]-X,v=data[i+2]-Z;
        if(Math.abs(u)>52||Math.abs(v)>52)continue;
        const w=data[i+3],h=data[i+4];
        if(tree&&Math.abs(u)<20&&Math.abs(v)<20)trunks.push([data[i],data[i+2],.18+Math.min(10,h)*.019]);
        if(w<.23)continue;
        const r=w*(rock?.96:.88);
        c.drawImage(soft.image,u-r-h*.1,v-r+h*.29,r*2,r*2+h*.2);
      }
    }
    map.needsUpdate=true;
  }
  function avoidTrees(x,z){
    for(const [u,v,r] of trunks){
      const dx=x-u,dz=z-v;
      if(Math.abs(dx)>r||Math.abs(dz)>r)continue;
      const d=Math.hypot(dx,dz);
      if(d<r&&d>0){x=u+r*dx/d;z=v+r*dz/d}
    }
    return [x,z];
  }
  return {avoidTrees,update(x,z){
    for(const draw of layers)draw(x,z);
    localShade(x,z);
    // Cull whole tiles before running the per-instance fade shader.
    for(const obj of scene.children){
      if(!obj.userData.range)continue;
      const ball=obj.geometry.boundingSphere;
      obj.visible=ball.center.distanceToSquared(camera.position)<(ball.radius+obj.userData.range)**2;
    }
  }};
})();

