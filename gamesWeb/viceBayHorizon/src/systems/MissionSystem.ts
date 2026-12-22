import * as THREE from 'three';
import { TrafficAndWantedSystem } from './TrafficAndWantedSystem';
import { Vehicle } from '../entities/Vehicle';
import { NPC } from '../entities/NPC';
import { PlayerController } from '../entities/PlayerController';

export type ActiveMissionId = 'none' | 'heist_car' | 'cartel_raid' | 'midnight_race';

export class MissionSystem {
  public scene: THREE.Scene;
  public traffic: TrafficAndWantedSystem;

  public activeId: ActiveMissionId = 'none';
  public stage = 0;
  public title = '自由探索：罪恶湾';
  public objective = '前往粉色霓虹光柱触发合约，或按 [P] 打开 Pulse 手机';
  public timer = 0;
  public hasTimer = false;
  public gpsTarget: THREE.Vector3 | null = null;

  // World mission trigger beacons when in free roam
  public startBeacons: Array<{
    id: ActiveMissionId;
    label: string;
    pos: THREE.Vector3;
    mesh: THREE.Group;
    color: number;
  }> = [];

  private targetBeacon: THREE.Group;
  private targetVehicle: Vehicle | null = null;
  private cartelEnemies: NPC[] = [];
  private raceCheckpoints: THREE.Vector3[] = [];
  private raceIdx = 0;
  private raceBonus=0;
  private readonly gate=new THREE.Group();

  constructor(scene: THREE.Scene, traffic: TrafficAndWantedSystem) {
    this.scene = scene;
    this.traffic = traffic;

    this.targetBeacon = this.createNeonCylinder(0x00f0ff, 3.6, 26);
    this.targetBeacon.visible = false;
    this.scene.add(this.targetBeacon);
    const neon=new THREE.MeshBasicMaterial({color:0xff58af});
    for(const x of [-7,7]){
      const pole=new THREE.Mesh(new THREE.BoxGeometry(.28,5.2,.28),neon);
      pole.position.set(x,2.6,0);
      this.gate.add(pole);
    }
    for(let i=-7;i<=7;i++){
      const bar=new THREE.Mesh(new THREE.BoxGeometry(.99,.42,.26),
        i%2?neon:new THREE.MeshBasicMaterial({color:0xe4fcff}));
      bar.position.set(i,5.2,0);
      this.gate.add(bar);
    }
    this.targetBeacon.add(this.gate);
    this.gate.visible=false;

    this.setupFreeRoamTriggers();
  }

  private createNeonCylinder(color: number, radius: number, height: number): THREE.Group {
    const g = new THREE.Group();
    const cyl = new THREE.Mesh(
      new THREE.CylinderGeometry(radius, radius, height, 24, 1, true),
      new THREE.MeshBasicMaterial({
        color,
        transparent: true,
        opacity: 0.28,
        side: THREE.DoubleSide,
        depthWrite: false
      })
    );
    cyl.position.y = height * 0.5;

    const ring = new THREE.Mesh(
      new THREE.RingGeometry(radius * 0.82, radius * 1.05, 28),
      new THREE.MeshBasicMaterial({ color, side: THREE.DoubleSide })
    );
    ring.rotation.x = -Math.PI / 2;
    ring.position.y = 0.08;

    g.add(cyl, ring);
    return g;
  }

  private setupFreeRoamTriggers(): void {
    const defs: Array<{ id: ActiveMissionId; label: string; pos: THREE.Vector3; color: number }> = [
      {
        id: 'heist_car',
        label: '合约：海滩超跑劫案',
        pos: new THREE.Vector3(240, 0, 52),
        color: 0xff2e93
      },
      {
        id: 'cartel_raid',
        label: '合约：码头毒枭清剿',
        pos: new THREE.Vector3(-160, 0, 130),
        color: 0xff8c37
      },
      {
        id: 'midnight_race',
        label: '赛事：大洋大道午夜狂飙',
        pos: new THREE.Vector3(240, 0, -145),
        color: 0x00f0ff
      }
    ];

    for (const d of defs) {
      const mesh = this.createNeonCylinder(d.color, 2.8, 18);
      mesh.position.copy(d.pos);
      this.scene.add(mesh);
      this.startBeacons.push({ ...d, mesh });
    }
    // Point initial GPS to nearest beach heist marker
    this.gpsTarget = defs[0].pos.clone();
  }

  private setFreeRoamBeaconsVisible(vis: boolean): void {
    for (const b of this.startBeacons) b.mesh.visible = vis;
  }

  startMission(id: ActiveMissionId): void {
    this.cleanupMissionEntities();
    this.activeId = id;
    this.stage = 1;
    this.setFreeRoamBeaconsVisible(false);

    if (id === 'heist_car') {
      this.title = '合约：海滩超跑劫案';
      this.objective = '前往市中心酒店停车场夺取毒枭的黄金兰博超跑';
      this.hasTimer = false;

      const carPos = new THREE.Vector3(0, 0, 95);
      this.targetVehicle = this.traffic.spawnVehicle('supercar', carPos, Math.PI, 0xffd166);
      this.targetVehicle.isMissionTarget = true;

      // Bodyguards guarding the supercar
      this.cartelEnemies.push(
        this.traffic.spawnNPC('gang', new THREE.Vector3(-4, 0, 92)),
        this.traffic.spawnNPC('gang', new THREE.Vector3(4, 0, 98))
      );

      this.gpsTarget = carPos.clone();
      this.targetBeacon.position.copy(carPos);
      this.targetBeacon.visible = true;
    } else if (id === 'cartel_raid') {
      this.title = '合约：码头毒枭清剿';
      this.objective = '突袭棕榈港工业区据点，消灭全部 6 名武装毒枭';
      this.hasTimer = false;

      const base = new THREE.Vector3(-160, 0, 165);
      const offsets = [
        [-7, -5],
        [7, -4],
        [-5, 8],
        [6, 7],
        [0, 12],
        [0, -9]
      ];
      for (const [ox, oz] of offsets) {
        this.cartelEnemies.push(
          this.traffic.spawnNPC('gang', new THREE.Vector3(base.x + ox, 0, base.z + oz))
        );
      }
      this.gpsTarget = base.clone();
      this.targetBeacon.position.copy(base);
      this.targetBeacon.visible = true;
    } else if (id === 'midnight_race') {
      this.title = '赛事：大洋大道午夜狂飙';
      this.objective = '驾车穿过 6 座霓虹门 · 直道速度 ≥ 18 m/s 加时 (1/6)';
      this.hasTimer = true;
      this.timer = 95;

      this.raceCheckpoints = [
        new THREE.Vector3(240, 0, -60),
        new THREE.Vector3(240, 0, 60),
        new THREE.Vector3(160, 0, 160),
        new THREE.Vector3(0, 0, 160),
        new THREE.Vector3(0, 0, -80),
        new THREE.Vector3(240, 0, -80)
      ];
      this.raceIdx = 0;
      this.gate.visible=true;
      this.gate.rotation.y=0;
      this.raceBonus=0;
      this.gpsTarget = this.raceCheckpoints[0].clone();
      this.targetBeacon.position.copy(this.gpsTarget);
      this.targetBeacon.visible = true;
    }
  }

  private cleanupMissionEntities(): void {
    this.targetBeacon.visible = false;
    this.hasTimer = false;
    this.gate.visible=false;
    if (this.targetVehicle) {
      this.targetVehicle.isMissionTarget = false;
      this.targetVehicle = null;
    }
    this.cartelEnemies = [];
  }

  failMission(reason: string): void {
    this.cleanupMissionEntities();
    this.activeId = 'none';
    this.title = '合约失败';
    this.objective = `${reason} · 可前往粉色光柱或按 [P] 重新接取`;
    this.setFreeRoamBeaconsVisible(true);
    this.gpsTarget = this.startBeacons[0].pos.clone();
  }

  private completeMission(
    player: PlayerController,
    missionName: string,
    reward: number,
    onCompletedBanner: (title: string, reward: number) => void
  ): void {
    this.cleanupMissionEntities();
    this.activeId = 'none';
    player.cash += reward;
    this.traffic.clearWanted();
    this.title = '自由探索：罪恶湾';
    this.objective = '前往下一个光柱接取新合约，或用手机消费赏金';
    this.setFreeRoamBeaconsVisible(true);
    this.gpsTarget = this.startBeacons[1].pos.clone();
    onCompletedBanner(missionName, reward);
  }

  update(
    dt: number,
    player: PlayerController,
    currentVehicle: Vehicle | null,
    onCompletedBanner: (title: string, reward: number) => void
  ): void {
    // Pulse beacons
    const pulse = 1 + Math.sin(performance.now() * 0.004) * 0.08;
    this.targetBeacon.scale.set(pulse, 1, pulse);

    if (this.activeId === 'none') {
      for (const b of this.startBeacons) {
        b.mesh.scale.set(pulse, 1, pulse);
        if (player.position.distanceTo(b.pos) < 3.6) {
          this.startMission(b.id);
          return;
        }
      }
      return;
    }

    // Active Mission Logic
    if (this.activeId === 'heist_car') {
      if (!this.targetVehicle || this.targetVehicle.destroyed) {
        this.failMission('目标超跑已被摧毁');
        return;
      }
      if (this.stage === 1) {
        this.gpsTarget = this.targetVehicle.position.clone();
        this.targetBeacon.position.copy(this.targetVehicle.position);
        if (currentVehicle === this.targetVehicle) {
          this.stage = 2;
          this.traffic.addCrimeHeat(165); // Trigger 3-star LCPD pursuit!
          this.objective = 'LCPD 已全城通缉！将超跑安全驶入海滩码头交货点！';
          const dropOff = new THREE.Vector3(242, 0, -40);
          this.gpsTarget = dropOff;
          this.targetBeacon.position.copy(dropOff);
        }
      } else if (this.stage === 2) {
        if (currentVehicle === this.targetVehicle && this.gpsTarget) {
          if (this.targetVehicle.position.distanceTo(this.gpsTarget) < 6.5) {
            this.completeMission(player, 'BEACH SUPERCAR HEIST', 15000, onCompletedBanner);
          }
        }
      }
    } else if (this.activeId === 'cartel_raid') {
      if (this.stage === 1) {
        const alive = this.cartelEnemies.filter((e) => !e.dead);
        this.objective = `消灭盘踞在港口的武装毒枭 (剩余 ${alive.length}/6)`;
        if (alive.length > 0) {
          this.gpsTarget = alive[0].position.clone();
          this.targetBeacon.position.copy(alive[0].position);
        } else {
          this.stage = 2;
          const cashDrop = new THREE.Vector3(-160, 0, 165);
          this.gpsTarget = cashDrop;
          this.targetBeacon.position.copy(cashDrop);
          this.objective = '毒枭已肃清！前往蓝色光柱夺取黑金手提箱！';
        }
      } else if (this.stage === 2 && this.gpsTarget) {
        if (player.position.distanceTo(this.gpsTarget) < 4.2) {
          this.completeMission(player, 'PALM HARBOR CARTEL RAID', 25000, onCompletedBanner);
        }
      }
    } else if (this.activeId === 'midnight_race') {
      this.timer -= dt;
      if (this.timer <= 0) {
        this.failMission('比赛超时');
        return;
      }
      const cp = this.raceCheckpoints[this.raceIdx];
      const bend=[1,2,3,4].includes(this.raceIdx);
      if(currentVehicle && !currentVehicle.destroyed && currentVehicle.position.distanceTo(cp)<7.5){
        const speed=Math.abs(currentVehicle.speed);
        const precise=bend?speed>=6&&speed<=16:speed>=18;
        if(precise){this.timer+=3;this.raceBonus+=1250;}
        this.raceIdx++;
        if (this.raceIdx >= this.raceCheckpoints.length) {
          this.completeMission(player, 'OCEAN DRIVE MIDNIGHT RACE', 18000+this.raceBonus, onCompletedBanner);
          return;
        }
        const nextCp = this.raceCheckpoints[this.raceIdx];
        this.gpsTarget = nextCp.clone();
        this.targetBeacon.position.copy(nextCp);
        this.gate.rotation.y=Math.atan2(nextCp.x-cp.x,nextCp.z-cp.z);
        const target=this.raceIdx<5?'弯道 6–16':'直道 ≥18';
        this.objective=(precise?'加时 3s · ':'')+target+' m/s · '+(this.raceIdx+1)+'/6 · 奖金 $'+this.raceBonus;
      }
    }
  }
}
