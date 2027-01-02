'use strict';
// The sky, street and tower windows share a single solar clock.
function buildDistrict(T, city) {
  const { kit, glow } = city.tools,
    scene = city.worldGroup,
    d = MapSys.data;
  const day = { value: 0.5 },
    dusk = { value: 1 },
    sun = { value: new T.Vector3() },
    tick = { value: 0 };
  const uniforms = { day, dusk, sun, tick };
  const vertexShader = `
    varying vec3 world;
    varying vec2 vUv;
    varying vec3 face;
    void main(){
      mat4 m=modelMatrix;
      #ifdef USE_INSTANCING
        m*=instanceMatrix;
      #endif
      vec4 p=m*vec4(position,1.);
      world=p.xyz;
      face=normalize(mat3(m)*normal);
      vUv=uv;
      gl_Position=projectionMatrix*viewMatrix*p;
    }`;
  function material(fragment, side = T.FrontSide) {
    return new T.ShaderMaterial({
      uniforms,
      vertexShader,
      side,
      fragmentShader: `
      varying vec3 world;
      varying vec3 face;
      varying vec2 vUv;
      uniform float day,dusk,tick;
      uniform vec3 sun;
      float hash(vec2 p){
        vec3 q=fract(p.xyx*.107);
        q+=dot(q,q.zyx+33.33);
        return fract((q.x+q.y)*q.z);
      }
      float noise(vec2 p){
        vec2 u=fract(p),q=floor(p);u=u*u*(3.-2.*u);
        return mix(mix(hash(q),hash(q+vec2(1,0)),u.x),mix(hash(q+vec2(0,1)),hash(q+1.),u.x),u.y);
      }
      vec3 horizon(){
        return mix(mix(vec3(.10,.079,.25),vec3(.76,.88,1.),day),vec3(1.,.39,.36),dusk);
      }
      vec3 haze(vec3 c){
        return mix(c,horizon(),smoothstep(180.,1280.,length(cameraPosition-world))*.96);
      }
      void main(){
        vec3 ray=normalize(world-cameraPosition);
        ${fragment}
        gl_FragColor=vec4(c,1.);
      }`,
    });
  }
  const sky = new T.Mesh(
    new T.SphereGeometry(2450, 48, 24),
    material(
      `
    float h=clamp(ray.y,0.,1.);
    float a=distance(ray,sun);
    vec3 zenith=mix(vec3(.032,.015,.13),vec3(.078,.38,.81),day);
    zenith=mix(zenith,vec3(.19,.076,.39),dusk);
    vec3 c=mix(horizon(),zenith,smoothstep(.01,.58,h));
    c+=vec3(.56,.074,.18)*dusk*exp(-abs(h-.175)*7.);
    vec2 u=ray.xz/max(.04,h)*vec2(.92,2.4)+tick*.012;
    float streak=noise(u)*.6+noise(u*2.8)*.28+noise(u*7.)*.12;
    c+=vec3(.23,.14,.073)*smoothstep(.54,.73,streak)*smoothstep(.02,.16,h);
    c+=vec3(.86,.55,.21)*exp(-a*5.)*(dusk+.25);
    float cut=step(.33,fract((h-sun.y)*54.));
    float disc=(1.-smoothstep(.134,.137,a))*max(cut,step(sun.y,h));
    c=mix(c,mix(vec3(1.,.45,.18),vec3(1.,1.,.7),smoothstep(-.13,.12,h-sun.y)),disc);
    c+=step(.9984,hash(floor((ray.xy+ray.z*.8)*710.)))*(1.-day)*(1.-dusk)*smoothstep(.05,.35,h);
    float ridge=.016+.084*noise(ray.xz*12.)+.021*noise(ray.xz*72.);
    c=mix(mix(vec3(.14,.083,.26),vec3(.52,.51,.72),day),c,smoothstep(ridge,ridge+.003,h));
  `,
      T.BackSide
    )
  );
  city.scene.add(sky);
  const roadMat = material(`
    vec2 p=world.xz;
    vec2 q=abs(mod(p+160.,320.)-160.);
    float dist=min(q.x,q.y),along=max(q.x,q.y);
    float grit=hash(floor(p*8.));
    float n=noise(vec2(p.x*3.,p.y*.67))*.66+.34*grit;
    float l=1.-smoothstep(32.,33.,dist);
    vec3 c=mix(vec3(.095,.066,.16),vec3(.32,.31,.41),day);
    c*=.66+.29*n+.22*noise(p*.31);
    vec2 tile=fract(p*.21);
    c+=vec3(.08,.07,.109)*(1.-l)*smoothstep(.023,.042,min(tile.x,tile.y));
    float shine=smoothstep(.1,.88,n);
    float view=exp(-abs(ray.z-sun.z)*8.);
    c+=vec3(1.,.27,.08)*view*dusk*(.15+.72*shine)*smoothstep(.08,.82,ray.x)*l;
    vec2 lane=q.x>q.y?p:p.yx;
    float light=exp(-abs(dist-25.+(n-.5)*9.)*.19)*(.24+.76*shine);
    c+=mix(vec3(.04,.67,.82),vec3(.97,.03,.38),step(160.,mod(lane.x,320.)))*light*(.95-day*.68);
    if(along>42.){
      if(abs(dist-1.03)<.28)c=vec3(1.,.64,.17);
      if((abs(dist-16.)<.19&&mod(along,13.)<6.)||abs(dist-30.)<.28)c=vec3(.84,.81,.73);
    }
    if(along>34.&&along<41.&&dist<29.&&mod(dist,5.)<2.9)c=vec3(.82,.78,.78);
    c=haze(c*(.91+grit*.14));
  `);
  const pavement = new T.Mesh(new T.PlaneGeometry(4400, 4400), roadMat);
  pavement.rotation.x = -Math.PI / 2;
  pavement.position.set(2080, 0, 2080);
  scene.add(pavement);
  const cladding = material(`
    vec2 p=vec2(world.x+world.z,world.y);
    vec2 bay=p/vec2(5.4,6.5);
    vec2 s=fract(bay);
    float key=hash(floor(p.xx/95.)+floor(world.zz/95.));
    float lit=hash(floor(bay));
    vec3 tint=mix(vec3(.061,.052,.15),vec3(.225,.141,.31),key);
    vec3 c=tint+day*vec3(.24,.24,.27);
    c+=dusk*.13*vec3(1.,.31,.15)*max(0.,face.x);
    if(min(s.x,1.-s.x)>.062&&s.y>.21&&s.y<.91){
      c=mix(vec3(.024,.034,.102),vec3(.114,.154,.29),day)+.11*vec3(.8,.3,.67)*s.y;
      c+=vec3(.52,.14,.21)*dusk*(1.-smoothstep(0.,.32,world.y/300.));
      if(lit>.57+.29*day)c=mix(vec3(.24,.85,.96),vec3(1.,.67,.31),step(.76,lit))*(.55+.45*s.y);
      if(s.x>.48&&s.x<.52)c*=.49;
    }
    if(s.y<.04)c*=.63;
    if(world.y<11.)c=vec3(.043,.056,.104)+vec3(.035,.32,.45)*smoothstep(.06,.96,s.x);
    c=haze(c);
  `);
  const blue = 0x11112e,
    cyan = 0x37f8ff,
    pink = 0xff256c,
    yellow = 0xffb52a;
  const signs = [],
    labelNames = [
      'OASIS',
      '深 夜 映 画',
      'M O T E L',
      '落 日 商 店',
      'ARCADE',
      '霓 虹 电 台',
      'NOVA',
      '南 岸 车 房',
    ];
  for (let i = 0; i < labelNames.length; i++) {
    const c = document.createElement('canvas');
    c.width = 768;
    c.height = 160;
    const g = c.getContext('2d');
    g.fillStyle = '#130d28';
    g.fillRect(0, 0, 768, 160);
    const ink = ['#54ffea', '#ff448c', '#ffb244'][i % 3];
    g.strokeStyle = ink;
    g.lineWidth = 6;
    g.strokeRect(8, 8, 752, 144);
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.font = '900 98px Arial, Microsoft YaHei';
    g.shadowBlur = 19;
    g.shadowColor = ink;
    g.fillStyle = ink;
    g.fillText(labelNames[i], 384, 87);
    const tx = new T.CanvasTexture(c);
    signs.push(new T.MeshBasicMaterial({ map: tx }));
  }
  const board = new T.PlaneGeometry(39, 8.2);
  const tiles = new Map();
  function sector(x, z) {
    const key = Math.floor(x / 640) + ':' + Math.floor(z / 640);
    if (!tiles.has(key)) tiles.set(key, kit(scene, 'Boulevard ' + key));
    return tiles.get(key);
  }
  function palm(k, x, z, h, seed) {
    const brown = 0x302036;
    const lean = Math.sin(seed) * 2.85;
    k.bar(brown, [x, 0, z], [x + lean, h, z], 1.09);
    for (let n = 0; n < 7; n++) k.box(0x553749, x + (lean * n) / 7, (h * n) / 7, z, 1.23, 0.22, 1.23);
    for (let i = 0; i < 10; i++) {
      const a = i * 2.4 + seed,
        dx = Math.cos(a),
        dz = Math.sin(a);
      let prev = [x + lean, h, z];
      const size = 9.5 + 2.3 * Math.sin(6.8 * i);
      for (let j = 1; j <= 4; j++) {
        const u = j / 4;
        const p = [x + lean + size * u * dx, h + (9 + (i % 3) * 6) * u - 14 * u * u, z + size * u * dz];
        const dy = p[1] - prev[1];
        k.box(
          i % 2 ? 0x0e5151 : 0x132b3a,
          (prev[0] + p[0]) / 2,
          (prev[1] + p[1]) / 2,
          (prev[2] + p[2]) / 2,
          Math.hypot(size / 4, dy) + 0.22,
          0.46,
          2.13 - 0.96 * u,
          0,
          -a,
          Math.atan2(dy, size / 4)
        );
        if (j < 4)
          for (const side of [-1, 1]) {
            const frond = 3.6 - j * 0.52;
            k.bar(
              i % 2 ? 0x14665a : 0x103340,
              p,
              [
                p[0] + dx * 1.63 - dz * side * frond,
                p[1] - 1.36 - j * 0.44,
                p[2] + dz * 1.63 + dx * side * frond,
              ],
              0.57
            );
          }
        prev = p;
      }
    }
  }
  for (const [i, b] of d.buildings.entries()) {
    if (b.custom) continue;
    const x = b.x + b.w / 2,
      z = b.y + b.h / 2,
      k = sector(x, z);
    const h = (b.renderH = 43 + b.height ** 2 * 24 + (b.district === 2 ? 62 : 0));
    const accent = [cyan, pink, yellow, 0x9870ff][i % 4];
    k.box(0xffffff, x, h / 2, z, b.w, h, b.h, 0, 0, 0, cladding);
    k.box(blue, x, h + 1.3, z, b.w + 1.3, 2.83, b.h + 1.3);
    k.box(accent, x, h + 0.29, z, b.w + 1.55, 0.73, b.h + 1.55, 0, 0, 0, glow);
    k.box(blue, x, h + 5, z, b.w * 0.57, 9, b.h * 0.59);
    if (i % 3 === 0) {
      k.box(blue, x, h + 16, z, 1, 26, 1);
      k.box(pink, x, h + 29, z, 1.1, 2.1, 1.1, 0, 0, 0, glow);
    }
    for (const a of [z % 320 < 160 ? Math.PI : 0, x % 320 < 160 ? -Math.PI / 2 : Math.PI / 2]) {
      const dx = Math.sin(a),
        dz = Math.cos(a);
      const X = x + dx * (b.w / 2 + 0.32),
        Z = z + dz * (b.h / 2 + 0.32),
        w = dx ? b.h : b.w;
      k.box(blue, X, 11.7, Z, w + 1, 1.4, 5.2, 0, a);
      k.box(accent, X + dx * 2.7, 11.6, Z + dz * 2.7, w, 0.41, 0.21, 0, a, 0, glow);
      for (let j = -2; j <= 2; j++)
        k.box(blue, X + j * w * 0.217 * dz, 5.6, Z - j * w * 0.217 * dx, 1.4, 11.2, 1.75, 0, a);
      const sign = new T.Mesh(board, signs[(i + (dx ? 3 : 0)) % 8]);
      sign.position.set(X, 16.7, Z);
      sign.rotation.y = a;
      k.node.add(sign);
      for (const side of [-1, 1]) {
        k.box(blue, X + side * w * 0.461 * dz, h * 0.5, Z - side * w * 0.461 * dx, 2.4, h, 1.1, 0, a);
        k.box(
          accent,
          X + side * w * 0.461 * dz + dx,
          h * 0.56,
          Z - side * w * 0.461 * dx + dz,
          0.65,
          h * 0.82,
          0.49,
          0,
          a,
          0,
          glow
        );
      }
    }
  }
  for (const p of d.parks) {
    const k = sector(p.x, p.y);
    k.box(0x163945, p.x + p.w / 2, 0.04, p.y + p.h / 2, p.w, 0.064, p.h);
    for (let i = 0; i < 8; i++) {
      k.box(0x63485b, p.x + 12 + i * 29, 0.08, p.y + 136, 28.66, 0.03, 44);
      k.box(0xb67b71, p.x + 12 + i * 29, 0.08, p.y + 142, 28.66, 0.04, 0.74);
    }
    for (let j = 0; j < 21; j++) {
      k.box(0x483850, p.x + 116, 0.089, p.y + 5 + j * 10.68, 36, 0.032, 10.41);
    }
    for (let j = 0; j < 7; j++) palm(k, p.x + j * 32, p.y + 22, 22 + (j % 3) * 4, j);
  }
  for (const lake of d.water)
    sector(lake.x, lake.y).box(0x127ba2, lake.x + lake.w / 2, 0.02, lake.y + lake.h / 2, lake.w, 0.02, lake.h);
  for (const { x, y: z } of d.lamps) {
    if (x === 160 && z === 283) continue;
    const k = sector(x, z),
      side = Math.sign(z - Math.round(z / d.cell) * d.cell);
    const color = side > 0 ? pink : cyan;
    k.box(blue, x, 9, z, 0.64, 18, 0.64);
    k.bar(blue, [x, 17, z], [x, 20, z - 10 * side], 0.56);
    k.box(0xffdfa5, x, 19.5, z - side * 9.4, 1.13, 0.39, 4, 0, 0, 0, glow);
    k.box(color, x, 10.65, z, 0.73, 8.32, 0.73, 0, 0, 0, glow);
    if (x % 320 !== 160 || z < 400) palm(k, x + 13, z + side * 2.4, 20 + (x % 13), x + z);
  }
  // The waterfront arcade and the hospital at the two park blocks.
  const west = sector(120, 120);
  for (const [x, z, label] of [
    [160, 101, 0],
    [480, 89, 1],
  ]) {
    west.box(0x303050, x, 13, z, 138, 26, 44);
    west.box(cyan, x, 23, z, 141, 0.69, 46, 0, 0, 0, glow);
    for (const y of [6, 17]) west.box(0x385372, x, y, z + 22.3, 133, 7, 0.68);
    const sign = new T.Mesh(board, signs[label]);
    sign.position.set(x, 17, z + 23);
    west.node.add(sign);
  }
  for (let i = 0; i < 5; i++) palm(west, 35 + i * 54, 257, 24 + i * 1.8, i);
  // Street-side gardens, lit kiosks and stepped retaining walls.
  for (const x of [44, 92, 204, 252, 364, 412, 524, 572]) {
    west.box(0x231935, x, 1.65, 269, 46, 3.3, 10);
    west.box(0xc98b85, x, 3.23, 269, 47, 0.52, 11);
    west.box(pink, x, 2.6, 274.31, 45, 0.34, 0.32, 0, 0, 0, glow);
    for (let j = 0; j < 12; j++) {
      west.gem(j % 2 ? 0x176b69 : 0x233658, x + j * 3.5 - 19, 3.65, 268, 3.81, 2.41 + Math.sin(j) * 0.6, 3.8);
    }
  }
  for (const x of [68, 224, 387, 535]) {
    west.box(0x120f32, x, 6.2, 244, 35, 12.4, 19);
    west.box(0x623450, x, 12.81, 244, 39, 1.2, 23);
    west.box(pink, x, 13.56, 244, 39, 0.61, 23, 0, 0, 0, glow);
    for (let j = 0; j < 6; j++) {
      west.box(0xff7b3b, x - 13 + j * 5.2, 7.52, 253.62, 4.25, 6.7, 0.25, 0, 0, 0, glow);
    }
    const sign = new T.Mesh(board, signs[x % 7]);
    sign.position.set(x, 17.86, 252);
    west.node.add(sign);
  }
  // Traffic gantries sit beyond the zebra crossings and clear tall vehicles.
  for (let x = 320; x < 4160; x += 320)
    for (let z = 320; z < 4160; z += 320) {
      const k = sector(x, z);
      for (const s of [-1, 1]) {
        const px = x - 43 * s;
        k.box(blue, px, 10, z - 34 * s, 0.79, 20, 0.79);
        k.box(blue, px, 20, z - 23 * s, 0.82, 0.82, 22.9);
        k.box(blue, px, 19.12, z - 15 * s, 1.3, 3.38, 8.29);
        for (let i = -1; i < 2; i++) {
          k.box(
            i === 0 ? 0x132535 : i === s ? 0xff305b : cyan,
            px,
            19,
            z - 15 * s + i * 2.51,
            1.43,
            1.46,
            1.46,
            0,
            0,
            0,
            glow
          );
        }
      }
    }
  // Elevated commuter line on the boulevard west of the first junction.
  for (const x of [320, 1600, 2880]) {
    for (let z = 0; z < 4160; z += 160) {
      const k = sector(x, z);
      k.box(blue, x, 33, z + 80, 11, 3.7, 160);
      k.box(cyan, x, 33, z + 80, 11.1, 0.35, 160, 0, 0, 0, glow);
      k.box(blue, x - 38, 16, z + 72, 3, 32, 3);
      k.box(blue, x - 18, 30, z + 72, 43, 3, 3);
    }
  }
  const train = kit(city.scene, 'Night express');
  for (let i = 0; i < 4; i++) {
    train.box(0xcbd4e6, 0, 38.6, i * 36, 8, 7.9, 35);
    train.box(blue, 0, 39.2, i * 36, 8.1, 3.42, 35.1);
    train.box(pink, 0, 36.4, i * 36, 8.2, 0.56, 35.1, 0, 0, 0, glow);
    for (let j = -3; j <= 3; j++)
      train.box(0xffb14a, 0, 39.2, i * 36 + j * 4.54, 8.2, 2.34, 3.3, 0, 0, 0, glow);
  }
  train.finish();
  const regions = [];
  for (const [key, batch] of tiles) {
    const [x, z] = key.split(':').map(Number);
    const group = batch.finish();
    group.traverse((o) => {
      o.updateMatrix();
      o.matrixAutoUpdate = false;
    });
    regions.push({ group, x: x * 640 + 320, z: z * 640 + 320 });
  }
  return (hour, t) => {
    const eye = city.camera.position,
      angle = ((hour - 17.5) * Math.PI) / 12;
    day.value = Utils.clamp(0.4 + 1.08 * Math.sin(((hour - 6) * Math.PI) / 12), 0.01, 1);
    dusk.value = Math.exp(-angle * angle * 5.1);
    tick.value = t;
    sun.value.set(Math.cos(angle), 0.127 - 0.88 * Math.sin(angle), 0.195).normalize();
    if (hour < 5 || hour > 19) sun.value.y = -1;
    else if (hour > 16) sun.value.y += 0.112;
    train.node.position.set(320, 0, ((t * 61 + 80) % 4520) - 164);
    sky.position.copy(eye);
    for (const r of regions) r.group.visible = Math.hypot(eye.x - r.x, eye.z - r.z) < 1440;
    city.hemi.intensity = 0.68 + 0.84 * day.value;
    city.rim.intensity = 0.85 + dusk.value * 0.82;
    city.scene.fog.color.setRGB(
      0.11 + day.value * 0.43 + dusk.value * 0.31,
      0.073 + day.value * 0.46,
      0.22 + day.value * 0.5
    );
  };
}
