import * as T from 'three';
import { Atelier, orbitControls } from './utils.js';
import { street } from './props.js';
import { convenience } from './store.js';
import { district } from './world.js';
import { rain } from './effects.js';
import { signage } from './textures.js';

const canvas = document.querySelector('canvas'),
  renderer = new T.WebGLRenderer({ canvas, antialias: true });
const scene = new T.Scene(),
  camera = new T.PerspectiveCamera(42, innerWidth / innerHeight, 0.045, 240);
scene.background = new T.Color(0x10253f);
scene.fog = new T.FogExp2(0x0b203b, 0.021);
const moon = new T.DirectionalLight(0x83b4ff, 1.42);
moon.position.set(-8, 17, 5);
scene.add(moon, new T.HemisphereLight(0xc7e1ff, 0x714859, 1.49));
const kit = Atelier(T, scene),
  sign = signage(kit, scene);
const doors = convenience(scene, kit, sign),
  animate = street(kit, scene, sign);
const reflect = district(kit, scene, renderer, camera, sign),
  shower = rain(scene, kit);
function resize() {
  renderer.setPixelRatio(Math.min(devicePixelRatio, 1.75, Math.sqrt(2400000 / (innerWidth * innerHeight))));
  renderer.setSize(innerWidth, innerHeight, false);
}
resize();
addEventListener('resize', resize);
const shots = [
  [-0.4, 2.84, 3.6, 0.48, 0.145, 22, 0.84],
  [3.87, 1.69, 5.24, 0.39, 0.19, 2.93, 0.68],
  [-5.91, 1.68, 5.63, 0.21, 0.08, 5.2, 0.68],
  [1.18, 2.14, -0.5, -0.24, 0.045, 4.14, 0.45],
];
shots.min = 1.5;
shots.max = 68;
shots.span = 18;
const nav = orbitControls(T, canvas, camera, shots);
const output = document.querySelector('output'),
  button = document.querySelector('#rain');
let t = 0,
  pet = -50,
  drink = -50,
  entered = false,
  open = 0,
  intensity = 0;
button.onclick = () => {
  intensity = (intensity + 1) % 3;
  button.textContent = ['细雨', '骤雨', '雨停'][intensity];
};
function visit(i) {
  entered = i === 3;
  pet = i === 1 ? t : -50;
  drink = i === 2 ? t : -50;
  output.textContent = '';
}
for (const el of document.querySelectorAll('[data-v]'))
  el.addEventListener('click', () => visit(+el.dataset.v));
addEventListener('keydown', (e) => {
  if (e.ctrlKey || e.metaKey || e.altKey || e.repeat) return;
  if (/^[1-4]$/.test(e.key)) visit(+e.key - 1);
  if (e.key === 'Escape') visit(0);
});
let pointer;
canvas.addEventListener('pointerdown', (e) => (pointer = e));
canvas.addEventListener('pointerup', (e) => {
  if (!pointer || Math.hypot(e.clientX - pointer.clientX, e.clientY - pointer.clientY) > 6) return;
  for (const i of [1, 2, 3]) {
    const pos = i === 3 ? new T.Vector3(0, 2, 4.4) : new T.Vector3(...shots[i].slice(0, 3));
    const p = pos.project(camera);
    if (
      p.z < 1 &&
      p.z > 0 &&
      Math.hypot(((p.x + 1) * innerWidth) / 2 - e.clientX, ((1 - p.y) * innerHeight) / 2 - e.clientY) <
        Math.max(35, innerHeight * 0.062)
    ) {
      visit(i);
      nav.choose(i);
      return;
    }
  }
});
canvas.ondblclick = () => {
  visit(0);
  nav.choose(0);
};
let last = performance.now();
function frame(now) {
  const dt = Math.min(0.12, (now - last) * 0.001);
  last = now;
  t += dt;
  nav.update(dt);
  const p = camera.position;
  open +=
    (Number(entered || (Math.abs(p.x) < 1.75 && Math.abs(p.z - 4.4) < 2.5)) - open) * (1 - Math.exp(-dt * 9));
  for (const [group, s] of doors) group.position.x = s * (0.69 + open * 1.19);
  const petting = t - pet < 3;
  animate(t, petting, t - drink);
  const msg = petting ? '喵～' : t - drink < 4 ? '柚子汽水  ·  请取走' : '';
  if (msg !== output.textContent) output.textContent = msg;
  shower.update(t, [0.59, 1.6, 0][intensity]);
  shower.drops.visible = false;
  reflect(t, [0.7, 1.4, 0][intensity]);
  shower.drops.visible = intensity !== 2;
  renderer.render(scene, camera);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
