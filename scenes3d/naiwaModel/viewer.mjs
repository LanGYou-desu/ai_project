import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';

const $ = s => document.querySelector(s);
const stage = $('#stage');
const start = $('#start');
const info = $('#status');
function mount(model) {
  const renderer = new THREE.WebGLRenderer({antialias:true,alpha:true});
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(36,1,0.01,100);
  const controls = new OrbitControls(camera,renderer.domElement);
  controls.enablePan = false;
  controls.autoRotateSpeed = 1.6;
  const box = new THREE.Box3().setFromObject(model);
  const sphere = box.getBoundingSphere(new THREE.Sphere());
  model.position.sub(sphere.center);
  const sun = new THREE.DirectionalLight(0xfff1d8,2.3);
  sun.position.set(4,6,5);
  const rim = new THREE.DirectionalLight(0xd4f4ff,1.6);
  rim.position.set(-4,4,-3);
  scene.add(model, sun, rim, new THREE.HemisphereLight(0xfffdf5,0xc1ddcb,1.8));
  const clay = new THREE.MeshStandardMaterial({color:0xe6dfcf,roughness:0.85});
  const wire = new THREE.MeshBasicMaterial({color:0x1e5247,wireframe:true});
  const meshes = [];
  let triangles = 0;
  model.traverse(node=>{
    if (!node.isMesh) return;
    meshes.push([node,node.material]);
    triangles += (node.geometry.index || node.geometry.attributes.position).count / 3;
  });
  // Sculpt a cupped, fluted lily pad with a radial slit and raised ribs.
  const stand=new THREE.Group();
  stand.position.y=box.min.y-sphere.center.y;
  scene.add(stand);
  const R=sphere.radius;
  const pad=(u,v)=>new THREE.Vector3(
    R*u*Math.cos(v)*(.93+.025*Math.sin(7*v)),
    R*(Math.pow(u,3)*(.06+.032*Math.cos(7*v))-.022),
    R*u*Math.sin(v)*.81);
  const skin=[],indices=[];
  // A single central vertex avoids a degenerate triangle at the root of every rib.
  skin.push(0,-.022*R,0);
  for(let j=1;j<=12;j++)for(let k=0;k<=80;k++){
    const p=pad(j/12,.27+k*6.12/80);
    skin.push(p.x,p.y,p.z);
    const i=(j-1)*81+k+1;
    if(!k)continue;
    if(j===1)indices.push(0,i,i-1);
    else indices.push(i-82,i,i-1,i-82,i-81,i);
  }
  const leaf=new THREE.BufferGeometry();
  leaf.setAttribute('position',new THREE.Float32BufferAttribute(skin,3));
  leaf.setIndex(indices);leaf.computeVertexNormals();
  stand.add(new THREE.Mesh(leaf,new THREE.MeshStandardMaterial({color:0x528f71,roughness:.58,side:THREE.DoubleSide})));
  const vein=new THREE.MeshStandardMaterial({color:0xb3cc7e});
  const veins=[],veinNormals=[],veinIndices=[];
  function addVein(curve,steps,radius){
    const tube=new THREE.TubeGeometry(curve,steps,radius,5,false);
    const base=veins.length/3;
    veins.push(...tube.attributes.position.array);
    veinNormals.push(...tube.attributes.normal.array);
    for(const i of tube.index.array)veinIndices.push(base+i);
  }
  for(let k=0;k<12;k++){
    const curve=new THREE.CatmullRomCurve3(Array.from({length:10},(_,i)=>pad(i/10,.37+k*.53)));
    addVein(curve,12,R*.004);
  }
  // Secondary veins fork from the main ribs and conform to the cupped leaf.
  for(let k=0;k<12;k++)for(const side of [-1,1])for(let layer=0;layer<3;layer++){
    const u=.28+layer*.18;
    const curve=new THREE.CatmullRomCurve3(Array.from({length:9},(_,i)=>{
      const t=i/8;
      const p=pad(u+.258*t,.37+k*.53+side*.224*Math.sin(1.3*t));
      p.y+=.002*R;return p;
    }));
    addVein(curve,8,.0018*R);
  }
  const veinGeo=new THREE.BufferGeometry();
  veinGeo.setAttribute('position',new THREE.Float32BufferAttribute(veins,3));
  veinGeo.setAttribute('normal',new THREE.Float32BufferAttribute(veinNormals,3));
  veinGeo.setIndex(veinIndices);
  stand.add(new THREE.Mesh(veinGeo,vein));
  // Each whorl opens from its own hinge. A quadratic arch cups the petal.
  const lotus=new THREE.Group(), petals=[];
  stand.add(lotus);
  lotus.position.set(-.63*R,.015*R,.31*R);
  lotus.scale.setScalar(R);
  const blade=new THREE.BufferGeometry(), points=[], faces=[], tints=[];
  for(let i=0;i<=16;i++) for(let j=0;j<=8;j++){
    const t=i/16, u=j/4-1, width=Math.sin(Math.PI*t)**.71;
    points.push(.074*u*width,.27*t,.096*t*(1-t)+.022*u*u*width-.045*t*t);
    const blush=.35*t*t+.15*u*u;
    tints.push(1,1-blush+(j===4?.085:0),1-blush*.63);
    const n=i*9+j;
    if(i&&j) faces.push(n-10,n-1,n,n-10,n,n-9);
  }
  blade.setAttribute('position',new THREE.Float32BufferAttribute(points,3));
  blade.setAttribute('color',new THREE.Float32BufferAttribute(tints,3));
  blade.setIndex(faces);blade.computeVertexNormals();
  [0xe06c91,0xffb5bf,0xffe6db].forEach((color,k)=>{
    const mat=new THREE.MeshStandardMaterial({color,vertexColors:true,side:THREE.DoubleSide,roughness:.48});
    for(let i=0;i<10-2*k;i++){
      const stem=new THREE.Group(), petal=new THREE.Mesh(blade,mat);
      stem.rotation.y=i*2*Math.PI/(10-2*k)+k*.35;
      petal.position.z=.043-.01*k;
      petal.scale.setScalar(1-.13*k);
      stem.add(petal);lotus.add(stem);petals.push({petal,k});
    }
  });
  const heart=new THREE.Mesh(new THREE.SphereGeometry(.045,18,12),new THREE.MeshStandardMaterial({color:0xffbb37}));
  heart.position.y=.062;heart.scale.y=.72;lotus.add(heart);
  const pollen=new THREE.MeshStandardMaterial({color:0xffd667});
  const filament=new THREE.CylinderGeometry(.002,.003,.068,5);
  const tip=new THREE.SphereGeometry(.006,7,5);
  const stalks=new THREE.InstancedMesh(filament,pollen,22);
  const anthers=new THREE.InstancedMesh(tip,heart.material,22);
  const part=new THREE.Object3D();
  for(let i=0;i<22;i++){
    const a=i*Math.PI/11, y=.065+.007*Math.sin(5*a);
    part.position.set(.047*Math.sin(a),y,.047*Math.cos(a));
    part.rotation.set(.37,a,0,'YXZ');
    part.updateMatrix();
    stalks.setMatrixAt(i,part.matrix);
    part.translateY(.034);
    part.updateMatrix();
    anthers.setMatrixAt(i,part.matrix);
  }
  lotus.add(stalks,anthers);
  const water=new THREE.MeshPhysicalMaterial({color:0xb9fff5,roughness:.09,clearcoat:1,transparent:true,opacity:.76});
  const drop=new THREE.SphereGeometry(1,16,10);
  for(const [r,a,size] of [[.71,.96,.032],[.78,.88,.013],[.72,1.1,.009],[.67,1.56,.021],[.79,2.17,.014]]){
    const bead=new THREE.Mesh(drop,water);
    bead.position.copy(pad(r,a));bead.position.y+=size*R*.16;
    bead.scale.setScalar(size*R);bead.scale.y*=.69;stand.add(bead);
  }
  function bloom(){
    for(const {petal,k} of petals)petal.rotation.x=.13+(1.52-.44*k)*Number($('#bloom').value)/100;
  }
  bloom();
  $('#bloom').oninput=()=>{bloom();render()};
  const plane=new THREE.Plane(new THREE.Vector3(0,-1,0),R);
  renderer.localClippingEnabled=true;
  for(const mat of [clay,wire,...meshes.map(pair=>pair[1])]){
    mat.clippingPlanes=[plane];
    mat.side=THREE.DoubleSide;
  }
  const render = () => renderer.render(scene,camera);
  $('#cut').oninput=()=>{
    plane.constant=box.min.y-sphere.center.y+(box.max.y-box.min.y)*Number($('#cut').value)/100;
    render();
  };
  $('#stand').onclick=()=>{
    stand.visible=!stand.visible;
    $('#stand').setAttribute('aria-pressed',stand.visible);
    render();
  };
  const reset = () => {
    const distance = sphere.radius * 3.6 / Math.min(camera.aspect,1);
    camera.position.set(0,0,distance);
    controls.minDistance = sphere.radius * 1.1;
    controls.maxDistance = distance * 2.5;
    controls.update();
    render();
  };
  const resize = () => {
    const w=stage.clientWidth, h=stage.clientHeight;
    if(!w||!h)return;
    camera.aspect = w/h;
    camera.updateProjectionMatrix();
    renderer.setDrawingBufferSize(w,h,Math.min(devicePixelRatio,1.7,Math.sqrt(1650000/(w*h))));
    render();
  };
  stage.append(renderer.domElement);
  resize();
  reset();
  new ResizeObserver(resize).observe(stage);
  controls.addEventListener('change', render);
  let visible = true;
  const limbs=[];
  for(const direction of [-1,1]){
    const suffix=direction<0?'L':'R';
    function joint(names,pivot){
      const group=new THREE.Group();
      group.position.copy(pivot);
      model.add(group);
      for(const name of names){
        const node=model.getObjectByName(name);
        if(node)group.attach(node);
      }
      return group;
    }
    const arm=joint(['Arm_'+suffix,'Hand_'+suffix],new THREE.Vector3(.152*direction,.961,0));
    const eye=joint(['Eye_'+direction,'Pupil_'+direction,'EyeHL_'+direction],new THREE.Vector3(.095*direction,1.18,.16));
    limbs.push({direction,arm,eye});
  }
  let waving=false,lastPose=0;
  function pose(t=0){
    lastPose=t;
    for(const {direction,arm,eye} of limbs){
      const lift=Number($('#pose').value)*.016;
      arm.rotation.z=direction*(waving && direction===1 ? 1.93+.32*Math.sin(t*6) : lift);
      arm.rotation.x=waving?-.12*Math.sin(t*3):0;
      eye.scale.y=waving?1-.94*Math.pow(Math.max(0,Math.cos(2*t+1.6)),96):1;
    }
    render();
  }
  const animate = () => renderer.setAnimationLoop(visible && (controls.autoRotate||waving) ? t=>{
    if(controls.autoRotate)controls.update();
    if(waving)pose(t*.001);
  } : null);
  $('#pose').oninput=()=>pose();
  $('#wave').onclick=()=>{
    waving=!waving;
    $('#wave').setAttribute('aria-pressed',waving);
    animate();pose(waving?lastPose:0);
  };
  new IntersectionObserver(entries => {
    visible = entries[0].isIntersecting;
    animate();
  }).observe(stage);
  const choices = [...document.querySelectorAll('#materials button')];
  choices.forEach((button,i)=>button.onclick=()=>{
    for (const [node,original] of meshes) node.material = [original,clay,wire][i];
    choices.forEach(item=>item.setAttribute('aria-pressed',item===button));
    render();
  });
  $('#reset').onclick=()=>{$('#pose').value=0;if(waving)$('#wave').click();pose();plane.constant=R;$('#cut').value=100;$('#bloom').value=68;bloom();reset();};
  $('#spin').onclick=()=>{
    controls.autoRotate=!controls.autoRotate;
    $('#spin').setAttribute('aria-pressed',controls.autoRotate);
    animate();
  };
  window.addEventListener('archive:capture',render);
  $('#snap').onclick=()=>{
    render();
    const a=document.createElement('a');
    a.download='naiwa.png';
    a.href=renderer.domElement.toDataURL();
    a.click();
  };
  stage.querySelector('img').hidden=true;
  $('#controls').hidden=false;
  $('#local').hidden=start.hidden=true;
  info.textContent = meshes.length+' 个网格 · '+Math.round(triangles).toLocaleString()+' 个三角面';
}
async function load(file) {
  start.disabled=true;
  info.textContent='正在读取模型…';
  try {
    const loader = new GLTFLoader();
    const gltf = file ? await loader.parseAsync(await file.arrayBuffer(),'') :
      await loader.loadAsync(location.pathname.endsWith('gallery.html') ? 'exports/naiwa.glb' : './naiwa.glb',e=>{
        info.textContent='已读取 '+(e.loaded/1048576).toFixed(1)+' MB';
      });
    mount(gltf.scene);
  } catch {
    info.textContent='未能开启三维预览，请检查 WebGL 2 或选择本地模型。仍可浏览静态图。';
    start.disabled=false;
    $('#local').hidden=false;
  }
}
start.onclick=()=>load();
$('#local input').onchange=e=>{ if (e.target.files.length) load(e.target.files[0]); };
if(location.protocol==='file:'){
  start.hidden=true;
  $('#local').hidden=false;
  info.textContent='离线浏览请从 exports 文件夹选择 naiwa.glb。';
}
