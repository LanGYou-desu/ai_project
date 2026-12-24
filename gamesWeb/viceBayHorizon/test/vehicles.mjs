// No DOM, WebGL context or server required.
import { build } from 'esbuild';
import { fileURLToPath } from 'node:url';
import assert from 'node:assert/strict';

const {outputFiles} = await build({
  entryPoints:[fileURLToPath(new URL('../src/entities/Vehicle.ts',import.meta.url))],
  format:'esm', bundle:true, write:false, platform:'node'
});
const bundle = Buffer.from(outputFiles[0].contents).toString('base64');
const { Vehicle, VEHICLE_CATALOG } = await import('data:text/javascript;base64,'+bundle);
const city = await build({
  entryPoints:[fileURLToPath(new URL('../src/world/CityWorld.ts',import.meta.url))],
  format:'esm', bundle:true, write:false, platform:'node'
});
const {CityWorld} = await import('data:text/javascript;base64,'+Buffer.from(city.outputFiles[0].contents).toString('base64'));
const block = {colliders:[{minX:-8,maxX:8,minZ:-6,maxZ:6}]};
for (const [x,z,endX,endZ] of [[-7,0,-9,0],[7,0,9,0],[1,-5,1,-7],[0,5,0,7],[-8.5,3,-9,3]]) {
  const position = {x,z};
  assert(CityWorld.prototype.resolveCircleCollision.call(block,position,1));
  assert.deepEqual(position,{x:endX,z:endZ});
}
const world = {waterStartX:1000,beachStartX:990,resolveCircleCollision:()=>false};
const fx = {spawnSmoke(){}, addSkidmark(){}};
const controls = {throttle:0,steer:0,nitro:false,handbrake:false};
for (const key of Object.keys(VEHICLE_CATALOG)) {
  const vehicle = new Vehicle(key);
  vehicle.mesh.traverse(part => {
    if (!part.isMesh) return;
    const {position,normal} = part.geometry.attributes;
    assert(position.array.every(Number.isFinite));
    assert(normal.array.every(Number.isFinite));
    for (let i=0; i<normal.count; i++) {
      assert(Math.hypot(normal.getX(i),normal.getY(i),normal.getZ(i))>.99);
    }
  });
  const boat = key==='speedboat';
  assert.equal(vehicle.wheels.length,boat ? 0 : 4);
  if(boat) vehicle.position.x=1020;
  vehicle.velocity.z=14;
  for(const fps of [30,60,120]){
    vehicle.updatePhysics(1/fps,controls,world,fx);
    for(const pivot of vehicle.wheels) {
      const rolling=pivot.children[0];
      assert.equal(rolling.children.length,2);
      assert(Math.abs(rolling.rotation.x*.36 - vehicle.position.z) < 1e-6);
    }
  }
  vehicle.updatePhysics(.05,{...controls,steer:1,throttle:1},world,fx);
  if(boat){
    assert(vehicle.mesh.getObjectByName('outboard').rotation.y<0);
    assert.notEqual(vehicle.mesh.getObjectByName('propeller').rotation.z,0);
    assert.notEqual(vehicle.mesh.getObjectByName('helm').rotation.z,0);
    vehicle.position.x=1500;
    for(let i=0;i<180;i++) vehicle.updatePhysics(1/60,{...controls,throttle:1},world,fx);
    assert(vehicle.plane>.96 && vehicle.speed>vehicle.spec.maxSpeed);
    const heading=vehicle.heading;
    for(let i=0;i<24;i++) vehicle.updatePhysics(1/60,{...controls,steer:1,handbrake:true},world,fx);
    assert(vehicle.plane<.3 && vehicle.heading>heading+.55);
    assert(vehicle.mesh.getObjectByName('trim-tab').rotation.x<-.1);
  }else{
    assert(vehicle.wheels[1].rotation.y>vehicle.wheels[0].rotation.y);
    const lead=new Vehicle('muscle');
    lead.position.z=12; lead.velocity.z=10;
    vehicle.nitro=0;vehicle.heading=0;vehicle.velocity.z=12;
    vehicle.updateDraft(.1,[lead],true);
    assert(vehicle.nitro>0);
    lead.position.x=4;
    const n=vehicle.nitro;
    vehicle.updateDraft(.1,[lead],true);
    assert.equal(vehicle.nitro,n);
  }
  console.log(key,'OK');
}
