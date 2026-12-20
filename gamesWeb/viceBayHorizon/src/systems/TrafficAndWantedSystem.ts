import * as THREE from 'three';
import { CityWorld } from '../world/CityWorld';
import { Vehicle } from '../entities/Vehicle';
import { NPC } from '../entities/NPC';
import { VFXSystem } from '../effects/VFXSystem';
import { VehicleCategory } from '../types';

const CIVILIAN_CAR_TYPES: VehicleCategory[] = ['sedan', 'muscle', 'suv', 'supercar'];
const CAR_COLORS = [0xff2e93, 0x00bbf9, 0xff9f1c, 0xf8f9fa, 0x7209b7, 0x06d6a0, 0xef233c, 0x2b2d42];

export class TrafficAndWantedSystem {
  public scene: THREE.Scene;
  public world: CityWorld;
  public vehicles: Vehicle[] = [];
  public npcs: NPC[] = [];

  public wantedLevel = 0;
  private wantedHeat = 0;
  private cooldownTimer = 0;
  private policeSpawnTimer = 0;

  constructor(scene: THREE.Scene, world: CityWorld) {
    this.scene = scene;
    this.world = world;
    this.spawnInitialWorldEntities();
  }

  private spawnInitialWorldEntities(): void {
    // Signature parked Hero Vehicles near Vice Beach & Pier
    const heroSupercar = this.spawnVehicle('supercar', new THREE.Vector3(244, 0, -10), 0, 0xff2e93);
    heroSupercar.nitro = 100;
    heroSupercar.aiDir = 0;

    const heroMuscle = this.spawnVehicle('muscle', new THREE.Vector3(244, 0, -34), 0, 0xff7b29);
    heroMuscle.aiDir = 0;

    // Docked Speedboats along Vice Pier!
    const boat1 = this.spawnVehicle('speedboat', new THREE.Vector3(368, -0.6, -28), Math.PI * 0.5);
    boat1.aiDir = 0;
    const boat2 = this.spawnVehicle('speedboat', new THREE.Vector3(352, -0.6, -52), 0);
    boat2.aiDir = 0;

    // Ambient cruising traffic on the road grid
    const roads = this.world.roadCoords;
    for (let i = 0; i < 18; i++) {
      const cat = CIVILIAN_CAR_TYPES[i % CIVILIAN_CAR_TYPES.length];
      const col = CAR_COLORS[i % CAR_COLORS.length];
      const alongZ = i % 2 === 0;
      const roadCoord = roads[1 + (i % (roads.length - 2))];
      const posAlong = -200 + ((i * 37) % 400);
      const dir = i % 4 < 2 ? 1 : -1;
      const laneOffset = dir * 4.5;

      const pos = alongZ
        ? new THREE.Vector3(roadCoord + laneOffset, 0, posAlong)
        : new THREE.Vector3(posAlong, 0, roadCoord - laneOffset);
      const heading = alongZ ? (dir > 0 ? 0 : Math.PI) : dir > 0 ? Math.PI * 0.5 : -Math.PI * 0.5;

      const v = this.spawnVehicle(cat, pos, heading, col);
      v.aiAxis = alongZ ? 'z' : 'x';
      v.aiDir = dir;
    }

    // Ambient pedestrians along Ocean Drive & Downtown sidewalks
    for (let i = 0; i < 30; i++) {
      const onBeachWalk = i < 14;
      const px = onBeachWalk ? 252 + (Math.random() - 0.5) * 8 : roads[i % roads.length] + 13.5;
      const pz = -210 + ((i * 29) % 420);
      this.spawnNPC('civilian', new THREE.Vector3(px, 0, pz));
    }
  }

  spawnVehicle(
    cat: VehicleCategory,
    pos: THREE.Vector3,
    heading = 0,
    customColor?: number
  ): Vehicle {
    const v = new Vehicle(cat, customColor);
    v.position.copy(pos);
    v.heading = heading;
    v.mesh.position.copy(pos);
    v.mesh.rotation.y = heading;
    this.scene.add(v.mesh);
    this.vehicles.push(v);
    return v;
  }

  spawnNPC(role: 'civilian' | 'gang' | 'police', pos: THREE.Vector3): NPC {
    const npc = new NPC(role, pos);
    this.scene.add(npc.rig.root);
    this.npcs.push(npc);
    return npc;
  }

  addCrimeHeat(points: number): void {
    this.wantedHeat = Math.min(500, this.wantedHeat + points);
    this.cooldownTimer = 22; // seconds without crime to begin losing stars

    if (this.wantedHeat >= 380) this.wantedLevel = 5;
    else if (this.wantedHeat >= 260) this.wantedLevel = 4;
    else if (this.wantedHeat >= 155) this.wantedLevel = 3;
    else if (this.wantedHeat >= 75) this.wantedLevel = 2;
    else if (this.wantedHeat >= 25) this.wantedLevel = 1;
  }

  clearWanted(): void {
    this.wantedLevel = 0;
    this.wantedHeat = 0;
    this.cooldownTimer = 0;
  }

  alertNearbyCivilians(origin: THREE.Vector3, radius = 38): void {
    for (const npc of this.npcs) {
      if (!npc.dead && npc.position.distanceTo(origin) < radius) {
        npc.alertPanic();
      }
    }
  }

  getClosestPoliceDistance(playerPos: THREE.Vector3): number | null {
    let best = Infinity;
    for (const v of this.vehicles) {
      if (v.isPolice && !v.destroyed && v.sirenOn) {
        const d = v.position.distanceTo(playerPos);
        if (d < best) best = d;
      }
    }
    return best < Infinity ? best : null;
  }

  update(
    dt: number,
    playerPos: THREE.Vector3,
    playerVehicle: Vehicle | null,
    vfx: VFXSystem,
    callbacks: {
      onPlayerShot: (dmg: number) => void;
      onVehicleExplode: (v: Vehicle) => void;
      onNPCKilled: (npc: NPC) => void;
      onVehicleCrashSound: (intensity: number) => void;
    }
  ): void {
    // Wanted cooldown decay when out of sight
    if (this.wantedLevel > 0) {
      const closestCop = this.getClosestPoliceDistance(playerPos);
      if (closestCop === null || closestCop > 75) {
        this.cooldownTimer -= dt;
        if (this.cooldownTimer <= 0) {
          this.wantedLevel = Math.max(0, this.wantedLevel - 1);
          this.wantedHeat = this.wantedLevel * 70;
          this.cooldownTimer = 14;
        }
      }

      // Dynamic LCPD Police Cruiser & Officer Spawning
      this.policeSpawnTimer -= dt;
      const activePoliceCars = this.vehicles.filter(
        (v) => v.isPolice && !v.destroyed && !v.isPlayerDriven
      ).length;
      const desiredPoliceCars = Math.min(5, this.wantedLevel);

      if (this.policeSpawnTimer <= 0 && activePoliceCars < desiredPoliceCars) {
        this.policeSpawnTimer = 4.5;
        this.spawnPoliceInterceptorNear(playerPos);
      }
    }

    // Update AI Vehicles
    for (let i = 0; i < this.vehicles.length; i++) {
      const v = this.vehicles[i];
      if (v === playerVehicle) continue;

      if (v.destroyed) {
        v.updatePhysics(dt, { throttle: 0, steer: 0, handbrake: false, nitro: false }, this.world, vfx);
        continue;
      }

      if (v.spec.category === 'speedboat') {
        v.updatePhysics(dt, { throttle: 0, steer: 0, handbrake: false, nitro: false }, this.world, vfx);
        continue;
      }

      // Police Pursuit AI
      if (v.isPolice && this.wantedLevel > 0) {
        v.sirenOn = true;
        const toTarget = new THREE.Vector3().subVectors(playerPos, v.position);
        const dist = toTarget.length();
        const desiredYaw = Math.atan2(toTarget.x, toTarget.z);
        let diff = desiredYaw - v.heading;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;

        const steer = THREE.MathUtils.clamp(diff * 1.8, -1, 1);
        const throttle = dist > 9 ? 0.92 : -0.3;

        // Deploy foot officer when close
        if (dist < 16 && v.aiCooldown <= 0) {
          v.aiCooldown = 18;
          const activePoliceFoot = this.npcs.filter((n) => n.role === 'police' && !n.dead).length;
          if (activePoliceFoot < this.wantedLevel * 2 + 1) {
            const side = v.position.clone().add(new THREE.Vector3(2.4, 0, 0));
            this.spawnNPC('police', side);
          }
        }
        v.aiCooldown = Math.max(0, v.aiCooldown - dt);

        v.updatePhysics(dt, { throttle, steer, handbrake: false, nitro: false }, this.world, vfx);
      } else if (!v.isMissionTarget && Math.abs(v.aiDir) > 0 && v.position.x < 248) {
        // Civilian lane cruising AI
        let blocked = false;
        const fwd = new THREE.Vector3(Math.sin(v.heading), 0, Math.cos(v.heading));
        const probe = v.position.clone().addScaledVector(fwd, 9.5);

        if (probe.distanceTo(playerPos) < 6.5) blocked = true;
        for (const other of this.vehicles) {
          if (other !== v && other.position.distanceTo(probe) < 6.5) {
            blocked = true;
            break;
          }
        }

        // Turn or wrap around city perimeter
        if (Math.abs(v.position.x) > 246 || Math.abs(v.position.z) > 246) {
          v.heading += Math.PI;
          v.aiDir *= -1;
          v.position.x = THREE.MathUtils.clamp(v.position.x, -244, 244);
          v.position.z = THREE.MathUtils.clamp(v.position.z, -244, 244);
        }

        v.updatePhysics(
          dt,
          { throttle: blocked ? -0.6 : 0.36, steer: 0, handbrake: false, nitro: false },
          this.world,
          vfx
        );
      } else {
        // Parked vehicle
        v.updatePhysics(dt, { throttle: 0, steer: 0, handbrake: true, nitro: false }, this.world, vfx);
      }
    }

    // Vehicle-to-Vehicle Collisions
    for (let i = 0; i < this.vehicles.length; i++) {
      for (let j = i + 1; j < this.vehicles.length; j++) {
        const a = this.vehicles[i];
        const b = this.vehicles[j];
        const minDist = (a.spec.width + b.spec.width) * 0.72;
        const delta = new THREE.Vector3().subVectors(a.position, b.position);
        delta.y = 0;
        const d = delta.length();
        if (d > 0.001 && d < minDist) {
          const push = (minDist - d) * 0.5;
          delta.normalize();
          a.position.addScaledVector(delta, push);
          b.position.addScaledVector(delta, -push);

          const relVel = new THREE.Vector3().subVectors(a.velocity, b.velocity).length();
          if (relVel > 7) {
            const avgVel = new THREE.Vector3().addVectors(a.velocity, b.velocity).multiplyScalar(0.45);
            a.velocity.copy(avgVel).addScaledVector(delta, relVel * 0.25);
            b.velocity.copy(avgVel).addScaledVector(delta, -relVel * 0.25);
            vfx.spawnImpactSparks(
              a.position.clone().lerp(b.position, 0.5).add(new THREE.Vector3(0, 0.6, 0)),
              0xffb703,
              6
            );

            if (a === playerVehicle || b === playerVehicle) {
              callbacks.onVehicleCrashSound(Math.min(1, relVel / 25));
              if ((a.isPolice || b.isPolice) && relVel > 10) {
                this.addCrimeHeat(35);
              }
            }
            a.takeDamage(relVel * 1.1, vfx, callbacks.onVehicleExplode);
            b.takeDamage(relVel * 1.1, vfx, callbacks.onVehicleExplode);
          }
        }
      }
    }

    // Vehicle-to-Pedestrian roadkill collisions & NPC AI updates
    for (let i = this.npcs.length - 1; i >= 0; i--) {
      const npc = this.npcs[i];
      npc.update(dt, playerPos, this.wantedLevel, this.world, vfx, callbacks.onPlayerShot);

      if (npc.dead) {
        if (npc.deadTimer <= 0) {
          this.scene.remove(npc.rig.root);
          // Respawn civilian elsewhere to keep city alive
          if (npc.role === 'civilian') {
            const rx = this.world.roadCoords[Math.floor(Math.random() * this.world.roadCoords.length)] + 13;
            const rz = (Math.random() - 0.5) * 400;
            this.spawnNPC('civilian', new THREE.Vector3(rx, 0, rz));
          }
          this.npcs.splice(i, 1);
        }
        continue;
      }

      // Check high-speed vehicle hit on NPC
      for (const v of this.vehicles) {
        if (v.velocity.lengthSq() > 36 && v.position.distanceTo(npc.position) < 2.1) {
          if (v === playerVehicle) {
            this.addCrimeHeat(npc.role === 'police' ? 95 : 40);
            callbacks.onVehicleCrashSound(0.6);
          }
          npc.takeDamage(140, vfx, callbacks.onNPCKilled);
          break;
        }
      }
    }
  }

  private spawnPoliceInterceptorNear(playerPos: THREE.Vector3): void {
    const roads = this.world.roadCoords;
    let bestPos: THREE.Vector3 | null = null;
    let bestDist = Infinity;

    for (let attempt = 0; attempt < 12; attempt++) {
      const rx = roads[Math.floor(Math.random() * roads.length)];
      const rz = -220 + Math.random() * 440;
      const cand = new THREE.Vector3(rx, 0, rz);
      const d = cand.distanceTo(playerPos);
      if (d > 58 && d < 135 && d < bestDist) {
        bestDist = d;
        bestPos = cand;
      }
    }

    if (bestPos) {
      const heading = Math.atan2(playerPos.x - bestPos.x, playerPos.z - bestPos.z);
      const cop = this.spawnVehicle('police', bestPos, heading);
      cop.sirenOn = true;
    }
  }
}
