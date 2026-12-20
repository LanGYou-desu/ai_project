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

    // Lower chassis
    const chassisH = h * 0.46;
    const chassis = new THREE.Mesh(new THREE.BoxGeometry(w, chassisH, l), paintMat);
    chassis.position.y = 0.34 + chassisH * 0.5;
    chassis.castShadow = true;
    chassis.receiveShadow = true;
    this.bodyGroup.add(chassis);

    // Side accent stripe / Police white doors
    const stripe = new THREE.Mesh(
      new THREE.BoxGeometry(w + 0.03, chassisH * 0.42, l * (category === 'police' ? 0.46 : 0.78)),
      accentMat
    );
    stripe.position.set(0, chassis.position.y, 0);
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

    // Cabin / Greenhouse
    const cabLen = category === 'suv' ? l * 0.62 : category === 'supercar' ? l * 0.44 : l * 0.5;
    const cabH = h * 0.44;
    const cabin = new THREE.Mesh(new THREE.BoxGeometry(w * 0.84, cabH, cabLen), glassMat);
    cabin.position.set(0, 0.34 + chassisH + cabH * 0.46, category === 'supercar' ? -0.1 : -0.15);
    cabin.castShadow = true;
    this.bodyGroup.add(cabin);

    const roof = new THREE.Mesh(
      new THREE.BoxGeometry(w * 0.8, 0.07, cabLen * 0.82),
      category === 'police' ? accentMat : paintMat
    );
    roof.position.set(0, cabin.position.y + cabH * 0.5, cabin.position.z);
    this.bodyGroup.add(roof);

    // Police Red/Blue LED Lightbar
    if (category === 'police') {
      const barBase = new THREE.Mesh(new THREE.BoxGeometry(w * 0.62, 0.1, 0.26), darkTrim);
      barBase.position.set(0, roof.position.y + 0.09, cabin.position.z);
      this.sirenLightL = new THREE.Mesh(
        new THREE.BoxGeometry(w * 0.28, 0.12, 0.24),
        new THREE.MeshBasicMaterial({ color: 0xff1744 })
      );
      this.sirenLightL.position.set(-w * 0.16, roof.position.y + 0.1, cabin.position.z);
      this.sirenLightR = new THREE.Mesh(
        new THREE.BoxGeometry(w * 0.28, 0.12, 0.24),
        new THREE.MeshBasicMaterial({ color: 0x00b0ff })
      );
      this.sirenLightR.position.set(w * 0.16, roof.position.y + 0.1, cabin.position.z);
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
    const frontBumper = new THREE.Mesh(new THREE.BoxGeometry(w * 1.02, 0.2, 0.18), darkTrim);
    frontBumper.position.set(0, 0.36, l * 0.5);
    const rearBumper = frontBumper.clone();
    rearBumper.position.z = -l * 0.5;
    this.bodyGroup.add(frontBumper, rearBumper);

    // 4 Alloy Wheels
    const wheelGeo = new THREE.CylinderGeometry(0.36, 0.36, 0.26, 14);
    wheelGeo.rotateZ(Math.PI / 2);
    const tireMat = new THREE.MeshStandardMaterial({ color: 0x14151a, roughness: 0.85 });
    const rimGeo = new THREE.CylinderGeometry(0.22, 0.22, 0.27, 10);
    rimGeo.rotateZ(Math.PI / 2);
    const rimMat = new THREE.MeshStandardMaterial({ color: 0xd8dee9, metalness: 0.85, roughness: 0.2 });

    const wheelCoords: Array<[number, number]> = [
      [-w * 0.48, l * 0.32],
      [w * 0.48, l * 0.32],
      [-w * 0.48, -l * 0.32],
      [w * 0.48, -l * 0.32]
    ];

    for (const [wx, wz] of wheelCoords) {
      const wheelPivot = new THREE.Group();
      wheelPivot.position.set(wx, 0.36, wz);
      const tire = new THREE.Mesh(wheelGeo, tireMat);
      const rim = new THREE.Mesh(rimGeo, rimMat);
      wheelPivot.add(tire, rim);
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

    const hull = new THREE.Mesh(new THREE.BoxGeometry(w, 0.75, l * 0.78), hullMat);
    hull.position.set(0, 0.35, -0.35);
    hull.castShadow = true;

    // Pointed bow
    const bow = new THREE.Mesh(new THREE.ConeGeometry(w * 0.5, l * 0.36, 4), hullMat);
    bow.rotation.x = Math.PI / 2;
    bow.rotation.z = Math.PI / 4;
    bow.scale.set(1, 1, 0.48);
    bow.position.set(0, 0.38, l * 0.46);

    const stripe = new THREE.Mesh(new THREE.BoxGeometry(w + 0.04, 0.22, l * 0.75), stripeMat);
    stripe.position.set(0, 0.45, -0.35);

    const windshield = new THREE.Mesh(new THREE.BoxGeometry(w * 0.78, 0.42, 0.9), glassMat);
    windshield.position.set(0, 0.85, 0.35);
    windshield.rotation.x = -0.35;

    this.bodyGroup.add(hull, bow, stripe, windshield);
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
      this.syncMesh(0, 0);
      return 0;
    }

    const isBoat = this.spec.category === 'speedboat';
    const inOcean = this.position.x > world.waterStartX - 2;

    // Boats only propel in water; land cars bog down in deep ocean
    if (isBoat && !inOcean) {
      this.velocity.multiplyScalar(Math.max(0, 1 - dt * 6));
      this.position.addScaledVector(this.velocity, dt);
      this.syncMesh(0, 0);
      return 0;
    }
    if (!isBoat && this.position.x > world.waterStartX + 7) {
      this.velocity.multiplyScalar(Math.max(0, 1 - dt * 5));
      this.position.y = THREE.MathUtils.lerp(this.position.y, -0.8, dt * 3);
      this.syncMesh(0, 0);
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
      forwardSpeed *= Math.max(0, 1 - dt * 2.4);
    }

    // Brake light glow
    const braking = (controls.throttle < 0 && forwardSpeed > 0.5) || controls.handbrake;
    this.tailLightMat.color.setHex(braking ? 0xff1e38 : 0x8f1122);

    // Steering proportional to speed
    this.steerAngle = THREE.MathUtils.lerp(this.steerAngle, controls.steer * 0.55, dt * 10);
    const speedFactor = THREE.MathUtils.clamp(Math.abs(forwardSpeed) / 7.5, 0, 1);
    const highSpeedDamp = 1 - THREE.MathUtils.clamp(Math.abs(forwardSpeed) / (topSpeed * 1.55), 0, 0.42);
    const reverseSign = forwardSpeed >= -0.2 ? 1 : -1;

    this.heading +=
      controls.steer * this.spec.turnSpeed * speedFactor * highSpeedDamp * reverseSign * dt;

    // Lateral Grip & Handbrake Drift
    const grip = controls.handbrake ? this.spec.grip * 0.24 : this.spec.grip;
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
      this.position.y = -0.62 + Math.sin(performance.now() * 0.004 + this.position.z * 0.1) * 0.12;
      if (Math.abs(forwardSpeed) > 6 && Math.random() < 0.6) {
        const wake = this.position.clone().addScaledVector(newForward, -this.spec.length * 0.5);
        vfx.spawnSmoke(wake, 0xe8fbff, 0.55);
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

    this.syncMesh(controls.throttle, lateralSpeed);
    return impactImpulse;
  }

  private syncMesh(throttle: number, lateralSpeed: number): void {
    this.mesh.position.copy(this.position);
    this.mesh.rotation.y = this.heading;

    // Dynamic chassis body roll & pitch
    const targetRoll = THREE.MathUtils.clamp(-lateralSpeed * 0.015, -0.11, 0.11);
    const targetPitch = THREE.MathUtils.clamp(-throttle * 0.025, -0.05, 0.05);
    this.bodyGroup.rotation.z = THREE.MathUtils.lerp(this.bodyGroup.rotation.z, targetRoll, 0.2);
    this.bodyGroup.rotation.x = THREE.MathUtils.lerp(this.bodyGroup.rotation.x, targetPitch, 0.2);

    // Spin & steer front wheels
    for (let i = 0; i < this.wheels.length; i++) {
      const w = this.wheels[i];
      if (i < 2) {
        w.rotation.y = this.steerAngle;
      }
      w.children[0].rotation.x += this.speed * 0.045;
    }
  }
}
