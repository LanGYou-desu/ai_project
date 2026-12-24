import * as THREE from 'three';
import { createFloatingIsland } from './islands.js';
import { createGarden } from './garden.js';
import { createFlora } from './flora.js';
import { createDynamics } from './dynamics.js';
import { optimizeStaticWorld, optimizeGroupChildren } from './optimize.js';

export function createWorld(scene, materials) {
  const root = new THREE.Group();
  root.name = 'aether-garden-world';
  scene.add(root);

  const islands = {};

  islands.main = createFloatingIsland(materials, {
    name: 'island-main',
    seed: 0x31a7,
    center: [0, 0, 0],
    radius: [9.15, 7.55],
    baseHeight: 0.26,
    rimDrop: 0.2,
    undersideDepth: 8.5,
    segments: 128,
    rings: 30,
    boulders: 22,
    vines: 17,
    spires: 6,
    crystals: 4,
    flats: [
      { x: 0, z: 0, rx: 4.15, rz: 4.05, y: 0.48 },
      { x: 0, z: 4.25, rx: 1.75, rz: 1.55, y: 0.34 },
      { x: -6.35, z: 1.9, rx: 1.38, rz: 1.2, y: 0.4 },
      { x: 6.45, z: 0.15, rx: 1.3, rz: 1.2, y: 0.38 }
    ],
    bumps: [
      { x: -4.8, z: -2.7, r: 2.5, amp: 0.54 },
      { x: 4.7, z: -3.6, r: 2.4, amp: 0.36 },
      { x: -2.6, z: 3.6, r: 1.6, amp: 0.16 }
    ]
  });
  root.add(islands.main.group);

  islands.left = createFloatingIsland(materials, {
    name: 'island-left',
    seed: 0x71c2,
    center: [-13.8, 0.72, 4.45],
    radius: [4.15, 3.35],
    baseHeight: 0.22,
    rimDrop: 0.16,
    undersideDepth: 5.4,
    segments: 88,
    rings: 22,
    boulders: 10,
    vines: 9,
    spires: 3,
    crystals: 3,
    flats: [{ x: 0.15, z: 0.3, rx: 2.35, rz: 2.0, y: 0.4 }],
    bumps: [{ x: -1.3, z: -1.1, r: 1.5, amp: 0.24 }]
  });
  root.add(islands.left.group);

  islands.right = createFloatingIsland(materials, {
    name: 'island-right',
    seed: 0x42e9,
    center: [14.0, 0.44, -2.7],
    radius: [3.75, 3.1],
    baseHeight: 0.22,
    rimDrop: 0.14,
    undersideDepth: 4.9,
    segments: 80,
    rings: 20,
    boulders: 9,
    vines: 8,
    spires: 3,
    crystals: 2,
    flats: [{ x: 0, z: 0, rx: 2.05, rz: 1.8, y: 0.35 }],
    bumps: [{ x: -1.0, z: 1.0, r: 1.25, amp: 0.2 }]
  });
  root.add(islands.right.group);

  islands.shrine = createFloatingIsland(materials, {
    name: 'island-shrine',
    seed: 0x9c1e,
    center: [-5.2, 5.2, -13.8],
    radius: [2.55, 2.05],
    baseHeight: 0.22,
    rimDrop: 0.13,
    undersideDepth: 4.2,
    segments: 64,
    rings: 16,
    boulders: 7,
    vines: 6,
    spires: 2,
    crystals: 2
  });
  root.add(islands.shrine.group);

  const garden = createGarden(materials, islands);
  const flora = createFlora(materials, islands);
  const dynamics = createDynamics(scene, materials, islands, flora);

  // Free-floating rock shards add vertical rhythm and life around the archipelago.
  const shardDefs = [
    { center: [-8.4, 4.9, -6.3], radius: [1.35, 1.1], depth: 2.1, seed: 0x81a1, phase: 0.2, amp: 0.14 },
    { center: [-12.1, 3.4, 9.2], radius: [1.25, 1.0], depth: 2.2, seed: 0x81a4, phase: 3.7, amp: 0.16 },
    { center: [10.8, 6.2, -10.2], radius: [0.8, 0.65], depth: 1.4, seed: 0x81a2, phase: 1.7, amp: 0.16 }
  ];
  const shards = [];
  shardDefs.forEach((def) => {
    const shard = createFloatingIsland(materials, {
      name: 'floating-shard',
      seed: def.seed,
      center: def.center,
      radius: def.radius,
      baseHeight: 0.2,
      rimDrop: 0.08,
      undersideDepth: def.depth,
      segments: 34,
      rings: 9,
      boulders: 1,
      vines: 3,
      spires: 1,
      crystals: 1
    });
    shard.group.userData.noMerge = true;
    shard.group.userData.baseY = def.center[1];
    shard.group.userData.phase = def.phase;
    shard.group.userData.amp = def.amp;
    shard.group.updateMatrixWorld(true);
    shard.optimization = optimizeGroupChildren(shard.group);
    root.add(shard.group);
    shards.push(shard);
  });

  const points = {
    orrery: new THREE.Vector3(0, 4.25, 0),
    falls: garden.points.waterfall.clone().add(new THREE.Vector3(0, -1.2, 0)),
    pavilion: garden.points.pavilion.clone()
  };

  const cameraViews = {
    overview: {
      position: new THREE.Vector3(23.0, 10.8, 32.0),
      target: new THREE.Vector3(-0.3, 2.6, 0.2)
    },
    orrery: {
      position: new THREE.Vector3(9.5, 8.6, 17.5),
      target: new THREE.Vector3(0.0, 2.2, 0.0)
    },
    falls: {
      position: new THREE.Vector3(17.0, 5.2, 22.5),
      target: new THREE.Vector3(2.6, -2.0, 4.2)
    },
    bridge: {
      position: new THREE.Vector3(3.0, 10.0, 14.0),
      target: new THREE.Vector3(10.0, 1.4, 0.0)
    },
    pavilion: {
      position: new THREE.Vector3(-3.0, 14.0, 18.0),
      target: new THREE.Vector3(-9.4, 2.0, 3.5)
    }
  };

  const landmarks = {
    orrery: points.orrery.clone(),
    falls: points.falls.clone(),
    pavilion: points.pavilion.clone()
  };

  const optimization = optimizeStaticWorld(root);

  // Keep the articulated fish out of the static geometry merger.
  const poolY=islands.main.heightAtLocal(0,0)+.245;
  // The fin roots travel with the spine. The tips trail the leading edge.
  const ray=new THREE.Group();
  root.add(ray);
  const membrane=new THREE.BufferGeometry();
  const verts=[],tints=[],triangles=[];
  for(let j=0;j<=14;j++)for(let i=0;i<=40;i++){
    const u=i/20-1,v=j/14, r=Math.abs(u);
    verts.push(u*2.23,0,(.5-v)*(2.54-2.36*r)+.42*Math.sin(Math.PI*r)-.22*r);
    // Paired crescents, a luminous leading edge and rows of ocelli.
    const arc=v+.31*r-.068*Math.sin(9*r);
    const rim=i===0||i===40||j===0;
    const stripe=Math.abs(arc-.49)<.042 || Math.abs(arc-.72)<.038;
    const spot=r>.25 && j>2 && j<12 && (Math.abs(i-20)+j*3)%7===0;
    const color=new THREE.Color(rim?'#f3d99b':spot?'#e4ffff':stripe?'#82d0d1':'#41658d');
    color.multiplyScalar(.65+.65*r);
    tints.push(color.r,color.g,color.b);
    const k=j*41+i;
    if(i && j) triangles.push(k-42,k-41,k,k-42,k,k-1);
  }
  const pos=new THREE.Float32BufferAttribute(verts,3);
  membrane.setAttribute('position',pos);
  membrane.setAttribute('color',new THREE.Float32BufferAttribute(tints,3));
  membrane.setIndex(triangles);
  const silk=new THREE.MeshStandardMaterial({vertexColors:true,side:THREE.DoubleSide,roughness:.45,emissive:0x10223b});
  ray.add(new THREE.Mesh(membrane,silk));
  const pearl=new THREE.MeshBasicMaterial({color:0xffefb7});
  const spine=new THREE.Mesh(new THREE.SphereGeometry(1,24,16),new THREE.MeshStandardMaterial({color:0x688ab7}));
  spine.scale.set(.37,.236,1.22);
  ray.add(spine);
  for(const side of [-1,1]){
    const eye=new THREE.Mesh(new THREE.SphereGeometry(.072,10,6),pearl);
    eye.position.set(side*.277,.09,.82);
    const pupil=new THREE.Mesh(new THREE.SphereGeometry(.036,9,6),new THREE.MeshStandardMaterial({color:0x0c2439}));
    pupil.position.set(side*.32,.107,.861);
    ray.add(pupil);
    // Paired rolled head fins taper out from the leading edge.
    const cheek=new THREE.CatmullRomCurve3([
      new THREE.Vector3(side*.38,0,.74),new THREE.Vector3(side*.43,.012,1.03),
      new THREE.Vector3(side*.44,-.04,1.31),new THREE.Vector3(side*.342,-.08,1.47)
    ]);
    const fin=new THREE.TubeGeometry(cheek,16,.106,10,false);
    const fp=fin.attributes.position;
    for(let j=0;j<=16;j++){
      const center=cheek.getPointAt(j/16);
      for(let k=0;k<=10;k++){
        const n=j*11+k;
        const p=new THREE.Vector3().fromBufferAttribute(fp,n).sub(center);
        p.multiplyScalar(1.18-.96*j/16);p.y*=.62;p.add(center);
        fp.setXYZ(n,p.x,p.y,p.z);
      }
    }
    fin.computeVertexNormals();
    ray.add(new THREE.Mesh(fin,spine.material));
    for(let j=0;j<5;j++){
      const gill=new THREE.Mesh(new THREE.SphereGeometry(1,9,5),pearl);
      gill.position.set(side*(.173+.013*j),-.181,.45-j*.134);
      gill.scale.set(.117,.015,.021);gill.rotation.y=-.28*side;
      ray.add(gill);
    }
    ray.add(eye);
  }
  const tail=[];
  let parent=ray;
  for(let i=0;i<12;i++){
    const link=new THREE.Group();
    link.position.z=i?-.143:-1.06;
    parent.add(link);
    const part=new THREE.Mesh(new THREE.CylinderGeometry(.058-i*.003,.055-i*.003,.16,7),pearl);
    part.rotation.x=Math.PI/2;
    part.position.z=-.07;
    link.add(part);
    tail.push(link);parent=link;
  }
  // A hinged dorsal sail and two trailing pennants follow the tail chain.
  function sail(parent,length,height,offset,side){
    const vertices=[],faces=[],colors=[];
    for(let i=0;i<=16;i++){
      const u=i/16,h=height*Math.pow(Math.sin(Math.PI*u),.7);
      for(let j=0;j<=3;j++){
        const v=j/3;
        vertices.push(side*h*v,side?.05*v:h*v,offset-u*length-v*h*.56);
        colors.push(...new THREE.Color(j===3?0xffda85:i%4===0?0x94dbd4:0x417a97).toArray());
        const a=i*4+j;if(i&&j)faces.push(a-5,a-4,a,a-5,a,a-1);
      }
    }
    const geo=new THREE.BufferGeometry();
    geo.setAttribute('position',new THREE.Float32BufferAttribute(vertices,3));
    geo.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));
    geo.setIndex(faces);geo.computeVertexNormals();
    const fin=new THREE.Mesh(geo,silk);parent.add(fin);return fin;
  }
  const dorsal=sail(ray,.862,.438,-.224,0);
  dorsal.position.y=.135;
  const pennants=[-1,1].map(side=>sail(tail[11],.52,.186,0,side));
  function glide(t){
    dorsal.rotation.z=.13*Math.sin(t*2.18);
    pennants.forEach((p,i)=>p.rotation.z=(i?1:-1)*.414*Math.cos(t*2.18));
    const a=t*.115;
    ray.position.set(12*Math.sin(a),6.45+1.22*Math.sin(a*3),10*Math.cos(a));
    ray.rotation.set(-.16*Math.cos(a*3),Math.atan2(12*Math.cos(a),-10*Math.sin(a)),.21,'YXZ');
    for(let k=0;k<pos.count;k++){
      const r=Math.abs(pos.getX(k)) / 2.23;
      pos.setY(k,r*r*.78*Math.sin(2.18*t-2*r+pos.getZ(k))+.17*(1-r)*Math.sin(Math.floor(k/41)*Math.PI/14));
    }
    pos.needsUpdate=true;
    membrane.computeVertexNormals();
    tail.forEach((joint,i)=>joint.rotation.x=.088*Math.sin(2.18*t-i*.41));
  }
  // Twelve sewn gores, each bowed outward between its two vertical seams.
  const aerostat=new THREE.Group();
  root.add(aerostat);
  const fabric=[0xf9bb53,0xffeed0,0xcb6348].map(color=>new THREE.MeshStandardMaterial({color,side:THREE.DoubleSide}));
  const gore=new THREE.BufferGeometry(), vertices=[], indices=[];
  for(let i=0;i<=22;i++)for(let j=0;j<=6;j++){
    const t=i/22, a=j*Math.PI/36, theta=t*2.86;
    const r=1.49*Math.sin(theta)*(1+.048*Math.sin(Math.PI*j/6))*(1-.23*t);
    vertices.push(r*Math.cos(a),1.65*Math.cos(theta)-.54*t,r*Math.sin(a));
    const n=i*7+j;
    if(i&&j)indices.push(n-8,n-7,n,n-8,n,n-1);
  }
  gore.setAttribute('position',new THREE.Float32BufferAttribute(vertices,3));
  gore.setIndex(indices);gore.computeVertexNormals();
  for(let i=0;i<12;i++){
    const stripe=new THREE.Mesh(gore,fabric[i%2?1:i%4?2:0]);
    stripe.rotation.y=i*Math.PI/6;aerostat.add(stripe);
  }
  const cane=new THREE.MeshStandardMaterial({color:0x8a5133});
  function basketPart(r1,r2,h,y,mat){
    const part=new THREE.Mesh(new THREE.CylinderGeometry(r1,r2,h,12),mat);
    part.position.y=y;aerostat.add(part);
  }
  basketPart(.34,.31,.11,-2.11,cane);
  basketPart(.36,.27,.48,-3.04,cane);
  // Weft threads alternate over and under the twelve vertical stakes.
  const willow=new THREE.MeshStandardMaterial({color:0xdba75c,roughness:.78});
  for(let i=0;i<10;i++){
    const t=(i+.5)/10, pts=[];
    for(let j=0;j<48;j++){
      const a=j*Math.PI/24;
      const r=.273+.09*t+.016*Math.cos(6*a+Math.PI*i);
      pts.push(new THREE.Vector3(r*Math.cos(a),-3.28+t*.48,r*Math.sin(a)));
    }
    const curve=new THREE.CatmullRomCurve3(pts,true);
    aerostat.add(new THREE.Mesh(new THREE.TubeGeometry(curve,48,.022,5,true),i%3?willow:cane));
  }
  const stake=new THREE.CylinderGeometry(.018,.018,.5,5);
  for(let j=0;j<12;j++){
    const a=j*Math.PI/6, strut=new THREE.Mesh(stake,cane);
    strut.rotation.set(0,-a,-.19,'YXZ');
    strut.position.set(.32*Math.cos(a),-3.04,.32*Math.sin(a));
    aerostat.add(strut);
  }
  basketPart(.38,.38,.075,-2.83,fabric[0]);
  basketPart(.135,.105,.063,-2.746,cane);
  basketPart(.146,.146,.028,-2.709,willow);
  for(let i=0;i<4;i++){
    const line=new THREE.Mesh(new THREE.CylinderGeometry(.018,.018,.74,5),cane);
    line.position.set(.316*Math.cos(i*Math.PI/2),-2.48,.316*Math.sin(i*Math.PI/2));aerostat.add(line);
  }
  const ember=new THREE.MeshStandardMaterial({color:0xffc262,emissive:0xf5771c});
  basketPart(.062,.12,.28,-2.6,ember);
  // Pond-local X is the head axis. A tapered body and paired fins share
  // an articulated tail root, with different markings on each fish.
  cameraViews.koi={
    target:new THREE.Vector3(1.8,poolY,0),
    position:new THREE.Vector3(2.68,poolY+1.88,.21)
  };
  // A soft contact shadow on the basin floor stays beneath each swimming fish.
  const shade = new THREE.CircleGeometry(1,24);
  const rgba = new Float32Array(shade.attributes.position.count*4);
  rgba[3] = .56;
  shade.setAttribute('color',new THREE.BufferAttribute(rgba,4));
  shade.rotateX(-Math.PI/2);
  const shadeMat = new THREE.MeshBasicMaterial({transparent:true,depthWrite:false,vertexColors:true});
  const koi=[0xe7431f,0xf6b03c,0xfff8de].map((color,i)=>{
    const fish=new THREE.Group();
    fish.name='pond-koi';
    fish.scale.setScalar(.84);
    const ink=new THREE.MeshBasicMaterial({color:0x1f1b23});
    const pearl=new THREE.MeshStandardMaterial({color:0xffefc9,roughness:.24});
    const scale=new THREE.MeshStandardMaterial({vertexColors:true,roughness:.28,metalness:.12});
    const fin=new THREE.MeshStandardMaterial({color:i===1?0xffb936:0xffe5c8,side:THREE.DoubleSide,roughness:.46});
    const spine=[[.228,.005,.008],[.211,.035,.047],[.165,.054,.072],[.087,.069,.084],[.012,.074,.082],[-.077,.057,.061],[-.166,.032,.037],[-.216,.022,.023]];
    const pos=[],tint=[],tri=[],pigment=new THREE.Color();
    const sides=20;
    for(let row=0;row<spine.length;row++){
      const [x,h,w]=spine[row];
      for(let j=0;j<sides;j++){
        const a=j*2*Math.PI/sides,y=h*Math.cos(a),z=w*Math.sin(a);
        const spot=Math.sin(x*42+Math.sin(a)*1.6+i*2)+.4*Math.cos(a*3+row);
        pigment.set(y<-.029?0xffe3b5:spot>.39?(i===2?0xea3e23:0xfff4cd):i===2&&spot<-.93?0x293b40:color);
        pos.push(x,y,z);tint.push(pigment.r,pigment.g,pigment.b);
        if(row){
          const v=row*sides+j,n=row*sides+(j+1)%sides;
          tri.push(v-sides,v,n-sides,n-sides,v,n);
        }
      }
    }
    const geo=new THREE.BufferGeometry();
    geo.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));
    geo.setAttribute('color',new THREE.Float32BufferAttribute(tint,3));
    geo.setIndex(tri);geo.computeVertexNormals();
    fish.add(new THREE.Mesh(geo,scale));
    const tail=new THREE.Group();tail.position.x=-.195;fish.add(tail);
    const sphere=new THREE.SphereGeometry(1,10,7);
    function part(parent,material,x,y,z,a,b,c){
      const m=new THREE.Mesh(sphere,material);
      m.scale.set(a,b,c);m.position.set(x,y,z);parent.add(m);return m;
    }
    const fins=[];
    part(fish,fin,-.041,.055,0,.093,.044,.009).rotation.z=.21;
    part(fish,pearl,.217,.001,0,.014,.012,.023);
    for(const side of [-1,1]){
      part(fish,pearl,.168,.031,.06*side,.022,.02,.02);
      part(fish,ink,.173,.041,.064*side,.014,.014,.014);
      part(fish,pearl,.178,.051,.07*side,.004,.004,.004);
      part(fish,fin,.218,.002,.031*side,.004,.004,.028).rotation.y=side*.55;
      const flipper=part(fish,fin,.044,.003,.099*side,.069,.009,.035);
      flipper.rotation.y=side*.62;fins.push(flipper);
      part(tail,fin,-.078,0,side*.034,.102,.016,.028).rotation.y=side*.44;
    }
    islands.main.group.add(fish);
    const shadow=new THREE.Mesh(shade,shadeMat);
    shadow.scale.set(.305,1,.107);
    islands.main.group.add(shadow);
    return {fish,shadow,tail,fins,angle:i*2.09,direction:1,radius:1.75+i*.12};
  });
  const ripples=[0,1,2].map(()=>{
    const m=new THREE.Mesh(new THREE.RingGeometry(.93,1,48),new THREE.MeshBasicMaterial({
      color:0xfff7db,transparent:true,opacity:0,depthWrite:false,side:THREE.DoubleSide
    }));
    m.rotation.x=-Math.PI/2;m.visible=false;m.renderOrder=12;
    islands.main.group.add(m);return m;
  });
  let lure=0,remaining=0;
  function callKoi(angle){
    if(!Number.isFinite(angle))return;
    lure=angle;remaining=8;
    for(const ring of ripples)ring.position.set(1.86*Math.cos(angle),poolY+.034,1.86*Math.sin(angle));
  }
  let waterTime = 0;
  function update(timeHours, elapsed, dt, state) {
    waterTime += dt;
    glide(elapsed);
    aerostat.position.set(15*Math.sin(elapsed*.055),9+.84*Math.sin(elapsed*.42),-12+4*Math.cos(elapsed*.055));
    aerostat.rotation.z=.056*Math.sin(elapsed*.62);
    aerostat.rotation.y=elapsed*.09;
    ember.emissiveIntensity=1+.64*Math.sin(9*elapsed);
    remaining=Math.max(0,remaining-dt);
    ripples.forEach((ring,i)=>{
      const age=(8-remaining-i*.24)/1.7;
      ring.visible=age>=0&&age<1;
      if(ring.visible){
        ring.scale.setScalar(.028+age*.374);
        ring.material.opacity=.88*(1-age);
      }
    });
    koi.forEach((swimmer,i)=>{
      const {fish,tail,fins}=swimmer;
      const delta=lure+(i-1)*.278-swimmer.angle;
      const arc=Math.atan2(Math.sin(delta),Math.cos(delta));
      if(remaining>0&&Math.abs(arc)>.0001)swimmer.direction=Math.sign(arc);
      const speed=remaining>0?Math.min(.72,Math.abs(arc)*1.85):.275+i*.031;
      swimmer.angle+=dt*speed*swimmer.direction;
      const a=swimmer.angle;
      const radius=remaining>0?1.81+.102*Math.sin(elapsed*2+i*2):1.855+.196*Math.sin(3*a+i)+.046*Math.sin(elapsed*1.8+i);
      swimmer.radius+=(radius-swimmer.radius)*(1-Math.exp(-3*dt));
      fish.position.set(swimmer.radius*Math.cos(a),poolY-.074+.008*Math.sin(6*a+i),swimmer.radius*Math.sin(a));
      const heading=-a-swimmer.direction*Math.PI/2+.126*Math.sin(4*a+i)+.14*Math.sin(elapsed*1.5+i);
      const turn=heading-fish.rotation.y;
      fish.rotation.y+=Math.atan2(Math.sin(turn),Math.cos(turn))*(1-Math.exp(-6*dt));
      swimmer.shadow.position.set(fish.position.x+.026,poolY-.15,fish.position.z+.023);
      swimmer.shadow.rotation.y=fish.rotation.y;
      const beat=elapsed*6.4+i*2;
      tail.rotation.y=(.23+.59*speed)*Math.sin(beat);
      fins[0].rotation.x=.36*Math.sin(beat*.77);
      fins[1].rotation.x=-fins[0].rotation.x;
    });
    // Armillary rings turn at subtly different rates.
    garden.dynamic.orrery.rings.forEach((ring, index) => {
      ring.rotation.y += ring.userData.speed * dt;
    });
    const orb = garden.dynamic.orrery.orb;
    orb.rotation.y += dt * 0.24;
    orb.rotation.x = Math.sin(elapsed * 0.32) * 0.12;
    const pulse = 1 + Math.sin(elapsed * 1.6) * 0.08;
    orb.scale.setScalar(pulse);
    garden.dynamic.orrery.orbGlow.material.opacity = 0.035 + state.nightFactor * 0.76;
    garden.dynamic.orrery.light.intensity = state.nightFactor * 16 + Math.sin(elapsed * 1.8) * state.nightFactor * 2;

    // Water shader colors follow the sky.
    for (const mat of garden.dynamic.waterMaterials) {
      mat.uniforms.uTime.value = waterTime;
      mat.uniforms.uNight.value = state.nightFactor;
      mat.uniforms.uSky.value.copy(state.horizonColor);
      mat.uniforms.uSunDir.value.copy(state.sunDirection);
      mat.uniforms.uSunColor.value.copy(state.sunColor);
    }
    for (const mat of garden.dynamic.waterfallMaterials) {
      mat.uniforms.uTime.value = waterTime;
    }
    // Mist drifts and breathes.
    garden.dynamic.mistSprites.forEach((sprite, index) => {
      const u = sprite.userData;
      sprite.position.x = u.baseX + Math.sin(elapsed * u.speed + u.phase) * 0.38;
      sprite.position.y = u.baseY + Math.sin(elapsed * 0.34 + u.phase) * 0.22;
      sprite.material.opacity = (0.13 + index * 0.026) * (0.76 + 0.24 * Math.sin(elapsed * 0.3 + index));
    });
    // Lamps and lanterns.
    garden.dynamic.pointLights.forEach(({ light, baseIntensity }) => {
      light.intensity = baseIntensity * state.nightFactor;
    });
    garden.dynamic.bridgeChimes.forEach((chime, i) => {
      if (!chime) return;
      chime.rotation.z = Math.sin(elapsed * 0.9 + i * 1.7) * 0.1;
      chime.rotation.x = Math.cos(elapsed * 0.7 + i) * 0.06;
    });
    if (garden.dynamic.pavilionChime) garden.dynamic.pavilionChime.rotation.y = Math.sin(elapsed * 0.5) * 0.35;
    if (garden.dynamic.shrineChime) {
      garden.dynamic.shrineChime.rotation.z = Math.sin(elapsed * 0.8 + 2) * 0.11;
      garden.dynamic.shrineChime.rotation.x = Math.cos(elapsed * 0.63) * 0.07;
    }

    shards.forEach((shard, index) => {
      const u = shard.group.userData;
      shard.group.position.y = u.baseY + Math.sin(elapsed * 0.28 + u.phase) * u.amp;
      shard.group.rotation.y = Math.sin(elapsed * 0.07 + u.phase) * 0.035;
    });
    dynamics.update(timeHours, elapsed, dt, state);
  }

  return {
    root, islands, garden, flora, dynamics, shards, points, optimization,
    ray, koi, poolY, callKoi, cameraViews, landmarks, update
  };
}
