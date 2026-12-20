import * as THREE from 'three';
import { ProtagonistId, WeaponSpec } from '../types';
import { createHumanoidMesh, animateHumanoid, HumanoidRig } from './HumanoidModel';
import { InputManager } from '../core/InputManager';
import { CityWorld } from '../world/CityWorld';

export function createDefaultArsenal(): WeaponSpec[] {
  return [
    {
      id: 'fist',
      name: 'UNARMED FISTS',
      slot: 1,
      damage: 28,
      fireRate: 2.6,
      range: 2.6,
      spread: 0.05,
      pellets: 1,
      magSize: 1,
      ammo: 1,
      reserveAmmo: 0,
      infinite: true,
      explosive: false,
      recoil: 0.01
    },
    {
      id: 'pistol',
      name: 'VICE 9MM PISTOL',
      slot: 2,
      damage: 34,
      fireRate: 4.5,
      range: 85,
      spread: 0.014,
      pellets: 1,
      magSize: 15,
      ammo: 15,
      reserveAmmo: 120,
      infinite: false,
      explosive: false,
      recoil: 0.025
    },
    {
      id: 'smg',
      name: 'MICRO CARBINE SMG',
      slot: 3,
      damage: 24,
      fireRate: 11.5,
      range: 95,
      spread: 0.028,
      pellets: 1,
      magSize: 32,
      ammo: 32,
      reserveAmmo: 256,
      infinite: false,
      explosive: false,
      recoil: 0.019
    },
    {
      id: 'shotgun',
      name: 'TACTICAL PUMP 12G',
      slot: 4,
      damage: 22,
      fireRate: 1.35,
      range: 42,
      spread: 0.075,
      pellets: 7,
      magSize: 8,
      ammo: 8,
      reserveAmmo: 56,
      infinite: false,
      explosive: false,
      recoil: 0.065
    },
    {
      id: 'rpg',
      name: 'ALBOR RPG-7',
      slot: 5,
      damage: 260,
      fireRate: 0.65,
      range: 140,
      spread: 0.008,
      pellets: 1,
      magSize: 1,
      ammo: 1,
      reserveAmmo: 8,
      infinite: false,
      explosive: true,
      recoil: 0.11
    }
  ];
}

export class PlayerController {
  public protagonist: ProtagonistId = 'mira';
  public position = new THREE.Vector3(246, 0, -20);
  public velocity = new THREE.Vector3();
  public heading = Math.PI;

  public health = 100;
  public maxHealth = 100;
  public armor = 50;
  public maxArmor = 100;
  public stamina = 100;
  public cash = 3500;

  public weapons: WeaponSpec[] = createDefaultArsenal();
  public weaponIdx = 1; // Start with 9mm pistol ready
  public fireCooldown = 0;
  public reloadTimer = 0;

  public isGrounded = true;
  public isSwimming = false;
  public isAiming = false;
  public inVehicle = false;

  public camYaw = 0.11;
  public camPitch = 0.09;
  public recoilPitch = 0;

  private miraRig: HumanoidRig;
  private nicoRig: HumanoidRig;
  public activeRig: HumanoidRig;
  private walkPhase = 0;

  constructor(scene: THREE.Scene) {
    // Mira: Vice pink tank top, denim jeans, dark ponytail
    this.miraRig = createHumanoidMesh({
      shirtColor: 0xff2e93,
      pantsColor: 0x264b82,
      skinColor: 0xd79c7a,
      hairColor: 0x1e1412,
      ponytail: true
    });

    // Nico: Tropical teal shirt, khaki cargo pants
    this.nicoRig = createHumanoidMesh({
      shirtColor: 0x168aad,
      pantsColor: 0x4b4638,
      skinColor: 0xe0aa88,
      hairColor: 0x4a3423,
      ponytail: false
    });

    this.nicoRig.root.visible = false;
    this.activeRig = this.miraRig;

    scene.add(this.miraRig.root, this.nicoRig.root);
    this.syncMeshTransform();
  }

  setProtagonist(id: ProtagonistId): void {
    this.protagonist = id;
    this.miraRig.root.visible = id === 'mira' && !this.inVehicle;
    this.nicoRig.root.visible = id === 'nico' && !this.inVehicle;
    this.activeRig = id === 'mira' ? this.miraRig : this.nicoRig;
    this.syncMeshTransform();
  }

  toggleProtagonist(): ProtagonistId {
    const next: ProtagonistId = this.protagonist === 'mira' ? 'nico' : 'mira';
    this.setProtagonist(next);
    return next;
  }

  setVisible(vis: boolean): void {
    this.miraRig.root.visible = vis && this.protagonist === 'mira';
    this.nicoRig.root.visible = vis && this.protagonist === 'nico';
  }

  get currentWeapon(): WeaponSpec {
    return this.weapons[this.weaponIdx];
  }

  selectWeaponSlot(slotIdx: number): void {
    if (slotIdx >= 0 && slotIdx < this.weapons.length) {
      this.weaponIdx = slotIdx;
      this.reloadTimer = 0;
      this.updateWeaponVisual();
    }
  }

  cycleWeapon(dir: number): void {
    const len = this.weapons.length;
    this.weaponIdx = (this.weaponIdx + dir + len) % len;
    this.reloadTimer = 0;
    this.updateWeaponVisual();
  }

  private updateWeaponVisual(): void {
    const w = this.currentWeapon;
    for (const rig of [this.miraRig, this.nicoRig]) {
      if (w.id === 'pistol') rig.weaponMesh.scale.set(0.8, 0.8, 0.65);
      else if (w.id === 'smg') rig.weaponMesh.scale.set(0.95, 1.0, 1.05);
      else if (w.id === 'shotgun') rig.weaponMesh.scale.set(1.0, 0.9, 1.55);
      else if (w.id === 'rpg') rig.weaponMesh.scale.set(1.5, 1.5, 2.2);
    }
  }

  refillAllWeaponsAndArmor(): void {
    this.armor = this.maxArmor;
    this.health = this.maxHealth;
    for (const w of this.weapons) {
      if (!w.infinite) {
        w.ammo = w.magSize;
        w.reserveAmmo = w.magSize * 8;
      }
    }
  }

  startReload(): void {
    const w = this.currentWeapon;
    if (w.infinite || this.reloadTimer > 0 || w.ammo >= w.magSize || w.reserveAmmo <= 0) return;
    this.reloadTimer = 1.1;
  }

  takeDamage(amount: number): void {
    if (this.armor > 0) {
      const absorbed = Math.min(this.armor, amount * 0.72);
      this.armor -= absorbed;
      amount -= absorbed;
    }
    this.health = Math.max(0, this.health - amount);
  }

  updateOnFoot(dt: number, input: InputManager, world: CityWorld): void {
    // Camera orbit look
    const sens = this.isAiming ? 0.0016 : 0.0024;
    this.camYaw -= input.mouseDeltaX * sens;
    this.camPitch = THREE.MathUtils.clamp(this.camPitch + input.mouseDeltaY * sens, -0.45, 0.88);
    this.recoilPitch = THREE.MathUtils.lerp(this.recoilPitch, 0, dt * 12);

    // Weapon hotkeys
    if (input.consumePress('Digit1')) this.selectWeaponSlot(0);
    if (input.consumePress('Digit2')) this.selectWeaponSlot(1);
    if (input.consumePress('Digit3')) this.selectWeaponSlot(2);
    if (input.consumePress('Digit4')) this.selectWeaponSlot(3);
    if (input.consumePress('Digit5')) this.selectWeaponSlot(4);
    if (input.wheelDelta !== 0) this.cycleWeapon(input.wheelDelta > 0 ? 1 : -1);
    if (input.consumePress('KeyR')) this.startReload();

    // Reload timer
    if (this.reloadTimer > 0) {
      this.reloadTimer -= dt;
      if (this.reloadTimer <= 0) {
        const w = this.currentWeapon;
        const needed = w.magSize - w.ammo;
        const take = Math.min(needed, w.reserveAmmo);
        w.ammo += take;
        w.reserveAmmo -= take;
      }
    }

    this.fireCooldown = Math.max(0, this.fireCooldown - dt);
    this.isAiming = input.mouseDownRight;

    // Movement vector relative to camera yaw
    let moveForward = 0;
    let moveRight = 0;
    if (input.isDown('KeyW')) moveForward += 1;
    if (input.isDown('KeyS')) moveForward -= 1;
    if (input.isDown('KeyD')) moveRight += 1;
    if (input.isDown('KeyA')) moveRight -= 1;

    const forwardVec = new THREE.Vector3(-Math.sin(this.camYaw), 0, -Math.cos(this.camYaw));
    const rightVec = new THREE.Vector3(Math.cos(this.camYaw), 0, -Math.sin(this.camYaw));

    const wishDir = new THREE.Vector3()
      .addScaledVector(forwardVec, moveForward)
      .addScaledVector(rightVec, moveRight);

    const isMoving = wishDir.lengthSq() > 0.001;
    if (isMoving) wishDir.normalize();

    const sprinting = input.isDown('ShiftLeft') && isMoving && !this.isAiming && this.stamina > 5;
    if (sprinting) {
      this.stamina = Math.max(0, this.stamina - dt * 18);
    } else {
      this.stamina = Math.min(100, this.stamina + dt * 14);
    }

    // Check water / pier elevation
    const onPier =
      this.position.x >= 322 &&
      this.position.x <= 390 &&
      this.position.z >= -47 &&
      this.position.z <= -33;

    let groundHeight = 0;
    if (onPier) {
      groundHeight = 1.65;
      this.isSwimming = false;
    } else if (this.position.x > world.waterStartX) {
      groundHeight = -1.15;
      this.isSwimming = true;
    } else if (this.position.x > world.beachStartX) {
      const t = (this.position.x - world.beachStartX) / (world.waterStartX - world.beachStartX);
      groundHeight = -t * 0.9;
      this.isSwimming = false;
    } else {
      this.isSwimming = false;
    }

    const baseSpeed = this.isSwimming ? 4.8 : this.isAiming ? 4.2 : sprinting ? 9.8 : 5.8;
    const targetVx = wishDir.x * baseSpeed;
    const targetVz = wishDir.z * baseSpeed;

    this.velocity.x = THREE.MathUtils.lerp(this.velocity.x, targetVx, dt * 12);
    this.velocity.z = THREE.MathUtils.lerp(this.velocity.z, targetVz, dt * 12);

    // Jump & Gravity
    if (this.isGrounded && !this.isSwimming && input.consumePress('Space')) {
      this.velocity.y = 7.4;
      this.isGrounded = false;
    }

    if (this.isSwimming) {
      this.velocity.y = 0;
      this.position.y = THREE.MathUtils.lerp(this.position.y, -0.95, dt * 6);
      this.isGrounded = true;
    } else {
      this.velocity.y -= 20 * dt;
      this.position.y += this.velocity.y * dt;
      if (this.position.y <= groundHeight) {
        this.position.y = groundHeight;
        this.velocity.y = 0;
        this.isGrounded = true;
      }
    }

    this.position.x += this.velocity.x * dt;
    this.position.z += this.velocity.z * dt;
    world.resolveCircleCollision(this.position, 0.45);

    // Rotate character towards camera when aiming/shooting, otherwise towards movement
    const shooting = input.mouseDownLeft;
    if (this.isAiming || shooting) {
      this.heading = this.camYaw + Math.PI;
    } else if (isMoving) {
      const targetHeading = Math.atan2(wishDir.x, wishDir.z);
      let diff = targetHeading - this.heading;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      this.heading += diff * Math.min(1, dt * 14);
    }

    const flatSpd = Math.hypot(this.velocity.x, this.velocity.z);
    if (flatSpd > 0.25) {
      this.walkPhase += dt * flatSpd * 2.1;
    } else {
      this.walkPhase = 0;
    }

    this.updateWeaponVisual();
    animateHumanoid(
      this.activeRig,
      this.walkPhase,
      Math.min(1.25, flatSpd / 6.5),
      this.isAiming || shooting,
      this.currentWeapon.id !== 'fist'
    );
    this.syncMeshTransform();
  }

  private syncMeshTransform(): void {
    this.activeRig.root.position.copy(this.position);
    this.activeRig.root.rotation.y = this.heading;
  }
}
