'use strict';
// Coordinates are in metres east (+X) and south (+Z). Bearings increase clockwise.
const Pilot = (() => {
  const missions = [
    [
      0,
      '漂流邮袋',
      '渡船离岸时，一只防水邮袋落进了海里。袋口系着一条褪色的红围巾。',
      '最底下一封信没有邮票。母亲在背面画了两只牵着的手，旁边标着“第一次教她打绳结”。',
      [
        [0, 48],
        [22, 78],
        [9, 114],
      ],
    ],
    [
      2,
      '烧焦的船板',
      '煤仓失火后放出的舢板全都空着。去把刻着北岬编号的那块板带回来。',
      '船板上有两组用刀划出的身高线。最后一组的两道刻痕一样高。那是我十五岁的夏天。',
      [
        [0, 45],
        [-39, 68],
        [-32, 103],
        [7, 119],
      ],
    ],
    [
      3,
      '无名岛的钥匙',
      '岛沉下去了。漂在雾里的小木箱似乎锁着什么，一浪一响。',
      '里面是一把细瘦的铜钥匙，和我的一模一样。原来每次值夜前，她也会检查钥匙是否还在口袋里。',
      [
        [0, 42],
        [35, 64],
        [76, 47],
        [97, 82],
      ],
    ],
    [
      5,
      '海底来电',
      '断缆处的浮筏还在发报。暴雨里横流很急，沿绿灯绕开东面的碎礁。',
      '听筒上缠着一圈电工胶布。我记得她给我修坏掉的耳机时，也总会在最后折出一个小小的拉手。',
      [
        [0, 45],
        [-36, 67],
        [-78, 39],
        [-107, 60],
        [-76, 96],
      ],
    ],
    [
      8,
      '第七只纸船',
      '纸船搁在废弃的浮筏上。雾中有两条水道，别抄近路，去确认每一盏航标。',
      '展开纸船，里面是她替我写的请假条。“今天带孩子去海边。她不能一辈子只从塔上看海。”',
      [
        [0, 52],
        [40, 48],
        [71, 13],
        [93, -24],
        [70, -62],
        [33, -80],
      ],
    ],
    [
      11,
      '潮水的另一面',
      '最后一个信号在塔背面。沿外礁绕行半圈，找到她当年亲手关掉的那支手电。',
      '电池仓里卷着一小片负片。照片里，我穿着大一号的雨衣站在艇首，手扶着舷栏。母亲的倒影就在舷窗上。',
      [
        [0, 43],
        [-41, 56],
        [-73, 32],
        [-68, -14],
        [-96, -45],
        [-60, -91],
        [-8, -112],
      ],
    ],
  ].map(([n, title, intro, letter, points], i) => {
    const angle = ((73 * n + 10) * Math.PI) / 180;
    const place = ([x, y]) => ({
      x: x * Math.cos(angle) + y * Math.sin(angle),
      z: x * Math.sin(angle) - y * Math.cos(angle),
    });
    const dock = place([0, 19]),
      course = points.map(place);
    const wreck = course.pop(),
      path = [dock, ...course, wreck],
      rocks = [];
    // Keep the entire centreline clear. Off-course rocks remain obstacles on the way back.
    const distToLeg = (p, a, b) => {
      const x = b.x - a.x,
        z = b.z - a.z;
      const u = Math.min(1, Math.max(0, ((p.x - a.x) * x + (p.z - a.z) * z) / (x * x + z * z)));
      return Math.hypot(p.x - a.x - u * x, p.z - a.z - u * z);
    };
    const rand = Nav.rng(731 + i * 829);
    for (let k = 0; k < 350 && rocks.length < 6 + 2 * i; k++) {
      const leg = Math.floor(rand() * (path.length - 1)),
        a = path[leg],
        b = path[leg + 1];
      const f = rand(),
        t = rand() * Math.PI * 2,
        r = 3 + rand() * 4;
      const p = {
        x: a.x + (b.x - a.x) * f + 20 * Math.sin(t),
        z: a.z + (b.z - a.z) * f + 20 * Math.cos(t),
        r,
      };
      if (
        Math.hypot(p.x, p.z) < 24 ||
        path.slice(1).some((v, j) => distToLeg(p, path[j], v) < r + 9) ||
        rocks.some((v) => distance(v, p) < v.r + r + 3)
      )
        continue;
      rocks.push(p);
    }
    return {
      n,
      title,
      intro,
      letter,
      course,
      dock,
      wreck,
      rocks,
      yaw: Nav.mod(73 * n + 10, 360),
      flow: [0, 0.5, 0.75, 1.3, 0.95, 1.15][i],
    };
  });
  function distance(p, q) {
    return Math.hypot(p.x - q.x, p.z - q.z);
  }
  function start(i) {
    const m = missions[i];
    return {
      i,
      ...m.dock,
      yaw: m.yaw,
      speed: 0,
      turn: 0,
      checkpoint: 0,
      cargo: false,
      time: 0,
      bumps: 0,
      cool: 0,
      look: 0,
      pitch: -10,
    };
  }
  function target(p) {
    const m = missions[p.i];
    const point = p.cargo ? m.dock : m.course[p.checkpoint] || m.wreck;
    const bearing = Nav.mod((Math.atan2(point.x - p.x, p.z - point.z) * 180) / Math.PI, 360);
    return {
      point,
      bearing,
      delta: Nav.diff(bearing, p.yaw),
      distance: distance(point, p),
      gate: !p.cargo && p.checkpoint < m.course.length,
    };
  }
  function step(p, k, dt) {
    const m = missions[p.i];
    const press = (a, b) => Number(!!(k[a] || k[b]));
    const thrust = press('KeyW', 'ArrowUp') - press('KeyS', 'ArrowDown');
    const steer = press('KeyD', 'ArrowRight') - press('KeyA', 'ArrowLeft');
    p.time += dt;
    p.cool = Math.max(0, p.cool - dt);
    p.turn += (steer - p.turn) * (1 - Math.exp(-dt * 6));
    p.yaw = Nav.mod(p.yaw + p.turn * (53 - Math.abs(p.speed) * 1.5) * dt, 360);
    const a = (p.yaw * Math.PI) / 180;
    const desired = k.Space ? 0 : thrust > 0 ? 10 : thrust < 0 ? -4 : 0;
    p.speed += (desired - p.speed) * (1 - Math.exp(-dt * (k.Space ? 5 : thrust === 0 ? 1.1 : 1.6)));
    if (k.Space) p.speed *= Math.exp(-dt * 6);
    const flow = m.flow * (0.6 + 0.4 * Math.sin(p.time * 0.3));
    p.x += (Math.sin(a) * p.speed + flow) * dt;
    p.z += (-Math.cos(a) * p.speed + flow * 0.36) * dt;
    let event = '';
    for (const rock of [{ x: 0, z: 0, r: 10 }, ...m.rocks]) {
      const d = distance(p, rock),
        min = rock.r + 2.1;
      if (d >= min) continue;
      const nx = d ? (p.x - rock.x) / d : 1,
        nz = d ? (p.z - rock.z) / d : 0;
      p.x = rock.x + nx * min;
      p.z = rock.z + nz * min;
      if (p.speed * (Math.sin(a) * nx - Math.cos(a) * nz) < 0) {
        if (p.cool === 0 && Math.abs(p.speed) > 1.5) {
          event = 'hit';
          p.bumps++;
          p.cool = 2;
        }
        p.speed *= -0.24;
      }
    }
    // The pier and the salvage raft have padded fenders, so touching them adds no time.
    const pier = { x: m.dock.x * 0.66, z: m.dock.z * 0.66 };
    for (const obj of p.cargo ? [pier] : [pier, m.wreck]) {
      const d = distance(p, obj),
        min = obj === pier ? 5.5 : 4.8;
      if (d >= min) continue;
      const nx = d ? (p.x - obj.x) / d : 1,
        nz = d ? (p.z - obj.z) / d : 0;
      p.x = obj.x + nx * min;
      p.z = obj.z + nz * min;
      if (p.speed * (Math.sin(a) * nx - Math.cos(a) * nz) < 0) p.speed *= -0.15;
    }
    const radius = Math.hypot(p.x, p.z);
    if (radius > 146) {
      p.x *= 145 / radius;
      p.z *= 145 / radius;
      p.speed = 0;
      if (!p.cool) {
        event = 'limit';
        p.cool = 2;
      }
    }
    const t = target(p);
    if (t.gate && t.distance <= 5.5) {
      p.checkpoint++;
      event = 'gate';
    }
    return event;
  }
  function recover(p) {
    const t = target(p);
    if (t.gate) return 'gate';
    if (t.distance > 10) return 'far';
    if (Math.abs(p.speed) > 2.5) return 'fast';
    if (p.cargo) return 'dock';
    p.cargo = true;
    return 'lift';
  }
  return { missions, start, target, step, recover, distance };
})();
