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
  for(let j=0;j<=12;j++)for(let k=0;k<=80;k++){
    const p=pad(j/12,.27+k*6.12/80);
    skin.push(p.x,p.y,p.z);
    const i=j*81+k;
    if(j && k)indices.push(i-82,i-1,i,i-82,i,i-81);
  }
  const leaf=new THREE.BufferGeometry();
  leaf.setAttribute('position',new THREE.Float32BufferAttribute(skin,3));
  leaf.setIndex(indices);leaf.computeVertexNormals();
  stand.add(new THREE.Mesh(leaf,new THREE.MeshStandardMaterial({color:0x528f71,roughness:.58,side:THREE.DoubleSide})));
  const vein=new THREE.MeshStandardMaterial({color:0xb3cc7e});
  for(let k=0;k<12;k++){
    const curve=new THREE.CatmullRomCurve3(Array.from({length:10},(_,i)=>pad(i/10,.37+k*.53)));
    stand.add(new THREE.Mesh(new THREE.TubeGeometry(curve,12,R*.004,4,false),vein));
  }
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
    camera.aspect = w/h;
    camera.updateProjectionMatrix();
    renderer.setPixelRatio(Math.min(devicePixelRatio,1.7,Math.sqrt(1650000/(w*h))));
    renderer.setSize(w,h,false);
    render();
  };
  stage.append(renderer.domElement);
  resize();
  reset();
  new ResizeObserver(resize).observe(stage);
  controls.addEventListener('change', render);
  let visible = true;
  const animate = () => renderer.setAnimationLoop(visible && controls.autoRotate ? ()=>controls.update() : null);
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
  $('#reset').onclick=()=>{plane.constant=R;$('#cut').value=100;reset();};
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
