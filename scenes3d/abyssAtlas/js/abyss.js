// Metre coordinates throughout the navigation and terrain system. Depth is -Y.
// Widths other than the opening are interpolated from the qualitative cross-section.
const widthSurvey=[[0,500],[640,470],[1350,420],[2010,510],[2530,448],[2600,410],
 [3600,342],[5450,246],[6900,215],[7000,262],[7570,700],[9060,829],[10400,711],
 [11700,1005],[12000,1100],[12800,1150],[13000,1120],[14100,817],[15200,521],
 [15500,563],[16100,681],[17500,440],[19000,310],[20000,260]];
function shaftRadius(d){
 for(let i=1;i<widthSurvey.length;i++){
   let [a,r]=widthSurvey[i-1],[b,s]=widthSurvey[i];
   if(d<=b)return mix(r,s,clamp((d-a)/(b-a),0,1));
 }
 return 260;
}
const boundaries=[0,1350,2600,7000,12000,13000,15500];
const levelAt=d=>d<=0?0:boundaries.filter(v=>d>=v).length;
const zones=[
 [0,0,0,500/52], [0,-540,-351,2.2], [0,-2546,-338,1.56],
 [0,-4280,-193,2.22], [0,-7570,-441,3.12], [320,-12830,-467,6.5],
 [0,-13820,-582,3.13], [0,-17830,0,6.31], [0,0,0,1], [0,-15200,-354,2.6],
 [0,-1720,-342,1.23],[0,-15620,-424,1.66],[0,-12084,-650,3.3],
 [0,-8660,-708,1],[0,-300,-355,1.32],[0,-1280,-300,1.37],
 [0,-5310,-202,1.01],[0,-9720,-546,1.28],[0,-13824,-591,1],[0,-15518,-401,1.84]
].map(([x,y,z,unit])=>({origin:V(x,y,z),unit}));
const toWorld=(p,i)=>p.clone().multiplyScalar(zones[i].unit).add(zones[i].origin);
const rockColors=[0,0x877357,0x584045,0x83503c,0x466966,0x39425b,0xb56f38,0x945664];
const atmosphere=[0xffedbf,0xc8dfc2,0xb57b8a,0xd2a485,0xb3dddd,0x52567a,0xffc778,0xffe1ce];
function wall(a,d){
 const f=min(1,d/240),r=shaftRadius(d);
 const stratum=sin(a*13+d*.004)*.044+sin(a*28-d*.003)*.026+cos(a*7+.002*d)*.068+sin(81*a+d*.01)*.016;
 return polar(r*(1+f*stratum)+(1-f)*(1.88*sin(a*8)+1.5*cos(a*5)+.63*sin(a*26))*500/52,a,-d);
}
function canyonBand(start,end,level){
 seed=163+start;mesh=new Batch();
 const tone=rockColors[level],w=shaftRadius(start);
 const segments=192,steps=max(3,Math.ceil((end-start)/9));
 mesh.grid(segments,steps,(u,v,i,j)=>{
   let d=mix(start,end,v),p=wall(TAU*u,d);
   if(j>0&&j<steps)p.add(polar(rand(-6,6),u*TAU,rand(-3,3)));
   mesh.vert(p,tint(tone,rand(.68,1.21)),ROCK);
 });
 // Axial route keeps a clear core through the larger formations.
 for(let i=0;i<85;i++){
   let a=rand(0,TAU),d=rand(start,end),p=wall(a,d);
   let size=rand(9,31)*min(2.1,w/370);
   if(d<100||abs(p.x)<130&&p.z<0&&zones.some(z=>abs(z.origin.y+d)<95))continue;
   const q=radial(p,size*.33,a+PI);
   outcrop(q,size,rand(36,128),tint(tone,rand(.7,1.23)),level===1?0x608342:tone,11);
   if(level===1||level===2&&d<2490){
      for(let j=0;j<4;j++)tree(radial(q,size*rand(.1,.69),j*1.58),rand(5,18));
      if(i%7===1)fall(radial(q,size,a+PI),a+PI,rand(2,11),rand(45,235));
   }else if(level===2){
      if(i%3===0&&d<2530)inverted(radial(q,41,a+PI,-62),72,16);
   }else if(level===3){
      let b=radial(q,size,a+PI,-size*.61);
      ell(b,size*.46,size*.55,size*.46,0x2c1c1b,9);
      arc(b,size*.48,size*.09,0x966645,a,0,TAU,ROCK,1.19);
   }else if(level===5){
      for(let j=0;j<3;j++)pole(q,radial(q,rand(2,32),j,rand(11,63)),rand(4,16),0xc6d9e5,.13,8,ICE);
   }else if(level===6&&d<14980){
      let f=radial(q,size*.8,a+PI);
      drum(f,rand(31,110),13,1,0xe7b266,9,ROCK);
      arc(f,29,4,0xf6c068,a,0,PI,ROCK,1.45);
   }else if(level===6){
      // Beyond the ruins the route narrows to shelves along the cliff.
      const ledge=Array.from({length:14},(_,j)=>radial(wall(a+j*.016,d+j*1.7),58,a+j*.016+PI));
      tube(ledge,11,0xcf9365,8,ROCK);
   }else if(level===7&&d<16500){
      const f=at(radial(q,size,a+PI),a+PI),line=[],radii=[];
      for(let j=0;j<=31;j++){
        const r=size*(1.86-j*.054),t=.28*j+a;
        line.push(f(r*cos(t),r*sin(t),j*.87));
        radii.push(r*.35);
      }
      tube(line,radii,0xc68786,7,ROCK);
   }
 }
 if(level===4){
   for(let i=0;i<33;i++){
     let p=polar(rand(w*.24,w*.91),rand(0,TAU),-rand(start,end)),r=rand(22,72);
     if(p.distanceTo(zones[4].origin)<301||-p.y+9*r>=12000)continue;
     goblet(p,r,false);
     if(i%2)fall(radial(p,r,0),0,3,rand(80,210));
   }
 }
 if(level===7&&start>=16500){
   for(let j=0;j<12;j++){
     let path=[];
     for(let k=0;k<=23;k++){
       let d=mix(start,end,k/23),a=j*TAU/12+d*.0022;
       path.push(polar(shaftRadius(d)*.86,a,-d));
     }
     tube(path,32,0x935666,12,ROCK);
     for(let k=1;k<23;k+=4){
       let a=j*TAU/12-path[k].y*.0022;
       pole(path[k],radial(path[k],76,a+PI+.5,-63),18,0xeeaa85,.6,8,ROCK);
     }
   }
 }
 if(start===12000){
   // The suspended lake, with an opening for the central cascade.
   lathe(V(0,-12095,0),[[0,145],[0,1350]],0x355c7a,132,WATER);
   for(let i=0;i<90;i++)fall(polar(145,i*TAU/90,-12095),i*TAU/90+PI,6,575);
   for(let i=0;i<290;i++)iceShelf(polar(rand(155,1110),rand(0,TAU),rand(-12095,-12083)),rand(7,65));
 }
 // Features never extend below the lower boundary of their layer.
 const ceiling=boundaries[level-1],floorDepth=boundaries[level]??20000;
 for(let i=1;i<mesh.p.length;i+=3)mesh.p[i]=clamp(mesh.p[i],-floorDepth,-ceiling);
 anchors(start,end);
 const geometry=mesh.geometry();geometry.deleteAttribute("normal");mesh=null;return geometry;
}
const terrainVS=`
attribute vec4 pigment;
varying vec4 col;
varying vec3 pt;
void main(){
 col=pigment;pt=position;
 gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);
}`;
const terrainFS=`
varying vec4 col;varying vec3 pt;
uniform float cut,time,biome;
uniform vec3 air;
uniform sampler2D grain;
void main(){
 if(cut>.5&&pt.z>0.)discard;
 vec3 n=normalize(cross(dFdx(pt),dFdy(pt)));
 float sun=max(0.,dot(n,normalize(vec3(-.42,1.,.31))));
 vec2 uv=vec2(pt.x+pt.z*.66,pt.y+.29*pt.z);
 float a=texture2D(grain,uv/368.).r;
 float b=texture2D(grain,uv/43.).r;
 float c=texture2D(grain,uv/1480.).r;
 float ledge=smoothstep(.54,.59,fract((pt.y+c*8.+a*1.8)/9.));
 vec3 color=col.rgb*(.58+.5*sun+.15*n.y)*(.62+.36*a+.22*b+.13*c+.08*ledge);
 if(col.a==3.)color=col.rgb*(.83+.2*texture2D(grain,pt.xz/vec2(470.,35.)+time*.018).r);
 if(col.a==4.)color=col.rgb*(.66+.44*texture2D(grain,uv/vec2(175.,440.)+vec2(0.,time*.16)).r);
 float d=distance(cameraPosition,pt);
 if(cut<.5){
  float fog=1.-exp(-d*.00084);
  color=mix(color,air,fog);
  color=mix(color,air,smoothstep(1600.,2600.,d));
 }else color*=1.16;
 gl_FragColor=vec4(color,1.);
}`;
function terrain(scene,grain){
 const bands=[];
 for(let i=1;i<=7;i++){
   const end=boundaries[i]??20000;
   for(let start=boundaries[i-1];start<end;start+=250)
     bands.push({start,end:min(start+250,end),level:i});
 }
 const group=new T.Group();scene.add(group);
 const uniforms={grain:{value:grain},cut:{value:0},time:{value:0},air:{value:V()}};
 const mat=new T.ShaderMaterial({vertexShader:terrainVS,fragmentShader:terrainFS,side:T.DoubleSide,uniforms});
 const make=b=>{
   if(b.object)return;
   b.object=new T.Mesh(canyonBand(b.start,b.end,b.level),mat);
   group.add(b.object);
 };
 function update(pos,time,cut,active){
   uniforms.cut.value=+cut;uniforms.time.value=time;
   const depth=-pos.y;
   uniforms.air.value.set(...rgb(atmosphere[levelAt(depth)]));
   for(let b of bands){
     const dist=max(b.start-depth,depth-b.end,0);
     let visible=cut||dist<2400;
     if(active>=0&&!cut&&pos.distanceTo(zones[active].origin)<zones[active].unit*(active===0?257:103))visible=false;
     if(visible)make(b);
     if(b.object)b.object.visible=visible;
   }
 }
 return {group,update,bands};
}

// Site silhouettes share the positions of the close-range meshes. These stay in the
// continuous cutaway even when a detailed station is outside the camera's view.
function anchors(start,end){
 for(let i=0;i<zones.length;i++){
   const {origin:o,unit}=zones[i];
   if(i===8||-o.y<start||-o.y>=end)continue;
   const at=(x,y,z)=>plus(o,x*unit,y*unit,z*unit);
   if(i===0){
     for(let j=0;j<590;j++){
       let a=j*2.4,d=rand(45,420),q=radial(wall(a,0),d,a,d*.21);
       box(plus(q,0,-d*.12),64,d*.26+25,68,0x977b5c,a);
       drum(plus(q,0,10),15,16,.2,pick(tiles),4,0,a);
       if(j%27===0)tower(q,48,8);
     }
   }else if(i===1||i===14||i===15){
     outcrop(o,69,156,0x90705e,0x82a249);
     if(i===1){
       for(let j=0;j<6;j++)fall(at(-20+j*2,0,31),0,3.4,350);
       arc(at(-12,-4,32),10,.82,0x663621);
     }else if(i===14)drum(o,29,11,8,0xab8c6d,20);
     else for(let j=-1;j<=1;j++){
       let p=at(21*j,0,0);
       drum(p,18,6,4,0xebd29a);drum(plus(p,0,18),6,6,0,0xa06638);
       for(let k=0;k<4;k++)pole(plus(p,0,15,5),plus(p,12*cos(k*PI/2+.4),15+12*sin(k*PI/2+.4),5),.91,0xe5c78b);
     }
   }else if(i===10){
     for(let j=0;j<12;j++)fan(radial(o,40,j*2.4),28);
   }else if(i===2){
     inverted(at(-10,-5,-8),81,21);
     for(let k=0;k<3;k++)drum(at(-10,k*5,-8),7,15-k*2,12-k*2,0xa16442);
   }else if(i===3){
     let base=mesh.p.length;wreck(V());
     for(let k=base;k<mesh.p.length;k+=3){
       mesh.p[k]=mesh.p[k]*unit+o.x-7*unit;mesh.p[k+1]=mesh.p[k+1]*unit+o.y-10*unit;mesh.p[k+2]=mesh.p[k+2]*unit+o.z-32*unit;
     }
   }else if(i===4){
     for(let [x,y,z,r] of [[-17,4,-6,13],[17,-3,2,12],[10,9,-27,11]])goblet(at(x,y,z),r*unit);
   }else if(i===13||i===17){
     outcrop(o,71,294,0x5c835e,0x60864b);
     if(i===13)ell(at(0,6,-4),5,5,5,0x417538,16,LEAF);
     else flowers(o,44,125);
   }else if(i===5){
     drum(o,14,182,178,0x787294,96);
     for(let j=0;j<198;j++){
       let q=radial(o,rand(45,165),j*2.4,14);
       box(q,11,rand(10,34),11,0xb0a5ce,j*2.4);
     }
     drum(o,176,4,4,0xe9deff,12,LIGHT);
     drum(at(0,26,0),21,181,190,0x906fc0,96);
   }else if(i===6){
     for(let j=0;j<13;j++)spire(radial(o,rand(40,137),j*2.4,-60),rand(8,23),rand(65,155));
   }else if(i===9){
     outcrop(at(-14,0,0),34,188,0x925231,0xe6b36c);ell(at(-14,3,0),12,12,12,0x774628);
   }else if(i===19){
     for(let j=0;j<42;j++){
       const a=j*TAU/42,x=46*cos(a),y=18*sin(a);
       ell(plus(o,.92*x-.39*y,.39*x+.92*y,0),8,8,9,0xbd8583,10,ROCK,.11);
     }
   }else if(i===11){
     for(let j=0;j<24;j++)ell(radial(o,81,j*2.4,rand(-22,20)),32,24,28,0xbd8583,16,ROCK,.15);
   }else if(i===7){
     for(let j=0;j<3;j++){
       const path=[];
       for(let k=0;k<=90;k++){
         let a=TAU*k/90;
         path.push(radial(o,unit*(23-3*j),a,unit*(-14-16*j+sin(a+TAU*j/3)*(23-3*j)*.43)));
       }
       tube(path,5,0xefae7d,10);
     }
   }
 }
}
