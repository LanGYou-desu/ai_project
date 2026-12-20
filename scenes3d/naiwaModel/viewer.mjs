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
  const render = () => renderer.render(scene,camera);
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
  $('#reset').onclick=reset;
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
