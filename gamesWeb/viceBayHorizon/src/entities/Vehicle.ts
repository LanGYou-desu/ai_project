import { alloy, brightwork, loft, tire, trimGeometry } from './Coachwork';
import * as THREE from 'three';
import { VehicleCategory, VehicleSpec } from '../types';
import { CityWorld } from '../world/CityWorld';
import { VFXSystem } from '../effects/VFXSystem';

export const VEHICLE_CATALOG: Record<VehicleCategory, VehicleSpec> = {
  supercar: {
    name: 'VICE INFERNUS V12',
    category: 'supercar',
    maxSpeed: 54,
    accel: 34,
    brake: 42,
    turnSpeed: 2.55,
    grip: 7.5,
    mass: 1450,
    maxHp: 320,
    width: 2.15,
    length: 4.7,
    height: 1.22,
    color: 0xff2e93,
    accentColor: 0x00f0ff
  },
  muscle: {
    name: 'ALBOR SABRE GT',
    category: 'muscle',
    maxSpeed: 45,
    accel: 29,
    brake: 36,
    turnSpeed: 2.4,
    grip: 5.8, // easier rear drift
    mass: 1680,
    maxHp: 380,
    width: 2.1,
    length: 4.8,
    height: 1.38,
    color: 0xff7b29,
    accentColor: 0x11131a
  },
  sedan: {
    name: 'OCEAN PREMIER',
    category: 'sedan',
    maxSpeed: 36,
    accel: 21,
    brake: 32,
    turnSpeed: 2.25,
    grip: 6.8,
    mass: 1550,
    maxHp: 300,
    width: 2.0,
    length: 4.55,
    height: 1.44,
    color: 0x3a86ff,
    accentColor: 0xdbe4ee
  },
  suv: {
    name: 'CAVALCADE XL',
    category: 'suv',
    maxSpeed: 34,
    accel: 20,
    brake: 30,
    turnSpeed: 2.05,
    grip: 6.4,
    mass: 2250,
    maxHp: 480,
    width: 2.28,
    length: 4.95,
    height: 1.78,
    color: 0x242834,
    accentColor: 0x9aa5b8
  },
  police: {
    name: 'LCPD INTERCEPTOR',
    category: 'police',
    maxSpeed: 49,
    accel: 32,
    brake: 40,
    turnSpeed: 2.5,
    grip: 7.2,
    mass: 1750,
    maxHp: 420,
    width: 2.12,
    length: 4.75,
    height: 1.44,
    color: 0x121622,
    accentColor: 0xf4f7ff
  },
  speedboat: {
    name: 'VICE JETMAX 900',
    category: 'speedboat',
    maxSpeed: 48,
    accel: 28,
    brake: 22,
    turnSpeed: 2.1,
    grip: 4.2,
    mass: 1400,
    maxHp: 350,
    width: 2.4,
    length: 5.8,
    height: 1.35,
    color: 0xffffff,
    accentColor: 0xff2e93
  }
};

export class Vehicle {
  public spec: VehicleSpec;
  public mesh: THREE.Group;
  public bodyGroup: THREE.Group;
  public wheels: THREE.Object3D[] = [];

  public position = new THREE.Vector3();
  public velocity = new THREE.Vector3();
  public heading = 0;
  public speed = 0; // forward speed scalar
  public steerAngle = 0;
  public nitro = 100;
  public draft = 0;
  public plane = 0;
  private helm?: THREE.Group;
  private tabs: THREE.Group[] = [];
  private outboards: THREE.Group[] = [];
  private propellers: THREE.Group[] = [];

  updateDraft(dt: number, traffic: Vehicle[], enabled: boolean) {
    const sin=Math.sin(this.heading), cos=Math.cos(this.heading);
    const aligned=enabled && this.spec.category!=='speedboat'
      && this.velocity.x*sin+this.velocity.z*cos>9 && traffic.some(other=>{
        if(other===this || other.spec.category==='speedboat')return false;
        const x=other.position.x-this.position.x, z=other.position.z-this.position.z;
        const gap=x*sin+z*cos;
        return gap>5 && gap<23 && Math.abs(x*cos-z*sin)<1.95
          && other.velocity.x*sin+other.velocity.z*cos>6 && Math.cos(this.heading-other.heading)>.9;
      });
    this.draft=aligned?Math.min(1,this.draft+dt*1.2):Math.max(0,this.draft-dt*3);
    if(aligned)this.nitro=Math.min(100,this.nitro+dt*23*this.draft);
  }
  public hp: number;
  public destroyed = false;

  public isPlayerDriven = false;
  public isPolice = false;
  public isMissionTarget = false;
  public headlightsOn = true;
  public sirenOn = false;

  private sirenLightL?: THREE.Mesh;
  private sirenLightR?: THREE.Mesh;
  private headlightBeam?: THREE.SpotLight;
  private tailLightMat: THREE.MeshBasicMaterial;
  private sirenTimer = 0;

  // Traffic AI lane cruising state
  public aiAxis: 'x' | 'z' = 'z';
  public aiDir = 1;
  public aiCooldown = 0;

  constructor(category: VehicleCategory, customColor?: number) {
    this.spec = { ...VEHICLE_CATALOG[category] };
    if (customColor !== undefined) this.spec.color = customColor;
    this.hp = this.spec.maxHp;
    this.isPolice = category === 'police';
    this.sirenOn = this.isPolice;

    this.tailLightMat = new THREE.MeshBasicMaterial({ color: 0xaa1122 });
    this.mesh = new THREE.Group();
    this.bodyGroup = new THREE.Group();
    this.mesh.add(this.bodyGroup);

    if (category === 'speedboat') {
      this.buildSpeedboatMesh();
    } else {
      this.buildCarMesh();
    }
  }

  private buildCarMesh(): void {
    const { width: w, length: l, height: h, color, accentColor, category } = this.spec;

    const paintMat = new THREE.MeshPhysicalMaterial({
      color,
      metalness: 0.62,
      roughness: 0.2,
      clearcoat: 1.0,
      clearcoatRoughness: 0.1
    });

    const accentMat = new THREE.MeshPhysicalMaterial({
      color: accentColor,
      metalness: 0.45,
      roughness: 0.3,
      clearcoat: 0.8
    });

    const glassMat = new THREE.MeshPhysicalMaterial({
      color: 0x0d1524,
      metalness: 0.9,
      roughness: 0.08,
      transparent: true,
      opacity: 0.86
    });

    const darkTrim = new THREE.MeshStandardMaterial({ color: 0x15171e, roughness: 0.6 });

    // Wheelbase and collision footprint are unchanged. The coupe has a lower
    // hood and a long sweep into the windscreen, the SUV a near-vertical hatch.
    const coupe = category === 'supercar';
    const utility = category === 'suv';
    const belt = h * (utility ? .59 : .62);
    const chassisH = belt - .34;
    const nose = coupe ? .68 : belt - .06;
    const chassis = new THREE.Mesh(loft([
      [-l*.5, .32, belt-.018, w*.89, w*.9],
      [-l*.36, .29, belt+.045, w*.96, w],
      [-l*.18, .3, belt, w*.95, w*.97],
      [ l*.19, .3, belt, w*.95, w*.97],
      [ l*.33, .3, belt+.035, w*.96, w],
      [ l*.5, .32, nose, w*.89, w*.87]
    ]), paintMat);
    chassis.castShadow = true;
    chassis.receiveShadow = true;
    this.bodyGroup.add(chassis);
    const panel = category === 'police';
    const stripe = new THREE.Mesh(loft([
      [-l*.228, .38, panel ? belt-.04 : .53, w*.968, w*.99],
      [ l*.228, .38, panel ? belt-.04 : .43, w*.968, w*.99]
    ]), accentMat);
    this.bodyGroup.add(stripe);

    // Neon Underglow on Supercars!
    if (category === 'supercar') {
      const underglow = new THREE.Mesh(
        new THREE.PlaneGeometry(w * 0.95, l * 0.88),
        new THREE.MeshBasicMaterial({
          color: accentColor,
          transparent: true,
          opacity: 0.42,
          side: THREE.DoubleSide
        })
      );
      underglow.rotation.x = -Math.PI / 2;
      underglow.position.y = 0.05;
      this.bodyGroup.add(underglow);

      // Rear carbon spoiler wing
      const wing = new THREE.Mesh(new THREE.BoxGeometry(w * 0.96, 0.08, 0.36), darkTrim);
      wing.position.set(0, 0.36 + chassisH + 0.28, -l * 0.44);
      const strutL = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.28, 0.2), darkTrim);
      strutL.position.set(-w * 0.32, 0.36 + chassisH + 0.14, -l * 0.44);
      const strutR = strutL.clone();
      strutR.position.x = w * 0.32;
      this.bodyGroup.add(wing, strutL, strutR);
    }

    const cabLen = l * (utility ? .71 : coupe ? .59 : category === 'muscle' ? .5 : .57);
    const cabH = h - belt - .04;
    const center = -cabLen * (utility ? .14 : .09);
    const roofLength = cabLen * .6;
    const cabin = new THREE.Mesh(loft([
      [-cabLen*(utility ? .64 : .57), belt-.04, belt+.025, w*.87, w*.865],
      [center-roofLength/2, belt-.04, belt+cabH, w*.9, w*.724],
      [center+roofLength/2, belt-.04, belt+cabH, w*.9, w*.724],
      [cabLen*.5, belt-.04, belt+.025, w*.9, w*.88]
    ]), glassMat);
    cabin.castShadow = true;
    this.bodyGroup.add(cabin);
    const roof = new THREE.Mesh(loft([
      [-roofLength*.54, -.029, .005, w*.756, w*.724],
      [0, -.029, .04, w*.756, w*.734],
      [roofLength*.54, -.029, .005, w*.756, w*.724]
    ]), panel ? accentMat : paintMat);
    roof.position.set(0, belt+cabH, center);
    this.bodyGroup.add(roof, new THREE.Mesh(trimGeometry(w,l,belt,cabLen,cabH,center,category),darkTrim));

    // Police Red/Blue LED Lightbar
    if (category === 'police') {
      const barBase = new THREE.Mesh(new THREE.BoxGeometry(w * 0.62, 0.1, 0.26), darkTrim);
      barBase.position.set(0, roof.position.y + 0.09, center);
      this.sirenLightL = new THREE.Mesh(
        new THREE.BoxGeometry(w * 0.28, 0.12, 0.24),
        new THREE.MeshBasicMaterial({ color: 0xff1744 })
      );
      this.sirenLightL.position.set(-w * 0.16, roof.position.y + 0.1, center);
      this.sirenLightR = new THREE.Mesh(
        new THREE.BoxGeometry(w * 0.28, 0.12, 0.24),
        new THREE.MeshBasicMaterial({ color: 0x00b0ff })
      );
      this.sirenLightR.position.set(w * 0.16, roof.position.y + 0.1, center);
      this.bodyGroup.add(barBase, this.sirenLightL, this.sirenLightR);
    }

    // Headlights & Taillights
    const headMat = new THREE.MeshBasicMaterial({ color: 0xe8f7ff });
    const hlL = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.14, 0.08), headMat);
    hlL.position.set(-w * 0.34, 0.56, l * 0.5 + 0.01);
    const hlR = hlL.clone();
    hlR.position.x = w * 0.34;

    const tlL = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.14, 0.08), this.tailLightMat);
    tlL.position.set(-w * 0.33, 0.58, -l * 0.5 - 0.01);
    const tlR = tlL.clone();
    tlR.position.x = w * 0.33;
    this.bodyGroup.add(hlL, hlR, tlL, tlR);

    // Bumpers
    const frontBumper = new THREE.Mesh(new THREE.BoxGeometry(w * .91, 0.15, 0.18), darkTrim);
    frontBumper.position.set(0, 0.36, l * 0.5);
    const rearBumper = frontBumper.clone();
    rearBumper.position.z = -l * 0.5;
    this.bodyGroup.add(frontBumper, rearBumper);

    // 4 Alloy Wheels
    const tireMat = new THREE.MeshStandardMaterial({ color: 0x14151a, roughness: 0.85 });

    const rimMat = new THREE.MeshStandardMaterial({ color: 0xd8dee9, metalness: 0.85, roughness: 0.2 });

    this.bodyGroup.add(new THREE.Mesh(brightwork(w,l,belt,cabLen,coupe),rimMat));

    const wheelCoords: Array<[number, number]> = [
      [-w * 0.48, l * 0.32],
      [w * 0.48, l * 0.32],
      [-w * 0.48, -l * 0.32],
      [w * 0.48, -l * 0.32]
    ];

    for (const [wx, wz] of wheelCoords) {
      const wheelPivot = new THREE.Group();
      wheelPivot.position.set(wx, 0.36, wz);
      const rolling = new THREE.Group();
      const rim = new THREE.Mesh(alloy, rimMat);
      if (wx < 0) rim.rotation.y = Math.PI;
      rolling.add(new THREE.Mesh(tire, tireMat), rim);
      wheelPivot.add(rolling);

      this.mesh.add(wheelPivot);
      this.wheels.push(wheelPivot);
    }
  }

  private buildSpeedboatMesh(): void {
    const { width: w, length: l, color, accentColor } = this.spec;
    const hullMat = new THREE.MeshPhysicalMaterial({
      color,
      clearcoat: 1,
      roughness: 0.15,
      metalness: 0.2
    });
    const stripeMat = new THREE.MeshStandardMaterial({ color: accentColor, roughness: 0.3 });
    const glassMat = new THREE.MeshPhysicalMaterial({
      color: 0x0b1528,
      metalness: 0.9,
      roughness: 0.1,
      transparent: true,
      opacity: 0.8
    });

    // Three continuous layers converge at the bow. The lower hull narrows
    // toward the keel instead of intersecting a separate cone.
    const hull = new THREE.Mesh(loft([
      [-l*.5,.02,.46,w*.58,w*.9], [-l*.23,-.1,.46,w*.62,w],
      [ l*.16,-.12,.46,w*.52,w*.94], [l*.36,.12,.54,w*.27,w*.68],
      [ l*.5,.63,.76,.036,.09]
    ]), hullMat);
    const stripe = new THREE.Mesh(loft([
      [-l*.5,.46,.62,w*.9,w*.94], [-l*.23,.46,.62,w,w],
      [ l*.16,.46,.62,w*.94,w*.95], [l*.36,.54,.71,w*.68,w*.68],
      [ l*.5,.76,.86,.09,.11]
    ]), stripeMat);
    const deck = new THREE.Mesh(loft([
      [-l*.5,.62,.78,w*.94,w*.93], [-l*.23,.62,.78,w,w*.99],
      [ l*.16,.62,.8,w*.95,w*.92], [l*.36,.71,.87,w*.68,w*.63],
      [ l*.5,.86,.92,.11,.09]
    ]), hullMat);
    const windshield = new THREE.Mesh(loft([
      [.12,.78,1.17,w*.74,w*.67], [.53,.78,.82,w*.75,w*.74]
    ]), glassMat);
    const trim = new THREE.MeshStandardMaterial({color:0x142033,roughness:.55});
    const cockpit = new THREE.Mesh(new THREE.BoxGeometry(w*.77,.08,2.42),trim);
    cockpit.position.set(0,.805,-.84);
    const rail = new THREE.MeshStandardMaterial({color:0xe6edf0,metalness:.63,roughness:.25});
    for (const side of [-1,1]) {
      const tube = new THREE.CatmullRomCurve3([
        new THREE.Vector3(.96*side,.785,.76),
        new THREE.Vector3(.97*side,.97,.89),
        new THREE.Vector3(.78*side,1.005,1.72),
        new THREE.Vector3(.42*side,1.06,2.38),
        new THREE.Vector3(.22*side,.89,2.60)
      ]);
      this.bodyGroup.add(new THREE.Mesh(new THREE.TubeGeometry(tube,16,.024,6,false),rail));
      const cushion = new THREE.Mesh(new THREE.BoxGeometry(.58,.1,.61),hullMat);
      cushion.position.set(.48*side,.885,-.64);
      const bolster = new THREE.Mesh(new THREE.BoxGeometry(.44,.24,.085),hullMat);
      bolster.position.set(.48*side,1.023,-.855);
      bolster.rotation.x = -.19;
      this.bodyGroup.add(cushion,bolster);
      const seat = new THREE.Mesh(new THREE.BoxGeometry(.58,.43,.19),stripeMat);
      seat.position.set(.48*side,1,-.94);
      seat.rotation.x = -.19;
      // Twin articulated outboards. The prop shaft sits behind the transom
      // and the lower unit pivots with the steering cable.
      const pivot=new THREE.Group();
      pivot.name='outboard';
      pivot.position.set(.43*side,.59,-l*.5-.09);
      const cowl = new THREE.Mesh(loft([
        [-.42,-.18,.27,.28,.26],[-.33,-.23,.38,.42,.39],
        [-.045,-.23,.38,.44,.39],[.05,-.16,.3,.32,.28]
      ]),trim);
      const cover=new THREE.Mesh(new THREE.BoxGeometry(.41,.076,.33),stripeMat);
      cover.position.set(0,.19,-.195);
      const skeg=new THREE.Mesh(loft([
        [-.35,-.68,-.15,.04,.13],[-.24,-.75,-.12,.064,.18],
        [-.05,-.54,-.12,.08,.17]
      ]),trim);
      const screw=new THREE.Group();
      screw.name='propeller';
      screw.position.set(0,-.52,-.41);
      const shaft=new THREE.Mesh(new THREE.CylinderGeometry(.063,.045,.31,10),rail);
      shaft.rotation.x=Math.PI/2;
      shaft.position.z=.08;
      screw.add(shaft);
      const bladeGeo=new THREE.SphereGeometry(1,9,6);
      for(let j=0;j<3;j++){
        const az=j*2*Math.PI/3;
        const blade=new THREE.Mesh(bladeGeo,rail);
        blade.scale.set(.061,.11,.018);
        blade.position.set(-.116*Math.sin(az),.116*Math.cos(az),0);
        blade.rotation.order='ZYX';
        blade.rotation.z=az;
        blade.rotation.y=side*.48;
        screw.add(blade);
      }
      pivot.add(cowl,cover,skeg,screw);
      this.outboards.push(pivot);
      this.propellers.push(screw);
      this.bodyGroup.add(seat,pivot);
    }
    // A recessed helm, three analogue gauges and a turning three-spoke wheel.
    const consolePod=new THREE.Mesh(loft([
      [-.24,.83,1.04,.63,.54],[.10,.83,1.09,.76,.61]
    ]),trim);
    consolePod.position.x=-.45;
    this.bodyGroup.add(consolePod);
    const dialFace=new THREE.MeshBasicMaterial({color:0x93ede3});
    for(let i=-1;i<=1;i++){
      const radius=i?.042:.063;
      const dial=new THREE.Mesh(new THREE.CylinderGeometry(radius,radius,.018,16),dialFace);
      dial.rotation.x=Math.PI/2;dial.position.set(-.45+i*.132,.966,-.25);
      const bezel=new THREE.Mesh(new THREE.TorusGeometry(radius,.008,5,16),rail);
      bezel.position.copy(dial.position);bezel.position.z-=.009;
      const needle=new THREE.Mesh(new THREE.BoxGeometry(.009,radius,.006),trim);
      needle.position.copy(bezel.position);needle.position.z-=.004;needle.rotation.z=i*.77+.42;
      this.bodyGroup.add(bezel,dial,needle);
    }
    const shaft=new THREE.Mesh(new THREE.CylinderGeometry(.026,.036,.16,10),rail);
    shaft.rotation.x=Math.PI/2;shaft.position.set(-.45,.941,-.312);
    const helm=this.helm=new THREE.Group();
    helm.name='helm';helm.position.set(-.45,.941,-.39);
    helm.add(new THREE.Mesh(new THREE.TorusGeometry(.124,.015,7,24),trim));
    for(let i=0;i<3;i++){
      const bar=new THREE.BoxGeometry(.022,.122,.014).translate(0,-.061,0).rotateZ(i*Math.PI*2/3);
      helm.add(new THREE.Mesh(bar,rail));
    }
    this.bodyGroup.add(helm,shaft);
    // Teak strips and two independently hinged trim tabs at the transom.
    const teak=new THREE.MeshStandardMaterial({color:0xb66b43,roughness:.62});
    for(let i=-5;i<=5;i++){
      const plank=new THREE.Mesh(new THREE.BoxGeometry(.148,.025,.78),teak);
      plank.position.set(i*.16,.847,-1.59);
      this.bodyGroup.add(plank);
    }
    for(const s of [-1,1]){
      const tab=new THREE.Group();tab.name='trim-tab';
      tab.position.set(.81*s,.36,-l*.5);
      tab.add(new THREE.Mesh(new THREE.BoxGeometry(.39,.035,.365).translate(0,0,-.183),rail));
      const actuator=new THREE.Mesh(new THREE.CylinderGeometry(.029,.029,.32,8),trim);
      actuator.rotation.x=.68;actuator.position.set(0,.134,-.14);tab.add(actuator);
      this.bodyGroup.add(tab);this.tabs.push(tab);
    }
    hull.castShadow = deck.castShadow = true;
    this.bodyGroup.add(hull, stripe, deck, windshield, cockpit);
  }

  enablePlayerSpotlight(enable: boolean): void {
    if (enable && !this.headlightBeam) {
      this.headlightBeam = new THREE.SpotLight(0xfff4e0, 4.5, 58, Math.PI / 4.2, 0.45, 1.2);
      this.headlightBeam.position.set(0, 0.85, this.spec.length * 0.48);
      this.headlightBeam.target.position.set(0, 0.1, this.spec.length * 0.5 + 22);
      this.mesh.add(this.headlightBeam, this.headlightBeam.target);
    }
    if (this.headlightBeam) {
      this.headlightBeam.visible = enable && this.headlightsOn && !this.destroyed;
    }
  }

  takeDamage(amount: number, vfx: VFXSystem, onExplode: (v: Vehicle) => void): void {
    if (this.destroyed) return;
    this.hp -= amount;
    if (this.hp <= 0) {
      this.hp = 0;
      this.destroyed = true;
      // Charred wreck look
      this.bodyGroup.traverse((obj) => {
        if (obj instanceof THREE.Mesh && obj.material instanceof THREE.MeshStandardMaterial) {
          obj.material = new THREE.MeshStandardMaterial({ color: 0x1c1c1c, roughness: 0.95 });
        }
      });
      vfx.spawnExplosion(this.position);
      onExplode(this);
    }
  }

  updatePhysics(
    dt: number,
    controls: { throttle: number; steer: number; handbrake: boolean; nitro: boolean },
    world: CityWorld,
    vfx: VFXSystem,
    protagonistDrivingBonus = 1.0
  ): number {
    if (this.destroyed) {
      this.velocity.multiplyScalar(Math.max(0, 1 - dt * 3));
      this.position.addScaledVector(this.velocity, dt);
      if (Math.random() < 0.35) {
        vfx.spawnSmoke(this.position.clone().add(new THREE.Vector3(0, 1.1, 0)), 0x222222, 0.9);
      }
      this.syncMesh(0, 0, dt);
      return 0;
    }

    const isBoat = this.spec.category === 'speedboat';
    const inOcean = this.position.x > world.waterStartX - 2;

    // Boats only propel in water; land cars bog down in deep ocean
    if (isBoat && !inOcean) {
      this.plane=0;
      this.velocity.multiplyScalar(Math.max(0, 1 - dt * 6));
      this.position.addScaledVector(this.velocity, dt);
      this.syncMesh(0, 0, dt);
      return 0;
    }
    if (!isBoat && this.position.x > world.waterStartX + 7) {
      this.velocity.multiplyScalar(Math.max(0, 1 - dt * 5));
      this.position.y = THREE.MathUtils.lerp(this.position.y, -0.8, dt * 3);
      this.syncMesh(0, 0, dt);
      return 0;
    }

    const forward = new THREE.Vector3(Math.sin(this.heading), 0, Math.cos(this.heading));
    const right = new THREE.Vector3(Math.cos(this.heading), 0, -Math.sin(this.heading));

    let forwardSpeed = this.velocity.dot(forward);
    let lateralSpeed = this.velocity.dot(right);

    // Nitro boost
    let boostMult = 1.0;
    if (controls.nitro && this.nitro > 4 && controls.throttle > 0) {
      boostMult = 1.38 * protagonistDrivingBonus;
      this.nitro = Math.max(0, this.nitro - dt * 28);
      if (Math.random() < 0.75) {
        const exhaust = this.position.clone().addScaledVector(forward, -this.spec.length * 0.52);
        exhaust.y += 0.38;
        vfx.spawnImpactSparks(exhaust, 0x00f0ff, 2);
      }
    } else {
      this.nitro = Math.min(100, this.nitro + dt * 11);
    }

    if(isBoat){
      // The hull climbs onto the plane on straight runs. Banking and
      // deploying the tabs sacrifice speed for a much tighter turn.
      const running=forwardSpeed>15 && controls.throttle>0 && !controls.handbrake;
      const target=running?Math.max(0,1-Math.abs(controls.steer)*1.6):0;
      this.plane=THREE.MathUtils.damp(this.plane,target,target>this.plane?1.4:3.6,dt);
      boostMult*=1+.14*this.plane;
    }
    const topSpeed = this.spec.maxSpeed * boostMult * protagonistDrivingBonus;

    // Throttle & Braking
    if (controls.throttle > 0) {
      if (forwardSpeed < 0) {
        forwardSpeed += this.spec.brake * controls.throttle * dt;
      } else if (forwardSpeed < topSpeed) {
        forwardSpeed += this.spec.accel * boostMult * controls.throttle * dt;
      }
    } else if (controls.throttle < 0) {
      if (forwardSpeed > 1.5) {
        forwardSpeed += this.spec.brake * controls.throttle * dt;
      } else {
        forwardSpeed = Math.max(-topSpeed * 0.36, forwardSpeed + this.spec.accel * 0.65 * controls.throttle * dt);
      }
    } else {
      // Rolling drag
      forwardSpeed *= Math.max(0, 1 - dt * 1.15);
    }

    if (controls.handbrake) {
      forwardSpeed *= Math.exp(-dt*(isBoat?1.25:2.4));
    }

    // Brake light glow
    const braking = (controls.throttle < 0 && forwardSpeed > 0.5) || controls.handbrake;
    this.tailLightMat.color.setHex(braking ? 0xff1e38 : 0x8f1122);

    // Steering proportional to speed
    this.steerAngle = THREE.MathUtils.lerp(this.steerAngle, controls.steer * 0.55, dt * 10);
    const speedFactor = THREE.MathUtils.clamp(Math.abs(forwardSpeed) / 7.5, 0, 1);
    const highSpeedDamp = 1 - THREE.MathUtils.clamp(Math.abs(forwardSpeed) / (topSpeed * 1.55), 0, 0.42);
    const reverseSign = forwardSpeed >= -0.2 ? 1 : -1;

    const rudder=isBoat ? (controls.handbrake?1.44:1-.31*this.plane) : 1;
    const turn=controls.steer*this.spec.turnSpeed*speedFactor*highSpeedDamp*reverseSign*dt*rudder;
    this.heading+=turn;
    // Preserve world inertia as the chassis turns, then apply tire grip.
    if(isBoat){
      const f=forwardSpeed;
      forwardSpeed=f*Math.cos(turn)+lateralSpeed*Math.sin(turn);
      lateralSpeed=lateralSpeed*Math.cos(turn)-f*Math.sin(turn);
    }else{
      const slip=turn*(controls.handbrake?1:.38);
      const f=forwardSpeed;
      forwardSpeed=f*Math.cos(slip)+lateralSpeed*Math.sin(slip);
      lateralSpeed=lateralSpeed*Math.cos(slip)-f*Math.sin(slip);
      if(controls.handbrake && !controls.nitro && Math.abs(lateralSpeed)>4){
        this.nitro=Math.min(100,this.nitro+dt*Math.min(24,Math.abs(lateralSpeed)*1.5));
      }
    }

    // Lateral Grip & Handbrake Drift
    const grip = controls.handbrake ? this.spec.grip * (isBoat?1.68:.24) : this.spec.grip;
    lateralSpeed = THREE.MathUtils.lerp(lateralSpeed, 0, Math.min(1, grip * dt));

    // Reconstruct world velocity
    const newForward = new THREE.Vector3(Math.sin(this.heading), 0, Math.cos(this.heading));
    const newRight = new THREE.Vector3(Math.cos(this.heading), 0, -Math.sin(this.heading));
    this.velocity
      .copy(newForward)
      .multiplyScalar(forwardSpeed)
      .addScaledVector(newRight, lateralSpeed);

    this.speed = forwardSpeed;
    this.position.addScaledVector(this.velocity, dt);

    // Elevation on beach / ocean / plaza stunt ramp
    if (isBoat) {
      this.position.y = -0.62 + .145*this.plane + Math.sin(performance.now() * 0.004 + this.position.z * 0.1) * 0.12;
      if (Math.abs(forwardSpeed) > 6 && Math.random() < 0.6) {
        const wake = this.position.clone().addScaledVector(newForward, -this.spec.length * 0.5);
        for(const side of [-1,1]){
          const foam=wake.clone().addScaledVector(newRight,side*(.69+this.plane*.33));
          foam.y+=.48;
          vfx.spawnSmoke(foam,0xe8fbff,.26+this.plane*.12);
        }
      }
    } else if (this.position.x > world.beachStartX) {
      const t = THREE.MathUtils.clamp(
        (this.position.x - world.beachStartX) / (world.waterStartX - world.beachStartX),
        0,
        1
      );
      this.position.y = -t * 0.72;
    } else {
      this.position.y = THREE.MathUtils.lerp(this.position.y, 0, dt * 10);
    }

    // Skidmarks & tire smoke when drifting!
    const isDrifting = !isBoat && (Math.abs(lateralSpeed) > 5.2 || (controls.handbrake && Math.abs(forwardSpeed) > 10));
    if (isDrifting) {
      const rearL = this.position
        .clone()
        .addScaledVector(newForward, -this.spec.length * 0.32)
        .addScaledVector(newRight, -this.spec.width * 0.42);
      const rearR = this.position
        .clone()
        .addScaledVector(newForward, -this.spec.length * 0.32)
        .addScaledVector(newRight, this.spec.width * 0.42);
      vfx.addSkidmark(rearL, this.heading);
      vfx.addSkidmark(rearR, this.heading);
      if (Math.random() < 0.55) {
        vfx.spawnSmoke(rearL, 0xd8dee9, 0.45);
      }
    }

    // Damage smoke when HP low
    if (this.hp < this.spec.maxHp * 0.38 && Math.random() < 0.3) {
      const hood = this.position.clone().addScaledVector(newForward, this.spec.length * 0.35);
      hood.y += 0.8;
      vfx.spawnSmoke(hood, 0x444444, 0.55);
    }

    // Building collision check
    let impactImpulse = 0;
    if (!isBoat) {
      const preSpeed = this.velocity.length();
      const hitBuilding = world.resolveCircleCollision(this.position, this.spec.width * 0.62);
      if (hitBuilding && preSpeed > 6) {
        impactImpulse = preSpeed;
        this.velocity.multiplyScalar(0.32);
        vfx.spawnImpactSparks(this.position.clone().add(new THREE.Vector3(0, 0.6, 0)), 0xffbe55, 6);
      }
    }

    // Police lightbar flash
    if (this.sirenOn && this.sirenLightL && this.sirenLightR) {
      this.sirenTimer += dt * 11;
      const leftBright = Math.sin(this.sirenTimer) > 0;
      (this.sirenLightL.material as THREE.MeshBasicMaterial).color.setHex(leftBright ? 0xff1744 : 0x3b0510);
      (this.sirenLightR.material as THREE.MeshBasicMaterial).color.setHex(!leftBright ? 0x00e5ff : 0x05263b);
    }

    if (this.headlightBeam) {
      this.headlightBeam.visible = this.isPlayerDriven && this.headlightsOn;
    }

    this.syncMesh(controls.throttle, lateralSpeed, dt);
    return impactImpulse;
  }

  private syncMesh(throttle: number, lateralSpeed: number, dt: number): void {
    this.mesh.position.copy(this.position);
    this.mesh.rotation.y = this.heading;

    // Dynamic chassis body roll & pitch
    const targetRoll = THREE.MathUtils.clamp(-lateralSpeed * 0.015, -0.11, 0.11);
    const targetPitch = THREE.MathUtils.clamp(-throttle * 0.025, -0.05, 0.05)-.046*this.plane;
    if(this.helm){
      this.helm.rotation.z=-this.steerAngle*2.6;
      this.tabs.forEach((tab,i)=>{
        const angle=-.31*(1-this.plane)+this.steerAngle*(i?.21:-.21);
        tab.rotation.x=THREE.MathUtils.damp(tab.rotation.x,angle,7,dt);
      });
    }
    this.bodyGroup.rotation.z = THREE.MathUtils.lerp(this.bodyGroup.rotation.z, targetRoll, 1 - Math.exp(-13 * dt));
    this.bodyGroup.rotation.x = THREE.MathUtils.lerp(this.bodyGroup.rotation.x, targetPitch, 1 - Math.exp(-13 * dt));

    // Spin & steer front wheels
    const travel = this.velocity.x * Math.sin(this.heading) + this.velocity.z * Math.cos(this.heading);
    for (let i = 0; i < this.wheels.length; i++) {
      const w = this.wheels[i];
      if (i < 2) {
        // Ackermann linkage gives the inside tire a tighter steering angle.
        const tan=Math.tan(this.steerAngle);
        w.rotation.y=Math.atan2(tan*this.spec.length*.64,this.spec.length*.64-w.position.x*tan);
      }
      w.children[0].rotation.x += travel * dt / .36;
    }
    for(let i=0;i<this.outboards.length;i++){
      this.outboards[i].rotation.y=-this.steerAngle;
      this.propellers[i].rotation.z+=(i?1:-1)*dt*(travel*1.4+throttle*11);
    }
  }
}
