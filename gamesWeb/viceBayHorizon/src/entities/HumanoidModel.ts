import * as THREE from 'three';

export interface HumanoidRig {
  root: THREE.Group;
  torso: THREE.Mesh;
  head: THREE.Group;
  leftArm: THREE.Group;
  rightArm: THREE.Group;
  leftLeg: THREE.Group;
  rightLeg: THREE.Group;
  gunMount: THREE.Group;
  weaponMesh: THREE.Mesh;
}

export function createHumanoidMesh(opts: {
  shirtColor: number;
  pantsColor: number;
  skinColor: number;
  hairColor: number;
  ponytail?: boolean;
  policeBadge?: boolean;
}): HumanoidRig {
  const root = new THREE.Group();

  const skinMat = new THREE.MeshStandardMaterial({ color: opts.skinColor, roughness: 0.65 });
  const shirtMat = new THREE.MeshStandardMaterial({ color: opts.shirtColor, roughness: 0.55 });
  const pantsMat = new THREE.MeshStandardMaterial({ color: opts.pantsColor, roughness: 0.75 });
  const hairMat = new THREE.MeshStandardMaterial({ color: opts.hairColor, roughness: 0.8 });
  const shoeMat = new THREE.MeshStandardMaterial({ color: 0x181a22, roughness: 0.5 });

  // A tapered flight jacket and rounded limbs share the original joint pivots.
  const detail = opts.ponytail !== undefined;
  const ivory = new THREE.MeshStandardMaterial({color:0xffedc4, roughness:.65});
  const part = (parent:THREE.Object3D, geometry:THREE.BufferGeometry, material:THREE.Material,
    x:number, y:number, z:number) => {
    const body = new THREE.Mesh(geometry, material);
    body.position.set(x,y,z);
    body.castShadow = true;
    parent.add(body);
    return body;
  };
  const round = (parent:THREE.Object3D, material:THREE.Material, x:number, y:number, z:number,
    w:number, h:number, d:number) => {
    const mesh = part(parent,new THREE.SphereGeometry(1,10,8),material,x,y,z);
    mesh.scale.set(w,h,d);
    return mesh;
  };
  const torso = part(root,new THREE.CylinderGeometry(.245,.19,.55,10),shirtMat,0,1.12,0);
  torso.scale.z = .67;
  round(root,shirtMat,0,1.35,0,.253,.096,.162);
  round(root,pantsMat,0,.825,0,.207,.123,.132);
  if (detail) {
    part(root,new THREE.CylinderGeometry(.199,.198,.062,12),shoeMat,0,.86,0).scale.z=.7;
    part(root,new THREE.CylinderGeometry(.228,.22,.035,12),ivory,0,1.11,0).scale.z=.68;
    part(root,new THREE.CylinderGeometry(.119,.146,.09,10),shirtMat,0,1.424,0);
    const motif = part(root,new THREE.CircleGeometry(.087,14),ivory,0,1.27,-.161);
    motif.rotation.y=Math.PI;
    motif.rotation.x=-.063;
    part(root,new THREE.BoxGeometry(.012,.44,.018),ivory,0,1.16,.149);
  }
  if (opts.policeBadge) {
    part(root,new THREE.CircleGeometry(.045,6),new THREE.MeshBasicMaterial({color:0xffd54f}),.105,1.29,.148);
  }

  const head = new THREE.Group();
  head.position.set(0,1.584,0);
  root.add(head);
  round(head,skinMat,0,-.017,.009,.131,.166,.133);
  round(head,hairMat,0,.072,-.02,.154,.136,.156);
  round(head,hairMat,0,.013,-.087,.135,.14,.088);
  const glass = new THREE.MeshStandardMaterial({color:0x221732,metalness:.45,roughness:.2});
  if (detail) {
    for (const side of [-1,1]) {
      round(head,glass,.062*side,.006,.13,.059,.038,.022);
      round(head,ivory,.127*side,-.045,0,.016,.033,.016);
    }
    part(head,new THREE.BoxGeometry(.04,.012,.014),glass,0,.013,.138);
  }
  if (opts.ponytail) {
    round(head,hairMat,0,.114,-.155,.093,.089,.103);
    round(head,ivory,0,.107,-.218,.067,.066,.032);
    round(head,hairMat,0,-.028,-.246,.073,.194,.071).rotation.x=.22;
  }
  const makeArm = (xOffset:number) => {
    const pivot = new THREE.Group();
    pivot.position.set(xOffset,1.351,0);
    part(pivot,new THREE.CapsuleGeometry(.082,.155,3,8),shirtMat,0,-.074,0);
    part(pivot,new THREE.CapsuleGeometry(.062,.182,3,8),skinMat,0,-.334,.01);
    if (detail) {
      part(pivot,new THREE.CylinderGeometry(.082,.082,.043,10),ivory,0,-.158,0);
      round(pivot,skinMat,0,-.49,.034,.061,.097,.061);
      part(pivot,new THREE.CylinderGeometry(.074,.073,.04,10),shoeMat,0,-.416,.013);
    }
    return pivot;
  };
  const leftArm = makeArm(-.252);
  const rightArm = makeArm(.252);
  root.add(leftArm,rightArm);

  // Gun mount on right hand
  const gunMount = new THREE.Group();
  gunMount.position.set(0, -0.48, 0.16);
  const weaponMesh = new THREE.Mesh(
    new THREE.BoxGeometry(0.08, 0.14, 0.46),
    new THREE.MeshStandardMaterial({ color: 0x222630, metalness: 0.8, roughness: 0.25 })
  );
  weaponMesh.visible = false;
  gunMount.add(weaponMesh);
  rightArm.add(gunMount);

  // Legs
  const makeLeg = (xOffset: number) => {
    const pivot = new THREE.Group();
    pivot.position.set(xOffset, 0.8, 0);
    part(pivot,new THREE.CylinderGeometry(.102,.071,.72,9),pantsMat,0,-.35,0);
    round(pivot,shoeMat,0,-.724,.034,.085,.082,.146);
    if (detail) round(pivot,ivory,0,-.77,.046,.091,.024,.151);
    return pivot;
  };
  const leftLeg = makeLeg(-0.108);
  const rightLeg = makeLeg(0.108);
  root.add(leftLeg, rightLeg);

  return { root, torso, head, leftArm, rightArm, leftLeg, rightLeg, gunMount, weaponMesh };
}

export function animateHumanoid(
  rig: HumanoidRig,
  walkPhase: number,
  speedNorm: number,
  aiming: boolean,
  hasGun: boolean
): void {
  const swing = Math.sin(walkPhase) * 0.65 * speedNorm;
  rig.torso.rotation.y = swing * .08;
  rig.head.rotation.z = Math.sin(walkPhase) * speedNorm * .035;
  rig.leftLeg.rotation.x = swing;
  rig.rightLeg.rotation.x = -swing;

  if (aiming && hasGun) {
    rig.rightArm.rotation.x = -Math.PI * 0.48;
    rig.leftArm.rotation.x = -Math.PI * 0.42;
    rig.leftArm.rotation.z = 0.28;
  } else {
    rig.leftArm.rotation.z = 0;
    rig.leftArm.rotation.x = -swing * 0.8;
    rig.rightArm.rotation.x = hasGun ? -0.45 : swing * 0.8;
  }
  rig.weaponMesh.visible = hasGun;
}
