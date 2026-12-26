'use strict';
function harbor(scene,material){
  const {Batch,random}=Manhattan,rand=random(129);
  const b=new Batch(),metal=0x666e70;
  const trees=[];
  for(let x=116;x<345;x+=5)trees.push([x,2,277,8+rand()*7,1,.71+rand()*.43]);
  Landscape.trees(scene,trees,false);
  b.box(220,1.3,312,23,1.74,48,0x706252);
  for(let i=0;i<94;i++)b.box(220,3.04,289+i*.51,23,.13,.46,rand()>.44?0x948472:0x8b8075);
  for(const side of [-1,1]){
    const x=220+11*side;
    for(let j=0;j<9;j++){
      const z=292+5*j;
      b.round(x,0,z,.45,4.5,.45,0x393632,8);
      b.round(x,4.36,z,.48,.21,.48,0xa8a196,8);
    }
    for(let j=0;j<3;j++)b.box(x,3.44+j*.28,312,.11,.09,41,metal);
    for(let j=0;j<3;j++){
      const z=292+j*16;
      b.round(x,3.08,z,.13,6.7,.11,0x4e5151,8);
      b.round(x,9.78,z,.45,.91,.38,0xf3dfb5);
      b.round(x,10.69,z,.51,.32,.01,0x3c4142);
    }
    const length=side===1?17:22;
    b.box(220+2.3*side,3.11,316+length/2,.15,1.08,length,0x90948f);
    b.box(220+2.3*side,4.21,316+length/2,.22,.14,length,0xf4e5c0);
  }
  b.box(226.7,3.11,335.5,18,.26,5,0xa2a3a0);
  b.box(226.7,4.18,338,18,.14,.14,0xf4e5c0);
  b.box(228.8,4.18,333,12.86,.14,.14,0xf4e5c0);
  for(let j=0;j<9;j++)b.box(218+j*2,3.27,338,.1,1,.1,metal);
  scene.add(b.mesh(material));
  const vessel=Motion.ferry(material,1);
  vessel.position.set(241,0,344);vessel.rotation.y=-Math.PI*.49;
  vessel.children[0].visible=false;scene.add(vessel);
  const details=new Batch();
  for(const s of [-1,1]){
    for(const y of [3.52,6.99,10.36]){
      const half=y>9?17:21;
      const z=s*(y>9?5.4:6.1);
      for(let i=-half;i<=half;i++){
        if(y<4&&s===1&&Math.abs(i+9)<3)continue;
        details.box(i,y,z,.06,1,.06,0xece7db);
        details.box(i,y+.96,z,1.04,.07,.07,0xece7db);
      }
    }
    for(let i=-20;i<=20;i+=2)details.box(i,4.12,s*5.57,.11,2.21,.12,0xaaa99e);
    details.box(0,1.44,s*6.79,44,.34,.22,0x2e3134);
    for(let j=-21;j<=21;j+=6){
      details.box(j,1.1,s*6.9,.43,1.93,.44,0x272a2b,0,0,1,.09);
      details.box(j,2.69,s*6.92,.47,.16,.48,0x797875);
    }
    for(const x of [-15,-4,7,15]){
      // Four white bands on the orange lifebuoys along the promenade deck.
      const point=(n,r)=>[x+r*Math.cos(n*Math.PI/12),7.55+r*Math.sin(n*Math.PI/12),s*6.22];
      for(let n=0;n<24;n++){
        details.quad(point(n,.3),point(n,.49),point(n+s,.49),point(n+s,.3),n%6<2?0xf3f1dc:0xe85511);
      }
      for(let i=0;i<4;i++)details.box(x,10.48+i*.105,s*3.7,3.79,.09,.59,0x996139);
      details.box(x,10.75,s*3.46,3.79,.48,.088,0xc48b54);
    }
  }
  details.box(-8.5,3.47,5.62,5,2.75,.23,0x222c39);
  vessel.add(details.mesh(material));
  const rescue=Response.truck(material,true);
  rescue.position.set(244,2,288);rescue.rotation.y=Math.PI;scene.add(rescue);
  const boats=[];
  for(let j=0;j<5;j++){
    const boat=Motion.ferry(material,j%2);
    boat.scale.setScalar(.62+rand()*.4);scene.add(boat);boats.push(boat);
  }
  // Articulated figures share one instanced mesh. Their gait is sampled directly
  // from the timeline so pausing and rewinding keep feet and arms in sync.
  const parts=new THREE.InstancedMesh(new THREE.SphereGeometry(1,7,6),new THREE.MeshLambertMaterial(),180*12);
  parts.frustumCulled=false;scene.add(parts);
  const tr=new THREE.Object3D(),rgb=new THREE.Color();
  const people=Array.from({length:180},(_,i)=>({
    x:(i%6-2.5)*2.58+rand()*.49,z:Math.floor(i/6)*2.01+rand()*.46,
    scale:.89+rand()*.19,phase:rand()*6.28,skin:rand()>.5?0xd69a77:0x9f6751,
    shirt:[0xe3e6ea,0x54677a,0xada899,0x26384d,0x969eb0,0x676361][Math.floor(rand()*6)]
  }));
  function passengers(t){
    let count=0;
    function part(x,y,z,w,h,d,rot,c,yaw){
      tr.position.set(x,y,z);tr.rotation.set(rot,yaw,0,'YXZ');tr.scale.set(w,h,d);tr.updateMatrix();
      parts.setMatrixAt(count,tr.matrix);parts.setColorAt(count++,rgb.setHex(c));
    }
    const available=t<32?16:Math.floor(16+164*Chronicle.clamp((t-32)/7));
    for(let i=0;i<available;i++){
      const p=people[i],s=p.scale;
      const progress=(p.z+t*.94)%60.45;
      const bend=Chronicle.clamp((progress-44)/3);
      const X=220+p.x*(1-.77*Chronicle.clamp((progress-20)/9))*(1-bend)+Math.max(0,progress-45);
      const Z=289+Math.min(progress,46.5)-bend*p.x*.23;
      const g=Math.sin(t*5.4+p.phase);
      const foot=3.18+.22*Chronicle.clamp((Z-330)/4)+.037*g*g;
      const a=bend*Math.PI*.5;
      const body=(x,y,z,w,h,d,angle,c)=>part(X+(x*Math.cos(a)+z*Math.sin(a))*s,foot+y*s,Z+(z*Math.cos(a)-x*Math.sin(a))*s,w*s,h*s,d*s,angle,c,a);
      body(0,1.11,0,.25,.415,.154,0,p.shirt);
      body(0,1.63,0,.137,.177,.144,0,p.skin);
      body(0,1.739,-.03,.143,.101,.15,0,0x362b23);
      for(const side of [-1,1]){
        const swing=g*side;
        body(side*.245,1.16,-swing*.085,.079,.31,.082,swing*.28,p.shirt);
        body(side*.25,.86,-swing*.156,.059,.099,.071,0,p.skin);
        body(side*.102,.44,swing*.146,.09,.45,.107,-swing*.35,0x282f3d);
        body(side*.102,.062,swing*.283+.06,.1,.074,.17,0,0x1f1e1c);
      }
    }
    parts.count=count;parts.instanceMatrix.needsUpdate=true;parts.instanceColor.needsUpdate=true;
  }
  return (t,view)=>{
    vessel.position.y=.085*Math.sin(t*1.7);
    rescue.visible=t>=19;
    boats.forEach((boat,j)=>{
      boat.visible=t>34+j*5;
      const side=j%2?-1:1;
      boat.position.set(side*((t-44)*7-330)+j*105,.14*Math.cos(t*1.5+j),416+j*82);
      boat.rotation.y=(side<0?Math.PI:0)+.27;
    });
    parts.visible=view===4;
    if(parts.visible)passengers(t);
  };
}
