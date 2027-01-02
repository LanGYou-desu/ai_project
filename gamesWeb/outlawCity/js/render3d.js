'use strict';
const Render3D = {
  disabled: false,
  camYaw: Math.PI,
  camPitch: 0.135,
  camZoom: 1,
  minPitch: -0.24,
  maxPitch: 1.19,
  mouseIdleT: 0,
  camAim: 0,
  init(canvas, w, h) {
    const T = window.THREE;
    this.disabled = false;
    try {
      this.renderer = new T.WebGLRenderer({ canvas, antialias: true, alpha: false });
    } catch (e) {
      this.disabled = true;
      this.errorMsg = 'WebGL 不可用，请检查图形加速。';
      return;
    }
    this.tools = workshop(T);
    this.scene = new T.Scene();
    this.scene.fog = new T.Fog(0x67518a, 240, 1120);
    this.camera = new T.PerspectiveCamera(62, w / h, 0.32, 3000);
    this.worldGroup = new T.Group();
    this.scene.add(this.worldGroup);
    this.hemi = new T.HemisphereLight(0xfff4fd, 0xe697b0, 1);
    this.rim = new T.DirectionalLight(0xffaf83, 1.1);
    this.rim.position.set(90, 65, 54);
    this.scene.add(this.rim, this.hemi);
    this.district = buildDistrict(T, this);
    this.timer = 0;
    this.vehicles = new Map();
    this.people = new Map();
    this.playerMesh = streetActor(T, this.tools, this.scene, null);
    this.pulse = new T.PointLight(0xff5722, 0, 152);
    this.head = new T.SpotLight(0xffefbe, 0, 127, 0.35, 0.72, 1);
    this.scene.add(this.pulse, this.head, this.head.target);
    this.shadow = new T.InstancedMesh(
      new T.CircleGeometry(1, 24),
      new T.MeshBasicMaterial({ color: 0x100921, opacity: 0.74, transparent: true, depthWrite: false }),
      256
    );
    this.fx = new T.InstancedMesh(new T.BoxGeometry(), new T.MeshBasicMaterial(), 1024);
    this.fx.frustumCulled = this.shadow.frustumCulled = false;
    this.scene.add(this.fx, this.shadow);
    this.tmp = new T.Object3D();
    this.tint = new T.Color();
    this.axis = new T.Vector3(0, 1, 0);
    this.delta = new T.Vector3();
    this.camYaw = Math.PI;
    this.camPitch = 0.135;
    this.camZoom = 1;
    this.resize(w, h, 1);
  },
  resize(w, h, dpr) {
    if (this.disabled || !this.renderer) return;
    this.camera.aspect = Math.max(1, w) / Math.max(1, h);
    this.camera.updateProjectionMatrix();
    this.renderer.setPixelRatio(Math.min(1.65, dpr || 1));
    this.renderer.setSize(w, h, false);
  },
  screenVecs() {
    const ux = this.disabled ? 0 : -Math.cos(this.camYaw),
      uz = this.disabled ? -1 : -Math.sin(this.camYaw);
    return { ux, uz, rx: -uz, rz: ux };
  },
  rotateCam(x, y) {
    if (!Number.isFinite(x + y)) return;
    this.camYaw = Utils.angleDiff(this.camYaw + x);
    this.camPitch = Utils.clamp(this.camPitch + y, this.minPitch, this.maxPitch);
    this.mouseIdleT = 0;
  },
  focusPlayer(snap) {
    if (this.disabled || !W.player) return;
    const origin = W.player.vehicle || W.player;
    this.camYaw = origin.heading + Math.PI;
    this.camPitch = 0.135;
    this.updateCamera(0, snap);
  },
  snapCamera() {
    this.focusPlayer(true);
  },
  aimPoint() {
    const p = W.player;
    if (!p) return { x: 0, y: 0 };
    if (this.disabled) return { x: p.x + Input.mouse.x - W.viewW / 2, y: p.y + Input.mouse.y - W.viewH / 2 };
    // Compensate for the offset on the shoulder, on the same 2D plane as combat.
    const { ux, uz } = this.screenVecs(),
      eye = this.camera.position;
    const dist = Utils.clamp((eye.y - 4.5) / Math.max(0.003, Math.tan(this.camPitch)), 42, 920);
    return { x: eye.x + ux * dist, y: eye.z + uz * dist };
  },
  updateCamera(dt, snap = false) {
    const vehicle = W.player.vehicle,
      p = vehicle || W.player;
    this.mouseIdleT += dt;
    if (vehicle && this.mouseIdleT > 0.82) {
      this.camYaw = Utils.angleLerp(this.camYaw, vehicle.heading + Math.PI, 1 - Math.exp(-dt * 5));
      this.camPitch += (0.125 - this.camPitch) * (1 - Math.exp(-dt * 4));
    }
    const menu = W.state === 'menu';
    const aim = W.aiming && !vehicle;
    const { ux, uz, rx, rz } = this.screenVecs(),
      cam = this.camera;
    const pitch = menu ? 0.031 : this.camPitch;
    const side = menu ? -7 : vehicle ? 0 : aim ? 2.7 : 3.2;
    const length = (vehicle ? vehicle.def.h * 0.23 + 19 : aim ? 8.6 : menu ? 21 : 19) * this.camZoom;
    const height = vehicle ? 8.5 : menu ? 7.7 : aim ? 6.88 : 6.93;
    const along = length * Math.cos(pitch);
    const dx = rx * side - ux * along,
      dz = rz * side - uz * along;
    // Slab intersection of the boom and map footprints. Shorten the boom
    // immediately on collision, and ease it back out once clear.
    let reach = 1;
    for (const b of MapSys.data.buildings) {
      if (
        p.x + Math.abs(dx) < b.x - 1 ||
        p.x - Math.abs(dx) > b.x + b.w + 1 ||
        p.y + Math.abs(dz) < b.y - 1 ||
        p.y - Math.abs(dz) > b.y + b.h + 1
      )
        continue;
      const x1 = (b.x - 1 - p.x) / (dx || 1e-8),
        x2 = (b.x + b.w + 1 - p.x) / (dx || 1e-8);
      const z1 = (b.y - 1 - p.y) / (dz || 1e-8),
        z2 = (b.y + b.h + 1 - p.y) / (dz || 1e-8);
      const enter = Math.max(0, Math.min(x1, x2), Math.min(z1, z2));
      if (enter <= Math.min(Math.max(x1, x2), Math.max(z1, z2)))
        reach = Math.min(reach, Math.max(0.025, enter - 0.02));
    }
    this.reach = snap || !this.reach ? reach : Math.min(reach, this.reach + dt * 2.8);
    const shake = W.state === 'play' ? Math.min(0.8, Combat.shake * 0.11) : 0;
    cam.position.set(
      p.x + dx * this.reach,
      Math.max(1.7, height + length * Math.sin(pitch) * this.reach) + shake * Math.sin(this.timer * 153),
      p.y + dz * this.reach
    );
    cam.lookAt(cam.position.x + ux, cam.position.y - Math.tan(pitch), cam.position.z + uz);
    const fov = aim ? 44 : vehicle ? 64 + Math.min(11, Math.abs(vehicle.fs) * 0.032) : 60;
    cam.fov += (fov - cam.fov) * (snap ? 1 : 1 - Math.exp(-dt * 9));
    cam.updateProjectionMatrix();
    cam.updateMatrixWorld();
    this.playerMesh.group.visible = !vehicle && !W.player.dead && length * this.reach > 3;
  },
  poseStride(actor, phase, strength, forward = 1, lateral = 0) {
    // Inverse kinematics in actor-local space, using the sole as the contact.
    const segment = (obj, x, y, z, a, b, c) => {
      const v = this.delta.set(a - x, b - y, c - z);
      obj.position.set((a + x) / 2, (b + y) / 2, (c + z) / 2);
      obj.scale.y = v.length() + 0.068;
      obj.quaternion.setFromUnitVectors(this.axis, v.normalize());
    };
    for (let i = 0; i < 2; i++) {
      const leg = i ? actor.legR : actor.legL;
      const angle = phase + i * Math.PI,
        step = Math.sin(angle) * 0.484 * strength;
      const x = forward * step,
        z = lateral * step,
        y = 0.203 + 0.358 * strength * Math.max(0, Math.cos(angle));
      const knee = 0.12 + 0.38 * Math.max(0, Math.cos(angle)) * strength;
      leg.boot.position.set(x, y, z);
      segment(leg.upper, 0, 1.517, 0, knee + x * 0.48, 0.859 + y * 0.24, z * 0.42);
      segment(leg.lower, knee + x * 0.48, 0.859 + y * 0.24, z * 0.42, x, y, z);
      actor.arms[i].rotation.z = -step * 1.24;
    }
    actor.torso.position.y = 1.87 + 0.074 * Math.abs(Math.cos(phase)) * strength;
  },
  flashFx(x, y) {
    if (this.pulse) {
      this.pulse.position.set(x, 6, y);
      this.pulse.intensity = 6;
    }
  },
  stamp(pool, x, y, z, w, h, d, yaw, tilt, color) {
    if (pool.count >= pool.instanceMatrix.count) return;
    const o = this.tmp;
    o.position.set(x, y, z);
    o.scale.set(w, h, d);
    o.rotation.set(tilt, yaw, 0, 'YXZ');
    o.updateMatrix();
    pool.setMatrixAt(pool.count, o.matrix);
    if (color != null) pool.setColorAt(pool.count, this.tint.set(color));
    pool.count++;
  },
  syncActors(dt) {
    const T = window.THREE,
      p = W.player,
      center = p.vehicle || p;
    const near = (o, range) => Math.hypot(o.x - center.x, o.y - center.y) < range;
    const clean = (list, items) => {
      for (const [entity, model] of list)
        if (!items.includes(entity) || (model.wrecked !== undefined && model.wrecked !== entity.wrecked)) {
          this.scene.remove(model.group);
          model.group.traverse((node) => {
            if (node.isInstancedMesh) node.dispose?.();
          });
          list.delete(entity);
        }
    };
    clean(this.people, W.npcs);
    clean(this.vehicles, W.vehicles);
    const pose = (a, n, player) => {
      a.group.position.set(n.x, 0.1, n.y);
      const moving = player
        ? Math.hypot(n.vx, n.vy)
        : Math.hypot(n.x - (a.x ?? n.x), n.y - (a.y ?? n.y)) / Math.max(0.001, dt);
      const power = Math.min(1, moving / 84);
      a.x = n.x;
      a.y = n.y;
      const heading = player && W.aiming ? n.aim : n.heading;
      a.group.rotation.y = -heading;
      a.phase += power * dt * 13;
      this.poseStride(a, a.phase, power, Math.cos(n.heading - heading), Math.sin(n.heading - heading));
      a.gun.visible = player ? !CFG.WEAPONS[n.weapon()].melee : !!n.weapon;
      if (a.gun.visible) a.arms[1].rotation.z = 1.46;
      if (player && n.muzzleT > 0)
        this.stamp(
          this.fx,
          n.x + 5 * Math.cos(n.aim),
          5.3,
          n.y + 5 * Math.sin(n.aim),
          2,
          1.2,
          1,
          -n.aim,
          0,
          0xffc441
        );
      if (player && n.meleeSwing > 0) a.arms[1].rotation.z = 1.2 * Math.sin(Math.PI * n.meleeSwing);
      this.stamp(this.shadow, n.x, 0.119, n.y, 1.86, 1.62, 1, 0, -Math.PI / 2);
    };
    if (this.playerMesh.group.visible) pose(this.playerMesh, p, true);
    for (const n of W.npcs) {
      let a = this.people.get(n);
      const show = !n.dead && !n.car && near(n, 340);
      if (a) a.group.visible = show;
      if (!show) continue;
      if (!a) {
        a = streetActor(T, this.tools, this.scene, n);
        this.people.set(n, a);
      }
      pose(a, n, false);
    }
    this.head.intensity = 0;
    for (const v of W.vehicles) {
      let a = this.vehicles.get(v);
      if (a) a.group.visible = near(v, 615);
      if (!near(v, 615)) continue;
      if (!a) {
        a = buildRide(T, this.tools, this.scene, v);
        this.vehicles.set(v, a);
      }
      a.group.position.set(v.x, 0.113, v.y);
      a.group.rotation.y = -v.heading;
      for (const wheel of a.wheels) wheel.rotation.z -= (v.fs * dt) / a.radius;
      this.stamp(this.shadow, v.x, 0.127, v.y, v.def.h * 0.177, v.def.w * 0.18, 1, -v.heading, -Math.PI / 2);
      if (v.siren && !v.wrecked)
        this.stamp(
          this.fx,
          v.x,
          8.32,
          v.y,
          1.26,
          0.79,
          6,
          -v.heading,
          0,
          Math.sin(this.timer * 21) > 0 ? 0xff1b39 : 0x168aff
        );
      if (v.onFire)
        this.stamp(this.fx, v.x, 6, v.y, 6, 6 + Math.sin(this.timer * 16), 7, -v.heading, 0, 0xff6b0a);
      if (v === p.vehicle && !v.wrecked) {
        const x = Math.cos(v.heading),
          z = Math.sin(v.heading);
        this.head.position.set(v.x + x * 13, 4, v.y + z * 13);
        this.head.target.position.set(v.x + x * 82, 0, v.y + z * 82);
        this.head.intensity = 3;
      }
    }
  },
  effects() {
    const t = this.timer;
    const block = (x, y, z, w, h, d, c, a = 0) => this.stamp(this.fx, x, y, z, w, h, d, a, 0, c);
    for (const p of Combat.particles) {
      const size = Math.max(0.38, p.r * 0.35);
      block(
        p.x,
        2.3 + Math.sin(t * 4 + p.x) * 1.51,
        p.y,
        size,
        size,
        size,
        { fire: 0xff5511, smoke: 0x696574, blood: 0x91112e }[p.type] || 0xffdf72,
        t
      );
    }
    for (const b of Combat.bullets) block(b.x, 4.8, b.y, 5, 0.23, 0.23, 0xffef97, -Math.atan2(b.vy, b.vx));
    for (const item of W.pickups)
      if (!item.dead)
        block(
          item.x,
          2.46 + 0.5 * Math.sin(t * 3),
          item.y,
          3,
          3,
          3,
          { health: 0x72ff93, money: 0xffbe32, armor: 0x40b3fc }[item.type] || 0xff6c47,
          t
        );
    const m = Missions.current;
    const goals = m ? [m.current?.marker] : Missions.markers;
    if (!m && Missions.taxiUnlocked) {
      const { x, y } = Missions.taxiStand;
      block(x, 10, y, 1.45, 7, 1.45, 0x34fa97);
      block(x, 14, y, 7, 1.45, 7, 0x34fa97);
    }
    for (const o of goals) {
      if (!o || Missions.doneIds[o.id]) continue;
      const c = o.color || 0xffdb3c;
      for (let i = 0; i < 24; i++) {
        const a = (i * Math.PI) / 12;
        block(o.x + 14 * Math.sin(a), 0.27, o.y + 14 * Math.cos(a), 3.35, 0.35, 0.61, c, a);
      }
      block(o.x, 12 + Math.sin(t * 2), o.y, 3, 6, 3, c, t);
      block(o.x, 7.62 + Math.sin(t * 2), o.y, 1.91, 1.91, 1.91, c, t);
    }
    for (const m of [this.shadow, this.fx]) {
      m.instanceMatrix.needsUpdate = true;
      if (m.instanceColor) m.instanceColor.needsUpdate = true;
    }
  },
  update(dt) {
    if (this.disabled || !W.player) return;
    dt = Math.min(0.066, dt || 0.016);
    if (W.state === 'paused') dt = 0;
    this.timer += dt;
    this.updateCamera(dt);
    this.district(HUD.hour(), this.timer);
    this.shadow.count = this.fx.count = 0;
    this.pulse.intensity *= Math.exp(-dt * 9);
    this.syncActors(dt);
    this.effects();
    this.renderer.render(this.scene, this.camera);
  },
};
window.Render3D = Render3D;
