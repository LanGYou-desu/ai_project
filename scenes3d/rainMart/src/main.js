import * as THREE from 'three';
import { OrbitControls } from '../vendor/OrbitControls.js';
import { createWorld } from './world.js';
import { createStore } from './store.js';
import { createStreetProps } from './props.js';
import { createRainEffects } from './effects.js';

/* ------------------------------------------------------------------ *
 *  星降るマート — rainy-night corner shop, built entirely in code
 * ------------------------------------------------------------------ */

const canvas = document.getElementById('scene');

const context = canvas.getContext('webgl2', {
  antialias: true, alpha: true, powerPreference: 'high-performance',
});
if (!context) {
  const note = document.createElement('p');
  note.className = 'fallback';
  note.textContent = '此场景需要 WebGL 2。请开启浏览器硬件加速后重试。';
  canvas.replaceWith(note);
  throw new Error('WebGL 2 unavailable');
}
const renderer = new THREE.WebGLRenderer({
  context,
  canvas,
  antialias: true,
  alpha: true,
  powerPreference: 'high-performance',
});

renderer.setClearColor(0x000000, 0);
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.08;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;

const scene = new THREE.Scene();
scene.background = null;
scene.fog = new THREE.FogExp2(0x07111a, 0.0068);

const camera = new THREE.PerspectiveCamera(35, window.innerWidth / window.innerHeight, 0.1, 180);
const target = new THREE.Vector3(-1.4, 1.8, -2.5);

function startingPosition() {
  const aspect = window.innerWidth / window.innerHeight;
  const distance = aspect < 0.9 ? 59 : aspect < 1.25 ? 52 : 47.2;
  const direction = new THREE.Vector3(0.58, 0.175, 0.79).normalize();
  return target.clone().addScaledVector(direction, distance);
}

camera.position.copy(startingPosition());

const controls = new OrbitControls(camera, canvas);
controls.target.copy(target);
controls.enableDamping = true;
controls.dampingFactor = 0.055;
controls.enablePan = false;
controls.rotateSpeed = 0.62;
controls.zoomSpeed = 0.75;
controls.minDistance = 19;
controls.maxDistance = 78;
controls.minPolarAngle = 0.16;
controls.maxPolarAngle = Math.PI * 0.492;
controls.update();

/* ------------------------------- light ------------------------------- */

const hemisphere = new THREE.HemisphereLight(0x7fa7c7, 0x0a1116, 0.9);
scene.add(hemisphere);

const moon = new THREE.DirectionalLight(0xaac9e4, 2.15);
moon.position.set(18, 31, 23);
moon.target.position.set(-1.0, 0, -2.0);
scene.add(moon, moon.target);
moon.castShadow = true;

moon.shadow.camera.near = 1;
moon.shadow.camera.far = 95;
moon.shadow.camera.left = -21;
moon.shadow.camera.right = 21;
moon.shadow.camera.top = 21;
moon.shadow.camera.bottom = -21;
moon.shadow.bias = -0.00035;
moon.shadow.normalBias = 0.035;

const nightFill = new THREE.DirectionalLight(0x40637f, 0.8);
nightFill.position.set(-22, 13, -17);
scene.add(nightFill);

const cornerFill = new THREE.PointLight(0x89b6d4, 18, 19, 2);
cornerFill.position.set(8.5, 7.2, 8.5);
scene.add(cornerFill);

/* ------------------------------- world ------------------------------- */

const world = createWorld(scene, renderer);
const store = createStore(scene);
const pointer=new THREE.Vector2(), ray=new THREE.Raycaster();
let down;
let close=false, traveling=false, visitingCat=false;
const shop=store.state;
const tray=document.createElement('nav');
tray.className='drinks';
tray.setAttribute('aria-label','街角探索');
document.body.appendChild(tray);
const flavors=['白桃','咖啡','柚子','抹茶','苏打'];
function action(label,handler){
  const button=document.createElement('button');
  button.type='button';button.textContent=label;
  button.onclick=handler;tray.appendChild(button);
  return button;
}
function focusVendor(value,cat=false){
  visitingCat=value&&cat;
  close=value;traveling=true;
  controls.minDistance=visitingCat?1.14:close?2.35:3;
  tray.classList.toggle('open',close);
  visit.textContent=close?'返回街角':'售货机';
  syncTray();
}
const visit=action('售货机',()=>focusVendor(!close));
const catView=action('看店猫',()=>focusVendor(true,true));
const pet=action('摸摸头',()=>street.state.pet());
const choices=flavors.map((label,i)=>action(label,()=>shop.dispense(i)));
const take=action('取出饮料',()=>shop.collect());
const note=document.createElement('span');
note.setAttribute('role','status');tray.appendChild(note);
let lastStatus='';
function syncTray(){
  const key=String(close)+visitingCat+shop.stage;
  if(key===lastStatus)return;
  lastStatus=key;
  catView.hidden=close;
  pet.hidden=!visitingCat;
  choices.forEach(b=>b.hidden=!close||visitingCat||shop.stage!=='idle');
  take.hidden=!close||visitingCat||shop.stage!=='ready';
  take.textContent='取出'+(flavors[shop.flavor]||'饮料');
  note.textContent=!close||visitingCat?'':shop.stage==='dropping'?'出货中…':shop.stage==='closing'?'已取走 · '+flavors[shop.flavor]:'';
}
syncTray();
controls.addEventListener('start',()=>{traveling=false;});
window.addEventListener('keydown',e=>{if(e.key==='Escape'&&close)focusVendor(false);});
function moveCamera(dt){
  if(!traveling)return;
  const aim=visitingCat?street.state.cat.getWorldPosition(new THREE.Vector3()).add(new THREE.Vector3(.046,.224,.05)):close?shop.vendor.position.clone().add(new THREE.Vector3(0,.98,.35)):target;
  const goal=visitingCat?aim.clone().add(new THREE.Vector3(.24,.294,Math.max(1.49,1.025/camera.aspect))):close?aim.clone().add(new THREE.Vector3(.33,.25,Math.max(3.95,2.08/camera.aspect))):startingPosition();
  const k=matchMedia('(prefers-reduced-motion: reduce)').matches?1:1-Math.exp(-6*dt);
  camera.position.lerp(goal,k);
  controls.target.lerp(aim,k);
  if(camera.position.distanceTo(goal)<.014){
    traveling=false;
    if(!close)controls.minDistance=19;
  }
}
renderer.domElement.title='轻触玻璃门，让店门为你打开';
renderer.domElement.addEventListener('pointerdown',e=>{down=e.isPrimary?[e.clientX,e.clientY,e.pointerId]:null;});
renderer.domElement.addEventListener('pointercancel',()=>{down=null;});
renderer.domElement.addEventListener('pointerup',e=>{
  if(!down || down[2]!==e.pointerId || Math.hypot(e.clientX-down[0],e.clientY-down[1])>6)return;
  const r=renderer.domElement.getBoundingClientRect();
  pointer.set((e.clientX-r.left)*2/r.width-1,1-(e.clientY-r.top)*2/r.height);
  ray.setFromCamera(pointer,camera);
  if(ray.intersectObject(street.state.cat,true).length && (visitingCat||!close)){
    if(visitingCat)street.state.pet();else focusVendor(true,true);
    return;
  }
  if(visitingCat)return;
  if(close){
    if(shop.stage==='ready' && ray.intersectObject(shop.vendor,true).length)shop.collect();
    else if(shop.stage==='idle'){
      const hit=ray.intersectObjects(shop.selections,false)[0];
      if(hit)shop.dispense(hit.object.userData.flavor);
    }
    return;
  }
  if(ray.intersectObject(shop.vendor,true).length){focusVendor(true);return;}
  if(ray.intersectObjects([store.state.leftDoor,store.state.rightDoor],true).length){
    store.state.holdDoorUntil=performance.now()+4200;
  }
});
const street = createStreetProps(scene, store.state);
const effects = createRainEffects(scene, world);

/* ------------------------------ resizing ----------------------------- */

function resize() {
  const width = Math.max(window.innerWidth, 1);
  const height = Math.max(window.innerHeight, 1);
  const compact = width <= 760;
  effects.resize(compact);
  const size = compact ? 1024 : 2048;
  if (moon.shadow.mapSize.x !== size) {
    moon.shadow.map?.dispose();
    moon.shadow.map = null;
    moon.shadow.mapSize.setScalar(size);
  }
  const aspect = width / height;

  if(close)traveling=true;
  camera.aspect = aspect;
  camera.fov = aspect < 0.9 ? 43 : aspect < 1.25 ? 38 : 35;
  camera.updateProjectionMatrix();

  const budget = compact ? 950000 : 2800000;
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.75, Math.sqrt(budget / (width * height))));
  renderer.setSize(width, height, false);
}

window.addEventListener('resize', resize, { passive: true });

/* ----------------------------- interaction --------------------------- */

canvas.addEventListener('dblclick', () => {
  if(close)return;
  traveling=false;controls.minDistance=19;
  controls.target.copy(target);
  camera.position.copy(startingPosition());
  controls.update();
});
document.body.addEventListener('pointerdown', () => document.body.classList.add('is-dragging'));
for (const eventName of ['pointerup', 'pointercancel', 'blur']) {
  window.addEventListener(eventName, () => document.body.classList.remove('is-dragging'));
}

/* -------------------------------- loop ------------------------------- */

const clock = new THREE.Clock();
let elapsed = 0;
let firstFrame = true;

function frame() {
  const dt = Math.min(clock.getDelta(), 0.05);
  elapsed += dt;

  store.update(elapsed, dt);
  street.update(elapsed, dt);
  effects.update(elapsed, dt);
  moveCamera(dt);syncTray();
  controls.update();

  renderer.render(scene, camera);

  if (firstFrame) {
    firstFrame = false;
    requestAnimationFrame(() => canvas.classList.add('is-ready'));
  }

  requestAnimationFrame(frame);
}

resize();
requestAnimationFrame(frame);
