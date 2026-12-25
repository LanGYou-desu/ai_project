'use strict';
function createScenery(scene) {
  const T=THREE,r=Line.random(982),pick=items=>items[Math.floor(r()*items.length)];
  const cube=new T.BoxGeometry(1,1,1),matrix=new T.Object3D(),tint=new T.Color();
  const solid=new T.MeshLambertMaterial(),bright=new T.MeshBasicMaterial(),lit=new T.MeshBasicMaterial();
  const timber='#763f2d',cream='#fff3d2',charcoal='#364054',iron='#4c5563';
  const batches=new Map(),rotors=[],ships=[],balloons=[];
  const grass=['#96be4d','#84b646','#acce55','#90c353','#95c550'];
  const foliage=['#2d8257','#216850','#3b995e','#428f49','#2c8250'];
  const rocks=['#908676','#82796c','#817876','#ada38d','#827f76'];
  function batch(parent=scene) {
    const cells=[];
    function box(x,y,z,w,h,d,color,yaw=0) {cells.push([x,y,z,w,h,d,color,yaw]);}
    function finish(material=solid,shadow=true) {
      const mesh=new T.InstancedMesh(cube,material,cells.length);
      cells.forEach(([x,y,z,w,h,d,color,yaw],i)=>{
        matrix.position.set(x,y+h/2,z);matrix.scale.set(w,h,d);matrix.rotation.set(0,yaw,0);
        matrix.updateMatrix();mesh.setMatrixAt(i,matrix.matrix);mesh.setColorAt(i,tint.set(color));
      });
      mesh.receiveShadow=mesh.castShadow=shadow;
      parent.add(mesh);
      return mesh;
    }
    return {box,finish};
  }
  function box(x,y,z,w,h,d,c,yaw=0,layer='land'){
    const id=[layer,Math.floor(x/52),Math.floor(z/52)].join('/');
    if(!batches.has(id))batches.set(id,batch());
    batches.get(id).box(x,y,z,w,h,d,c,yaw);
  }
  function local(i){
    const a=i*Math.PI/2,cs=Math.cos(a),sn=Math.sin(a);
    return (x,y,z,w,h,d,c,yaw=0,layer)=>box(x*cs+z*sn,y,z*cs-x*sn,w,h,d,c,a+yaw,layer);
  }

  function pine(put,x,y,z,size,snow=false) {
    const k=size,base=pick(foliage);
    put(x,y,z,.42*k,2.5*k,.42*k,timber);
    for(let i=0;i<4;i++){
      const a=[2.86,2.52,1.86,.94][i]*k,top=(1.08+1.12*i)*k;
      put(x,y+top,z,a,k*1.28,a,i===3?'#65aa4b':i===2?'#398c49':base);
      if(snow)put(x,y+top+k*1.16,z,a+.06,.28*k,a+.06,'#fcffff');
    }
  }
  function tree(put,x,y,z,k,flower=false) {
    put(x,y,z,.62*k,3.3*k,.62*k,timber);
    const pal=flower?['#e96389','#ff94af','#ffc2c5','#ffd5dc']:['#df6823','#ff9424','#ffc339','#ffe161'];
    put(x,y+2*k,z,k*3.9,2.2*k,k*3.5,pal[1]);
    for(let i=0;i<6;i++) {
      const a=i*Math.PI/3;
      put(x+Math.cos(a)*1.48*k,y+(2.1+r())*k,z+Math.sin(a)*1.4*k,1.85*k,(1.45+r())*k,2*k,pick(pal));
    }
    put(x,y+4.15*k,z,3*k,1.34*k,2.84*k,pal[2]);
    put(x,y+5.4*k,z,1.37*k,.55*k,1.58*k,pal[3]);
  }
  function landHeight(x,z){
    const a=Line.offset(x,z);
    const bridge=z>28 && Math.abs(x)<23+Math.sin(z*.24)*1.8;
    if(bridge)return 0;
    let h=12;
    if(a<-7)h-=(-a-7)*.86+Math.sin(.29*x)*1.8+Math.sin(.31*z)*1.46;
    if(a>7)h=Math.max(1,12-(a-7)*.73+Math.sin(x*.32)*1.9);
    if(z<-23 && z>-64 && Math.abs(x)<33)h-=Math.max(0,(-a-6)*.87);
    if(z<=-60 && z>=-68 && Math.abs(x)<14)h=12;
    if(x>28&&x<64&&Math.abs(z)<38)h=Math.max(h,12-Math.max(0,44-x)*.81-Math.max(0,Math.abs(z)-33));
    if(x< -18&&x> -64&&Math.abs(z)<46)h=Math.max(h,12-Math.max(0,32+x)*.94-Math.max(0,Math.abs(z)-39));
    if(x>8&&x<38&&z>48&&z<62)h=Math.max(h,7);
    if(z>32 && Math.abs(x)<31 && Math.abs(z-68)>3)
      h=Math.min(h,Math.max(0,Math.abs(x)-21-Math.sin(z*.24)*1.8)*1.42+Math.max(0,8-Math.abs(z-68))*1.25);
    if(h<1.1)return 0;
    return Math.round(h);
  }
  function edges(x,z){
    return Math.min(landHeight(x+2,z),landHeight(x-2,z),landHeight(x,z+2),landHeight(x,z-2));
  }
  // A continuous grid of two-metre blocks. The railway runs above a separate flat bed.
  for(let x=-92;x<=92;x+=2)for(let z=-92;z<=92;z+=2){
    const y=landHeight(x,z),a=Line.offset(x,z),snow=z< -40;
    if(y===0){
      if(r()<.12)box(x,.018,z,.5+2*r(),.038,.21,'#85e3db',0,'flat');
      continue;
    }
    const c=y<3?'#ead498':snow?pick(['#f1f8ff','#daebf6','#e7f5ff']):x< -33 && a< -4 ?pick(['#e8ac37','#ffd058','#efbc37','#f1c33e']):pick(grass);
    const base=edges(x,z);
    box(x,Math.min(y-.72,Math.max(0,base-.2))-.3,z,2.003,Math.max(.8,y-Math.min(y-.72,Math.max(0,base-.2))+.3),2.003,pick(rocks));
    box(x,y-.52,z,2.01,.53,2.01,c);
    if(base===0){
      box(x,.015,z,2.7,.03,2.76,'#c8fdf5',0,'flat');
      if(r()<.44)box(x+.94,0,z+.9,1,.42+r(),1.12,pick(rocks));
    }
    if(Math.abs(a)<4 || (x>44&&Math.abs(z)<36&&a<1) || (x< -30&&Math.abs(z)<42&&a<0) ||
       (z>34&&z<66&&Math.abs(x)<39) || (z< -46&&Math.abs(x)<26&&a<0))continue;
    if(y>2 && a< -4 && r()<.37)pine(box,x,y,z,.55+r()*.94,snow);
    else if(a>4 && y>3 && r()<.16) {
      if(a<8)box(x,y,z,1.38,.42+r(),1.18,snow?'#e2faff':pick(foliage));
      else if(r()<.44)pine(box,x,y,z,.34+r()*.42,snow);
    } else if(r()<.24 && y>3)box(x,y,z,.37,.34,.32,pick([cream,'#ff7236','#ffd62b']));
  }
  // Mountain ranges on the horizon, capped by stepped snow fields.
  const peaks=[];
  for(let i=0;i<29;i++){
    const a=i*2*Math.PI/29,d=180+38*r();
    peaks.push([Math.cos(a)*d,Math.sin(a)*d,27+r()*38,37+r()*48]);
  }
  peaks.push([-46,-174,62,65],[56,-170,56,69],[-148,-104,67,68],[0,-185,52,81]);
  for(let x=-240;x<=240;x+=5)for(let z=-240;z<=240;z+=5){
    const rad=Math.hypot(x,z);
    if(rad<136||rad>243)continue;
    let h=0;
    for(const [u,v,high,width] of peaks){
      const value=high*(1-Math.hypot(x-u,z-v)/width);
      if(value>h)h=value;
    }
    h=Math.round(Math.max(0,h+Math.sin(x*.15+z*.13)*3+Math.cos(x*.26-z*.18)*2+5*r())*.52)*2;
    h=Math.min(h,Math.floor((rad-136)*1.55));
    if(h<1)continue;
    const col=h>32?pick(['#68758b','#5e7281','#5c7590']):h>20?'#4d806d':'#417e53';
    const cap=h>34+r()*10;
    box(x,-1,z,5.01,h+1,5.01,col,0,'far');
    box(x,h,z,5.05,cap?2.7:1,5.05,cap?'#f4f9fc':h>32?'#8795a4':'#77a44c',0,'far');
    if(h<30&&r()<.55)pine((...args)=>box(...args,0,'far'),x,h,z,1+r()*1.2,h>23);
  }
  for(let i=0;i<62;i++){
    const a=i*2.399,u=(94+130*r())*Math.sin(a),v=(94+130*r())*Math.cos(a);
    const h=56+r()*42;
    for(let j=0;j<7;j++)box(u+(r()-.5)*31,h+Math.floor(r()*3)*2,v+(r()-.5)*14,8+r()*22,1.7+r()*4,6+r()*11,'#fffdf3',0,'cloud');
  }
  const sea=new T.Mesh(new T.PlaneGeometry(700,700),new T.MeshPhongMaterial({color:'#22b3bd',specular:0x58afc8,shininess:31}));
  sea.rotation.x=-Math.PI/2;
  sea.receiveShadow=true;
  scene.add(sea);
  for(let j=0;j<740;j++){
    const x=(r()-.5)*188,z=(r()-.5)*188;
    if(landHeight(x,z)===0)box(x,.02,z,.45+r()*2.6,.032,.06+r()*.12,pick(['#84ebdd','#57ded7','#f0fdea']),0,'flat');
  }
  function cottage(put,x,y,z,k,roof,stories=1){
    function b(u,v,t,w,h,d,c,layer){put(x+k*u,y+k*v,z+k*t,k*w,k*h,k*d,c,0,layer);}
    const eaves=stories*2.85+.32;
    b(0,0,0,5.26,.56,4.46,'#977563');
    b(0,.52,0,5,eaves-.52,4.1,cream);
    for(let i=0;i<5;i++){
      const w=6.3-i*1.24;
      b(0,eaves+.53*i,0,w,.54,5.25,roof);
      if(i<4)b(0,eaves+.53*i,0,w-1.27,.55,5.3,cream);
    }
    b(0,eaves+.48,2.67,1,1,.16,timber);b(0,eaves+.6,2.78,.69,.7,.12,'#ffce5c','lamp');
    b(1.66,eaves+.5,-1,.75,2.63,.78,'#994535');
    b(1.66,eaves+3.12,-1,.98,.26,1,cream);
    for(const s of [-1,1]){
      for(const q of [-1,1])b(s*2.4,.46,q*2,.25,eaves-.46,.25,timber);
      for(let j=0;j<stories;j++){
        b(0,.34+j*2.8,s*2.12,5.27,.26,.28,timber);
        for(const f of [-1,1]){
          b(f*1.48,1.13+2.8*j,s*2.12,1.09,1.36,.32,'#44333b');
          b(f*1.48,1.28+2.8*j,s*2.3,.79,1.03,.15,'#ffbd59','lamp');
          b(f*1.48,1.02+2.8*j,s*2.28,1.23,.14,.42,timber);
          b(s*2.56,1.12+j*2.8,f*.89,.24,1.3,1.04,timber);
          b(s*2.69,1.26+j*2.8,f*.89,.11,1.01,.72,'#ffbd59','lamp');
        }
      }
    }
    b(0,.31,2.2,1.07,2.23,.32,timber);b(0,0,2.57,1.54,.35,1.2,'#c09365');
    if(stories>1){
      b(0,3.16,2.7,5.38,.24,1.41,timber);
      b(0,4.08,3.33,5.4,.14,.16,timber);
      for(let i=-6;i<=6;i++)b(i*.421,3.35,3.33,.14,.78,.15,timber);
    }
  }
  // The high bridge spans the outlet of the lake.
  const stone=['#a4765d','#bc9073','#c39974','#d4af84','#996d58'];
  for(let i=-3;i<=3;i++){
    const x=i*9;
    box(x,-1,68,2.4,11.8,4.16,pick(stone));
    box(x,0,68,3.48,1.58,5.22,'#715751');
    box(x,1.58,68,3.17,.54,4.92,'#dda879');
    for(let j=0;j<9;j++)box(x,2.12+j*.89,68,2.48,.89,4.22,pick(stone.slice(0,3)));
    box(x,5.76,68,2.98,.39,4.64,stone[3]);
    if(i===3)continue;
    for(let q=0;q<14;q++){
      const u=(q+.5)/14*6.6-3.3;
      const y=5.94+Math.sqrt(3.3**2-u*u);
      box(x+4.5+u,y,68,.49,11.5-y,4.12,pick(stone.slice(0,3)));
      box(x+4.5+u,y-.1,68,.5,.69,4.39,stone[3]);
    }
  }
  box(0,10.62,68,56,1.46,4.96,'#92634f');
  box(0,11.49,68,56,.44,5.24,'#ebbf8f');
  for(let x=-27;x<=27;x+=1.5)for(const side of [-1,1]){
    box(x,12,68+side*2.43,.14,.86,.14,iron);
    box(x+.75,12.78,68+side*2.43,1.5,.09,.1,iron);
  }
  for(const s of [-1,1]){
    for(let i=0;i<22;i++){
      const x=s*(24+Math.floor(r()*14)),z=46+Math.floor(r()*17);
      if(landHeight(x,z)>2&& Math.abs(z-57)>3)pine(box,x,landHeight(x,z),z,.86+r()*.87);
    }
    cottage(box,33*s,11.8,57,1.18,s>0?'#d24f2a':'#bf4028',2);
  }
  for(let i=0;i<4;i++){
    const put=local(i);
    for(let j=-33;j<=33;j+=4)for(const side of [-1,1]) {
      if(i===0 && Math.abs(j)<28 || (i===1&&side===-1))continue;
      put(j,12,68+side*2.84,.2,1.02,.21,timber);
      put(j+2,12.62,68+side*2.84,4,.21,.16,'#a16433');
    }
  }
  const town=local(1);
  for(let i=-3;i<=3;i++){
    cottage(town,i*9,12,50,1.24,pick(['#ce482d','#cf5d2e','#337b89','#795085']),i%3===0?2:1);
    if(i<3)tree(town,i*9+4.45,12,54,1.2,true);
  }
  for(const x of [-32,-25,-17,15,22,29,34])tree(town,x,12,61,1+r()*.43,true);
  town(0,12,62.75,24,1.12,6.1,'#aca08d');
  town(0,13.1,65.52,24,.07,.28,'#ffd43a');
  for(let x=-9;x<=9;x+=3)town(x,13.1,62,.24,3.84,.24,iron);
  town(0,16.9,62,20,.36,4.61,'#227266');
  town(0,17.24,62,20,.3,2.2,'#37a291');
  for(let i=0;i<13;i++){
    const x=r()*20-10;
    town(x,13.1,64,.4,.66,.34,iron);
    town(x,13.76,64,.54,.68,.38,pick(['#ed5137','#fa9225','#2b779d']));
    town(x,14.42,64,.46,.45,.47,'#ffca90');
    town(x,14.85,64,.52,.18,.54,timber);
  }
  // A clock tower and its four clock faces.
  town(1,12,46,4,12,4,cream);
  for(let i=0;i<6;i++)town(1,24+i*.88,46,5-i*.79,.91,5-i*.79,'#26786e');
  for(const s of [-1,1]){
    town(1,20.86,46+s*2,2.46,2.46,.12,iron);
    town(1,21,46+s*2.1,2.16,2.16,.14,cream);
    town(1,22,46+s*2.2,.13,.9,.09,iron);
    town(1.29,22,46+s*2.2,.69,.13,.09,iron);
  }
  const snow=local(2);
  for(let x=-30;x<31;x+=2){
    if(Math.abs(x)>13)pine(snow,x,12,63,.86+r()*.68,true);
    if(x%6===0)snow(x,12,64,.16,3.58,.16,iron);
  }
  for(const x of [-12,-5,12])cottage(snow,x,11.8,62,.77,'#f8fbff',2);
  const fields=local(3);
  for(let i=-4;i<=4;i++){
    for(let j=0;j<7;j++)fields(i*7,12,38+j*3,6.2,.22+r()*.4,2.55,pick(['#ffb82a','#ffc54f','#ef9429']));
    if(i%2===0)tree(fields,i*7,12,61,1,false);
  }
  for(const x of [-23,0,24]){
    for(let i=0;i<6;i++)fields(x,12+i*1.58,49,5-i*.33,1.6,5-i*.33,cream);
    for(let i=0;i<4;i++)fields(x,21.54+i*.78,49,4.54-i,.8,4.54-i,'#b74222');
    fields(x,20,51,.66,.68,4.5,timber);
    const rotor=new T.Group(),b=batch(rotor);
    for(const s of [-1,1]){
      b.box(s*3.42,-.16,0,6.9,.32,.35,timber);
      b.box(0,s*3.42-3.45,0,.32,6.9,.35,timber);
      for(let j=0;j<5;j++){
        b.box(s*(2.35+j),s>0?0:-1.37,0,.93,1.37,.17,cream);
        b.box(-s*.68,s*(2.35+j)-.46,0,1.37,.93,.17,cream);
      }
    }
    b.box(0,-.5,.3,1,1,.55,'#da612b');
    b.finish();rotor.position.set(-53,20.34,x);rotor.rotation.order='YXZ';rotor.rotation.y=-Math.PI/2;
    scene.add(rotor);rotors.push(rotor);
  }
// Sleepers and both rails sample the same arc-length parameter as the wheelsets.
  const count=Math.ceil(Line.length/.75),step=Line.length/count;
  for(let j=0;j<count;j++){
    const s=j*step,p=Line.point(s);
    box(p.x,11.86,p.z,step+.12,.34,4.62,pick(['#78736d','#686365','#706a65']),p.yaw);
    box(p.x,12.2,p.z,.27,.18,3.18,'#684539',p.yaw);
    for(const q of [-1,1]){
      const v=Line.point(s,q*1.04);
      box(v.x,12.35,v.z,step+.095,.15,.13,'#a5a5a3',p.yaw);
    }
    if(j%22===0 && Line.section(s)!==1){
      const post=Line.point(s,-3.55);
      box(post.x,12,post.z,.21,5.96,.22,timber,p.yaw);
      box(post.x,17.48,post.z,.18,.23,1.98,timber,p.yaw);
      for(const f of [-1,1]){
        const v=Line.point(s,-3.55+f*.76);
        box(v.x,17.7,v.z,.19,.38,.19,'#dbdee2',p.yaw);
      }
    }
  }
  for(let i=0;i<6;i++){
    const ship=new T.Group(),b=batch(ship);
    b.box(0,.08,0,3.84,.48,1.39,'#ac4329');b.box(0,.56,0,4.19,.28,1.54,cream);
    b.box(0,.83,0,.11,4.8,.11,iron);
    for(let j=0;j<7;j++){
      b.box(.24+.108*j,4.49-.5*j,0,.3+j*.21,.51,.12,j===4?'#ed6231':cream);
      b.box(-.26-.1*j,4.26-.47*j,0,.27+j*.2,.47,.13,cream);
    }
    b.finish();scene.add(ship);
    const [x,z]=[[-8,43],[9,27],[13,87],[-14,-19],[27,-5],[-30,15]][i];
    ship.position.set(x,0,z);ship.rotation.y=r()*2;
    ships.push({ship,x,z});
  }
  for(const [x,y,z,k,c] of [[-37,30,-13,.87,'#ed4324'],[32,34,-48,.83,'#f38d1c'],[-95,34,3,.85,'#f95547'],[111,47,42,1.18,'#dc4325'],[57,51,111,1.15,'#dd4522']]){
    const balloon=new T.Group(),b=batch(balloon);
    b.box(0,0,0,1.97,1.48,1.86,timber);
    for(const f of [-1,1])b.box(f*.74,1.48,0,.12,2,.12,timber);
    [1.3,1.93,2.75,3.55,4.24,4.65,4.65,4.3,3.7,2.48].forEach((radius,j)=>{
      for(let a=-Math.floor(radius);a<=Math.floor(radius);a++){
        const half=Math.max(.5,Math.round(Math.sqrt(radius*radius-a*a)));
        b.box(a,3.36+j,0,1,1.02,half*2,j===0||a%4<2&&a%4>=0||a%4===-3?c:cream);
      }
    });
    b.finish();balloon.position.set(x,y,z);balloon.scale.setScalar(k);scene.add(balloon);balloons.push({balloon,y});
  }
  // Break up the banks with saplings, flowers, pale rocks and foam.
  for(let i=0;i<950;i++){
    const x=Math.floor(r()*82-41)*2,z=Math.floor(r()*82-41)*2,y=landHeight(x,z);
    const d=Line.offset(x,z);
    if(y<1 || Math.abs(d)<4 || (d<0&&x>44&&Math.abs(z)<36))continue;
    if(y<5){
      const k=.4+r()*1.2;
      box(x,y,z,k,k*.62,k,pick(rocks));
    }else if(d>0 && y<10 && r()<.25)pine(box,x,y,z,.45+r()*.52,z< -44);
    else if(x> -30||d>0){
      for(let j=0;j<4;j++){
        const u=x+r()*1.6-.8,v=z+r()*1.6-.8;
        box(u,y,v,.15,.38,.15,'#658f2c');
        box(u,y+.36,v,.26,.22,.26,pick([cream,'#ffaf17','#fe6d3b']));
      }
    }
  }
  // Snow flurries stay in the northern valley.
  const snowGroup=new T.Group(),snowBatch=batch(snowGroup);
  for(let i=0;i<900;i++)snowBatch.box(r()*112-56,r()*34,r()*40-86,.087,.092,.087,'#ffffff');
  const snowMesh=snowBatch.finish(bright,false);
  scene.add(snowGroup);
  for(const [id,b] of batches){
    const layer=id.split('/')[0];
    b.finish(layer==='lamp'?lit:layer==='cloud'||layer==='flat'?bright:solid,layer==='land');
  }
  function animate(t,phase){
    for(const rotor of rotors)rotor.rotation.z=.42+t*.43;
    balloons.forEach(({balloon,y},i)=>balloon.position.y=y+1.47*Math.sin(.42*t+i*3));
    ships.forEach(({ship,x,z},i)=>{
      ship.position.set(x+Math.sin(.14*t+i)*4,.08*Math.sin(1.43*t+i),z+Math.cos(.14*t+i)*1.24);
    });
    snowGroup.position.y=8-((t*1.64)%17);
    snowGroup.position.x=1.6*Math.sin(.63*t);
    snowMesh.visible=Line.section(phase)===2;
  }
  function light(index){
    bright.color.set([0xffffff,0xffcfaa,0x5977ab][index]);
    lit.color.set(index===0?0xd3eaff:0xffedce);
    sea.material.color.set(['#22b3bd','#58a4ba','#3965a8'][index]);
  }
  return {animate,light,batch};
}
