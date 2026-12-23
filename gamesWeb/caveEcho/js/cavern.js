'use strict';
// Transport a local right/up frame along each surveyed passage.
// Sampling by chainage keeps the mesh, lighting, line and player in the same frame.
let tunnel,stations=[],boxes=[],tags=[],caveLife,route,wall,uniforms,water;
const lamp=place(scene,new T.DirectionalLight(0xa8eaff,2),4,6,-4);
place(scene,new T.HemisphereLight(0xbbeaff,0x225483,1.6));
const fill=place(scene,new T.PointLight(0x7be8ff,2.2,6));
const glow=place(scene,new T.PointLight(0xc7fff9,3.2,7));
const silt=particles(1500,.042,0xc7ffff);
const cloudDust=particles(1350,.044,0xcab895);
cloudDust.obj.frustumCulled=false;
const bubbles=particles(65,.048,0xcbffff);
const blue=new T.Color();
// Additive beam with soft falloff in camera space.
const cone=mesh(scene,new T.CylinderGeometry(.032,1.03,4.8,48,1,true),new T.ShaderMaterial({
  transparent:true,depthWrite:false,side:T.DoubleSide,blending:T.AdditiveBlending,
  uniforms:{strength:{value:.32}},
  vertexShader:`varying vec3 n,v;varying float fade;
  void main(){vec4 p=modelViewMatrix*vec4(position,1.);n=normalMatrix*normal;v=-p.xyz;fade=uv.y;
    gl_Position=projectionMatrix*p;}`,
  fragmentShader:`varying vec3 n,v;varying float fade;uniform float strength;
    void main(){float f=abs(dot(normalize(n),normalize(v)));
    gl_FragColor=vec4(.63,.92,1.,strength*f*f*fade*fade);}`
}));
const shaftOrigin=halo(scene,0xbffeff,0,0,0,.55);
const deepGlow=halo(scene,0x5deaff,0,0,0,12,.66);
const noiseMap=texture(512,(ctx,n)=>{
  const a=ctx.createImageData(n,n),r=seeded(123);
  for(let i=0;i<a.data.length;i+=4){
    a.data[i]=r()*255;a.data[i+1]=r()*255;a.data[i+2]=r()*255;a.data[i+3]=255;
  }
  ctx.putImageData(a,0,0);
});
noiseMap.wrapS=noiseMap.wrapT=T.RepeatWrapping;
function section(s){
  const n=clamp(s/route.total,0,1)*(stations.length-1),i=Math.min(stations.length-2,Math.floor(n)),a=stations[i],b=stations[i+1],t=n-i;
  const v=a.v.clone().lerp(b.v,t).normalize(),r=a.r.clone().lerp(b.r,t).normalize();
  return {p:a.p.clone().lerp(b.p,t),v,r,u:r.clone().cross(v).normalize(),w:a.w*(1-t)+b.w*t,h:a.h*(1-t)+b.h*t};
}
function at(f,x=0,y=0){return f.p.clone().addScaledVector(f.r,x*f.w).addScaledVector(f.u,y*f.h)}
function waterMaterial(){
  uniforms={
    backup:{value:0},tile:{value:noiseMap},time:{value:0},lamp:{value:V()},dir:{value:V()},ambient:{value:blue},
    mist:{value:.07},power:{value:1},back:{value:V()},scan:{value:0},aperture:{value:1},dust:{value:0},kind:{value:route===caves[0]?0:route===caves[1]?1:route===allSites[5]?3:route===allSites[8]?4:2}
  };
  return new T.ShaderMaterial({side:T.DoubleSide,uniforms,
  vertexShader:`
    varying vec3 point,n;
    void main(){
      point=position;n=normal;
      gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);
    }`,
  fragmentShader:`
    uniform sampler2D tile;
    uniform vec3 lamp,dir,ambient,back;
    uniform float backup,time,mist,power,scan,aperture,dust,kind;
    varying vec3 point,n;
    float noise(vec2 p){return texture2D(tile,p/512.).r;}
    float rock(vec2 p){
      return noise(p)*.43+noise(p*2.39)*.25+noise(p*4.46)*.15+noise(p*9.)*.1+noise(p*17.)*.07;
    }
    void main(){
      vec3 ray=point-cameraPosition;
      float d=length(ray);
      vec3 nn=normalize(n);
      if(dot(nn,ray)>0.)nn=-nn;
      // Two oblique projections avoid planar stretching down long vertical shafts.
      vec2 p=vec2(point.x+.61*point.z,point.y+.49*point.z);
      vec2 q=vec2(point.z-.42*point.y,point.x+.4*point.y);
      float a=rock(p*1.61)+.24*(rock(q*2.)-.5);
      float b=rock(q*10.+a*1.8);
      float strata=point.y*(kind==1.?8.:4.4)+a*1.8+.26*sin(point.z*2.2);
      if(kind==3.)strata=point.z*3.7+point.y*.74+1.8*a;
      if(kind==4.)strata=point.y*10.3+2.4*a;
      float seam=1.-smoothstep(.025,.18,abs(sin(strata)));
      float pits=smoothstep(.52,.79,rock(p*6.1+b*.3));
      float fine=noise(q*230.)-.5;
      vec3 bump=texture2D(tile,p*.12).rgb-.5;
      nn=normalize(nn+.32*bump+.22*vec3(b-.5,sin(strata*2.),a-.5));
      float crack=1.-smoothstep(.008,.057,abs(sin(q.x*1.72+p.y*.56+2.9*a+.36*b)));
      float tex=(.55+.69*a+.38*b+.27*fine)*(1.-.44*seam-.54*pits-.42*crack);
      tex*=.9+.21*smoothstep(.38,.62,b+.15*seam);
      vec3 toLamp=point-lamp;
      float beam=max(0.,dot(normalize(toLamp),dir));
      float spot=(.055+.52*pow(beam,6.)+1.67*pow(beam,28.)+.45*smoothstep(.938,.974,beam))*power;
      spot*=mix(1.,.33+1.05*pow(beam,14.),backup);
      float lit=spot*(.21+.79*max(0.,dot(-normalize(toLamp),nn)))/(1.+.055*dot(toLamp,toLamp));
      vec3 toBack=back-point;
      float falloff=1./(1.+.026*dot(toBack,toBack));
      float skylight=(.26+.74*max(0.,dot(normalize(toBack),nn)))*falloff;
      vec2 caustic=point.xz*2.5+point.y*.7;
      float ripple=abs(sin(caustic.x+time*.63+2.*sin(caustic.y*.8+time*.8))+sin(caustic.y+time*.41+sin(caustic.x*.65)));
      float waterLight=pow(max(0.,1.-ripple*.65),10.)*max(0.,nn.y);
      vec3 mineral=kind==0.?vec3(.77,.69,.51):kind==1.?vec3(.71,.56,.38):vec3(.62,.69,.68);
      if(kind==3.)mineral=vec3(.55,.63,.77);
      if(kind==4.)mineral=vec3(.66,.54,.31);
      vec3 col=mix(vec3(.111,.152,.166),mineral,smoothstep(.19,.82,a*.74+.26*b))*tex;
      float basalt=rock(vec2(point.x+point.y*.49,point.z)*23.);
      float flecks=smoothstep(.60,.79,basalt+.09*fine);
      col+=vec3(.12,.103,.071)*flecks;
      col*=.86+.38*basalt;
      float sand=smoothstep(.67,.97,nn.y)*smoothstep(.29,.64,a);
      col=mix(col,vec3(.52,.46,.33)*(.78+.4*b+.18*fine),sand*.73);
      vec3 spectrum=exp(-vec3(.128,.037,.023)*d);
      col*=mix(vec3(.91,1.,.98),vec3(1.39,1.,.68),backup)*spectrum*lit+ambient*(.095+skylight*1.46+waterLight*.6)*aperture;
      // Diffuse lamp return from neighbouring limestone, most visible in
      // wide halls. Keep shadow detail and attenuate it with suspended silt.
      float bounce=power*(1.-dust)*(.34+falloff*.53+.31*pow(beam,3.));
      vec3 reflected=mix(vec3(.03,.19,.24),ambient,.74);
      col+=reflected*(.14+.79*b+.24*a-.27*pits-.19*seam-.19*crack)*bounce;
      float fog=1.-exp(-d*mist);
      vec3 medium=mix(ambient,vec3(.32,.29,.194),dust*.9);
      vec3 scatter=medium*(.07+aperture*(.17+falloff*.53)+(.14+dust*.5)*pow(beam,11.)*power);
      col=mix(col,scatter,fog);
      if(kind==2.){
        float wideLight=smoothstep(4.,11.,d)*(1.-smoothstep(16.,34.,d));
        wideLight*=min(1.6,power)*exp(-dust*6.)*(.5+b*.83-seam*.26-pits*.31);
        col+=wideLight*vec3(.057,.152,.18)*(.35+.65*abs(dot(nn,normalize(ray))));
      }
      col+=medium*power*(1.-dust)*(.033+.073*pow(beam,16.))*fog;
      col+=vec3(.13,.73,.71)*scan*.38*pow(max(0.,sin(3.8*d-time*7.)),38.)*exp(-d*.085);
      gl_FragColor=vec4(col,1.);
    }`
  });
}
// Scatter low ledges and loose stone against the sampled rock surface.
// Keep the largest fragments out of restrictions and away from the line.
function ledges(n,verts,faces){
  const r=seeded(612+n.id),corners=new T.DodecahedronGeometry(1,0),v=corners.attributes.position;
  const {field}=n.volume;
  function stone(p,w,h,d,tilt){
    const ca=Math.cos(tilt),sa=Math.sin(tilt);
    for(let j=0;j<v.count;j++){
      const a=v.getX(j)*w,b=v.getY(j)*h,z=v.getZ(j)*d;
      faces.push(verts.length/3);verts.push(p[0]+a*ca-b*sa,p[1]+a*sa+b*ca,p[2]+z+.19*a);
    }
  }
  for(const e of n.edges){
    for(let t=.5;t<e.len;t+=.78+r()*1.1){
      const start=nav.add(e.a.p,e.dir,t),rad=field(start);
      if(rad<.47)continue;
      const side=r()<.45;
      const off=side?(r()<.5?-1:1):(r()-.5)*1.9;
      const dir=nav.unit([off*e.right[0],side?r()-.5:-1,off*e.right[2]]);
      let p=start,a=rad;
      for(let j=0;j<22&&a>.025;j++){
        p=nav.add(p,dir,Math.max(.025,a*.88));a=field(p);
      }
      if(Math.abs(a)>.07||p[1]>.01)continue;
      const w=Math.min(1.1,rad*(.136+.21*r())),h=Math.min(.68*n.volume.step,w*(side?.46:.34));
      stone(nav.add(p,dir,h*.42),w,h,w*(.68+.63*r()),side?off*.18:off*.37);
      if(!side){
        for(let j=0;j<3;j++){
          const q=nav.add(p,e.dir,w*(.45+j*.4));
          if(Math.abs(field(q))<h*.5)stone(q,w*.29,h*.48,w*.31,.12);
        }
      }
    }
  }
  corners.dispose();
}
// Physical junction markers collar the game line at a split.
function junction(p,node,n){
  const base=node===n.start,color=base?0x6dffcc:0xffca65;
  const rosette=group(tunnel,...p);
  const size=n.id>=2&&n.id<=4?1.6:1;
  rosette.scale.setScalar(size);
  mesh(rosette,new T.TorusGeometry(.127,.019,7,24),0x6e8489).rotation.x=pi/2;
  for(const side of [-1,1]){
    rod(rosette,0x26343b,[0,.09*side,0],[0,.133*side,0],.079,.061);
    rod(rosette,neon(color),[0,.077*side,0],[0,.089*side,0],.081);
  }
  rod(rosette,0x344952,[0,-.09,0],[0,.09,0],.06);
  for(const e of node.links){
    const dir=V(...e.dir).multiplyScalar(e.a===node?1:-1);
    const cap=group(rosette);
    cap.quaternion.setFromUnitVectors(V(0,1,0),dir);
    rod(cap,0x16282e,[0,.145,0],[0,.24,0],.036);
    rod(cap,neon(n.palette[e.k]),[0,.18,0],[0,.22,0],.039);
  }
  halo(rosette,color,0,0,0,.82);
}
function assembleWorld(g){
  if(tunnel){clearGroup(tunnel);scene.remove(tunnel)}
  const n=chart(g.id),{verts,faces}=volumeFor(g.id).meshData();
  route=allSites[g.id];tunnel=group(scene);stations=[];tags=[];
  blue.set(route.hue);scene.background=blue.clone();scene.fog=new T.FogExp2(scene.background,.075);
  ledges(n,verts,faces);
  wall=mesh(tunnel,geometry(verts,faces),waterMaterial());
  // Shared junctions get a single tie point. Short offsets keep the game
  // line away from the player's face even when swimming on the centreline.
  function tie(node){
    const {dir,right,up}=node.links[0],r=Math.min(node.w,node.h);
    return nav.add(nav.add(node.p,right,-Math.min(.55,.19*r)),up,-Math.min(1.32,.39*r));
  }
  const large=g.id>=2&&g.id<=4;
  for(const e of n.edges){
    const p=tie(e.a),q=tie(e.b),color=n.palette[e.k];
    rod(tunnel,neon(color),p,q,large?.026:.012);
    const arrow=mesh(tunnel,new T.ConeGeometry(large?.16:.075,large?.33:.18,4),neon(color),...nav.add(p,nav.diff(q,p),.42));
    arrow.quaternion.setFromUnitVectors(V(0,1,0),V(...e.dir).multiplyScalar(n.guide(e.a.p,n.start).length<n.guide(e.b.p,n.start).length?-1:1));
  }
  for(const node of n.nodes){
    if(node.links.length<3&&node!==n.start)continue;
    junction(tie(node),node,n);
  }
  boxes=objectives(g).map(({node},i)=>{
    const o=group(tunnel,...nav.add(tie(node),node.links[0].up,.13));
    const e=node.links[0];
    o.quaternion.setFromRotationMatrix(new T.Matrix4().makeBasis(V(...e.right),V(...e.up),V(...e.dir).negate()));
    return logger(o,tie(node),i);
  });
  makeTags();
}
function assembleCover(id){
  if(tunnel){clearGroup(tunnel);scene.remove(tunnel)}
  route=caves[id];tunnel=group(scene);stations=[];boxes=[];tags=[];
  blue.set(route.hue);if(home)blue.set(0x23becb);scene.background=blue.clone().multiplyScalar(.48);
  scene.fog=new T.FogExp2(scene.background,.075);
  const pos=[],indices=[],N=Math.ceil(route.total*5),K=72,random=seeded(93+id);
  const center=s=>{const p=sample(route,s);return V(p[0],-p[1],-p[2])};
  let right;
  for(let j=0;j<=N;j++){
    const s=j/N*route.total,p=center(s),v=center(s+1.1).sub(center(s-1.1)).normalize();
    if(!right)right=id===0?V(1,0,0):v.clone().cross(V(0,1,0)).normalize();
    const u=right.clone().cross(v).normalize();
    right=v.clone().cross(u).normalize();
    const dims=sample(route,s),f={p,v,r:right,u,w:dims[3]*.5,h:dims[4]*.5};
    stations.push(f);
    for(let i=0;i<K;i++){
      const a=i*2*pi/K,k=j*K+i,l=j*K+(i+1)%K;
      const x=Math.cos(a),y=Math.sin(a);
      // Keep survey centre and span. Flatten the floor, vary the roof,
      // dissolve bedding planes and form flutes along the passage.
      const flute=Math.sin(5*a+.64*s)*.41+Math.sin(12*a+1.12*s)*.17+Math.cos(a*8-s*.39)*.33;
      const bed=Math.sin((p.y+y*f.h)*5.3+s*.36+Math.sin(a*4)*.58);
      const scale=1+(.091*flute+.041*bed+.025*(random()-.5))*Math.min(1,6/f.w);
      const shape=id===0?.85:id===1?.91:.8;
      const sx=Math.sign(x)*Math.pow(Math.abs(x),shape);
      const sy=Math.sign(y)*Math.pow(Math.abs(y),y<0?.64:shape);
      pos.push(...at(f,sx*scale,sy*scale).toArray());
      if(j)indices.push(k-K,l-K,k,l-K,l,k);
    }
  }
  // Broken ledges and scree share the cave shader. Placement is in normalized
  // cross-section coordinates, so details never scale out past the tunnel.
  const stone=new T.DodecahedronGeometry(1,0);
  const corners=stone.attributes.position;
  function fragment(f,x,y,w,h,len,angle){
    const pt=at(f,x,y),base=pos.length/3,ca=Math.cos(angle),sa=Math.sin(angle);
    for(let i=0;i<corners.count;i++){
      const a=corners.getX(i)*w,b=corners.getY(i)*h,d=corners.getZ(i)*len;
      const v=pt.clone().addScaledVector(f.r,a*ca+b*sa).addScaledVector(f.u,b*ca-a*sa).addScaledVector(f.v,d);
      pos.push(v.x,v.y,v.z);indices.push(base+i);
    }
  }
  for(let j=3;j<stations.length-2;j+=2){
    const f=stations[j],w=Math.min(f.w,f.h,3.6),side=random()<.5?-1:1;
    if(random()<.48){
      const y=random()*1.5-.8,x=side*Math.pow(1-y*y,.38);
      fragment(f,x,y,w*(.05+.12*random()),w*(.032+.11*random()),.28+random()*.92,side*.18);
    }
    if(Math.abs(f.v.y)>.81)continue;
    const amount=Math.ceil(random()*Math.min(5,f.w*2));
    for(let i=0;i<amount;i++){
      const x=(random()-.5)*1.67,r=w*(.025+.096*random()**2);
      fragment(f,x,-Math.pow(1-x*x,.292)+.029,r,r*(.26+random()*.42),r*(.75+random()),x*.54);
    }
  }
  stone.dispose();
  wall=mesh(tunnel,geometry(pos,indices),waterMaterial());
  // Close only the near water plane with a luminous surface. The far
  // survey limit stays open. Eagle's Nest begins inside the entrance room.
  if(id<2){
    const f=stations[0];
    const pool=mesh(tunnel,new T.CircleGeometry(6,48),new T.MeshBasicMaterial({color:0xadf6ed,side:T.DoubleSide}),...f.p.toArray());
    pool.quaternion.setFromUnitVectors(V(0,0,1),f.v);
  }
  // Keep the virtual investigation line in reach in large rooms.
  function tie(f){return at(f,-Math.min(.26,1.64/f.w),-Math.min(.56,2.45/f.h))}
  const line=stations.map(tie);
  const lineGeo=new T.TubeGeometry(new T.CatmullRomCurve3(line),N, .012,6,false);
  mesh(tunnel,lineGeo,neon(0xe8bc4f));
  for(let s=3;s<route.total;s+=5){
    const f=section(s),a=tie(f);
    const tag=group(tunnel,...a.toArray());
    tag.quaternion.setFromRotationMatrix(new T.Matrix4().makeBasis(f.r,f.u,f.v.clone().negate()));
    mesh(tag,new T.ConeGeometry(.082,.187,4),neon(0xffe899)).rotation.x=pi/2;
  }
  boxes=[];
}
function logger(o,anchor,i){
    block(o,0xf28e20,0,0,0,.32,.209,.17);
    block(o,0x1c2c39,0,.01,.091,.248,.145,.04);
    block(o,neon(0x89fff4),0,.016,.12,.146,.04,.02);
    for(let s of [-1,1])block(o,0x1d2429,.14*s,0,0,.035,.23,.19);
    const badge=texture(128,(c,n)=>{
      c.fillStyle='#102b34';c.fillRect(0,0,n,n);
      c.fillStyle='#f6d085';c.font='bold 76px Consolas';c.fillText(String(i+1).padStart(2,'0'),19,86);
    });
    mesh(o,new T.PlaneGeometry(.107,.089),new T.MeshBasicMaterial({map:badge}),0,.006,.135);
    for(const side of [-1,1]){
      rod(o,0x768989,[side*.13,.088,0],[side*.13,.147,0],.009);
      block(o,0x58696b,.092*side,-.064,.11,.039,.023,.016);
    }
    rod(o,0x879aa1,[-.13,.147,0],[.13,.147,0],.009);
    // Retrievable loggers are attached to the in-game line.

    const tether=rod(tunnel,0xa28658,o.position.toArray(),anchor,.005);
    o.userData.tether=tether;
    halo(o,0x52ffed,0,.03,.15,.49);
    return o;
}
function makeTags(){
  for(let i=0;i<5;i++){
    const tag=group(tunnel);oval(tag,neon(0x48ffec),0,0,0,.065,.065,.065);halo(tag,0x52ffe2,0,0,0,1.25);tags.push(tag);
  }
}
function cavernFrame(g,t,dt,home,avatar,orbit,vertical){
  const s=g.s,d=g.dir,f=home?section(s):{p:V(...g.pos),r:V(1,0,0),u:V(0,1,0),v:V(0,0,-1)};
  const pos=f.p,right=f.r,v=f.v;
  const close=!home;
  if(home){silt.obj.scale.setScalar(1);silt.obj.material.color.setHex(0xc7ffff)}
  avatar.root.visible=home;
  avatar.root.position.copy(pos);avatar.root.quaternion.setFromRotationMatrix(new T.Matrix4().makeBasis(right,f.u,v.clone().negate()));
  const offset=home?(camera.aspect<1?.13:1.01):0;
  if(home)avatar.root.rotateY(1.17);
  const facing=V(0,0,-1).applyQuaternion(avatar.root.quaternion);
  const head=avatar.root.position.clone().addScaledVector(facing,.685).addScaledVector(f.u,.035);
  const beamDir=facing.clone().addScaledVector(f.u,-.11).normalize();
  cone.visible=shaftOrigin.visible=!close;
  cone.material.uniforms.strength.value=home?.52:g.boost?.35:.155;
  cone.position.copy(head).addScaledVector(beamDir,2.4);
  cone.quaternion.setFromUnitVectors(V(0,-1,0),beamDir);
  shaftOrigin.position.copy(head);
  if(home)deepGlow.position.copy(section(s+d*14).p);
  deepGlow.material.opacity=home?.74:.16;
  deepGlow.visible=home;
  if(camera.fov!==(home?56:74)){
    camera.fov=home?56:74;camera.updateProjectionMatrix();
  }
  camera.up.copy(f.u);
  if(home){
    camera.position.copy(pos).addScaledVector(right,-offset+1.04).addScaledVector(f.u,.84+Math.sin(t*.48)*.12).addScaledVector(v,camera.aspect<1?-5.95:-4.22);
    camera.lookAt(pos.clone().addScaledVector(right,-offset).addScaledVector(f.u,camera.aspect<1?1.24:.37));
  }else{
    const bob=.012*Math.sin(t*1.66);
    camera.position.copy(pos);
    camera.rotation.set(vertical,-orbit,0,'YXZ');
    camera.rotateZ(.011*Math.sin(t*.81)+.025*g.stress*Math.sin(t*2.2));
  }
  const dust=home?0:turbidity(g),range=home?24:waterRange(g);
  const daylight=home?1:route===caves[0]||route===caves[1]?Math.exp(-s*.144):.047;
  const fog=home?.064:1.18/range;
  scene.background.copy(blue).multiplyScalar(home?.46:.061+.29*daylight);
  scene.fog.color.copy(scene.background).lerp(new T.Color(.245,.235,.162),dust);
  scene.fog.density=home?.075:1.16/range;
  uniforms.backup.value=g.backup?1:0;
  uniforms.mist.value=fog;uniforms.time.value=t;uniforms.scan.value=g.echo?1:0;
  uniforms.dust.value=dust;
  uniforms.lamp.value.copy(pos);
  if(home)uniforms.dir.value.copy(v).addScaledVector(right,-.65).normalize();
  else{
    const dir=camera.getWorldDirection(V());
    const hand=V(.149,-.106,0).applyQuaternion(camera.quaternion);
    uniforms.lamp.value.copy(camera.position).add(hand);
    uniforms.dir.value.copy(dir).addScaledVector(hand,-.26).normalize();
  }
  uniforms.power.value=home?1:g.backup?.89:!g.power?.025:g.event>0&&g.id===2?.24+.12*Math.sin(27*t):g.boost?2.05:1.21;
  uniforms.aperture.value=home?1:.13+daylight*.87;
  uniforms.back.value.copy(home?section(s+d*8).p:pos.clone().addScaledVector(uniforms.dir.value,5));
  if(!home){
    const dir=camera.getWorldDirection(V());
    const origin=V(.29,-.206,-.58).applyQuaternion(camera.quaternion).add(camera.position);
    const axis=dir.multiplyScalar(3.4).add(camera.position).sub(origin).normalize();
    cone.visible=true;cone.position.copy(origin).addScaledVector(axis,2.4);
    cone.quaternion.setFromUnitVectors(V(0,-1,0),axis);
    cone.material.uniforms.strength.value=(.16+dust*.17)*uniforms.power.value;
  }
  lamp.position.copy(f.u).multiplyScalar(5).addScaledVector(right,-4).addScaledVector(v,2);
  fill.position.copy(pos).addScaledVector(f.u,1.65).addScaledVector(right,1.3);
  glow.position.copy(pos).addScaledVector(v,2).addScaledVector(right,-1);
  tags.forEach((o,i)=>{
    o.visible=!home&&i<g.beacons.length;
    if(o.visible)o.position.set(...g.beacons[i]);
  });
  boxes.forEach((o,i)=>o.userData.tether.visible=o.visible=!home&&d>0&&(g.free?!g.seen.includes(i):g.next===i));
  // World-anchored suspension preserves parallax during lateral swimming.
  const span=12,dustOffset=(seed,center)=>seed-span*Math.floor((seed-center)/span+.5)-center;
  for(let i=0;i<silt.a.count;i++){
    silt.a.setXYZ(i,dustOffset(Math.sin(i*17.53)*20,pos.x),
      dustOffset(t*.047+24*Math.sin(i*3.62),pos.y),dustOffset(Math.sin(i*8.021)*19,pos.z));
  }
  silt.obj.position.copy(pos);silt.a.needsUpdate=true;
  silt.obj.material.size=.035+dust*.028;
  silt.obj.material.opacity=(.36+dust*.14)*Math.min(1,uniforms.power.value);
  silt.obj.material.color.setHex(dust>.44?0xe4cfa6:0xc7ffff);
  // Particles remain at the kick, expanding and settling in local space.
  cloudDust.obj.visible=!home&&g.clouds.length>0;
  if(cloudDust.obj.visible){
    let j=0;
    for(const a of g.clouds.slice(-9)){
      const age=g.clock-a.t;
      const spread=.27+Math.sqrt(age)*.49;
      for(let i=0;i<150*a.k*(1-age/40);i++,j++){
        const k=i+a.t;
        cloudDust.a.setXYZ(j,a.p[0]+Math.sin(k*28.46)*spread,
          a.p[1]-.32+Math.sin(k*9.154)*spread*.72-age*.019,a.p[2]+Math.sin(61.27*k)*spread);
      }
    }
    cloudDust.obj.geometry.setDrawRange(0,j);cloudDust.a.needsUpdate=true;
    cloudDust.obj.material.opacity=(g.boost?.52:.28)*Math.min(1,uniforms.power.value);
  }
  bubbles.obj.material.opacity=home?1:.33;
  bubbles.obj.material.size=home?.048:.022;
  bubbles.obj.visible=true;bubbles.obj.position.copy(pos);
  for(let i=0;i<bubbles.a.count;i++){
    const y=(t*1.11+i*6.221)%3;
    const p=f.u.clone().multiplyScalar(y+.17).addScaledVector(v,(home?.22:.5)-.43*y).addScaledVector(right,Math.cos(i*33+t)*(.035+y*.119)-(home?.63:0));
    if(!home){
      const phase=((g.breathPhase||0)*3.9+i*.015)%3.9;
      p.copy(V((i%2?1:-1)*(.14+.046*Math.sin(i*21+t)+phase*.09),-.19+.52*phase,-.265-.13*Math.sin(i*33)**2)).applyQuaternion(camera.quaternion);
    }
    bubbles.a.setXYZ(i,p.x,p.y,p.z);
  }
  bubbles.a.needsUpdate=true;
  camera.updateMatrixWorld();
  return close;
}

