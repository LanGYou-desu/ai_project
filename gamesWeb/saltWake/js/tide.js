'use strict';
function Tide(T,w,root){
 const {group,rod,ring,oval,box,tube,mat,plain,cable,surface,ivory,white,iron,red,gold,glass,oak,black,brass,teal,batch}=w;
 const {sin,cos,PI}=Math,tau=PI*2;
 const forms=Array.from({length:6},()=>group(root));
 const fins=mat(0x273945,null,27,{specular:0x434444});
 const whale=forms[0],tail=group(whale,12,0,0);
 const rand=Course.random(59);
 // Loft asymmetric sections. A wider jaw transitions into the narrow caudal peduncle.
 const xsec=[[-15,.01,.06,.14],[-14.6,1.38,.8,.18],[-13,2.59,1.66,.02],[-10,3.38,2.65,.14],[-6,3.72,3.44,.28],[-2,3.56,3.62,.18],[2,2.86,2.87,.09],[6,1.76,2.06,.19],[10,.73,1.12,.14],[13,.41,.58,0],[14,.24,.21,0]];
 const profile=new T.CatmullRomCurve3(xsec.map(([x,w,h])=>new T.Vector3(x,w,h)));
 const pigments=mat(0xffffff,w.swatch(0,2,2),31,{vertexColors:true,specular:0x575c5d});
 const cols=80,rows=128;
 function skinPoint(u,v){
  const p=profile.getPoint(u),a=tau*v;
  const pleat=Math.max(0,-cos(a))*(1-u)*.15*sin(42*a+u*7);
  return [p.x,(p.z+pleat)*cos(a)+.24*sin(PI*u),p.y*sin(a)]
 }
 const body=surface(whale,pigments,cols,rows,skinPoint).geometry;
 const color=new T.Color(),colors=[];
 for(let j=0;j<=rows;j++)for(let i=0;i<=cols;i++){
  const a=tau*j/rows,u=i/cols;
  const belly=T.MathUtils.smoothstep(-cos(a)+.055*sin(27*u+2*a)+.09*rand(),.27,.63);
  color.set(0x253943).lerp(new T.Color(0xe4e6d8),belly);
  color.multiplyScalar(.84+.14*rand()+.09*sin(21*u+5*a)+belly*.27*cos(42*a+u*7));
  colors.push(...color.toArray())
 }
 body.setAttribute('color',new T.Float32BufferAttribute(colors,3));
 const rest=body.attributes.position.array.slice();
 const flippers=[];
 for(const s of [-1,1]){
  const fin=group(whale,-4.4,-1.24,2.9*s);flippers.push(fin);
  surface(fin,ivory,38,18,(u,v)=>{
   const width=(1.34+.09*sin(70*u))*(.3+.74*Math.sin(PI*(.24+.76*u))**.7)*(1-u**6);
   return [7.38*u+cos(tau*v)*width,-u*3.4+.35*sin(tau*v)*width+u*u*.77,s*(6.1*u-.85*u*u)]
  });
  surface(tail,fins,32,20,(u,v)=>{
   const width=(1.25+.63*sin(PI*u)-.38*Math.exp(-u*29))*(1-u**4);
   return [1.44+2.4*u*u+width*cos(v*tau),.24*width*sin(v*tau)+u*u*.9,6.28*s*u]
  });
  const jaw=[];
  for(let i=0;i<=22;i++){
   const u=i/55;
   const q=skinPoint(u,.25+.034*sin(PI*i/22));
   q[2]=s*(q[2]+.03);jaw.push(q)
  }
  cable(whale,black,jaw,.069);
  oval(whale,fins,-6.3,.22,s*3.67,.39,.34,.19);
  oval(whale,black,-6.36,.25,s*3.81,.174,.166,.082);
  oval(whale,white,-6.42,.29,s*3.892,.036,.043,.015);
  for(let i=0;i<22;i++){
   const q=skinPoint(.048+rand()*.242,.02+rand()*.19);
   oval(whale,i%5?fins:ivory,q[0],q[1],s*q[2],.171,.133,.126)
  }
 }
 surface(whale,fins,18,18,(u,v)=>[4.2+u*2.18+(1-u)*1.34*cos(v*tau),2.21+u*1.23,(1-u)*.44*sin(v*tau)]);
 const spray=paintMist(),jets=group(whale,-6,3.39,0);
 function paintMist(){
  const mist=w.paint(64,64,g=>{
   const v=g.createRadialGradient(32,32,0,32,32,32);
   v.addColorStop(0,'#ffffffb8');v.addColorStop(1,'#ffffff00');g.fillStyle=v;g.fillRect(0,0,64,64)
  });
  return new T.SpriteMaterial({map:mist,transparent:true,opacity:.5,depthWrite:false})
 }
 for(let i=0;i<34;i++){
  const o=new T.Sprite(spray);jets.add(o);o.userData.phase=rand()
 }
 batch(whale);
 function swim(t){
  const wave=Math.sin(t*1.44);
  const p=body.attributes.position;
  for(let j=0;j<=rows;j++)for(let i=cols*.5;i<=cols;i++){
   const k=j*(cols+1)+i;
   p.setY(k,rest[3*k+1]+wave*.019*Math.max(0,rest[3*k]-2)**2)
  }
  p.needsUpdate=true;body.computeVertexNormals();
  tail.position.y=wave*1.88;tail.rotation.z=.37*wave;
  tail.rotation.x=.56+.21*cos(t*1.3);
  flippers.forEach((o,i)=>o.rotation.x=(i?1:-1)*(.17+.27*sin(t*1.03)));
  const breath=Math.max(0,sin(t*1.32-.45));
  jets.children.forEach((o,i)=>{
   const f=(o.userData.phase+.69*t)%1;
   o.position.set(f*f*4+f*sin(i*17)*2,7*f,f*f*3*cos(i*11));o.scale.setScalar((.44+f*2.45)*breath)
  })
 }
 const sail=forms[1];
 const fabric=w.paint(384,384,c=>{
  c.fillStyle='#eee7d7';c.fillRect(0,0,384,384);
  for(let i=0;i<384;i+=3){
   c.fillStyle='rgba(44,29,20,'+(.04+.09*rand())+')';
   c.fillRect(i,0,1,384);c.fillRect(0,i,384,1)
  }
  for(let i=0;i<384;i+=48){c.fillStyle='#38221848';c.fillRect(0,i,384,2)}
 });
 const sails=[mat(0xda3815,fabric,10,{emissive:0x620e02}),mat(0xead6b4,fabric,6,{emissive:0x56402d})];
 const beam=u=>2.65*Math.sin(PI*u)**.65;
 for(const s of [-1,1]){
  const hull=(u,v)=>[(u-.5)*(18.8+3*v),-1.83+3.69*v+.95*(1-u)**4+.49*u**5,s*beam(u)*(.34+.66*Math.sqrt(v))];
  surface(sail,teal,48,9,hull);
  const rail=Array.from({length:20},(_,j)=>hull(j/19,1));
  cable(sail,oak,rail,.126);
  cable(sail,ivory,Array.from({length:20},(_,j)=>hull(j/19,.897)),.079);
  for(let j=1;j<19;j++){
   const b=rail[j];rod(sail,iron,b,[b[0],b[1]+.86,b[2]],.043)
  }
  cable(sail,ivory,rail.map(([x,y,z])=>[x,y+.86,z]),.031);
  for(let j=0;j<5;j++)box(sail,glass,j*1.06,2.78,s*1.36,.79,.48,.1);
  const cloth=(u,v)=>[-2+s*(.35+u*(s===1?11.55:8.32)*(1-v)),(s===1?3.86:3.18)+v*(s===1?17.45:16.7)+u*.41,sin(u*PI)*2.15*(1-v)+.04*sin(v*79)*u];
  surface(sail,sails[s===1?0:1],30,40,cloth);
  for(let j=1;j<10;j++)cable(sail,brass,Array.from({length:12},(_,k)=>cloth(k/11,j*.1)),.018);
  rod(sail,iron,[-2,21,0],[s*10,2.45,0],.05);
  rod(sail,iron,[-2,18,0],[0,2,s*2.55],.04)
 }
 surface(sail,oak,40,2,(u,v)=>[(u-.5)*21.8,1.86+.95*(1-u)**4+.49*u**5,(v*2-1)*beam(u)]);
 box(sail,ivory,2,2.38,0,5.65,1.52,2.69);
 box(sail,oak,2,3.23,0,6.12,.21,3.1);
 rod(sail,oak,[-2,1,0],[-2,22,0],.17);
 rod(sail,oak,[-2,3.71,0],[9.7,4.14,0],.126);
 w.flag(sail,-2,22,0,4,1.7);
 batch(sail);
 const prop=w.plane(forms[2],true);
 const air=forms[3];
 for(let i=0;i<16;i++)surface(air,sails[i%2],9,32,(u,v)=>{
  const a=(i+u)*PI/8,r=(8+.32*sin(PI*u))*sin(PI*Math.pow(.09+.91*v,1.35));
  return [r*cos(a),v*18,r*sin(a)]
 });
 const skirt=mat(0x60291b);
 const basket=group(air,0,-4,0);
 w.bevel(basket,oak,0,0,0,3.5,2.4,3.5,.28);
 for(let s of [-1,1]){
  for(let y of [1.16,-.03,-1.12]){
   box(basket,skirt,0,y,1.73*s,3.5,.175,.14);box(basket,skirt,1.73*s,y,0,.14,.175,3.5)
  }
  for(let j of [-1,1]){
   rod(air,brass,[s*1.46,-4,j*1.46],[s*1.3,.27,j*1.3],.068);
   oval(basket,ivory,s*1.72,.05,j,.32,.59,.29)
  }
 }
 for(let i=0;i<16;i++){
  const a=i*PI/8;
  const pts=Array.from({length:18},(_,j)=>{
   const v=j/17,r=8.015*sin(PI*Math.pow(.09+.91*v,1.35));
   return [r*cos(a),v*18,r*sin(a)]
  });
  cable(air,skirt,pts,.035);
  rod(air,iron,[1.69*cos(a),-3,1.69*sin(a)],pts[1],.04)
 }
 ring(air,skirt,0,.78,0,1.74,.175).rotation.x=PI/2;
 const flame=oval(air,w.glow,0,-.74,0,.44,1.24,.44);
 batch(air);
 const jelly=forms[4],aqua=mat(0x9bebe3,null,42,{emissive:0x21545d,transparent:true,depthWrite:false,opacity:.51});
 const lace=mat(0xccf7ed,null,20,{emissive:0x508687,transparent:true,opacity:.75,depthWrite:false});
 function bell(u,v){
  const r=sin(v*1.65)*(7+.25*cos(18*tau*u)*v*v);
  return [cos(u*tau)*r,cos(v*1.65)*6+v*v*.39*sin(18*tau*u),sin(u*tau)*r]
 }
 const crown=surface(jelly,aqua,108,24,bell);crown.renderOrder=2;
 const wisps=group(jelly);
 for(let j=0;j<36;j++){
  const a=j*tau/36;
  if(j%2)cable(jelly,lace,Array.from({length:12},(_,i)=>bell(j/36,i/11)),.052);
  cable(wisps,lace,Array.from({length:14},(_,i)=>[(6.74-i*.18)*cos(a)+sin(i*.61+a),-.36-i*(.59+.27*cos(5*a)),(6.74-i*.18)*sin(a)+cos(i*.55+a)]),.047);
  if(j%6===0){
   oval(jelly,lace,2*cos(a),2.7,2*sin(a),1.43,1.26,1.1);
   surface(wisps,aqua,6,48,(u,v)=>{
    const r=1.7*(1-v)+sin(13*v+a)*.73;
    return [r*cos(a)+(u-.5)*1.42*cos(v*20+a),3-18*v+u*.44*sin(46*v),r*sin(a)+(u-.5)*1.42*sin(v*20+a)]
   })
  }
 }
 cable(jelly,lace,Array.from({length:109},(_,i)=>bell(i/108,1)),.082);
 const ray=forms[5],wings=[];
 for(let s of [-1,1]){
  const wing=surface(ray,fins,32,32,(u,v)=>[(u-.5)*11*(1-v)+v*v*3,sin(u*PI)*1.35,v*s*(12+sin(u*PI)*2)]);
  wings.push(wing.geometry.attributes.position);
  cable(ray,fins,[[-3,1,s*2],[-5,.6,s],[-7,.8,2*s]],.44);
  oval(ray,black,-3,1,s*1.5,.35,.35,.35);
  for(let i=0;i<5;i++)cable(ray,ivory,[[-3+i*.68,-.14,s*.6],[-2.7+i*.68,-.3,s*1.6],[-3.1+i*.68,-.07,s*2.8]],.097)
 }
 oval(ray,fins,0,.45,0,5,1.3,2.2);
 oval(ray,ivory,-.2,.23,0,4.69,1.22,2.02);
 cable(ray,fins,[[3,0,0],[9,0,0],[17,2,1]],.18);
 batch(ray);
 function pose(id,t){
  const base=[0,.48,-.49,1.05,-1.03,1.62];
  forms.forEach((p,i)=>{
   const a=base[(i+id*5)%6]+sin(t*.26+i)*.074;
   const y=i===1?.17*sin(t*1.36):[13,0,27,24,20,31][i]+sin(t*.8+i)*1.62;
   p.position.set(sin(a)*79,y,-cos(a)*79);
   p.rotation.set(sin(t*.6+i)*.12,-a+(i===5?1.38:.27*sin(t*.5)),i===0?-.19:.075*cos(t+i));
   if(i===4)p.scale.y=1+sin(t*2)*.12;
   if(i===0){p.rotation.x=.27+.08*sin(t);p.rotation.z=-.19+.054*sin(t*.81)}
   if(i===1)p.rotation.z=.035*cos(t*.91);
   if(i===2)p.rotation.x=.34*sin(t*.56);
  });
  for(let attr of wings){
   for(let j=0;j<=32;j++)for(let i=0;i<=32;i++){
    const u=i/32,v=j/32;
    attr.setY(j*33+i,sin(u*PI)*1.35+v*v*(1.33+3.9*sin(t*1.18-v*1.85)))
   }
   attr.needsUpdate=true
  }
  for(let o of ray.children)if(o.geometry&&wings.includes(o.geometry.attributes.position))o.geometry.computeVertexNormals();
  flame.scale.y=1.17+.19*sin(t*11);
  wisps.rotation.y=.24*sin(t*.72);wisps.rotation.z=sin(t*.94)*.11;
  swim(t);prop.rotation.x=t*21;
 }
 return {forms,pose,centers:[0,9,5,6,-2,1]}
}
