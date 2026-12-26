/* ============================================================
 * 箱庭小镇 HAKONIWA TOWN · dynamics.js
 * 昼夜循环（太阳/月亮/天空/雾/星光/灯光切换）与动态元素：
 * 云、飞鸟、风车、摩天轮、灯塔光束、小船、行人、炊烟、
 * 萤火虫、水灯、喷泉、烟花、旗帜、时钟指针、树木摇曳
 * ============================================================ */
(function () {
  'use strict';
  var H = window.H;
  var scene = null;

  H.updaters = []; // fn(dt, t)
  H.env = { t: 0.30, speed: 1, playing: true };
  H.state = { autoRotate: true, dynamics: true, fireworks: true };

  // 相位名（按一天时刻）
  function phaseName(t) {
    var h = t * 24;
    if (h < 4.5) return '深夜';
    if (h < 6.5) return '黎明';
    if (h < 9) return '清晨';
    if (h < 12) return '上午';
    if (h < 13.5) return '正午';
    if (h < 16.5) return '下午';
    if (h < 18.5) return '黄昏';
    if (h < 21) return '夜晚';
    return '深夜';
  }

  // ---------- 天空穹顶 ----------
  function buildSky() {
    var mat = new THREE.ShaderMaterial({
      side: THREE.BackSide,
      depthWrite: false,
      fog: false,
      uniforms: {
        uTop: { value: H.col('#3d7fd0') },
        uBottom: { value: H.col('#cfe8f5') },
        uSunDir: { value: new THREE.Vector3(0, 1, 0) },
        uSunGlow: { value: H.col('#fff2c4') },
        uSunAmount: { value: 0.4 },
        uMoonDir: { value: new THREE.Vector3(0, -1, 0) },
        uMoonAmount: { value: 0 }
      },
      vertexShader: [
        'varying vec3 vDir;',
        'void main(){ vDir = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }'
      ].join('\n'),
      fragmentShader: [
        'uniform vec3 uTop;',
        'uniform vec3 uBottom;',
        'uniform vec3 uSunDir;',
        'uniform vec3 uSunGlow;',
        'uniform float uSunAmount;',
        'uniform vec3 uMoonDir;',
        'uniform float uMoonAmount;',
        'varying vec3 vDir;',
        'void main(){',
        '  vec3 d = normalize(vDir);',
        '  float h = clamp(d.y*0.5+0.5, 0.0, 1.0);',
        '  vec3 col = mix(uBottom, uTop, pow(h, 0.85));',
        '  float s = max(dot(d, uSunDir), 0.0);',
        '  col += uSunGlow * (pow(s, 350.0)*1.2 + pow(s, 24.0)*0.35) * uSunAmount;',
        '  float m = max(dot(d, uMoonDir), 0.0);',
        '  col += vec3(0.75,0.85,1.0) * (pow(m, 500.0)*0.9 + pow(m, 30.0)*0.12) * uMoonAmount;',
        '  gl_FragColor = vec4(col, 1.0);',
        '  #include <tonemapping_fragment>',
        '  #include <colorspace_fragment>',
        '}'
      ].join('\n')
    });
    var sky = new THREE.Mesh(H.sphGeo(430, 40, 20), mat);
    scene.add(sky);
    return mat;
  }

  // ---------- 星星 ----------
  function buildStars() {
    var N = 420;
    var pos = new Float32Array(N * 3);
    var i;
    for (i = 0; i < N; i++) {
      var a = H.rng() * Math.PI * 2;
      var el = Math.asin(H.rng() * 0.92 + 0.06);
      var r = 400;
      pos[i * 3] = Math.cos(el) * Math.cos(a) * r;
      pos[i * 3 + 1] = Math.sin(el) * r;
      pos[i * 3 + 2] = Math.cos(el) * Math.sin(a) * r;
    }
    var geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    var mat = new THREE.PointsMaterial({
      color: 0xeaf2ff, size: 1.6, sizeAttenuation: false,
      transparent: true, opacity: 0, depthWrite: false, fog: false
    });
    var stars = new THREE.Points(geo, mat);
    stars.frustumCulled = false;
    scene.add(stars);
    return stars;
  }

  // ---------- 太阳 / 月亮 ----------
  function buildSunMoon() {
    var sunGlow = H.glowTexture('rgba(255,240,200,1)', 'rgba(255,190,110,0.5)');
    var sun = new THREE.Sprite(new THREE.SpriteMaterial({
      map: sunGlow, transparent: true, depthWrite: false, fog: false
    }));
    sun.scale.set(52, 52, 1);
    scene.add(sun);
    var sunCore = new THREE.Mesh(
      H.sphGeo(7, 20, 16),
      new THREE.MeshBasicMaterial({ color: 0xfff2c4, fog: false })
    );
    scene.add(sunCore);

    var moonGlow = H.glowTexture('rgba(220,235,255,1)', 'rgba(150,180,255,0.4)');
    var moon = new THREE.Sprite(new THREE.SpriteMaterial({
      map: moonGlow, transparent: true, opacity: 0, depthWrite: false, fog: false
    }));
    moon.scale.set(34, 34, 1);
    scene.add(moon);
    var moonCore = new THREE.Mesh(
      H.sphGeo(4.2, 20, 16),
      new THREE.MeshBasicMaterial({ color: 0xe8f0ff, fog: false })
    );
    moonCore.visible = false;
    scene.add(moonCore);
    return { sun: sun, sunCore: sunCore, moon: moon, moonCore: moonCore };
  }

  // ---------- 云 ----------
  function buildClouds() {
    var cloudMat = new THREE.MeshStandardMaterial({
      color: 0xffffff, roughness: 1, transparent: true, opacity: 0.9,
      emissive: 0x8898b0, emissiveIntensity: 0.55
    });
    H.cloudMat = cloudMat;
    var clouds = [];
    for (var i = 0; i < 10; i++) {
      var g = new THREE.Group();
      var n = 3 + Math.floor(H.rng() * 4);
      for (var j = 0; j < n; j++) {
        var s = new THREE.Mesh(new THREE.SphereGeometry(H.rand(1.8, 3.4), 12, 9), cloudMat);
        s.position.set(H.rand(-3, 3), H.rand(-0.8, 0.8), H.rand(-1.6, 1.6));
        s.scale.y = 0.5;
        g.add(s);
      }
      g.position.set(H.rand(-70, 70), H.rand(42, 58), H.rand(-70, 70));
      g.userData.speed = H.rand(0.5, 1.4);
      scene.add(g);
      clouds.push(g);
    }
    return clouds;
  }

  // ---------- 飞鸟 ----------
  function buildBirds() {
    var birds = [];
    for (var i = 0; i < 10; i++) {
      var g = new THREE.Group();
      var body = new THREE.Mesh(H.coneGeo(0.18, 1.0, 6),
        new THREE.MeshStandardMaterial({ color: 0x3a3f4a, roughness: 0.8 }));
      body.rotation.x = Math.PI / 2;
      body.castShadow = true;
      g.add(body);
      var wingGeo = H.planeGeo(0.85, 0.32);
      var wingMat = new THREE.MeshStandardMaterial({ color: 0x4a4f5a, side: THREE.DoubleSide, roughness: 0.8 });
      var wlP = new THREE.Group();
      var wl = new THREE.Mesh(wingGeo, wingMat);
      wl.rotation.x = -Math.PI / 2;   // 水平翼面
      wl.position.set(-0.45, 0, 0);
      wlP.add(wl);
      g.add(wlP);
      var wrP = new THREE.Group();
      var wr = new THREE.Mesh(wingGeo, wingMat);
      wr.rotation.x = -Math.PI / 2;
      wr.position.set(0.45, 0, 0);
      wrP.add(wr);
      g.add(wrP);
      g.userData = {
        radius: H.rand(18, 42), height: H.rand(15, 26),
        speed: H.rand(0.10, 0.24), phase: H.rng() * 6.28, wlP: wlP, wrP: wrP
      };
      scene.add(g);
      birds.push(g);
    }
    return birds;
  }

  // ---------- 小船（沿河往返） ----------
  function buildBoat() {
    var g = new THREE.Group();
    g.name="river-ferry";
    // The spline's tangent is local +Z. Use lofted waterlines for a flared bow.
    function fit(geo, color, x, y, z) {
      var m = new THREE.Mesh(geo, H.mat(color));
      m.position.set(x,y,z);
      m.castShadow=true;
      g.add(m);
      return m;
    }
    function shell(bottom, top, a, b, color) {
      var pts = [], idx = [];
      var frame = [[-.46,-1.5],[-.64,-1.12],[-.66,.65],[-.5,1.24],[0,1.76],[.5,1.24],[.66,.65],[.64,-1.12],[.46,-1.5]];
      for (var i=0;i<frame.length;i++) {
        var j=i*2,k=(j+2)%18;
        var x=frame[i][0],z=frame[i][1];
        pts.push(x*a,bottom,z*a,x*b,top,z*b);
        idx.push(j,k,j+1,k,k+1,j+1);
        if(i>0 && i<8)idx.push(1,j+1,k+1,0,k,j);
      }
      var geo=new THREE.BufferGeometry();
      geo.setAttribute('position',new THREE.Float32BufferAttribute(pts,3));
      geo.setIndex(idx);geo.computeVertexNormals();
      fit(geo,color,0,0,0);
    }
    shell(-.22,.31,.73,1,'#bf4a39');
    shell(.31,.4,1.04,1.04,'#26384d');
    shell(.4,.46,1,1,'#edb473');
    fit(H.boxGeo(.97,.67,1.24),'#fff1d0',0,.79,-.06);
    fit(H.boxGeo(1.15,.1,1.45),'#267d83',0,1.16,-.06);
    fit(H.boxGeo(.8,.31,.03),'#384e62',0,.88,.57);
    for(var side of [-1,1]){
      for(var n=-1;n<2;n++)fit(H.boxGeo(.035,.3,.27),'#384e62',side*.49,.88,n*.36-.06);
      for(var z of [-.87,.78])fit(new THREE.TorusGeometry(.15,.05,6,16),'#293947',side*.665,.38,z).rotation.y=Math.PI/2;
      fit(new THREE.TorusGeometry(.147,.045,6,16),'#fcf0cf',side*.518,.69,-.39).rotation.y=Math.PI/2;
    }
    fit(H.cylGeo(.16,.2,.68,12),'#dc553c',0,1.38,-.49);
    fit(H.cylGeo(.19,.19,.14,12),'#243545',0,1.71,-.49);
    fit(H.cylGeo(.025,.032,1.18,6),'#785435',0,1.67,.4);
    var flag=new THREE.Mesh(H.planeGeo(.58,.32),new THREE.MeshStandardMaterial({color:0xe34432,side:THREE.DoubleSide}));
    flag.position.set(.29,2.07,.4);
    g.add(flag);
    H.boatFlag = flag;
    scene.add(g);
    var pts = [
      new THREE.Vector3(24, -0.24, 50),
      new THREE.Vector3(22, -0.15, 48),
      new THREE.Vector3(17, 0.05, 43),
      new THREE.Vector3(13, 0.3, 38),
      new THREE.Vector3(10.2, 0.62, 33.5)
    ];
    var curve = new THREE.CatmullRomCurve3(pts, false, 'catmullrom', 0.4);
    return { g: g, curve: curve };
  }

  // ---------- 行人 ----------
  function buildNpcs() {
    var loops = [
      [[3.65,0],[2.55,2.55],[0,3.65],[-2.55,2.55],[-3.65,0],[-2.55,-2.55],[0,-3.65],[2.55,-2.55]],                                  // 广场环行
      [[7, 0], [13, 0], [19, 0], [21.5, -4], [23, -8]],                    // 东街→神社参道
      [[0, 11], [4, 15], [8, 20], [12, 25], [16, 30], [19, 35], [21, 40], [22.5, 45]], // 海港道
      [[-8, 11], [-12, 12.5], [-16, 14], [-20, 15.5], [-23, 16.8]],        // 城堡道
      [[8, -11], [10.5, -14], [13, -17], [14.5, -18.5]],                   // 风车道
      [[-7, 0], [-13, 0], [-19, 0], [-19, -3], [-13, -3], [-7, -3]],       // 西街环线
      [[7, 0], [11, 0], [15, 0], [19, 0], [21.5, 1], [24, 2], [27.5, 3], [31, 4.5], [35, 6], [39, 7.5]] // 灯塔道
    ];
    var colors = [0xe2685f, 0x5b8f8b, 0xe8c66a, 0x8f7fb8, 0x6fa3d8, 0xf0a8c4];
    var routes=['广场','参道','海港','城堡','风车','西街','灯塔'];
    var npcs = [];
    for (var i = 0; i < loops.length; i++) {
      var g = new THREE.Group();
      g.userData.route=routes[i];
      var body = new THREE.Mesh(H.geo('woolCoat',function(){
        return new THREE.LatheGeometry([[.28,-.425],[.305,-.407],[.255,-.063],[.24,.14],[.267,.291],[.256,.344],[.193,.425],[.126,.441]].map(function(p){return new THREE.Vector2(...p)}),16);
      }), H.mat(colors[i % colors.length]));
      body.position.y = 0.9;
      body.castShadow = true;
      g.add(body);
      var head = new THREE.Mesh(H.sphGeo(0.2, 10, 8), H.mat('#f2c9a8'));
      head.position.y = 1.55;
      head.castShadow = true;
      g.add(head);
      var hair = new THREE.Mesh(H.geo('hair', function () { return new THREE.SphereGeometry(0.21, 10, 8, 0, Math.PI * 2, 0, Math.PI * 0.48); }), H.mat(['#5a4636','#41303a','#5d4034','#bc8355'][i%4]));
      hair.position.y = 1.58;
      g.add(hair);
      const kit=H.craftMesh(THREE,g,'tailoring');
      for(const side of [-1,1]){
        kit.ball(hair.material.color,side*.157,1.607,.086,.053,.104,.072);
        kit.beam('#674131',side*.078,1.594,.186,.056,.009,.012,0,side*.32,side*.12);
        kit.ball('#fff4dc',side*.074-.006,1.559,.214,.007,.007,.005);
        kit.beam('#72483e',side*.017,1.478,.185,.039,.009,.01,0,0,side*.19);
        kit.beam('#724938',side*.118,.754,.228,.115,.042,.033,0,side*.43,-side*.18);
        for(let j=0;j<4;j++)kit.ball(hair.material.color,side*(.021+j*.041),1.648+.016*Math.sin(j+i),.169-j*j*.006,.046,.053,.047);
      }
      kit.drum('#734b38',0,1.536,.204,.013,.019,.013,Math.PI/2);
      kit.finish();
      // 腿以髋部为轴摆动：几何体沿自身 Y 轴下移半长（原代码对同一份几何体 translate 了两次，
      // 摆动轴心被推到 -0.4 而不是 -0.2）
      var legGeo = new THREE.BoxGeometry(0.12, 0.5, 0.12);
      legGeo.translate(0, -0.2, 0);
      var legMat = H.mat('#3a3f4a');
      var legL = new THREE.Mesh(legGeo, legMat);
      legL.position.set(-0.12, 0.45, 0);
      g.add(legL);
      var legR = new THREE.Mesh(legGeo, legMat);
      legR.position.set(0.12, 0.45, 0);
      g.add(legR);
      var arms = [];
      function detail(parent, shape, color, x, y, z) {
        var piece = new THREE.Mesh(shape, H.mat(color));
        piece.position.set(x, y, z);
        parent.add(piece);
        return piece;
      }
      for (var side = -1; side <= 1; side += 2) {
        detail(g, H.sphGeo(.026, 7, 5), '#322333', side*.074, 1.55, .191);
        var shoulder = new THREE.Group();
        shoulder.position.set(side*.278, 1.24, 0);
        g.add(shoulder);
        arms.push(shoulder);
        detail(shoulder,H.cylGeo(.09,.069,.39,7),colors[i % colors.length],0,-.16,0);
        detail(shoulder,H.sphGeo(.076,7,5),'#f2c9a8',0,-.389,.028);
        detail(side < 0 ? legL : legR,H.boxGeo(.147,.105,.226),'#49363a',0,-.373,.03);
      }
      var accent=['#f6d08d','#b9472f','#355c79','#e6ccc2','#874457','#3f6978','#efd994'][i];
      detail(g,H.cylGeo(.252,.269,.102,12),accent,0,1.302,0);
      var scarf=detail(g,H.boxGeo(.111,.33,.056),accent,.096,1.135,.238);
      scarf.rotation.z=.22;
      for(var button=0;button<3;button++)
        detail(g,H.sphGeo(.021,6,4),'#ffe6a4',-.05,1.11-button*.193,.254+.014*button);
      for(var s=-1;s<=1;s+=2){
        detail(g,H.sphGeo(.041,7,5),'#ebac8f',s*.194,1.526,0);
        detail(g,H.sphGeo(.025,6,4),'#e99371',s*.108,1.51,.15);
        detail(arms[s<0?0:1],H.cylGeo(.078,.081,.068,8),accent,0,-.329,0);
      }
      if(i===2 || i===6){
        // Maritime routes carry a knotted neckerchief and a sailor cap.
        detail(g,H.cylGeo(.22,.206,.12,12),'#ffedd1',0,1.732,0);
        detail(g,H.cylGeo(.215,.218,.043,12),'#264861',0,1.699,0);
        detail(g,H.cylGeo(.147,.147,.028,12),'#264861',0,1.666,.133);
        detail(g,H.sphGeo(.036,7,5),'#dbb36c',0,1.737,.209);
        detail(g,H.boxGeo(.275,.199,.125),'#965b3e',-.199,.877,.184).rotation.y=-.55;
      }else if(i===3){
        detail(g,H.cylGeo(.245,.224,.14,12),accent,0,1.714,0);
        detail(g,H.cylGeo(.33,.34,.042,14),'#b5734f',0,1.674,0);
        detail(g,H.sphGeo(.057,8,6),'#d45145',.193,1.73,.137);
      }else if (i%2) {
        detail(g,H.cylGeo(.212,.231,.112,12),'#b14e30',0,1.726,0);
        detail(g,H.cylGeo(.156,.157,.024,12),'#c86034',0,1.675,.154);
      } else {
        detail(g,H.boxGeo(.39,.49,.186),'#965436',0,.953,-.278);
        detail(g,H.boxGeo(.304,.175,.07),'#e4ae69',0,.856,-.384);
      }
      g.name='pedestrian';
      // Non-looping streets retrace the road instead of crossing buildings.
      var path=loops[i].slice();
      if(i!==0 && i!==5)path=path.concat(path.slice(1,-1).reverse());
      var start=H.rng();
      var x0=H.lerp(path[0][0],path[1][0],start),z0=H.lerp(path[0][1],path[1][1],start);
      g.position.set(x0,H.groundHeight(x0,z0),z0);
      g.rotation.y=Math.atan2(path[1][0]-path[0][0],path[1][1]-path[0][1]);
      scene.add(g);
      npcs.push({
        g:g, path:path, idx:0, t:start, pause:0, gait:0,
        speed: H.rand(1.1, 1.7), arms: arms, legL: legL, legR: legR, phase: H.rng() * 6.28,
        gy:g.position.y
      });
    }
    return npcs;
  }

  // ---------- 炊烟 ----------
  function buildSmoke() {
    var origins = H.smokeOrigins;
    var N = origins.length * 12;
    var pos = new Float32Array(N * 3);
    var geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    var smokeTex = H.glowTexture('rgba(216,221,226,0.85)', 'rgba(216,221,226,0.3)');
    var mat = new THREE.PointsMaterial({
      color: 0xd8dde2, size: 0.45, map: smokeTex, transparent: true, opacity: 0.32,
      depthWrite: false, alphaTest: 0.02
    });
    var points = new THREE.Points(geo, mat);
    points.frustumCulled = false;
    scene.add(points);
    return { points: points, origins: origins, n: N };
  }

  // ---------- 萤火虫 ----------
  function buildFireflies() {
    var N = 70;
    var pos = new Float32Array(N * 3);
    var geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    var mat = new THREE.PointsMaterial({
      color: 0xffe9a0, size: 0.32, transparent: true, opacity: 0,
      blending: THREE.AdditiveBlending, depthWrite: false, fog: false
    });
    var points = new THREE.Points(geo, mat);
    points.frustumCulled = false;
    points.visible = false;
    scene.add(points);
    var flies = [];
    for (var i = 0; i < N; i++) {
      var a = H.rng() * Math.PI * 2, r = H.rand(6, 30);
      var x = Math.cos(a) * r, z = Math.sin(a) * r;
      flies.push({
        x: x, y: H.groundHeight(x, z) + H.rand(0.8, 3.2), z: z,
        ph: H.rng() * 6.28, sp: H.rand(0.4, 1.1)
      });
    }
    return { points: points, flies: flies };
  }

  // ---------- 湖上水灯 ----------
  function buildLanterns() {
    var lanterns = [];
    for (var i = 0; i < 5; i++) {
      var g = new THREE.Group();
      var body = new THREE.Mesh(H.boxGeo(0.5, 0.45, 0.5), H.mat('#f5d76e'));
      body.castShadow = true;
      g.add(body);
      var glow = new THREE.Mesh(H.sphGeo(0.16, 8, 6), H.lanternGlowMat);
      glow.position.y = 0.1;
      g.add(glow);
      var top = new THREE.Mesh(H.coneGeo(0.34, 0.22, 4), H.mat('#c9403a'));
      top.position.y = 0.34;
      g.add(top);
      var a = H.rng() * Math.PI * 2;
      g.position.set(H.LAKE.x + Math.cos(a) * 3.4, H.LAKE_Y + 0.05, H.LAKE.z + Math.sin(a) * 3.4);
      scene.add(g);
      lanterns.push({ g: g, a: a, r: H.rand(2.2, 4.2), sp: H.rand(0.05, 0.12), ph: H.rng() * 6.28 });
    }
    return lanterns;
  }

  // ---------- 烟花 ----------
  function buildFireworks() {
    var active = [];
    var nextAt = 3;
    function spawn(now) {
      var center = new THREE.Vector3(H.rand(-26, 26), H.rand(22, 38), H.rand(-26, 26));
      var N = 130;
      var pos = new Float32Array(N * 3);
      var col = new Float32Array(N * 3);
      var vel = [];
      var hue = H.rng();
      var base = new THREE.Color().setHSL(hue, 0.9, 0.62);
      for (var i = 0; i < N; i++) {
        pos[i * 3] = center.x; pos[i * 3 + 1] = center.y; pos[i * 3 + 2] = center.z;
        var v = new THREE.Vector3(
          H.rand(-1, 1), H.rand(-0.6, 1), H.rand(-1, 1)
        ).normalize().multiplyScalar(H.rand(4.5, 8.5));
        vel.push(v);
        var c = base.clone().offsetHSL(H.rand(-0.06, 0.06), 0, H.rand(-0.12, 0.12));
        col[i * 3] = c.r; col[i * 3 + 1] = c.g; col[i * 3 + 2] = c.b;
      }
      var geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
      geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
      var mat = new THREE.PointsMaterial({
        size: 0.85, vertexColors: true, transparent: true, opacity: 1,
        blending: THREE.AdditiveBlending, depthWrite: false, fog: false
      });
      var points = new THREE.Points(geo, mat);
      points.frustumCulled = false;
      scene.add(points);
      active.push({ points: points, vel: vel, life: 0, dur: 2.4 });
    }
    function update(dt, t) {
      if (!H.state.fireworks || H.env.nightF < 0.55) return;
      if (t > nextAt) {
        spawn(t);
        nextAt = t + H.rand(5, 11);
      }
      var i, j;
      for (i = active.length - 1; i >= 0; i--) {
        var fw = active[i];
        fw.life += dt;
        var posAttr = fw.points.geometry.attributes.position;
        for (j = 0; j < fw.vel.length; j++) {
          var v = fw.vel[j];
          v.y -= 4.2 * dt;
          v.multiplyScalar(0.985);
          posAttr.setXYZ(j, posAttr.getX(j) + v.x * dt, posAttr.getY(j) + v.y * dt, posAttr.getZ(j) + v.z * dt);
        }
        posAttr.needsUpdate = true;
        fw.points.material.opacity = Math.max(0, 1 - fw.life / fw.dur);
        if (fw.life >= fw.dur) {
          scene.remove(fw.points);
          fw.points.geometry.dispose();
          fw.points.material.dispose();
          active.splice(i, 1);
        }
      }
    }
    return { update: update };
  }

  // ---------- 昼夜循环主更新 ----------
  var skyMat, stars, sunMoon, clouds, birds, boat, npcs, smoke, fireflies, lanterns, fireworks;

  H.setupDynamics = function (sceneRef) {
    scene = sceneRef;
    skyMat = buildSky();
    stars = buildStars();
    sunMoon = buildSunMoon();
    clouds = buildClouds();
    birds = buildBirds();
    boat = buildBoat();
    npcs = buildNpcs();
    smoke = buildSmoke();
    fireflies = buildFireflies();
    lanterns = buildLanterns();
    fireworks = buildFireworks();

    // 环境光与主方向光
    var hemi = new THREE.HemisphereLight(0xbfe3f5, 0x3a4a2f, 0.6);
    scene.add(hemi);
    var dir = new THREE.DirectionalLight(0xfff2df, 1.2);
    dir.position.set(60, 90, 40);
    dir.castShadow = true;
    var shadowSize = (typeof matchMedia === 'function' && matchMedia('(max-width: 760px)').matches) ? 1024 : 2048;
    dir.shadow.mapSize.set(shadowSize, shadowSize);
    dir.shadow.camera.left = -72; dir.shadow.camera.right = 72;
    dir.shadow.camera.top = 72; dir.shadow.camera.bottom = -72;
    dir.shadow.camera.near = 10; dir.shadow.camera.far = 320;
    dir.shadow.bias = -0.0006;
    scene.add(dir);
    // 冷色补光（增加体积层次）
    var fill = new THREE.DirectionalLight(0xbfd9f5, 0);
    fill.position.set(-70, 50, -60);
    scene.add(fill);
    H.hemi = hemi;
    H.dir = dir;
    H.fill = fill;

    // 雾
    scene.fog = new THREE.FogExp2(0xbfd9e8, 0.0028);

    // ---- 每帧复用的临时对象（避免逐帧 new Vector3/Color 造成 GC 抖动） ----
    var TMP = {
      sunDir: new THREE.Vector3(),
      moonDir: new THREE.Vector3(),
      top: new THREE.Color(), bot: new THREE.Color(),
      sky: new THREE.Color(), deep: new THREE.Color(), shallow: new THREE.Color(),
      a: new THREE.Color(), b: new THREE.Color(), c: new THREE.Color(), d: new THREE.Color()
    };
    var PAL = {
      topN: H.col('#0b1026'), topD: H.col('#3d7fd0'), topK: H.col('#4a3f7d'),
      botN: H.col('#1c2547'), botD: H.col('#cfe8f5'), botK: H.col('#ff9a63'),
      glowWarm: H.col('#fff2c4'), glowDusk: H.col('#ff9a63'),
      deepN: H.col('#0e2f4e'), deepD: H.col('#2c6a9e'),
      shalN: H.col('#2b5d80'), shalD: H.col('#6fc0dc'),
      skyDay: H.col('#cfe8f5'), hemiDay: H.col('#bfe3f5'),
      dirDusk: H.col('#ff9d5c'), dirDay: H.col('#fff2df'),
      cloudN: H.col('#b0bdd2'), cloudD: H.col('#ffffff')
    };

    // 循环更新
    H.updateCycle = function (dt) {
      var env = H.env;
      if (env.playing) {
        env.t = (env.t + dt * env.speed / 60) % 1;
        if (env.t < 0) env.t += 1;   // 防御：负向速度/外部写入越界
      }
      var t = env.t;
      var ang = (t - 0.25) * Math.PI * 2;
      var el = Math.sin(ang);
      var az = ang;
      var sunDir = TMP.sunDir.set(
        Math.cos(az) * Math.cos(el),
        Math.sin(el),
        Math.sin(az) * Math.cos(el)
      ).normalize();
      var dayF = H.smoothstep(-0.02, 0.18, el);
      var nightF = H.smoothstep(0.02, -0.22, el);
      var duskF = Math.exp(-(el * el) / 0.045);
      env.dayF = dayF; env.nightF = nightF; env.duskF = duskF;
      env.sunDir = sunDir;

      // 天空颜色
      var top = TMP.top.copy(PAL.topN).lerp(PAL.topD, dayF).lerp(PAL.topK, duskF * 0.75);
      var bot = TMP.bot.copy(PAL.botN).lerp(PAL.botD, dayF).lerp(PAL.botK, duskF * 0.8);
      skyMat.uniforms.uTop.value.copy(top);
      skyMat.uniforms.uBottom.value.copy(bot);
      skyMat.uniforms.uSunDir.value.copy(sunDir);
      skyMat.uniforms.uSunGlow.value.copy(
        TMP.a.copy(PAL.glowWarm).lerp(PAL.glowDusk, duskF * 0.9)
      );
      skyMat.uniforms.uSunAmount.value = 0.35 * dayF + duskF * 1.1;
      skyMat.uniforms.uMoonDir.value.copy(sunDir).multiplyScalar(-1);
      skyMat.uniforms.uMoonAmount.value = nightF * 1.0;

      // 雾
      scene.fog.color.copy(bot);
      scene.fog.density = 0.0052 - 0.0024 * dayF + duskF * 0.0006;

      // 水面颜色随时间变化（夜晚海面不再反光发亮）
      var skyC = TMP.sky.copy(bot).lerp(PAL.skyDay, 0.3);
      var deepC = TMP.deep.copy(PAL.deepN).lerp(PAL.deepD, dayF);
      var shalC = TMP.shallow.copy(PAL.shalN).lerp(PAL.shalD, dayF);
      for (var w = 0; w < H.waterMats.length; w++) {
        H.waterMats[w].uniforms.uSky.value.copy(skyC);
        H.waterMats[w].uniforms.uDeep.value.copy(deepC);
        H.waterMats[w].uniforms.uShallow.value.copy(shalC);
      }

      // 灯光（黄昏保留金色余晖；降低环境光提高明暗对比）
      hemi.intensity = 0.19 + 0.82 * dayF + 0.26 * duskF;
      hemi.color.copy(bot).lerp(PAL.hemiDay, 0.5);
      fill.intensity = 0.08 + 0.36 * dayF;
      if (el > 0.02) {
        dir.position.copy(sunDir).multiplyScalar(150);
        dir.color.copy(TMP.b.copy(PAL.dirDusk).lerp(PAL.dirDay, H.smoothstep(0, 0.38, el)));
        dir.intensity = 0.3 + 1.4 * dayF + 0.8 * duskF;
      } else {
        dir.position.copy(sunDir).multiplyScalar(-150);
        dir.color.set(0xa8c4ff);
        dir.intensity = 0.5 * nightF;
      }

      // 太阳 / 月亮
      sunMoon.sun.position.copy(sunDir).multiplyScalar(400);
      sunMoon.sunCore.position.copy(sunDir).multiplyScalar(400);
      sunMoon.sun.material.opacity = 0.25 + 0.75 * dayF + duskF * 0.4;
      sunMoon.sun.scale.setScalar(46 + duskF * 30);
      sunMoon.sunCore.visible = el > -0.05;
      var moonDir = TMP.moonDir.copy(sunDir).multiplyScalar(-1);
      sunMoon.moon.position.copy(moonDir).multiplyScalar(400);
      sunMoon.moonCore.position.copy(moonDir).multiplyScalar(400);
      sunMoon.moon.material.opacity = nightF * 0.9;
      sunMoon.moonCore.visible = nightF > 0.05;

      // 星星
      stars.material.opacity = nightF * 0.9;
      stars.visible = nightF > 0.02;

      // 窗户/灯光/招牌
      var flicker = 0.92 + 0.08 * Math.sin(t * 60);
      for (var i = 0; i < H.winMats.length; i++) {
        H.winMats[i].emissiveIntensity = (0.05 + 1.7 * nightF) * flicker;
      }
      H.lampBulbMat.emissiveIntensity = 0.1 + 2.4 * nightF * flicker;
      H.lanternGlowMat.emissiveIntensity = 0.1 + 2.0 * nightF * flicker;
      for (var s = 0; s < H.signMats.length; s++) {
        H.signMats[s].emissiveIntensity = nightF * 1.25;
      }
      for (var l = 0; l < H.lampLights.length; l++) {
        H.lampLights[l].intensity = 18 * nightF;
      }
      for (var lg = 0; lg < H.lampGlows.length; lg++) {
        H.lampGlows[lg].opacity = 0.55 * nightF;
      }
      for (var f = 0; f < H.ferrisLights.length; f++) {
        H.ferrisLights[f].emissiveIntensity = 0.1 + 1.7 * nightF * flicker;
      }
      H.beamMat.opacity = nightF * 0.45;
      // 溪流水面与主循环共享时间（H.elapsed 由 main.js 每帧写入，
      // 这样关闭“动态元素”时水面依然流动）
      H.waterfallMat.uniforms.uTime.value = H.elapsed || 0;

      // 云的颜色
      H.cloudMat.color.copy(TMP.d.copy(PAL.cloudN).lerp(PAL.cloudD, dayF + duskF * 0.15));
    };

    // 更新 HUD 时钟
    H.updateHud = function () {
      var el = document.getElementById('clock');
      var ph = document.getElementById('phase');
      if (!el) return;
      // 先按分钟取整再拆分：直接 floor((h24-hh)*60) 会因为浮点误差
      // 把 07:12 显示成 07:11
      var totalMin = Math.round(H.env.t * 24 * 60) % 1440;
      var hh = Math.floor(totalMin / 60), mm = totalMin % 60;
      el.textContent = (hh < 10 ? '0' : '') + hh + ':' + (mm < 10 ? '0' : '') + mm;
      if (ph) ph.textContent = phaseName(H.env.t);
      var dot = document.getElementById('sunDot');
      if (dot) dot.style.left = (H.env.t * 100) + '%';
    };

    // 动态元素总更新
    H.updateDynamics = function (dt, t) {
      var i, j;
      // 云
      for (i = 0; i < clouds.length; i++) {
        var c = clouds[i];
        c.position.x += dt * c.userData.speed;
        c.position.y += Math.sin(t * 0.3 + i) * 0.002;
        if (c.position.x > 90) c.position.x = -90;
      }
      // 鸟
      for (i = 0; i < birds.length; i++) {
        var b = birds[i], u = b.userData;
        var ang = t * u.speed + u.phase;
        var x = Math.cos(ang) * u.radius;
        var z = Math.sin(ang) * u.radius;
        var y = u.height + Math.sin(t * 0.6 + u.phase) * 1.2;
        b.position.set(x, y, z);
        var vx = -Math.sin(ang) * u.radius * u.speed;
        var vz = Math.cos(ang) * u.radius * u.speed;
        b.rotation.y = Math.atan2(vx, vz);
        b.rotation.z = Math.sin(t * 0.9 + u.phase) * 0.15;
        var flap = Math.sin(t * 9 + u.phase) * 0.55;
        u.wlP.rotation.z = flap;
        u.wrP.rotation.z = -flap;
      }
      // 风车 / 摩天轮 / 灯塔
      if (H.windmillBlades) H.windmillBlades.rotation.z += dt * 1.3;
      if (H.wheel) {
        H.wheel.rotation.z -= dt * 0.4;
        // 吊舱不在轮盘里，按轮盘当前角度重算位置，保持直立（不会跟着轮盘翻转）
        if (H.wheelCabins && H.wheelR !== undefined) {
          var hubY = H.wheelHubY, wr = H.wheelR, wAng = H.wheel.rotation.z;
          for (var ci = 0; ci < H.wheelCabins.length; ci++) {
            var cb = H.wheelCabins[ci];
            var ca = cb.userData.a + wAng;
            cb.position.set(Math.sin(ca) * wr, hubY + Math.cos(ca) * wr, 0.3);
          }
        }
      }
      if (H.beam) H.beam.rotation.y += dt * 0.9 * (0.25 + H.env.nightF);
      // 小船
      // Moor and turn at each end before following the same channel back.
      var bt = (t / 96) % 1, inbound=bt>=.5;
      var half=(bt%0.5)*2;
      var progress=H.smoothstep(.12,1,half);
      var s=inbound?1-progress:progress;
      var turn=H.smoothstep(.015,.11,half);
      var p = boat.curve.getPoint(s);
      var tan = boat.curve.getTangent(Math.min(s, 0.999));
      boat.g.position.copy(p);
      boat.g.position.y += Math.sin(t * 1.4) * 0.05;
      boat.g.rotation.y = Math.atan2(tan.x, tan.z) + Math.PI*(inbound?turn:turn-1);
      boat.g.rotation.z = Math.sin(t * 1.1) * 0.04;
      H.sloops.forEach((boat,i)=>{
        const phase=t*1.63+i*1.85;
        boat.position.y=H.WATER_Y+.045*Math.sin(phase);
        boat.rotation.x=.047*Math.sin(phase+.52);
        boat.rotation.z=.026*Math.sin(phase*.72);
      });
      H.boatFlag.rotation.y = Math.sin(t * 2.2) * 0.4;
      // 行人
      for (i = 0; i < npcs.length; i++) {
        var np = npcs[i];
        // 步行上下起伏的基准高度单独记录：直接 += 到 position.y 会逐帧累积，
        // 行人会慢慢飘到天上
        var gy = np.gy;
        if (np.pause > 0) {
          np.pause -= dt;
        } else {
          var a = np.path[np.idx];
          var b2 = np.path[(np.idx + 1) % np.path.length];
          var dx = b2[0] - a[0], dz = b2[1] - a[1];
          var dist = Math.hypot(dx, dz);
          var step=Math.min((1-np.t)*dist,dt*np.speed);
          np.t=Math.min(1,np.t+step/dist);
          np.phase+=step*5.3;
          var nx = H.lerp(a[0], b2[0], np.t);
          var nz = H.lerp(a[1], b2[1], np.t);
          if (np.t >= 1) {
            np.t = 0;
            np.idx = (np.idx + 1) % np.path.length;
            np.pause = H.rand(0.6, 2.2);
          }
          gy = H.groundHeight(nx, nz);
          np.gy = gy;
          np.g.position.set(nx, gy, nz);
          var turn=Math.atan2(dx,dz)-np.g.rotation.y;
          np.g.rotation.y+=Math.atan2(Math.sin(turn),Math.cos(turn))*(1-Math.exp(-dt*10));
        }
        np.gait+=((np.pause>0?0:1)-np.gait)*(1-Math.exp(-dt*15));
        var walk=Math.sin(np.phase)*.5*np.gait;
        np.arms[0].rotation.x = -walk*.84;
        np.arms[1].rotation.x = walk*.84;
        np.legL.rotation.x = walk;
        np.legR.rotation.x = -walk;
        np.g.position.y = gy + Math.abs(walk)*.06;
      }
      // 炊烟
      var sp = smoke.points.geometry.attributes.position;
      for (i = 0; i < smoke.n; i++) {
        var o = smoke.origins[i % smoke.origins.length];
        var life = ((t * 0.35) + (i % 12) / 12) % 1;
        var sway = Math.sin(t * 1.2 + i * 1.7) * 0.3 * life;
        sp.setXYZ(i,
          o.x + sway,
          o.y + life * 3.2,
          o.z + Math.cos(t * 1.1 + i) * 0.25 * life
        );
      }
      sp.needsUpdate = true;
      // 萤火虫
      fireflies.points.visible = H.env.nightF > 0.25;
      fireflies.points.material.opacity = H.env.nightF;
      if (fireflies.points.visible) {
        var fp = fireflies.points.geometry.attributes.position;
        for (i = 0; i < fireflies.flies.length; i++) {
          var fl = fireflies.flies[i];
          fp.setXYZ(i,
            fl.x + Math.sin(t * fl.sp + fl.ph) * 1.6,
            fl.y + Math.sin(t * 0.8 + fl.ph * 2) * 0.7,
            fl.z + Math.cos(t * fl.sp * 0.8 + fl.ph) * 1.6
          );
        }
        fp.needsUpdate = true;
      }
      // 水灯
      for (i = 0; i < lanterns.length; i++) {
        var ln = lanterns[i];
        ln.a += dt * ln.sp;
        ln.g.position.set(
          H.LAKE.x + Math.cos(ln.a) * ln.r,
          H.LAKE_Y + 0.05 + Math.sin(t * 1.1 + ln.ph) * 0.04,
          H.LAKE.z + Math.sin(ln.a) * ln.r
        );
        ln.g.rotation.y = ln.a + 1.5;
      }
      // 烟花
      fireworks.update(dt, t);
      // 旗帜
      for (i = 0; i < H.flags.length; i++) {
        var fg = H.flags[i];
        fg.mesh.rotation.y = Math.sin(t * 2.4 + fg.phase) * 0.35;
      }
      // 树木摇曳
      for (i = 0; i < H.swayTrees.length; i++) {
        var tr = H.swayTrees[i];
        tr.g.rotation.z = Math.sin(t * 1.4 + tr.ph) * tr.amp;
        tr.g.rotation.x = Math.cos(t * 1.1 + tr.ph) * tr.amp * 0.7;
      }
      // 喷泉
      if (H.fountain) {
        var f = H.fountain;
        var fpos = f.points.geometry.attributes.position;
        for (i = 0; i < f.count; i++) {
          var lane = i % f.rings.length;
          var phase = (t * 1.14 + i / f.count + lane * .31) % 1;
          f.arc.getPoint(phase, f.drop);
          var angle = lane * Math.PI / 4;
          fpos.setXYZ(i, Math.cos(angle) * f.drop.x, f.drop.y, Math.sin(angle) * f.drop.x);
          if (i < f.rings.length) f.rings[i].scale.setScalar(.42 + (phase * 2 % 1));
        }
        fpos.needsUpdate = true;
      }
      // 时钟指针（四面同步）
      if (H.clockHands && H.clockHands.hour.length) {
        var h24 = H.env.t * 24;
        var hFrac = h24 % 1;                       // 分钟占一小时的比重（0..1）
        // 时针跟随分钟连续走动：03:30 时针应指向 105°（原先只看整点，仍是 120°）
        var hourAng = ((h24 % 12) + hFrac / 60) / 12 * Math.PI * 2;
        var minAng = hFrac * Math.PI * 2;
        for (var hI = 0; hI < H.clockHands.hour.length; hI++) {
          H.clockHands.hour[hI].rotation.z = -hourAng;
          H.clockHands.minute[hI].rotation.z = -minAng;
        }
      }
      // 瀑底水花呼吸
      if (H.foam) {
        var sc = 1 + Math.sin(t * 2.2) * 0.12;
        H.foam.scale.set(sc, sc, sc);
        H.foam.material.opacity = 0.35 + Math.sin(t * 2.2) * 0.1;
      }
      // 载具（汽车 / 飞艇）
      if (H.updateVehicles) H.updateVehicles(dt, t);
    };
  };
})();
