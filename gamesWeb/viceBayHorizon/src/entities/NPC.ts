import * as THREE from 'three';
import { createHumanoidMesh, animateHumanoid, HumanoidRig } from './HumanoidModel';
import { CityWorld } from '../world/CityWorld';
import { VFXSystem } from '../effects/VFXSystem';

export type NPCRole = 'civilian' | 'gang' | 'police';

const SHIRT_PALETTE = [0xff5d8f, 0x00bbf9, 0xfee440, 0x9b5de5, 0xf15bb5, 0xffffff, 0xff9f1c];
const SKIN_PALETTE = [0xf1c27d, 0xe0ac69, 0xc68642, 0x8d5524];

export class NPC {
  public role: NPCRole;
  public rig: HumanoidRig;
  public position = new THREE.Vector3();
  public heading = 0;
  public hp = 100;
  public dead = false;
  public deadTimer = 0;

  private walkPhase = 0;
  private wanderTimer = 0;
  private panicTimer = 0;
  private fireCooldown = 0;

  constructor(role: NPCRole, pos: THREE.Vector3) {
    this.role = role;
    this.position.copy(pos);
    this.heading = Math.random() * Math.PI * 2;

    if (role === 'police') {
      this.hp = 120;
      this.rig = createHumanoidMesh({
        shirtColor: 0x132238,
        pantsColor: 0x0d1624,
        skinColor: SKIN_PALETTE[Math.floor(Math.random() * SKIN_PALETTE.length)],
        hairColor: 0x1f1a17,
        policeBadge: true
      });
    } else if (role === 'gang') {
      this.hp = 135;
      this.rig = createHumanoidMesh({
        shirtColor: 0x9e1946,
        pantsColor: 0x1b1b24,
        skinColor: SKIN_PALETTE[Math.floor(Math.random() * SKIN_PALETTE.length)],
        hairColor: 0x121212
      });
    } else {
      this.hp = 75;
      this.rig = createHumanoidMesh({
        shirtColor: SHIRT_PALETTE[Math.floor(Math.random() * SHIRT_PALETTE.length)],
        pantsColor: Math.random() < 0.5 ? 0x2b3a55 : 0xd8c9a8,
        skinColor: SKIN_PALETTE[Math.floor(Math.random() * SKIN_PALETTE.length)],
        hairColor: Math.random() < 0.5 ? 0x241911 : 0x704e2e,
        ponytail: Math.random() < 0.4
      });
    }

    this.rig.root.position.copy(this.position);
  }

  alertPanic(): void {
    if (this.role === 'civilian') {
      this.panicTimer = 7.0;
    }
  }

  takeDamage(
    dmg: number,
    vfx: VFXSystem,
    onKilled: (npc: NPC) => void
  ): void {
    if (this.dead) return;
    this.hp -= dmg;
    vfx.spawnBloodOrHit(this.position.clone().add(new THREE.Vector3(0, 1.1, 0)));
    this.alertPanic();

    if (this.hp <= 0) {
      this.dead = true;
      this.deadTimer = 10;
      this.rig.root.rotation.x = -Math.PI / 2;
      this.rig.root.position.y = 0.2;
      onKilled(this);
    }
  }

  update(
    dt: number,
    playerPos: THREE.Vector3,
    wantedLevel: number,
    world: CityWorld,
    vfx: VFXSystem,
    onShootPlayer: (dmg: number) => void
  ): void {
    if (this.dead) {
      this.deadTimer -= dt;
      return;
    }

    const toPlayer = new THREE.Vector3().subVectors(playerPos, this.position);
    const distToPlayer = toPlayer.length();

    const isHostile =
      this.role === 'gang' || (this.role === 'police' && wantedLevel > 0);

    let moveSpeed = 1.9;
    let aiming = false;

    if (isHostile && distToPlayer < 58) {
      const flatHeading = Math.atan2(toPlayer.x, toPlayer.z);
      this.heading = flatHeading;
      aiming = true;

      if (distToPlayer > 16) {
        moveSpeed = 4.5;
      } else {
        moveSpeed = 0.2;
      }

      // Shoot at player if line-of-sight is clear
      this.fireCooldown -= dt;
      if (this.fireCooldown <= 0 && distToPlayer < 46) {
        this.fireCooldown = this.role === 'gang' ? 0.75 + Math.random() * 0.4 : 0.9 + Math.random() * 0.45;
        const muzzle = this.position.clone().add(new THREE.Vector3(0, 1.35, 0));
        const target = playerPos.clone().add(
          new THREE.Vector3((Math.random() - 0.5) * 1.4, 1.05, (Math.random() - 0.5) * 1.4)
        );
        const dir = new THREE.Vector3().subVectors(target, muzzle).normalize();
        const wallDist = world.raycastBuildings(muzzle, dir, distToPlayer);

        if (wallDist >= distToPlayer - 0.5) {
          vfx.spawnTracer(muzzle, target, this.role === 'police' ? 0x90e0ef : 0xff9e68);
          if (Math.random() < 0.48) {
            onShootPlayer(this.role === 'gang' ? 7 : 6 + wantedLevel);
          }
        }
      }
    } else {
      // Civilian sidewalk cruising or panicking
      if (this.panicTimer > 0) {
        this.panicTimer -= dt;
        moveSpeed = 6.2;
        this.heading = Math.atan2(-toPlayer.x, -toPlayer.z);
      } else {
        this.wanderTimer -= dt;
        if (this.wanderTimer <= 0) {
          this.wanderTimer = 3 + Math.random() * 5;
          // Prefer walking parallel to city avenues
          const dirs = [0, Math.PI * 0.5, Math.PI, -Math.PI * 0.5];
          this.heading = dirs[Math.floor(Math.random() * dirs.length)];
        }
      }
    }

    this.position.x += Math.sin(this.heading) * moveSpeed * dt;
    this.position.z += Math.cos(this.heading) * moveSpeed * dt;

    // Keep pedestrians out of deep ocean
    if (this.position.x > world.waterStartX - 3) {
      this.position.x = world.waterStartX - 3;
      this.heading = -Math.PI * 0.5;
    }

    const hitWall = world.resolveCircleCollision(this.position, 0.42);
    if (hitWall && !aiming) {
      this.heading += Math.PI * 0.5;
    }

    if (moveSpeed > 0.3) {
      this.walkPhase += dt * moveSpeed * 2.4;
    }
    animateHumanoid(
      this.rig,
      this.walkPhase,
      Math.min(1.2, moveSpeed / 4.5),
      aiming,
      this.role !== 'civilian'
    );

    this.rig.root.position.copy(this.position);
    this.rig.root.rotation.set(0, this.heading, 0);
  }
}
