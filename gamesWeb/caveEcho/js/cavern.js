'use strict';
// Transport a local right/up frame along each surveyed passage.
// Sampling by chainage keeps the mesh, lighting, line and player in the same frame.
let tunnel,stations=[],boxes=[],tags=[],caveLife,route,wall,uniforms,water;
const lamp=place(scene,new T.DirectionalLight(0xa8eaff,2),4,6,-4);
place(scene,new T.HemisphereLight(0xbbeaff,0x225483,1.6));
const fill=place(scene,new T.PointLight(0x7be8ff,2.2,6));
const glow=place(scene,new T.PointLight(0xc7fff9,3.2,7));
const silt=particles(1500,.042,0xc7ffff);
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
    tile:{value:noiseMap},time:{value:0},lamp:{value:V()},dir:{value:V()},ambient:{value:blue},
    mist:{value:.07},power:{value:1},back:{value:V()},scan:{value:0},aperture:{value:1},dust:{value:0},kind:{value:route===caves[0]?0:route===caves[1]?1:2}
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
    uniform float time,mist,power,scan,aperture,dust,kind;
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
      float seam=1.-smoothstep(.025,.18,abs(sin(strata)));
      float pits=smoothstep(.52,.79,rock(p*6.1+b*.3));
      float fine=noise(q*230.)-.5;
      vec3 bump=texture2D(tile,p*.12).rgb-.5;
      nn=normalize(nn+.32*bump+.22*vec3(b-.5,sin(strata*2.),a-.5));
      float tex=(.57+.69*a+.34*b+.23*fine)*(1.-.39*seam-.54*pits);
      vec3 toLamp=point-lamp;
      float beam=max(0.,dot(normalize(toLamp),dir));
      float spot=(.055+.52*pow(beam,6.)+1.67*pow(beam,28.)+.45*smoothstep(.938,.974,beam))*power;
      float lit=spot*(.21+.79*max(0.,dot(-normalize(toLamp),nn)))/(1.+.055*dot(toLamp,toLamp));
      vec3 toBack=back-point;
      float falloff=1./(1.+.026*dot(toBack,toBack));
      float skylight=(.26+.74*max(0.,dot(normalize(toBack),nn)))*falloff;
      vec2 caustic=point.xz*2.5+point.y*.7;
      float ripple=abs(sin(caustic.x+time*.63+2.*sin(caustic.y*.8+time*.8))+sin(caustic.y+time*.41+sin(caustic.x*.65)));
      float waterLight=pow(max(0.,1.-ripple*.65),10.)*max(0.,nn.y);
      vec3 mineral=kind==0.?vec3(.77,.69,.51):kind==1.?vec3(.71,.56,.38):vec3(.62,.69,.68);
      vec3 col=mix(vec3(.111,.152,.166),mineral,smoothstep(.19,.82,a*.74+.26*b))*tex;
      float sand=smoothstep(.67,.97,nn.y)*smoothstep(.29,.64,a);
      col=mix(col,vec3(.52,.46,.33)*(.78+.4*b+.18*fine),sand*.73);
      vec3 spectrum=exp(-vec3(.128,.037,.023)*d);
      col*=vec3(.91,1.,.98)*spectrum*lit+ambient*(.095+skylight*1.46+waterLight*.6)*aperture;
      // Diffuse lamp return from neighbouring limestone, most visible in
      // wide halls. Keep shadow detail and attenuate it with suspended silt.
      float bounce=power*(1.-dust)*(.34+falloff*.53+.31*pow(beam,3.));
      vec3 reflected=mix(vec3(.03,.19,.24),ambient,.74);
      col+=reflected*(.24+.59*b+.21*a-.22*pits-.12*seam)*bounce;
      float fog=1.-exp(-d*mist);
      vec3 medium=mix(ambient,vec3(.32,.29,.194),dust*.9);
      vec3 scatter=medium*(.07+aperture*(.17+falloff*.53)+(.14+dust*.5)*pow(beam,11.)*power);
      col=mix(col,scatter,fog);
      if(kind>1.5){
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
function assemble(id){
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
  boxes=route.targets.map(target=>{
    const f=section(target.s),o=group(tunnel,...at(f,target.x,target.y).toArray());
    o.quaternion.setFromRotationMatrix(new T.Matrix4().makeBasis(f.r,f.u,f.v.clone().negate()));
    block(o,0xf28e20,0,0,0,.32,.209,.17);
    block(o,0x1c2c39,0,.01,.091,.248,.145,.04);
    block(o,neon(0x89fff4),0,.016,.12,.146,.04,.02);
    for(let s of [-1,1])block(o,0x1d2429,.14*s,0,0,.035,.23,.19);
    const badge=texture(128,(c,n)=>{
      c.fillStyle='#102b34';c.fillRect(0,0,n,n);
      c.fillStyle='#f6d085';c.font='bold 76px Consolas';c.fillText('0'+(target.i+1),19,86);
    });
    mesh(o,new T.PlaneGeometry(.107,.089),new T.MeshBasicMaterial({map:badge}),0,.006,.135);
    for(const side of [-1,1]){
      rod(o,0x768989,[side*.13,.088,0],[side*.13,.147,0],.009);
      block(o,0x58696b,.092*side,-.064,.11,.039,.023,.016);
    }
    rod(o,0x879aa1,[-.13,.147,0],[.13,.147,0],.009);
    // Retrievable loggers are attached to the in-game line.
    const anchor=tie(f);
    const tether=rod(tunnel,0xa28658,o.position.toArray(),anchor.toArray(),.005);
    o.userData.tether=tether;
    halo(o,0x52ffed,0,.03,.15,.49);
    return o;
  });
  for(let i=0;i<5;i++){
    const tag=group(tunnel);oval(tag,neon(0x48ffec),0,0,0,.065,.065,.065);halo(tag,0x52ffe2,0,0,0,1.25);tags.push(tag);
  }
}
function cavernFrame(g,t,dt,home,avatar,orbit,vertical){
  const s=g.s,f=section(s),d=g.dir;
  const pos=at(f,g.x*d,g.y),right=f.r.clone().multiplyScalar(d),v=f.v.clone().multiplyScalar(d);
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
  deepGlow.position.copy(section(s+d*14).p);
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
    camera.position.copy(pos).addScaledVector(f.u,.033+bob);
    camera.quaternion.setFromRotationMatrix(new T.Matrix4().makeBasis(right,f.u,v.clone().negate()));
    camera.rotateY(-orbit);
    camera.rotateX(vertical+bob*.49);
    camera.rotateZ(.011*Math.sin(t*.81)+.025*g.stress*Math.sin(t*2.2));
  }
  const dust=home?0:turbidity(g),range=home?24:waterRange(g);
  const daylight=home?1:route===caves[0]||route===caves[1]?Math.exp(-s*.144):.047;
  const fog=home?.064:1.18/range;
  scene.background.copy(blue).multiplyScalar(home?.46:.061+.29*daylight);
  scene.fog.color.copy(scene.background).lerp(new T.Color(.245,.235,.162),dust);
  scene.fog.density=home?.075:1.16/range;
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
  uniforms.back.value.copy(home?section(s+d*8).p:s<10&&g.id<2?stations[0].p:section(s+d*clamp(f.w,3,9)).p);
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
    if(o.visible){
      const f=section(g.beacons[i]);
      o.position.copy(at(f,-Math.min(.26,1.64/f.w),-Math.min(.56,2.45/f.h)));
    }
  });
  boxes.forEach((o,i)=>o.userData.tether.visible=o.visible=!home&&d>0&&g.next===i);
  for(let i=0;i<silt.a.count;i++){
    silt.a.setXYZ(i,Math.sin(i*17.53)*6,(t*.093+12*Math.abs(Math.sin(i*3.62)))%12-6,Math.sin(i*8.021)*8);
  }
  silt.obj.position.copy(f.p);silt.a.needsUpdate=true;
  silt.obj.material.size=.042+dust*.039;
  silt.obj.material.opacity=(.39+dust*.16)*Math.min(1,uniforms.power.value);
  if(!home){
    silt.obj.position.copy(camera.position);
    const reach=1-.88*dust;
    silt.obj.scale.setScalar(reach);
    silt.obj.material.color.setHex(dust>.44?0xe4cfa6:0xc7ffff);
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

