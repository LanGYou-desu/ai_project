import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { buildWorld } from './world.js';
import { buildShrine } from './shrine.js';
import { buildNature } from './nature.js';
import { buildReimu } from './reimu.js';
import { mergeStaticMeshes } from './helpers.js';

const canvas = document.querySelector('#stage');
const app = document.querySelector('#app');

const renderer = new THREE.WebGLRenderer({
  canvas,
  antialias: true,
  alpha: true,
  powerPreference: 'high-performance',
});
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
renderer.setSize(window.innerWidth, window.innerHeight, false);
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 0.86;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFShadowMap;

const scene = new THREE.Scene();
scene.background = null;

const camera = new THREE.PerspectiveCamera(
  34,
  window.innerWidth / Math.max(1, window.innerHeight),
  0.1,
  180,
);
camera.position.set(18.2, 15.0, 26.3);

const controls = new OrbitControls(camera, renderer.domElement);
controls.target.set(0, 1.65, 0.35);
controls.enableDamping = true;
controls.dampingFactor = 0.065;
controls.enablePan = false;
controls.minDistance = 2.9;
controls.maxDistance = 124;
controls.minPolarAngle = 0.34;
controls.maxPolarAngle = 1.43;
controls.rotateSpeed = 0.62;
controls.zoomSpeed = 0.85;
controls.update();

/* ------------------------------------------------------------------ *
 * Light — a warm late-afternoon sun with cool sky bounce.
 * ------------------------------------------------------------------ */
const hemi = new THREE.HemisphereLight(0xfff3dc, 0x7f8b7e, 0.62);
scene.add(hemi);

const sun = new THREE.DirectionalLight(0xffedcf, 2.6);
sun.position.set(-10.5, 18.5, 11.5);
sun.target.position.set(0, 2.2, 0);
sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048);
sun.shadow.camera.left = -17;
sun.shadow.camera.right = 17;
sun.shadow.camera.top = 18;
sun.shadow.camera.bottom = -16;
sun.shadow.camera.near = 1;
sun.shadow.camera.far = 55;
sun.shadow.bias = -0.0007;
sun.shadow.normalBias = 0.025;
sun.shadow.radius = 3.2;
scene.add(sun, sun.target);

const fill = new THREE.DirectionalLight(0xa8c8d2, 0.5);
fill.position.set(12, 11, -13);
scene.add(fill);

const rim = new THREE.DirectionalLight(0xffd9ae, 0.34);
rim.position.set(-3, 7, -16);
scene.add(rim);

/* ------------------------------------------------------------------ *
 * Build the tiny world.
 * ------------------------------------------------------------------ */
const root = new THREE.Group();
root.name = 'HakureiShrineDiorama';
scene.add(root);

const shrine = buildShrine(root);
const world = buildWorld(root);
const nature = buildNature(root, world.groundHeightAt);
// Batch every remaining static opaque surface by material. Animated crowns,
// ema, streamers, water, shadows and particles have already opted out.
// Keep the gate independently cullable in the courtyard tracking shot.
root.remove(world.gate);
mergeStaticMeshes(root);
mergeStaticMeshes(world.gate);
root.add(world.gate);
const reimu = buildReimu(root, camera, world.groundHeightAt, nature.groundLeaves);
const rail=document.createElement('nav');
rail.className='shrine-views';
rail.setAttribute('aria-label','庭院取景');
app.appendChild(rail);
const stops=[
  ['全景',[19.25,15.8,27.9],[0,1.65,.35]],
  ['扫庭',[-.38,1.64,5.16],null],
  ['参道',[0,2.28,10.9],[0,2.38,.41]],
  ['樱庭',[-3.3,4.5,4.9],[-5.3,3.25,-4.1]],
  ['手水',[-4.1,2.2,7.8],[-6.5,1.17,4.3]]
];
let view=0,flight=false;
let overviewDistance=40;
const aim=new THREE.Vector3(),goal=new THREE.Vector3(),delta=new THREE.Vector3();
function focusView(i){
  view=i;flight=true;
  Array.from(rail.children).forEach((b,j)=>b.setAttribute('aria-pressed',String(i===j)));
}
stops.forEach(([name],i)=>{
  const button=document.createElement('button');
  button.textContent=name;button.type='button';
  button.onclick=()=>focusView(i);
  rail.appendChild(button);
});
focusView(0);
controls.addEventListener('start',()=>flight=false);
function frameView(dt){
  const [,pos,target]=stops[view];
  if(target)aim.fromArray(target);
  else aim.copy(reimu.position).addScaledVector(camera.up,1);
  if(flight){
    goal.fromArray(pos);
    if(view===0)goal.sub(aim).setLength(overviewDistance).add(aim);
    if(!target){
      goal.z=Math.max(goal.z,2.15/camera.aspect);
      goal.add(reimu.position);
    }
    const ease=matchMedia('(prefers-reduced-motion:reduce)').matches?1:1-Math.exp(-dt*5);
    controls.target.lerp(aim,ease);
    camera.position.lerp(goal,ease);
    if(camera.position.distanceTo(goal)<.015)flight=false;
  }else if(!target){
    delta.subVectors(aim,controls.target).multiplyScalar(1-Math.exp(-dt*10));
    camera.position.add(delta);controls.target.add(delta);
  }
  controls.update();
  // Cut away the foreground gate only for the tracking close-up.
  world.gate.visible = !!target || camera.position.z < world.gate.position.z - .35
    || camera.position.distanceTo(controls.target)>Math.max(7,2.15/camera.aspect+1);
}

/* ------------------------------------------------------------------ *
 * Resize handling — keep the whole square garden in view.
 * ------------------------------------------------------------------ */
function resize() {
  const w = Math.max(1, window.innerWidth);
  const h = Math.max(1, window.innerHeight);
  const aspect = w / h;
  camera.aspect = aspect;
  camera.fov = aspect < 0.82 ? 46 : aspect < 1.15 ? 41 : 34;
  camera.updateProjectionMatrix();
  const halfFov=THREE.MathUtils.degToRad(camera.fov/2);
  overviewDistance=Math.max(40.5, 16.3/(aspect*Math.tan(halfFov))+4);
  if(view===0){
    controls.target.fromArray(stops[0][2]);
    camera.position.fromArray(stops[0][1]).sub(controls.target)
      .setLength(overviewDistance).add(controls.target);
    controls.update();
  }else if(view===1)flight=true;
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.setSize(w, h, false);
}
window.addEventListener('resize', resize);
resize();

// Double-clicking returns to the storybook three-quarter view, quietly.
renderer.domElement.addEventListener('dblclick', () => {
  focusView(0);
  controls.update();
});

/* ------------------------------------------------------------------ *
 * Main loop
 * ------------------------------------------------------------------ */
let elapsed = 0;
let lastTime = performance.now();
let firstFrame = true;

function step(dt) {
  elapsed += dt;
  shrine.update(elapsed, dt);
  world.update(elapsed, dt);
  nature.update(elapsed, dt);
  reimu.update(elapsed, dt);
  frameView(dt);

  // A barely perceptible drift of the key light keeps the scene alive
  // without turning a collectible model into a moving picture.
  const sunSwing = Math.sin(elapsed * 0.045) * 0.55;
  sun.position.x = -10.5 + sunSwing;
  sun.position.z = 11.5 - Math.sin(elapsed * 0.03) * 0.35;
}

function animate(now) {
  const raw = (now - lastTime) / 1000;
  lastTime = now;
  const dt = Math.min(0.05, Math.max(0, raw));
  if (dt > 0) step(dt);
  renderer.render(scene, camera);

  if (firstFrame) {
    firstFrame = false;
    document.documentElement.dataset.ready = 'true';
    window.dispatchEvent(new Event('hakurei-ready'));
  }
}

renderer.setAnimationLoop(animate);

/** Non-visual helper for automated captures and deterministic review. */
function debugAdvance(seconds, dt = 1 / 30) {
  const steps = Math.max(1, Math.ceil(seconds / dt));
  for (let i = 0; i < steps; i++) step(seconds / steps);
  renderer.render(scene, camera);
}

window.__HAKUREI__ = {
  scene,
  camera,
  renderer,
  controls,
  root,
  reimu,
  nature,
  world,
  shrine,
  lights: { hemi, sun, fill, rim },
  debugAdvance,
  ready: true,
};
