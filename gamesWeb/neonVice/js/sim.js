/* NEON VICE — shared math and arcade driving simulation.
 * Kept dependency-free so it can be exercised directly from Node tests.
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else { root.NV = root.NV || {}; root.NV.sim = factory(); }
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  const TAU = Math.PI * 2;

  function clamp(v, lo, hi) { return v < lo ? lo : (v > hi ? hi : v); }
  function lerp(a, b, t) { return a + (b - a) * t; }
  function damp(a, b, lambda, dt) { return lerp(a, b, 1 - Math.exp(-lambda * dt)); }
  function dist(ax, ay, bx, by) { return Math.hypot(bx - ax, by - ay); }
  function len(x, y) { return Math.hypot(x, y); }
  function normalizeAngle(a) {
    a = (a + Math.PI) % TAU;
    if (a < 0) a += TAU;
    return a - Math.PI;
  }
  function angleLerp(a, b, t) {
    return a + normalizeAngle(b - a) * t;
  }
  function mulberry32(seed) {
    let t = seed >>> 0;
    return function () {
      t += 0x6D2B79F5;
      let r = t;
      r = Math.imul(r ^ (r >>> 15), r | 1);
      r ^= r + Math.imul(r ^ (r >>> 7), r | 61);
      return ((r ^ (r >>> 14)) >>> 0) / 4294967296;
    };
  }
  function pick(rng, arr) { return arr[Math.floor(rng() * arr.length) % arr.length]; }

  const CAR_DEFAULTS = {
    maxSpeed: 430,
    reverseMax: 130,
    accel: 270,
    brake: 620,
    reverseAccel: 170,
    linearDrag: 0.38,
    turnRate: 2.45,
    turnSpeed: 150,
    grip: 7.8,
    driftGrip: 1.35,
    handbrakeDrag: 1.2
  };

  function createCar(opts) {
    opts = opts || {};
    return {
      x: opts.x || 0,
      y: opts.y || 0,
      angle: opts.angle || 0,
      vx: 0,
      vy: 0,
      speed: 0,
      forwardSpeed: 0,
      health: opts.health == null ? 100 : opts.health,
      maxHealth: opts.maxHealth || 100,
      spec: Object.assign({}, CAR_DEFAULTS, opts.spec || {}),
      color: opts.color || '#ff5c8a',
      name: opts.name || 'PEGASO GT',
      kind: opts.kind || 'player',
      drift: 0,
      charge: 0, exitWindow: 0, surge: 0,
      wheelSpin: 0
    };
  }

  /**
   * Arcade car step with a simple forward/lateral grip model.
   * input: { throttle: -1..1, steer: -1..1, handbrake: bool }
   */
  function cancelSlide(car) {
    car.charge = car.surge = car.exitWindow = 0;
  }

  // Sustained slip arms a short recovery window. The player has to
  // straighten the car and accelerate before the stored charge fades.
  function stepCar(car, input, dt) {
    const spec = car.spec;
    const throttle = clamp(input.throttle || 0, -1, 1);
    const steer = clamp(input.steer || 0, -1, 1);
    const handbrake = !!input.handbrake;
    dt = Math.min(Math.max(dt, 0), 0.05);

    const fx = Math.cos(car.angle);
    const fy = Math.sin(car.angle);
    let fwd = car.vx * fx + car.vy * fy;
    let lat = -car.vx * fy + car.vy * fx;

    if (input.player) {
      if (fwd < 72 || throttle < 0) cancelSlide(car);
      else if (handbrake) {
        car.surge = 0;
        if (Math.abs(lat) > 32 && Math.abs(steer) > .24) {
          car.charge = Math.min(1, car.charge + dt * Math.min(2, Math.abs(lat)/68));
          car.exitWindow = .72;
        } else car.charge = Math.max(0,car.charge-dt*.5);
      } else {
        car.exitWindow = Math.max(0,car.exitWindow-dt);
        if (car.exitWindow && car.charge >= .32 && Math.abs(lat)<22 && Math.abs(steer)<.32 && throttle>.4) {
          car.surge = .28 + car.charge*.75;
          car.charge = car.exitWindow = 0;
        } else if (!car.exitWindow) car.charge=0;
      }
    }
    car.surge = Math.max(0,(car.surge||0)-dt);
    if (throttle > 0) {
      fwd += spec.accel * throttle * dt * (car.surge ? 1.85 : 1);
    } else if (throttle < 0) {
      if (fwd > 18) fwd -= spec.brake * (-throttle) * dt;
      else fwd -= spec.reverseAccel * (-throttle) * dt;
    }

    // Rolling resistance and aerodynamic drag, stable at variable frame rates.
    fwd -= fwd * spec.linearDrag * dt;
    fwd -= Math.sign(fwd) * fwd * fwd * 0.0000065 * dt;

    if (handbrake) fwd -= Math.sign(fwd) * spec.handbrakeDrag * 26 * dt;

    const limit = spec.maxSpeed*(car.surge?1.12:1);
    fwd = clamp(fwd, -spec.reverseMax, limit);

    const grip = handbrake ? spec.driftGrip : spec.grip;
    lat *= Math.exp(-grip * dt);

    const turnFactor = clamp(Math.abs(fwd) / spec.turnSpeed, 0, 1) * (fwd < -2 ? -1 : 1);
    const nextAngle = normalizeAngle(car.angle + steer * spec.turnRate * turnFactor * dt);

    // Keep inertia through a handbrake turn. Countersteering catches the slide.
    if (handbrake) {
      const yaw = normalizeAngle(nextAngle - car.angle);
      const before = fwd;
      fwd = before * Math.cos(yaw) + lat * Math.sin(yaw);
      lat = lat * Math.cos(yaw) - before * Math.sin(yaw);
    }
    const nfx = Math.cos(nextAngle);
    const nfy = Math.sin(nextAngle);
    car.vx = nfx * fwd - nfy * lat;
    car.vy = nfy * fwd + nfx * lat;
    car.x += car.vx * dt;
    car.y += car.vy * dt;
    car.angle = nextAngle;
    car.forwardSpeed = fwd;
    car.speed = Math.hypot(car.vx, car.vy);
    car.drift = Math.abs(lat);
    car.wheelSpin += fwd * dt * 0.06;
    return car;
  }

  function circleRect(x, y, r, rect) {
    const nearestX = clamp(x, rect.x, rect.x + rect.w);
    const nearestY = clamp(y, rect.y, rect.y + rect.h);
    let dx = x - nearestX;
    let dy = y - nearestY;
    const d2 = dx * dx + dy * dy;
    if (d2 >= r * r) return null;
    let d = Math.sqrt(d2);
    if (d < 0.0001) {
      // Center is inside the rect: push out along the closest face.
      const left = x - rect.x;
      const right = rect.x + rect.w - x;
      const top = y - rect.y;
      const bottom = rect.y + rect.h - y;
      const m = Math.min(left, right, top, bottom);
      if (m === left) { dx = -1; dy = 0; d = 0; }
      else if (m === right) { dx = 1; dy = 0; d = 0; }
      else if (m === top) { dx = 0; dy = -1; d = 0; }
      else { dx = 0; dy = 1; d = 0; }
      return { nx: dx, ny: dy, depth: r + m, inside: true };
    }
    return { nx: dx / d, ny: dy / d, depth: r - d, inside: false };
  }

  /**
   * Push a car out of a building. Returns impact damage (0 if none).
   * Cars use a circle for collision: fast, stable, and forgiving to drive.
   */
  function resolveCarRect(car, rect, radius) {
    const hit = circleRect(car.x, car.y, radius == null ? 25 : radius, rect);
    if (!hit) return 0;
    const closing = -(car.vx * hit.nx + car.vy * hit.ny);
    car.x += hit.nx * hit.depth;
    car.y += hit.ny * hit.depth;
    if (closing > 0) {
      car.vx += hit.nx * closing * 1.2;
      car.vy += hit.ny * closing * 1.2;
    }
    car.vx *= 0.42;
    car.vy *= 0.42;
    const damage = Math.max(0, closing - 38) * 0.17;
    car.health = Math.max(0, car.health - damage);
    return damage;
  }

  function collideCircles(a, b) {
    const dx = b.x - a.x;
    const dy = b.y - a.y;
    const rr = (a.radius || 24) + (b.radius || 24);
    const d2 = dx * dx + dy * dy;
    if (d2 >= rr * rr || d2 < 0.0001) return null;
    const d = Math.sqrt(d2);
    return { nx: dx / d, ny: dy / d, depth: rr - d };
  }

  function pointSegmentDistance(px, py, ax, ay, bx, by) {
    const abx = bx - ax;
    const aby = by - ay;
    const l2 = abx * abx + aby * aby;
    if (!l2) return { distance: dist(px, py, ax, ay), x: ax, y: ay, t: 0 };
    let t = ((px - ax) * abx + (py - ay) * aby) / l2;
    t = clamp(t, 0, 1);
    const x = ax + abx * t;
    const y = ay + aby * t;
    return { distance: dist(px, py, x, y), x, y, t };
  }

  function pathLength(points) {
    let total = 0;
    for (let i = 1; i < points.length; i++) total += dist(points[i - 1].x, points[i - 1].y, points[i].x, points[i].y);
    return total;
  }

  function formatMoney(n) {
    return Math.max(0, Math.round(n)).toString().replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  }

  function pad3(n) { return String(Math.max(0, Math.round(n))).padStart(3, '0'); }

  function formatClock(minutes) {
    let m = ((Math.floor(minutes) % 1440) + 1440) % 1440;
    const h = Math.floor(m / 60);
    m = m % 60;
    return String(h).padStart(2, '0') + ':' + String(m).padStart(2, '0');
  }

  function formatDuration(seconds) {
    const s = Math.max(0, Math.round(seconds));
    return String(Math.floor(s / 60)).padStart(2, '0') + ':' + String(s % 60).padStart(2, '0');
  }

  return {
    TAU, clamp, lerp, damp, dist, len, normalizeAngle, angleLerp,
    mulberry32, pick, CAR_DEFAULTS, createCar, stepCar, cancelSlide,
    circleRect, resolveCarRect, collideCircles, pointSegmentDistance,
    pathLength, formatMoney, pad3, formatClock, formatDuration
  };
});
