import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

// Cross-sections run from the tail to the nose, with +Z pointing forward.
type Section = [z: number, base: number, top: number, baseWidth: number, topWidth: number];

export function loft(sections: Section[]): THREE.BufferGeometry {
  const rings = sections.map(([z, bottom, top, base, crown]) => [
    [-base/2, bottom, z], [base/2, bottom, z], [crown/2, top, z], [-crown/2, top, z]
  ]);
  const vertices: number[] = [];
  function quad(a: number[], b: number[], c: number[], d: number[]) {
    vertices.push(...a, ...b, ...c, ...a, ...c, ...d);
  }
  const start = rings[0], end = rings[rings.length-1];
  quad(start[3], start[2], start[1], start[0]);
  quad(end[0], end[1], end[2], end[3]);
  for (let i = 1; i < rings.length; i++) {
    const a = rings[i-1], b = rings[i];
    for (let j = 0; j < 4; j++) {
      const k = (j+1)%4;
      quad(a[j], a[k], b[k], b[j]);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(vertices, 3));
  g.computeVertexNormals();
  return g;
}

// One draw call for all the rotating metalwork. The outboard face points along +X.
function castRim() {
  const parts: THREE.BufferGeometry[] = [
    new THREE.TorusGeometry(.226,.018,6,24).rotateY(Math.PI/2).translate(.14,0,0),
    new THREE.CylinderGeometry(.061,.067,.05,12).rotateZ(Math.PI/2).translate(.147,0,0)
  ];
  for (let i = 0; i < 5; i++) {
    const angle = i * Math.PI * 2 / 5;
    parts.push(new THREE.CylinderGeometry(.009,.009,.013,6)
      .rotateZ(Math.PI/2).translate(.177,.043,0).rotateX(angle));
    for (const side of [-1, 1]) {
      parts.push(new THREE.BoxGeometry(.018, .196, .024)
        .rotateX(side * .22).translate(.145, .132, side * .022).rotateX(angle));
    }
  }
  return mergeGeometries(parts);
}

export const alloy = castRim();
// Revolve the rounded sidewall, tread shoulders and two rain channels.
export const tire = new THREE.LatheGeometry([
  [.001,-.129],[.233,-.129],[.257,-.143],[.305,-.145],[.336,-.131],[.353,-.105],
  [.36,-.082],[.36,-.051],[.349,-.045],[.349,-.035],[.36,-.029],
  [.36,.029],[.349,.035],[.349,.045],[.36,.051],[.36,.082],[.353,.105],
  [.336,.131],[.305,.145],[.257,.143],[.233,.129],[.001,.129]
].map(([r,y])=>new THREE.Vector2(r,y)),32).rotateZ(Math.PI/2);

export function trimGeometry(w: number, l: number, belt: number, cab: number, cabH: number, center: number, category: string) {
  const parts: THREE.BufferGeometry[] = [
    new THREE.BoxGeometry(w*.43, .18, .08).translate(0, .59, l/2),
    new THREE.BoxGeometry(w*.5, .12, .06).translate(0, .58, -l/2),
  ];
  if (category === 'muscle') {
    // Twin raised intakes, set into the long hood.
    for (const x of [-.19,.19]) {
      parts.push(new THREE.BoxGeometry(.32,.1,.5).rotateX(.055).translate(x,belt+.048,l*.35));
    }
  }
  for (const side of [-1, 1]) {
    for (const axle of [-1, 1]) {
      // The top of the arch follows the tire. Keep the lip clear of the steering pivot.
      const lip = new THREE.TorusGeometry(.399, .035, 5, 16, Math.PI);
      lip.rotateY(Math.PI/2).translate(side*w*.494,.345,axle*l*.32);
      parts.push(lip);
    }
    if (category === 'suv') {
      parts.push(new THREE.BoxGeometry(.045,.08,cab*.57).translate(side*w*.305,belt+cabH+.065,center));
      for (const rack of [-1,1]) {
        parts.push(new THREE.BoxGeometry(w*.31,.04,.06).translate(side*w*.155,belt+cabH+.108,center+rack*cab*.19));
      }
    }
    if (category !== 'supercar') {
      const strut = new THREE.BoxGeometry(.044, Math.hypot(cabH,.088*w), .089);
      parts.push(strut.rotateZ(side*Math.atan2(w*.088,cabH)).translate(side*w*.409,belt+cabH*.5,center));
    } else {
      // Recessed rear deck vent slats
      for (let i=0; i<4; i++) {
        parts.push(new THREE.BoxGeometry(.42,.032,.048).translate(side*.41,belt+.046,-l*.355-i*.082));
      }
    }
    // Windscreen pillars and exterior mirrors follow the window rake.
    const a = new THREE.Vector3(side*w*.45, belt, cab*.5);
    const b = new THREE.Vector3(side*w*.362, belt+cabH, center+cab*.3);
    const direction = b.clone().sub(a);
    const pillar = new THREE.BoxGeometry(.049,direction.length(),.055);
    pillar.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0,1,0),direction.normalize()));
    const mid = a.lerp(b,.5);
    parts.push(pillar.translate(mid.x, mid.y, mid.z));
    parts.push(new THREE.BoxGeometry(.23,.095,.155).translate(side*w*.508,belt+.045,cab*.33));
    parts.push(new THREE.BoxGeometry(.095,.09,l*.51).translate(side*w*.48,.325,0));
    parts.push(new THREE.CylinderGeometry(.069,.069,.24,10).rotateX(Math.PI/2).translate(side*w*.31,.32,-l*.507));
  }
  return mergeGeometries(parts);
}


export function brightwork(w: number, l: number, belt: number, cab: number, coupe: boolean) {
  const parts = [
    ...[-1,1].map(sign=>new THREE.TorusGeometry(.066,.009,6,18)
      .translate(sign*w*.31,.32,-l*.507-.119)),
    new THREE.BoxGeometry(.32,.109,.032).translate(0,.58,-l*.5-.043),
    new THREE.BoxGeometry(w*.4,.022,.04).translate(0,.60,l*.5+.036),
  ];
  for (const side of [-1,1]) {
    const x = side*w*.492;
    parts.push(new THREE.BoxGeometry(.04,.033,.17).translate(x,belt-.083,-.08));
    if (!coupe) parts.push(new THREE.BoxGeometry(.048,.033,.16).translate(x,belt-.083,-.89));
    parts.push(new THREE.BoxGeometry(.17,.054,.018).translate(side*w*.51,belt+.045,cab*.33-.08));
  }
  return mergeGeometries(parts);
}
