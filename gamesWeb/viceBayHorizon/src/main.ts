import * as THREE from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';

import { ProtagonistId, QualityPreset } from './types';
import { InputManager } from './core/InputManager';
import { SoundEngine } from './audio/SoundEngine';
import { VFXSystem } from './effects/VFXSystem';
import { CityWorld } from './world/CityWorld';
import { PlayerController } from './entities/PlayerController';
import { Vehicle } from './entities/Vehicle';
import { TrafficAndWantedSystem } from './systems/TrafficAndWantedSystem';
import { MissionSystem } from './systems/MissionSystem';
import { HUDAndMinimap } from './ui/HUDAndMinimap';

class ViceBayHorizonGame {
  private container: HTMLElement;
  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private composer: EffectComposer;
  private bloomPass: UnrealBloomPass;

  private input: InputManager;
  private sound: SoundEngine;
  private vfx: VFXSystem;
  private world: CityWorld;
  private player: PlayerController;
  private traffic: TrafficAndWantedSystem;
  private missions: MissionSystem;
  private hud: HUDAndMinimap;

  private currentVehicle: Vehicle | null = null;
  private quality: QualityPreset = innerWidth < 960 || devicePixelRatio > 1.8 ? 'medium' : 'ultra';
  private running = false;
  private wastedTimer = 0;
  private cameraShake = 0;
  private camPosSmooth = new THREE.Vector3(252, 4, -20);
  private camLookSmooth = new THREE.Vector3(246, 1.5, -20);
  private clock = new THREE.Clock();

  constructor() {
    this.container = document.getElementById('game-container')!;

    this.renderer = new THREE.WebGLRenderer({
      antialias: true,
      powerPreference: 'high-performance'
    });
    this.renderer.setSize(window.innerWidth, window.innerHeight);
    this.renderer.setPixelRatio(this.pixelRatio());
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.12;
    this.container.appendChild(this.renderer.domElement);

    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(
      62,
      window.innerWidth / window.innerHeight,
      0.2,
      1600
    );

    // HDR Post-Processing Pipeline (RenderPass -> UnrealBloom -> ACES Output)
    this.composer = new EffectComposer(this.renderer);
    this.composer.addPass(new RenderPass(this.scene, this.camera));
    this.bloomPass = new UnrealBloomPass(
      new THREE.Vector2(window.innerWidth, window.innerHeight),
      0.42, // strength
      0.55, // radius
      0.82  // threshold
    );
    this.composer.addPass(this.bloomPass);
    this.composer.addPass(new OutputPass());

    this.input = new InputManager(this.container);
    this.sound = new SoundEngine();
    this.vfx = new VFXSystem(this.scene);
    this.world = new CityWorld(this.scene);
    this.player = new PlayerController(this.scene);
    this.traffic = new TrafficAndWantedSystem(this.scene, this.world);
    this.missions = new MissionSystem(this.scene, this.traffic);
    this.hud = new HUDAndMinimap();

    this.bindMenuAndPhoneUI();
    this.applyQualityPreset();
    document.querySelectorAll<HTMLElement>('.q-btn').forEach(button =>
      button.classList.toggle('active', button.dataset.quality === this.quality));
    window.addEventListener('resize', () => this.onResize());

    // Render live background preview behind Start Menu immediately
    this.updateCamera(0.016);
    this.animate();
  }

  private bindMenuAndPhoneUI(): void {
    // Character cards
    const charCards = document.querySelectorAll('.char-card');
    charCards.forEach((card) => {
      card.addEventListener('click', () => {
        charCards.forEach((c) => c.classList.remove('active'));
        card.classList.add('active');
        const id = (card as HTMLElement).dataset.char as ProtagonistId;
        this.player.setProtagonist(id);
      });
    });

    // Quality toggle
    const qBtns = document.querySelectorAll('.q-btn');
    qBtns.forEach((btn) => {
      btn.addEventListener('click', () => {
        qBtns.forEach((b) => b.classList.remove('active'));
        btn.classList.add('active');
        this.quality = (btn as HTMLElement).dataset.quality as QualityPreset;
        this.applyQualityPreset();
      });
    });

    // Play Button
    document.getElementById('btn-play')!.addEventListener('click', () => {
      this.sound.init();
      document.getElementById('start-screen')!.classList.add('hidden');
      document.getElementById('hud')!.classList.remove('hidden');
      this.player.camYaw = 0.11;
      this.updateCamera(0.1);
      this.running = true;
      Promise.resolve(this.container.requestPointerLock?.()).catch(() => {});
    });

    // Pulse Smartphone Buttons
    document.querySelectorAll('.phone-btn').forEach((btn) => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        const action = (btn as HTMLElement).dataset.action;
        this.handlePhoneAction(action || '');
      });
    });
  }

  private pixelRatio(): number {
    const high = this.quality === 'ultra';
    const budget = high ? 2500000 : 1450000;
    return Math.min(devicePixelRatio, high ? 1.6 : 1, Math.sqrt(budget / Math.max(1, innerWidth * innerHeight)));
  }

  private applyQualityPreset(): void {
    this.bloomPass.enabled = this.renderer.shadowMap.enabled = this.quality === 'ultra';
    this.onResize();
  }

  private sprint = { remaining:45, distance:0, result:0, best:0 };
  private odometer = document.createElement('output');

  private updateSprint(dt: number): void {
    const run = this.sprint;
    if (!this.odometer.isConnected) {
      document.getElementById('hud')!.append(this.odometer);
      this.odometer.style.cssText = 'position:fixed;bottom:6%;left:50%;transform:translateX(-50%);padding:7px 16px;background:#081125d9;color:#94f8fc;font:14px system-ui;pointer-events:none';
      try { run.best = Number(localStorage.getItem('bay.sprint')) || 0; } catch {}
    }
    if (run.result > 0) {
      run.result -= dt;
      return;
    }
    const car = this.currentVehicle;
    this.odometer.hidden = !car && run.distance === 0;
    if ((!car || Math.abs(car.speed) < 1) && run.remaining === 45) return;
    run.remaining -= dt;
    if (car) run.distance += Math.abs(car.speed) * dt;
    const meters = Math.floor(run.distance);
    const label = run.remaining > 0 ? '海湾冲刺 · ' + Math.ceil(run.remaining) + ' s' : '冲刺结束';
    if (run.remaining <= 0) {
      run.best = Math.max(run.best, meters);
      try { localStorage.setItem('bay.sprint', String(run.best)); } catch {}
      run.result = 5;
      run.remaining = 45;
      run.distance = 0;
    }
    this.odometer.textContent = label + '  /  ' + meters + ' m  ·  最佳 ' + run.best + ' m';
  }

  private handlePhoneAction(action: string): void {
    if (action === 'mission1') {
      this.missions.startMission('heist_car');
    } else if (action === 'mission2') {
      this.missions.startMission('cartel_raid');
    } else if (action === 'mission3') {
      this.missions.startMission('midnight_race');
    } else if (action === 'spawn-supercar') {
      if (this.player.cash >= 1000) {
        this.player.cash -= 1000;
        const spawnPos = this.player.position
          .clone()
          .add(new THREE.Vector3(-Math.sin(this.player.camYaw) * 5.5, 0, -Math.cos(this.player.camYaw) * 5.5));
        spawnPos.x = Math.min(spawnPos.x, this.world.beachStartX - 4);
        const ownedCar = this.traffic.spawnVehicle('supercar', spawnPos, this.player.camYaw + Math.PI, 0x00f0ff);
        ownedCar.aiDir = 0; // Player-owned vehicle: no police heat on entry
        this.sound.playPickup();
      }
    } else if (action === 'buy-weapons') {
      if (this.player.cash >= 800) {
        this.player.cash -= 800;
        this.player.refillAllWeaponsAndArmor();
        this.sound.playPickup();
      }
    } else if (action === 'clear-wanted') {
      if (this.player.cash >= 1500) {
        this.player.cash -= 1500;
        this.traffic.clearWanted();
        this.sound.playPickup();
      }
    }

    this.closePhoneAndLock();
  }

  private closePhoneAndLock(): void {
    this.hud.togglePhone(false);
    this.input.uiBlocking = false;
    Promise.resolve(this.container.requestPointerLock?.()).catch(() => {});
  }

  private onResize(): void {
    const w = window.innerWidth;
    const h = window.innerHeight;
    if (!w || !h) return;
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    const ratio = this.pixelRatio();
    if (ratio !== this.renderer.getPixelRatio()) {
      this.renderer.setPixelRatio(ratio);
      this.composer.setPixelRatio(ratio);
    }
    this.renderer.setSize(w, h);
    this.composer.setSize(w, h);
  }

  private findNearestVehicle(maxDist = 4.6): Vehicle | null {
    let best: Vehicle | null = null;
    let bestDist = maxDist;
    for (const v of this.traffic.vehicles) {
      if (v.destroyed) continue;
      const d = v.position.distanceTo(this.player.position);
      if (d < bestDist) {
        bestDist = d;
        best = v;
      }
    }
    return best;
  }

  private enterVehicle(v: Vehicle): void {
    this.currentVehicle = v;
    v.isPlayerDriven = true;
    v.enablePlayerSpotlight(true);
    this.player.inVehicle = true;
    this.player.setVisible(false);
    this.sound.setRadioActive(true);
    const st = this.sound.getCurrentStation();
    this.hud.showRadioToast(st.name, st.track);

    if (v.isPolice) {
      this.traffic.addCrimeHeat(85);
    } else if (!v.isMissionTarget && Math.abs(v.aiDir) > 0) {
      // Hijacking moving traffic car attracts police if witnesses around
      this.traffic.addCrimeHeat(28);
      this.traffic.alertNearbyCivilians(v.position, 25);
    }
  }

  private exitVehicle(): void {
    if (!this.currentVehicle) return;
    const v = this.currentVehicle;
    v.isPlayerDriven = false;
    v.enablePlayerSpotlight(false);

    const side = new THREE.Vector3(Math.cos(v.heading), 0, -Math.sin(v.heading));
    this.player.position.copy(v.position).addScaledVector(side, -v.spec.width * 0.9);
    if (v.spec.category === 'speedboat' && this.player.position.x > 325 && Math.abs(this.player.position.z + 40) < 15) {
      // Hop onto Vice Pier deck if docked next to it
      this.player.position.set(355, 1.7, -40);
    } else {
      this.player.position.y = Math.max(0, v.position.y);
    }

    this.currentVehicle = null;
    this.player.inVehicle = false;
    this.player.setVisible(true);
    this.sound.setRadioActive(false);
  }

  private handleShooting(): void {
    if (this.currentVehicle || this.player.reloadTimer > 0) return;
    if (!this.input.mouseDownLeft || this.player.fireCooldown > 0) return;

    const weapon = this.player.currentWeapon;
    if (!weapon.infinite && weapon.ammo <= 0) {
      this.player.startReload();
      return;
    }

    this.player.fireCooldown = 1 / weapon.fireRate;
    if (!weapon.infinite) weapon.ammo--;

    const accuracyBonus = this.player.protagonist === 'mira' ? 0.78 : 1.0;

    // Melee punch
    if (weapon.id === 'fist') {
      this.sound.playCrash(0.35);
      for (const npc of this.traffic.npcs) {
        if (!npc.dead && npc.position.distanceTo(this.player.position) < weapon.range) {
          npc.takeDamage(weapon.damage, this.vfx, (k) => this.onNPCKilled(k));
          this.hud.triggerHitmarker();
          this.traffic.addCrimeHeat(20);
          break;
        }
      }
      return;
    }

    // Gunfire
    this.sound.playGunshot(weapon.id === 'shotgun' || weapon.id === 'rpg');
    this.player.recoilPitch += weapon.recoil;
    this.cameraShake = Math.max(this.cameraShake, weapon.explosive ? 0.45 : 0.08);
    this.traffic.alertNearbyCivilians(this.player.position, 42);

    const muzzlePos = this.player.position
      .clone()
      .add(new THREE.Vector3(0, 1.38, 0))
      .add(new THREE.Vector3(-Math.sin(this.player.camYaw) * 0.45, 0, -Math.cos(this.player.camYaw) * 0.45));

    for (let p = 0; p < weapon.pellets; p++) {
      const spread = weapon.spread * (this.player.isAiming ? 0.45 : 1.0) * accuracyBonus;
      const rayDir = new THREE.Vector3();
      this.camera.getWorldDirection(rayDir);
      rayDir.x += (Math.random() - 0.5) * spread;
      rayDir.y += (Math.random() - 0.5) * spread;
      rayDir.z += (Math.random() - 0.5) * spread;
      rayDir.normalize();

      const camOrigin = this.camera.position.clone();
      let hitDist = this.world.raycastBuildings(camOrigin, rayDir, weapon.range);
      let hitNPC = null;
      let hitVeh: Vehicle | null = null;

      // Test NPC hit capsules
      for (const npc of this.traffic.npcs) {
        if (npc.dead) continue;
        const center = npc.position.clone().add(new THREE.Vector3(0, 1.05, 0));
        const toCenter = new THREE.Vector3().subVectors(center, camOrigin);
        const proj = toCenter.dot(rayDir);
        if (proj > 1.5 && proj < hitDist) {
          const perpSq = toCenter.lengthSq() - proj * proj;
          if (perpSq < 0.62 * 0.62) {
            hitDist = proj;
            hitNPC = npc;
            hitVeh = null;
          }
        }
      }

      // Test Vehicles
      for (const v of this.traffic.vehicles) {
        const center = v.position.clone().add(new THREE.Vector3(0, 0.85, 0));
        const toCenter = new THREE.Vector3().subVectors(center, camOrigin);
        const proj = toCenter.dot(rayDir);
        const rad = v.spec.width * 0.85;
        if (proj > 2 && proj < hitDist) {
          const perpSq = toCenter.lengthSq() - proj * proj;
          if (perpSq < rad * rad) {
            hitDist = proj;
            hitVeh = v;
            hitNPC = null;
          }
        }
      }

      const impactPoint = camOrigin.clone().addScaledVector(rayDir, hitDist);
      this.vfx.spawnTracer(muzzlePos, impactPoint, weapon.explosive ? 0xff6b35 : 0xffe699);

      if (weapon.explosive) {
        this.triggerAreaExplosion(impactPoint, 11.5, weapon.damage);
      } else if (hitNPC) {
        const dmg = weapon.damage * (this.player.protagonist === 'mira' ? 1.2 : 1.0);
        hitNPC.takeDamage(dmg, this.vfx, (k) => this.onNPCKilled(k));
        this.hud.triggerHitmarker();
        this.traffic.addCrimeHeat(hitNPC.role === 'police' ? 75 : 30);
      } else if (hitVeh) {
        this.vfx.spawnImpactSparks(impactPoint, 0xffbe55, 5);
        this.hud.triggerHitmarker();
        hitVeh.takeDamage(weapon.damage, this.vfx, (ev) => this.onVehicleExplode(ev));
        if (hitVeh.isPolice) this.traffic.addCrimeHeat(55);
      } else if (hitDist < weapon.range - 0.1) {
        this.vfx.spawnImpactSparks(impactPoint, 0xffe099, 4);
      }
    }

    if (!weapon.infinite && weapon.ammo === 0 && weapon.reserveAmmo > 0) {
      this.player.startReload();
    }
  }

  private triggerAreaExplosion(center: THREE.Vector3, radius: number, baseDamage: number): void {
    this.vfx.spawnExplosion(center);
    this.sound.playExplosion();
    this.cameraShake = 0.75;
    this.traffic.addCrimeHeat(80);
    this.traffic.alertNearbyCivilians(center, 65);

    for (const npc of this.traffic.npcs) {
      if (npc.dead) continue;
      const d = npc.position.distanceTo(center);
      if (d < radius) {
        npc.takeDamage(baseDamage * (1 - d / radius), this.vfx, (k) => this.onNPCKilled(k));
        this.hud.triggerHitmarker();
      }
    }

    for (const v of this.traffic.vehicles) {
      if (v.destroyed) continue;
      const d = v.position.distanceTo(center);
      if (d < radius) {
        v.takeDamage(baseDamage * (1.1 - d / radius), this.vfx, (ev) => this.onVehicleExplode(ev));
      }
    }

    const playerDist = this.player.position.distanceTo(center);
    if (playerDist < radius * 0.75) {
      this.damagePlayer((baseDamage * 0.35) * (1 - playerDist / radius));
    }
  }

  private onVehicleExplode(v: Vehicle): void {
    this.sound.playExplosion();
    this.cameraShake = 0.7;
    if (v === this.currentVehicle) {
      this.exitVehicle();
      this.damagePlayer(55);
    }
  }

  private onNPCKilled(npc: { role: string; position: THREE.Vector3 }): void {
    // Drop cash reward
    const cashGain = npc.role === 'gang' ? 450 : npc.role === 'police' ? 200 : 85;
    this.player.cash += cashGain;
  }

  private damagePlayer(dmg: number): void {
    if (this.wastedTimer > 0) return;
    this.player.takeDamage(dmg);
    this.hud.triggerDamageFlash();

    if (this.player.health <= 0) {
      if (this.currentVehicle) this.exitVehicle();
      this.wastedTimer = 3.4;
      this.hud.showWastedBanner(true, '你在罪恶湾倒下了 · 圣玛丽海滩医院急诊 -$500');
      if (this.missions.activeId !== 'none') {
        this.missions.failMission('主角重伤入院');
      }
    }
  }

  private respawnPlayer(): void {
    this.hud.showWastedBanner(false);
    this.player.health = this.player.maxHealth;
    this.player.armor = 50;
    this.player.cash = Math.max(0, this.player.cash - 500);
    this.player.position.set(246, 0, -20);
    this.player.velocity.set(0, 0, 0);
    this.traffic.clearWanted();
  }

  private checkPickups(): void {
    for (const p of this.world.pickups) {
      if (!p.active) continue;
      if (p.position.distanceTo(this.player.position) < 2.2) {
        p.active = false;
        p.mesh.visible = false;
        p.respawnTimer = 25;
        this.sound.playPickup();

        if (p.type === 'cash') this.player.cash += 1500;
        else if (p.type === 'health') this.player.health = this.player.maxHealth;
        else if (p.type === 'armor') this.player.armor = this.player.maxArmor;
      }
    }
  }

  private updateCamera(dt: number): void {
    if (this.currentVehicle) {
      const v = this.currentVehicle;
      // Allow subtle mouse orbit look around vehicle
      this.player.camYaw -= this.input.mouseDeltaX * 0.0022;
      this.player.camPitch = THREE.MathUtils.clamp(
        this.player.camPitch + this.input.mouseDeltaY * 0.0018,
        0.06,
        0.65
      );

      // Auto-align camera behind driving direction when moving
      if (Math.abs(v.speed) > 2.2 && Math.abs(this.input.mouseDeltaX) < 0.5) {
        const targetYaw = v.heading + Math.PI;
        let diff = targetYaw - this.player.camYaw;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;
        this.player.camYaw += diff * Math.min(1, dt * 3.8);
      }

      const speedNorm = THREE.MathUtils.clamp(Math.abs(v.speed) / 48, 0, 1);
      const dist = 7.4 + speedNorm * 2.4;
      const height = 2.65 + this.player.camPitch * 3.5;

      const desiredPos = new THREE.Vector3(
        v.position.x + Math.sin(this.player.camYaw) * dist,
        v.position.y + height,
        v.position.z + Math.cos(this.player.camYaw) * dist
      );

      this.camPosSmooth.lerp(desiredPos, Math.min(1, dt * 10));
      const lookTarget = v.position.clone().add(new THREE.Vector3(0, 1.15, 0));
      this.camLookSmooth.lerp(lookTarget, Math.min(1, dt * 14));

      // Dynamic high-speed FOV rush
      const targetFov = 62 + speedNorm * 15;
      this.camera.fov = THREE.MathUtils.lerp(this.camera.fov, targetFov, dt * 6);
      this.camera.updateProjectionMatrix();
    } else {
      // Over-the-Shoulder Third-Person Camera
      const ads = this.player.isAiming;
      const dist = ads ? 2.25 : 4.15;
      const shoulderOffset = ads ? 0.62 : 0.45;
      const pitch = this.player.camPitch - this.player.recoilPitch;

      const back = new THREE.Vector3(
        Math.sin(this.player.camYaw) * Math.cos(pitch),
        Math.sin(pitch),
        Math.cos(this.player.camYaw) * Math.cos(pitch)
      );
      const right = new THREE.Vector3(
        Math.cos(this.player.camYaw),
        0,
        -Math.sin(this.player.camYaw)
      );

      const pivot = this.player.position
        .clone()
        .add(new THREE.Vector3(0, 1.52, 0))
        .addScaledVector(right, shoulderOffset);

      // Prevent camera clipping through skyscrapers
      const clearDist = Math.min(
        dist,
        Math.max(0.9, this.world.raycastBuildings(pivot, back.clone().normalize(), dist) - 0.35)
      );

      const desiredPos = pivot.clone().addScaledVector(back, clearDist);
      this.camPosSmooth.lerp(desiredPos, Math.min(1, dt * 18));

      const aimLook = pivot.clone().addScaledVector(back, -16);
      this.camLookSmooth.lerp(aimLook, Math.min(1, dt * 22));

      const targetFov = ads ? 46 : 62;
      this.camera.fov = THREE.MathUtils.lerp(this.camera.fov, targetFov, dt * 10);
      this.camera.updateProjectionMatrix();
    }

    this.camera.position.copy(this.camPosSmooth);
    if (this.cameraShake > 0.001) {
      this.camera.position.x += (Math.random() - 0.5) * this.cameraShake;
      this.camera.position.y += (Math.random() - 0.5) * this.cameraShake;
      this.cameraShake = Math.max(0, this.cameraShake - dt * 2.2);
    }
    this.camera.lookAt(this.camLookSmooth);
  }

  private animate = (): void => {
    requestAnimationFrame(this.animate);
    const dt = Math.min(0.05, this.clock.getDelta());

    if (!this.running) {
      // Gentle cinematic showcase rotation on Title Screen
      this.player.camYaw += dt * 0.14;
      this.world.update(dt, this.player.position);
      this.updateCamera(dt);
      this.renderScene();
      return;
    }

    // Global hotkeys: Time of Day [T], Protagonist Switch [TAB], Pulse Phone [P]
    if (this.input.consumePress('KeyT')) {
      this.world.cycleTimePreset();
    }
    if (this.input.consumePress('Tab') && !this.currentVehicle) {
      this.player.toggleProtagonist();
      this.cameraShake = 0.16;
    }
    if (this.input.consumePress('KeyP')) {
      const opened = this.hud.togglePhone();
      this.input.uiBlocking = opened;
      if (opened) {
        document.exitPointerLock?.();
      } else {
        Promise.resolve(this.container.requestPointerLock?.()).catch(() => {});
      }
    }

    if (this.wastedTimer > 0) {
      this.wastedTimer -= dt;
      if (this.wastedTimer <= 0) this.respawnPlayer();
      this.vfx.update(dt);
      this.renderScene();
      this.input.endFrame();
      return;
    }

    const nearestVehicle = this.currentVehicle ? null : this.findNearestVehicle();

    // Enter / Exit vehicle [F]
    if (this.input.consumePress('KeyF')) {
      if (this.currentVehicle) {
        this.exitVehicle();
      } else if (nearestVehicle) {
        this.enterVehicle(nearestVehicle);
      }
    }

    if (this.currentVehicle) {
      // Driving controls
      let throttle = 0;
      let steer = 0;
      if (this.input.isDown('KeyW') || this.input.isDown('ArrowUp')) throttle += 1;
      if (this.input.isDown('KeyS') || this.input.isDown('ArrowDown')) throttle -= 1;
      if (this.input.isDown('KeyA') || this.input.isDown('ArrowLeft')) steer += 1;
      if (this.input.isDown('KeyD') || this.input.isDown('ArrowRight')) steer -= 1;
      const handbrake = this.input.isDown('Space');
      const nitro = this.input.isDown('ShiftLeft');

      if (this.input.consumePress('KeyR')) {
        const st = this.sound.nextStation();
        this.hud.showRadioToast(st.name, st.track);
      }
      if (this.input.consumePress('KeyH')) {
        this.currentVehicle.headlightsOn = !this.currentVehicle.headlightsOn;
        if (this.currentVehicle.isPolice) {
          this.currentVehicle.sirenOn = !this.currentVehicle.sirenOn;
        }
      }

      this.currentVehicle.updateDraft(dt,this.traffic.vehicles,throttle>0&&!handbrake&&!nitro);
      const nicoBonus = this.player.protagonist === 'nico' ? 1.16 : 1.0;
      const wallImpact = this.currentVehicle.updatePhysics(
        dt,
        { throttle, steer, handbrake, nitro },
        this.world,
        this.vfx,
        nicoBonus
      );
      if (wallImpact > 9) {
        this.sound.playCrash(Math.min(1, wallImpact / 30));
        this.cameraShake = Math.min(0.45, wallImpact * 0.015);
        this.currentVehicle.takeDamage(wallImpact * 0.85, this.vfx, (ev) => this.onVehicleExplode(ev));
      }
      this.player.position.copy(this.currentVehicle.position);
    } else {
      this.player.updateOnFoot(dt, this.input, this.world);
      this.handleShooting();
    }

    this.checkPickups();
    if (!this.input.uiBlocking) this.updateSprint(dt);

    this.traffic.update(dt, this.player.position, this.currentVehicle, this.vfx, {
      onPlayerShot: (dmg) => this.damagePlayer(dmg),
      onVehicleExplode: (v) => this.onVehicleExplode(v),
      onNPCKilled: (npc) => this.onNPCKilled(npc),
      onVehicleCrashSound: (inten) => {
        this.sound.playCrash(inten);
        this.cameraShake = Math.max(this.cameraShake, inten * 0.35);
      }
    });

    this.missions.update(dt, this.player, this.currentVehicle, (title, reward) => {
      this.sound.playPickup();
      this.hud.showMissionPassed(title, reward);
    });

    this.world.update(dt, this.player.position);
    this.vfx.update(dt);
    this.updateCamera(dt);

    const speedRatio = this.currentVehicle
      ? Math.min(1.2, Math.abs(this.currentVehicle.speed) / this.currentVehicle.spec.maxSpeed)
      : 0;
    this.sound.update(
      dt,
      this.currentVehicle !== null,
      speedRatio,
      this.currentVehicle !== null && this.input.isDown('ShiftLeft'),
      this.traffic.getClosestPoliceDistance(this.player.position)
    );

    const mapYaw = this.currentVehicle
      ? -(this.player.camYaw + Math.PI)
      : -(this.player.camYaw + Math.PI);

    this.hud.update(
      dt,
      this.world,
      this.player,
      this.currentVehicle,
      nearestVehicle,
      this.traffic,
      this.missions,
      mapYaw
    );

    this.renderScene();
    this.input.endFrame();
  };

  private renderScene(): void {
    if (this.quality === 'ultra') {
      this.composer.render();
    } else {
      this.renderer.render(this.scene, this.camera);
    }
  }
}

window.addEventListener('DOMContentLoaded', () => {
  if (!document.createElement('canvas').getContext('webgl2')) {
    document.getElementById('btn-play')!.textContent = '此游戏需要 WebGL 2，请开启硬件加速';
    return;
  }
  new ViceBayHorizonGame();
});
