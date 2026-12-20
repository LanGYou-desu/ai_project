import * as THREE from 'three';

interface Particle {
  mesh: THREE.Mesh;
  vel: THREE.Vector3;
  life: number;
  maxLife: number;
  scaleRate: number;
  gravity: number;
}

interface Tracer {
  line: THREE.Line;
  life: number;
}

export class VFXSystem {
  private scene: THREE.Scene;
  private particles: Particle[] = [];
  private tracers: Tracer[] = [];
  private sharedGeo = new THREE.SphereGeometry(0.32, 8, 8);
  private boxGeo = new THREE.BoxGeometry(0.22, 0.22, 0.22);

  // Skidmarks pool
  private skidMeshes: THREE.Mesh[] = [];
  private skidIdx = 0;
  private skidGeo = new THREE.PlaneGeometry(0.45, 1.35);
  private skidMat = new THREE.MeshBasicMaterial({
    color: 0x0b0c10,
    transparent: true,
    opacity: 0.55,
    depthWrite: false
  });

  constructor(scene: THREE.Scene) {
    this.scene = scene;
    for (let i = 0; i < 240; i++) {
      const m = new THREE.Mesh(this.skidGeo, this.skidMat);
      m.rotation.x = -Math.PI / 2;
      m.visible = false;
      this.scene.add(m);
      this.skidMeshes.push(m);
    }
  }

  addSkidmark(pos: THREE.Vector3, heading: number): void {
    const m = this.skidMeshes[this.skidIdx];
    this.skidIdx = (this.skidIdx + 1) % this.skidMeshes.length;
    m.position.set(pos.x, 0.03, pos.z);
    m.rotation.set(-Math.PI / 2, 0, -heading);
    m.visible = true;
  }

  spawnTracer(start: THREE.Vector3, end: THREE.Vector3, color = 0xffe082): void {
    const geo = new THREE.BufferGeometry().setFromPoints([start, end]);
    const mat = new THREE.LineBasicMaterial({ color, transparent: true, opacity: 0.9 });
    const line = new THREE.Line(geo, mat);
    this.scene.add(line);
    this.tracers.push({ line, life: 0.075 });
  }

  spawnImpactSparks(pos: THREE.Vector3, color = 0xffb74d, count = 8): void {
    for (let i = 0; i < count; i++) {
      const mat = new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 1 });
      const mesh = new THREE.Mesh(this.boxGeo, mat);
      mesh.position.copy(pos);
      mesh.scale.setScalar(0.45 + Math.random() * 0.45);
      this.scene.add(mesh);
      this.particles.push({
        mesh,
        vel: new THREE.Vector3((Math.random() - 0.5) * 9, 2 + Math.random() * 6, (Math.random() - 0.5) * 9),
        life: 0.35 + Math.random() * 0.25,
        maxLife: 0.55,
        scaleRate: -0.6,
        gravity: 16
      });
    }
  }

  spawnBloodOrHit(pos: THREE.Vector3): void {
    this.spawnImpactSparks(pos, 0xff2a55, 7);
  }

  spawnSmoke(pos: THREE.Vector3, color = 0xdde2ee, scale = 0.7): void {
    const mat = new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.42 });
    const mesh = new THREE.Mesh(this.sharedGeo, mat);
    mesh.position.copy(pos);
    mesh.scale.setScalar(scale);
    this.scene.add(mesh);
    this.particles.push({
      mesh,
      vel: new THREE.Vector3((Math.random() - 0.5) * 1.6, 1.4 + Math.random() * 1.8, (Math.random() - 0.5) * 1.6),
      life: 0.65,
      maxLife: 0.65,
      scaleRate: 1.9,
      gravity: -0.5
    });
  }

  spawnExplosion(pos: THREE.Vector3): void {
    // Core flash light
    const flash = new THREE.PointLight(0xff7722, 22, 34);
    flash.position.copy(pos).add(new THREE.Vector3(0, 1.8, 0));
    this.scene.add(flash);
    setTimeout(() => this.scene.remove(flash), 180);

    const colors = [0xff5722, 0xffb300, 0xff2e63, 0x333333];
    for (let i = 0; i < 34; i++) {
      const col = colors[i % colors.length];
      const mat = new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: 0.95 });
      const mesh = new THREE.Mesh(this.sharedGeo, mat);
      mesh.position.copy(pos).add(new THREE.Vector3((Math.random() - 0.5) * 1.5, 0.6, (Math.random() - 0.5) * 1.5));
      const initScale = 0.9 + Math.random() * 1.8;
      mesh.scale.setScalar(initScale);
      this.scene.add(mesh);

      const angle = Math.random() * Math.PI * 2;
      const spd = 3 + Math.random() * 14;
      this.particles.push({
        mesh,
        vel: new THREE.Vector3(Math.cos(angle) * spd, 4 + Math.random() * 12, Math.sin(angle) * spd),
        life: 0.8 + Math.random() * 0.6,
        maxLife: 1.3,
        scaleRate: col === 0x333333 ? 2.6 : 1.5,
        gravity: col === 0x333333 ? -1.5 : 9.5
      });
    }
  }

  update(dt: number): void {
    for (let i = this.tracers.length - 1; i >= 0; i--) {
      const t = this.tracers[i];
      t.life -= dt;
      if (t.life <= 0) {
        this.scene.remove(t.line);
        t.line.geometry.dispose();
        (t.line.material as THREE.Material).dispose();
        this.tracers.splice(i, 1);
      }
    }

    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.life -= dt;
      if (p.life <= 0) {
        this.scene.remove(p.mesh);
        (p.mesh.material as THREE.Material).dispose();
        this.particles.splice(i, 1);
        continue;
      }
      p.vel.y -= p.gravity * dt;
      p.mesh.position.addScaledVector(p.vel, dt);
      const s = Math.max(0.05, p.mesh.scale.x + p.scaleRate * dt);
      p.mesh.scale.setScalar(s);
      (p.mesh.material as THREE.MeshBasicMaterial).opacity = Math.max(0, (p.life / p.maxLife) * 0.9);
    }
  }
}
