'use strict';
function makeAirframe(T){
 const hull=new T.Group(),tau=Math.PI*2,rnd=Flight.rng(391);
 function add(g,geo,m,x=0,y=0,z=0){
  const o=new T.Mesh(geo,m);o.position.set(x,y,z);g.add(o);return o
 }
 function bay(g,x,y,z){let o=new T.Group();g.add(o);o.position.set(x,y,z);return o}
 function box(g,m,x,y,z,w,h,d,r=.025){
  return add(g,r?new T.RoundedBoxGeometry(w,h,d,2,r):new T.BoxGeometry(w,h,d),m,x,y,z)
 }
 function cylinder(g,m,x,y,z,r,depth,r2=r,n=48,open=false){
  const o=add(g,new T.CylinderGeometry(r2,r,depth,n,1,open),m,x,y,z);o.rotation.x=Math.PI/2;return o
 }
 function hoop(g,m,x,y,z,r,width=.023){return add(g,new T.TorusGeometry(r,width,8,64),m,x,y,z)}
 function canvas(w,h){const c=document.createElement('canvas');c.width=w;c.height=h;return c.getContext('2d')}
 const scratch=canvas(512,512);scratch.fillStyle='#eee';scratch.fillRect(0,0,512,512);
 for(let i=0;i<13500;i++){
  const x=rnd()*512,y=rnd()*512;scratch.strokeStyle=rnd()<.45?'#35241a36':'#fff9';scratch.lineWidth=rnd()*1.4;
  scratch.beginPath();scratch.moveTo(x,y);scratch.lineTo(x+rnd()**4*51,y+2*rnd());scratch.stroke()
 }
 const wear=new T.CanvasTexture(scratch.canvas);
 function paint(color,metalness=.31,roughness=.415){
  return new T.MeshStandardMaterial({color,metalness,roughness,map:wear,roughnessMap:wear,bumpMap:wear,bumpScale:.004})
 }
 const white=paint(0xd6d9d2),silver=paint(0x8d9ba5,.72,.36),black=paint(0x19232c,.57),rubber=paint(0x090d14,.24,.67),
  orange=paint(0xff5716,.27),amber=paint(0xffb438),iron=paint(0x45525b,.66),bronze=paint(0xb57143,.71),
  glass=new T.MeshPhysicalMaterial({color:0x0b2735,metalness:.67,roughness:.16,clearcoat:.98}),
  cyan=new T.MeshBasicMaterial({color:0xa7fbff}),blue=new T.MeshBasicMaterial({color:0x38bfff}),
  red=new T.MeshBasicMaterial({color:0xff3117});
 // Interpolated elliptical cross sections along the airframe's longitudinal axis.
 function shell(g,m,sections,steps=24){
  const pos=[],uv=[],idx=[];
  sections.forEach(([z,w,h,y],i)=>{
   for(let j=0;j<=steps;j++){
    const a=tau*j/steps,k=i*(steps+1)+j;
    pos.push(Math.sin(a)*w,Math.cos(a)*h+y,z);uv.push(j/steps,i/(sections.length-1));
    if(i&&j)idx.push(k-steps-2,k-1,k,k-steps-2,k,k-steps-1)
   }
  });
  const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
  geo.setIndex(idx);geo.computeVertexNormals();return add(g,geo,m)
 }
 shell(hull,white,[[-4.46,.035,.02,-.1],[-4.1,.29,.17,-.07],[-3.6,.57,.32,-.04],[-2.1,.875,.55,0],[-.4,1.08,.67,0],[1.3,.9,.46,0],[2.56,.39,.27,.04],[2.62,.03,.03,.05]]);
 shell(hull,black,[[-3.65,.16,.16,.17],[-2.25,.721,.638,.39],[-1.31,.825,.77,.44],[-.72,.82,.647,.45],[.36,.71,.45,.33],[1.82,.17,.19,.28]]);
 shell(hull,glass,[[-3.62,.12,.12,.23],[-2.25,.70,.689,.41],[-1.31,.80,.796,.46],[-.72,.818,.686,.46],[.09,.71,.535,.35]]);
 shell(hull,orange,[[-.45,.796,.633,.405],[.58,.724,.468,.334],[1.53,.54,.32,.237],[2.16,.36,.2,.185],[2.39,.22,.07,.18]]);
 for(const [z,w,h,y] of [[-2.26,.703,.691,.413],[-.5,.802,.64,.417],[.58,.73,.47,.33]]){
  hoop(hull,black,0,y,z,w,.037).scale.y=h/w
 }
 box(hull,iron,0,.74,.68,.39,.16,1.05,.07).rotation.x=.22;
 for(let i=0;i<8;i++)box(hull,black,0,.872-i*.024,.27+i*.104,.324,.071,.061,.008).rotation.x=.33;
 cylinder(hull,black,0,.055,2.35,.327,.56,.232);
 cylinder(hull,silver,0,.055,2.63,.223,.085);
 cylinder(hull,rubber,0,.055,2.68,.188,.02);
 hoop(hull,cyan,0,.055,2.696,.127,.019);
 function slab(g,m,points,thick,x=0,y=0,z=0){
  const s=new T.Shape();points.forEach(([u,v],i)=>i?s.lineTo(u,v):s.moveTo(u,v));s.closePath();
  const o=add(g,new T.ExtrudeGeometry(s,{depth:thick,bevelSize:.023,bevelThickness:.023,bevelSegments:2}),m,x,y,z);return o
 }
 function wing(g,m,points,y=0,depth=.105){
  const o=slab(g,m,points,depth,0,y+depth,0);o.rotation.x=Math.PI/2;return o
 }
 function label(text,color){
  const c=canvas(512,144);c.fillStyle=color;c.font='bold 108px Arial';c.textAlign='center';c.fillText(text,256,111,510);
  const map=new T.CanvasTexture(c.canvas);map.colorSpace=T.SRGBColorSpace;
  return new T.MeshBasicMaterial({map,transparent:true,depthWrite:false,side:T.DoubleSide})
 }
 const decal=label('R / 07','#15202a'),wingText=label('KESTREL','#e8e5dc');
 const glows=[],fans=[],lights=[];
 const flare=canvas(128,128),gradient=flare.createRadialGradient(64,64,1,64,64,64);
 for(const [at,v] of [[0,'#ffffff'],[.16,'#9dffffc9'],[.43,'#35baff55'],[1,'#0773ff00']])gradient.addColorStop(at,v);
 flare.fillStyle=gradient;flare.fillRect(0,0,128,128);
 const halo=new T.CanvasTexture(flare.canvas);
 for(let side of [-1,1]){
  const g=bay(hull,0,0,0);g.scale.x=side;
  wing(g,iron,[[.44,-1.91],[4.77,.76],[4.82,1.18],[2.51,1.81],[.56,1.21]],-.22,.245);
  wing(g,white,[[.65,-1.79],[4.74,.79],[4.72,1.044],[2.52,1.65],[.63,1.04]],.049,.065);
  wing(g,orange,[[2.34,-.692],[2.75,-.426],[3.05,1.46],[2.59,1.58]],.135,.013);
  wing(g,black,[[3.02,-.254],[3.1,-.187],[3.35,1.37],[3.26,1.39]],.13,.012);
  wing(g,orange,[[4.18,.403],[4.75,.8],[4.75,1.06],[4.24,1.204]],.135,.026);
  wing(g,black,[[2.66,1.098],[4.68,.818],[4.65,.94],[2.69,1.407]],.141,.026);
  box(g,iron,4.743,.077,.931,.178,.227,1.07,.072);
  box(g,side===1?cyan:red,4.748,.126,1.456,.148,.106,.063);
  box(g,black,1.027,.152,.9,.35,.34,1.97,.115);
  for(let j=0;j<4;j++)box(g,silver,.998,.26,.21+j*.225,.404,.141,.07);
  const engine=bay(g,1.757,.178,.14);
  cylinder(engine,black,0,0,.15,.746,3.77,.748);
  for(const [z,d,r,m] of [[-1.71,.29,.779,silver],[-1.43,.19,.79,orange],[-.814,.99,.811,white],[-.231,.116,.827,black],[.242,.8,.826,orange],[.809,.244,.83,white],[1.33,.732,.82,white],[1.808,.189,.812,iron]]){
   cylinder(engine,m,0,0,z,r,d);
   hoop(engine,iron,0,0,z+d*.5,r,.014)
  }
  for(let j=0;j<16;j++){
   const seg=bay(engine,0,0,0);seg.rotation.z=j*tau/16;
   box(seg,black,0,.764,1.973,.22,.067,.305,.015);
   box(seg,silver,0,.801,1.944,.091,.027,.222,.008);
   box(seg,iron,0,.816,1.53,.035,.032,.247,.01);
   if(j%4===0)box(seg,iron,0,.82,-.566,.056,.064,1.33)
  }
  for(let i=0;i<7;i++)box(engine,black,0,.83,-1.19+i*.108,.46,.061,.052,.01);
  // A recessed intake with paired stator and moving compressor stages.
  cylinder(engine,rubber,0,0,-1.867,.733,.031);
  hoop(engine,silver,0,0,-1.928,.73,.069);
  hoop(engine,iron,0,0,-1.952,.643,.03);
  const rotor=bay(engine,0,0,-1.908);fans.push(rotor);
  for(let i=0;i<24;i++){
   const stage=bay(rotor,0,0,0);stage.rotation.z=i*tau/24;
   const blade=box(stage,i%2?iron:silver,0,.403,0,.087,.476,.021,0);
   blade.rotation.set(0,.56,.31);
  }
  cylinder(engine,iron,0,0,-1.973,.175,.16,.214);
  cylinder(engine,black,0,0,-2.108,.045,.159,.175);
  hoop(engine,amber,0,0,-2.088,.117,.014);
  box(engine,amber,0,.798,-1.572,.114,.029,.238,.008);
  const fin=bay(engine,0,.67,.35);fin.rotation.z=-.302;
  slab(fin,black,[[-1.46,0],[-2.67,1.86],[-2.19,1.82],[.06,0]],.104).rotation.y=Math.PI/2;
  slab(fin,white,[[-1.44,.065],[-2.52,1.7],[-2.15,1.67],[-.143,.065]],.135,.011).rotation.y=Math.PI/2;
  slab(fin,orange,[[-2.38,1.53],[-2.63,1.87],[-2.2,1.836],[-1.89,1.53]],.147,.019).rotation.y=Math.PI/2;
  slab(fin,orange,[[-2.145,1.193],[-2.245,1.348],[-1.679,1.348],[-1.51,1.193]],.14,.026).rotation.y=Math.PI/2;
    slab(fin,white,[[-1.44,.065],[-2.52,1.7],[-2.15,1.67],[-.143,.065]],.024,-.05).rotation.y=Math.PI/2;
  slab(fin,orange,[[-2.38,1.53],[-2.63,1.87],[-2.2,1.836],[-1.89,1.53]],.033,-.058).rotation.y=Math.PI/2;
  const mark=add(fin,new T.PlaneGeometry(.7,.224),decal,.194,.87,1.54);mark.rotation.y=Math.PI/2;if(side<0)mark.scale.x=-1;
  box(engine,black,.02,.829,1.391,.498,.054,.344);
  const line=add(engine,new T.PlaneGeometry(.431,.131),wingText,.022,.859,1.39);line.rotation.x=-Math.PI/2;if(side<0)line.scale.x=-1;
  cylinder(engine,rubber,0,0,2.17,.764,.45,.656);
  const fan=bay(engine,0,0,2.413);fans.push(fan);
  for(let i=0;i<24;i++){
   const o=bay(fan,0,0,0);o.rotation.z=tau*i/24;
   box(o,steelColor(i),0,.45,0,.059,.28,.034,0).rotation.z=.33
  }
  function steelColor(i){return i%3?iron:silver}
  hoop(engine,bronze,0,0,2.408,.679,.062);
  hoop(engine,black,0,0,2.46,.622,.037);
  hoop(engine,cyan,0,0,2.466,.56,.028);hoop(engine,blue,0,0,2.463,.374,.026);
  cylinder(engine,iron,0,0,2.442,.33,.18,.247);hoop(engine,cyan,0,0,2.553,.226,.036);
  cylinder(engine,rubber,0,0,2.55,.181,.06,.131);
  const glow=new T.Sprite(new T.SpriteMaterial({map:halo,transparent:true,depthWrite:false,opacity:.7,blending:T.AdditiveBlending}));
  glow.position.z=2.72;glow.scale.setScalar(2.96);engine.add(glow);glows.push(glow);
  const cone=cylinder(engine,new T.ShaderMaterial({transparent:true,depthWrite:false,blending:T.AdditiveBlending,
   vertexShader:'varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
   fragmentShader:'varying vec2 v;void main(){gl_FragColor=vec4(.22,.74,1.,.47*pow(1.-v.y,2.));}'}),0,0,2.93,.48,1.05,.215,48,true);
  lights.push(cone)
 }
 return {hull,run(t,power){
  fans.forEach(o=>o.rotation.z=t*9);
  glows.forEach(o=>o.material.opacity=.41+power*.47+.056*Math.sin(94*t));
  lights.forEach(o=>{o.scale.y=.65+power*2.5+.074*Math.sin(94*t);o.position.z=2.45+o.scale.y*.525})
 }}
}
