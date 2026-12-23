import * as THREE from 'three';
import { CityWorld } from '../world/CityWorld';
import { PlayerController } from '../entities/PlayerController';
import { TrafficAndWantedSystem } from '../systems/TrafficAndWantedSystem';
import { MissionSystem } from '../systems/MissionSystem';
import { Vehicle } from '../entities/Vehicle';

export class HUDAndMinimap {
  private mapCanvas: HTMLCanvasElement;
  private mapCtx: CanvasRenderingContext2D;

  private elCash = document.getElementById('hud-cash')!;
  private elClock = document.getElementById('hud-clock')!;
  private elFps = document.getElementById('hud-fps')!;
  private elCharBadge = document.getElementById('hud-char-badge')!;
  private elWeaponName = document.getElementById('hud-weapon-name')!;
  private elWeaponAmmo = document.getElementById('hud-weapon-ammo')!;
  private elHealth = document.getElementById('bar-health')!;
  private elArmor = document.getElementById('bar-armor')!;
  private elStamina = document.getElementById('bar-stamina')!;
  private elSpeedBox = document.getElementById('speedometer')!;
  private elSpeedVal = document.getElementById('speed-val')!;
  private elSpeedGear = document.getElementById('speed-gear')!;
  private elSpeedVeh = document.getElementById('speed-veh-name')!;
  private elNitro = document.getElementById('bar-nitro')!;
  private elPrompt = document.getElementById('interact-prompt')!;
  private elMtTitle = document.getElementById('mt-title')!;
  private elMtDesc = document.getElementById('mt-desc')!;
  private elMtTimer = document.getElementById('mt-timer')!;
  private elGpsDist = document.getElementById('minimap-dist')!;
  private elCrosshair = document.getElementById('crosshair')!;
  private elHitmarker = document.getElementById('hitmarker')!;
  private elPoliceVig = document.getElementById('police-vignette')!;
  private elDamageVig = document.getElementById('damage-vignette')!;
  private elPhone = document.getElementById('smartphone')!;
  private elPhoneTime = document.getElementById('phone-time')!;
  private stars: HTMLElement[];

  private hitmarkerTimer = 0;
  private damageFlash = 0;
  private currentDistrict = '';
  private fpsAccum = 0;
  private fpsFrames = 0;

  constructor() {
    this.mapCanvas = document.getElementById('minimap-canvas') as HTMLCanvasElement;
    this.mapCtx = this.mapCanvas.getContext('2d')!;
    this.stars = Array.from(document.querySelectorAll('#hud-wanted .star'));
  }

  triggerHitmarker(): void {
    this.hitmarkerTimer = 0.14;
    this.elHitmarker.classList.remove('hidden');
  }

  triggerDamageFlash(): void {
    this.damageFlash = 0.75;
  }

  showRadioToast(stationName: string, track: string): void {
    const toast = document.getElementById('radio-toast')!;
    document.getElementById('radio-name')!.textContent = stationName;
    document.getElementById('radio-track')!.textContent = track;
    toast.classList.remove('hidden');
    window.clearTimeout((toast as unknown as { _t: number })._t);
    (toast as unknown as { _t: number })._t = window.setTimeout(() => {
      toast.classList.add('hidden');
    }, 2800);
  }

  showMissionPassed(title: string, reward: number): void {
    const banner = document.getElementById('mission-banner')!;
    document.getElementById('mb-title')!.textContent = title;
    document.getElementById('mb-reward')!.textContent = `RESPECT + · +$${reward.toLocaleString()}`;
    banner.classList.remove('hidden');
    setTimeout(() => banner.classList.add('hidden'), 4000);
  }

  showWastedBanner(show: boolean, subText?: string): void {
    const b = document.getElementById('status-banner')!;
    if (subText) document.getElementById('status-sub')!.textContent = subText;
    b.classList.toggle('hidden', !show);
  }

  togglePhone(force?: boolean): boolean {
    const open = force !== undefined ? force : this.elPhone.classList.contains('hidden');
    this.elPhone.classList.toggle('hidden', !open);
    return open;
  }

  update(
    dt: number,
    world: CityWorld,
    player: PlayerController,
    currentVehicle: Vehicle | null,
    nearestInteractable: Vehicle | null,
    traffic: TrafficAndWantedSystem,
    missions: MissionSystem,
    cameraYaw: number
  ): void {
    // FPS counter
    this.fpsAccum += dt;
    this.fpsFrames++;
    if (this.fpsAccum >= 0.5) {
      const fps = Math.round(this.fpsFrames / this.fpsAccum);
      this.elFps.textContent = `${fps} FPS`;
      this.fpsAccum = 0;
      this.fpsFrames = 0;
    }

    // Clock
    const hrs = Math.floor(world.timeOfDay);
    const mins = Math.floor((world.timeOfDay % 1) * 60);
    const timeStr = `${String(hrs).padStart(2, '0')}:${String(mins).padStart(2, '0')}`;
    this.elClock.textContent = timeStr;
    this.elPhoneTime.textContent = timeStr;

    // Protagonist & Cash
    this.elCharBadge.textContent = player.protagonist.toUpperCase();
    this.elCharBadge.style.background =
      player.protagonist === 'mira'
        ? 'linear-gradient(90deg, #ff2e93, #ff7a33)'
        : 'linear-gradient(90deg, #00b4d8, #5b2cff)';
    this.elCash.textContent = `$${Math.floor(player.cash).toLocaleString()}`;

    // Wanted stars & police red/blue screen edge pulse
    this.stars.forEach((s, idx) => {
      s.classList.toggle('active', idx < traffic.wantedLevel);
    });
    this.elPoliceVig.classList.toggle('active', traffic.wantedLevel > 0);

    // Weapon display
    const w = player.currentWeapon;
    this.elWeaponName.textContent = player.reloadTimer > 0 ? `${w.name} [RELOADING]` : w.name;
    this.elWeaponAmmo.textContent = w.infinite ? '∞' : `${w.ammo} / ${w.reserveAmmo}`;

    // Health / Armor / Stamina bars
    this.elHealth.style.width = `${(player.health / player.maxHealth) * 100}%`;
    this.elArmor.style.width = `${(player.armor / player.maxArmor) * 100}%`;
    this.elStamina.style.width = `${player.stamina}%`;

    // Crosshair & Hitmarker
    this.elCrosshair.classList.toggle('ads', player.isAiming);
    this.elCrosshair.classList.toggle('hidden', currentVehicle !== null);
    if (this.hitmarkerTimer > 0) {
      this.hitmarkerTimer -= dt;
      if (this.hitmarkerTimer <= 0) this.elHitmarker.classList.add('hidden');
    }

    // Damage vignette
    if (this.damageFlash > 0) {
      this.damageFlash = Math.max(0, this.damageFlash - dt * 1.8);
      this.elDamageVig.style.boxShadow = `inset 0 0 115px rgba(255, 16, 68, ${this.damageFlash * 0.65})`;
    }

    // District discovery toast
    const distName = world.getDistrictName(player.position.x, player.position.z);
    if (distName !== this.currentDistrict) {
      this.currentDistrict = distName;
      const toast = document.getElementById('district-toast')!;
      document.getElementById('district-name')!.textContent = distName;
      toast.classList.remove('hidden');
      toast.style.animation = 'none';
      void toast.offsetWidth;
      toast.style.animation = 'fadeSlide 3.2s forwards';
    }

    // Mission Tracker
    this.elMtTitle.textContent = missions.title;
    this.elMtDesc.textContent = missions.objective;
    if (missions.hasTimer) {
      this.elMtTimer.classList.remove('hidden');
      const sec = Math.max(0, Math.ceil(missions.timer));
      const m = Math.floor(sec / 60);
      const s = sec % 60;
      this.elMtTimer.textContent = `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
    } else {
      this.elMtTimer.classList.add('hidden');
    }

    // Vehicle Speedometer & Enter Prompt
    if (currentVehicle) {
      this.elSpeedBox.classList.remove('hidden');
      const kmh = Math.round(Math.abs(currentVehicle.speed) * 3.4);
      this.elSpeedVal.textContent = String(kmh);
      this.elSpeedVeh.textContent = currentVehicle.spec.name;
      this.elNitro.style.filter=currentVehicle.draft>.5?'brightness(1.6) drop-shadow(0 0 5px #4ff)':'';
      this.elNitro.style.width = `${currentVehicle.nitro}%`;
      const gear =
        currentVehicle.speed < -1
          ? 'R'
          : kmh < 5
          ? 'N'
          : `D${Math.min(6, 1 + Math.floor(kmh / 32))}`;
      this.elSpeedGear.textContent = currentVehicle.spec.category==='speedboat' && kmh>12 && currentVehicle.speed>0
        ? (currentVehicle.plane>.75?'滑航':'巡航') : gear;
      this.elPrompt.classList.add('hidden');
    } else {
      this.elSpeedBox.classList.add('hidden');
      if (nearestInteractable) {
        this.elPrompt.classList.remove('hidden');
        const verb = nearestInteractable.spec.category === 'speedboat' ? '驾驶快艇' : '抢夺';
        this.elPrompt.innerHTML = `按 <kbd>F</kbd> ${verb} <span>${nearestInteractable.spec.name}</span>`;
      } else {
        this.elPrompt.classList.add('hidden');
      }
    }

    this.renderMinimap(world, player, currentVehicle, traffic, missions, cameraYaw);
  }

  private renderMinimap(
    world: CityWorld,
    player: PlayerController,
    currentVehicle: Vehicle | null,
    traffic: TrafficAndWantedSystem,
    missions: MissionSystem,
    cameraYaw: number
  ): void {
    const ctx = this.mapCtx;
    const w = this.mapCanvas.width;
    const h = this.mapCanvas.height;
    const scale = 0.58; // pixels per world meter

    ctx.clearRect(0, 0, w, h);
    ctx.fillStyle = '#0e1626';
    ctx.fillRect(0, 0, w, h);

    ctx.save();
    ctx.translate(w * 0.5, h * 0.58);
    // Rotate minimap with camera yaw so top is always forward
    ctx.rotate(cameraYaw);

    const px = player.position.x;
    const pz = player.position.z;

    const toMap = (wx: number, wz: number): [number, number] => [
      (wx - px) * scale,
      (wz - pz) * scale
    ];

    // Beach & Atlantic Ocean on East side
    const [beachX, topZ] = toMap(world.beachStartX, -600);
    ctx.fillStyle = '#cbb382';
    ctx.fillRect(beachX, topZ, (world.waterStartX - world.beachStartX) * scale, 1200 * scale);

    const [oceanX] = toMap(world.waterStartX, -600);
    ctx.fillStyle = '#0b4f6c';
    ctx.fillRect(oceanX, topZ, 900 * scale, 1200 * scale);

    // Roads grid
    ctx.strokeStyle = '#3c465c';
    ctx.lineWidth = world.roadWidth * scale;
    for (const rc of world.roadCoords) {
      const [rx1, rz1] = toMap(rc, -260);
      const [rx2, rz2] = toMap(rc, 260);
      ctx.beginPath();
      ctx.moveTo(rx1, rz1);
      ctx.lineTo(rx2, rz2);
      ctx.stroke();

      const [hx1, hz1] = toMap(-260, rc);
      const [hx2, hz2] = toMap(260, rc);
      ctx.beginPath();
      ctx.moveTo(hx1, hz1);
      ctx.lineTo(hx2, hz2);
      ctx.stroke();
    }

    // Buildings footprint
    ctx.fillStyle = '#1e273b';
    for (const b of world.colliders) {
      if (Math.abs(b.minX - px) > 220 || Math.abs(b.minZ - pz) > 220) continue;
      const [bx, bz] = toMap(b.minX, b.minZ);
      ctx.fillRect(bx, bz, (b.maxX - b.minX) * scale, (b.maxZ - b.minZ) * scale);
    }

    // Purple GPS Route Line!
    if (missions.gpsTarget) {
      const gt = missions.gpsTarget;
      const dist = Math.round(player.position.distanceTo(gt));
      this.elGpsDist.textContent = `GPS ${dist}m`;

      // Snap intermediate corner along nearest road avenue for authentic Manhattan street routing
      const nearestRoadX = world.roadCoords.reduce((prev, curr) =>
        Math.abs(curr - px) < Math.abs(prev - px) ? curr : prev
      );
      ctx.strokeStyle = '#d946ef';
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      const [m1x, m1z] = toMap(nearestRoadX, pz);
      const [m2x, m2z] = toMap(nearestRoadX, gt.z);
      const [gx, gz] = toMap(gt.x, gt.z);
      ctx.lineTo(m1x, m1z);
      ctx.lineTo(m2x, m2z);
      ctx.lineTo(gx, gz);
      ctx.stroke();

      // Target blip
      ctx.fillStyle = '#00f0ff';
      ctx.beginPath();
      ctx.arc(gx, gz, 5.5, 0, Math.PI * 2);
      ctx.fill();
    } else {
      this.elGpsDist.textContent = 'FREE ROAM';
    }

    // Free-roam mission markers
    if (missions.activeId === 'none') {
      for (const b of missions.startBeacons) {
        const [bx, bz] = toMap(b.pos.x, b.pos.z);
        ctx.fillStyle = '#ff2e93';
        ctx.beginPath();
        ctx.arc(bx, bz, 5, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // Nearby vehicles & flashing police blips
    for (const v of traffic.vehicles) {
      if (v === currentVehicle || v.destroyed) continue;
      if (v.position.distanceTo(player.position) > 190) continue;
      const [vx, vz] = toMap(v.position.x, v.position.z);
      if (v.isPolice) {
        ctx.fillStyle = Math.sin(performance.now() * 0.015) > 0 ? '#ff1744' : '#00b0ff';
        ctx.beginPath();
        ctx.arc(vx, vz, 4.2, 0, Math.PI * 2);
        ctx.fill();
      } else if (v.spec.category === 'speedboat') {
        ctx.fillStyle = '#00f0ff';
        ctx.fillRect(vx - 2.5, vz - 2.5, 5, 5);
      }
    }

    // Hostile gang NPC blips
    for (const n of traffic.npcs) {
      if (n.dead || n.role !== 'gang') continue;
      const [nx, nz] = toMap(n.position.x, n.position.z);
      ctx.fillStyle = '#ff3b3b';
      ctx.beginPath();
      ctx.arc(nx, nz, 3.6, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.restore();

    // Player arrow in center
    ctx.save();
    ctx.translate(w * 0.5, h * 0.58);
    ctx.fillStyle = '#ffffff';
    ctx.strokeStyle = '#000000';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(0, -7);
    ctx.lineTo(5.5, 6);
    ctx.lineTo(0, 3.2);
    ctx.lineTo(-5.5, 6);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }
}
