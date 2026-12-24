/* ============================================================
 * 箱庭小镇 HAKONIWA TOWN · town.js
 * 台地小镇：广场喷泉、民居、店铺、钟楼、神社、城堡、
 * 风车、摩天轮、灯塔、港口码头、桥梁台阶与花草树木
 * ============================================================ */
(function () {
  'use strict';
  var H = window.H;
  var scene = null;

  // ---------- 共享几何与发光材质 ----------
  var winGeo = H.planeGeo(0.55, 0.66);
  var winGeoSmall = H.planeGeo(0.42, 0.5);
  H.winMats = [];
  H.signMats = [];
  H.lampLights = [];
  H.lampGlows = [];
  H.smokeOrigins = [];
  H.swayTrees = [];
  H.flags = [];

  function makeWinMat(emissive, base) {
    var m = new THREE.MeshStandardMaterial({
      color: base, emissive: emissive, emissiveIntensity: 0, roughness: 0.35, metalness: 0.05
    });
    H.winMats.push(m);
    return m;
  }
  var winWarm = makeWinMat(0xffc46b, 0x232840);
  var winCool = makeWinMat(0xbfe6ff, 0x1f2738);
  var winWarm2 = makeWinMat(0xffb04f, 0x2a2c3e);

  H.lampBulbMat = new THREE.MeshStandardMaterial({
    color: 0xfff1cf, emissive: 0xffdf9e, emissiveIntensity: 0, roughness: 0.3
  });
  H.lanternGlowMat = new THREE.MeshStandardMaterial({
    color: 0xffe9b8, emissive: 0xffb45e, emissiveIntensity: 0, roughness: 0.4
  });
  H.beamMat = new THREE.MeshBasicMaterial({
    color: 0xfff2c0, transparent: true, opacity: 0, blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide, depthWrite: false, fog: false
  });

  // ---------- 基础构件（几何体走 H.*Geo 缓存，避免同尺寸重复创建） ----------
  function box(w, h, d, color, opts) {
    var m = new THREE.Mesh(H.boxGeo(w, h, d), H.mat(color, opts));
    m.castShadow = true; m.receiveShadow = true;
    return m;
  }
  function cyl(rt, rb, h, color, seg, opts) {
    var m = new THREE.Mesh(H.cylGeo(rt, rb, h, seg || 12), H.mat(color, opts));
    m.castShadow = true; m.receiveShadow = true;
    return m;
  }
  function cone(r, h, color, seg, opts) {
    var m = new THREE.Mesh(H.coneGeo(r, h, seg || 4), H.mat(color, opts));
    m.castShadow = true; m.receiveShadow = true;
    return m;
  }
  function sph(r, color, opts) {
    var m = new THREE.Mesh(H.sphGeo(r, 14, 12), H.mat(color, opts));
    m.castShadow = true; m.receiveShadow = true;
    return m;
  }
  var winFrameGeo = H.planeGeo(0.68, 0.8);
  var winFrameGeoSmall = H.planeGeo(0.53, 0.62);
  function addWin(group, x, y, z, ry, mat, small, shut) {
    // 窗框（贴墙内衬，白色饰边）
    var fr = new THREE.Mesh(small ? winFrameGeoSmall : winFrameGeo, H.mat('#efe6d2'));
    fr.position.set(x, y, z);
    fr.rotation.y = ry;
    fr.translateZ(-0.012);
    group.add(fr);
    var m = new THREE.Mesh(small ? winGeoSmall : winGeo, mat || winWarm);
    m.position.set(x, y, z);
    m.rotation.y = ry;
    m.translateZ(0.02);
    group.add(m);
    // 窗棂（横竖条，夜间透光成剪影）
    var barMat = H.mat('#4a3f33');
    var hb = new THREE.Mesh(H.planeGeo(small ? 0.53 : 0.68, 0.045), barMat);
    hb.position.set(x, y, z);
    hb.rotation.y = ry;
    hb.translateZ(0.03);
    group.add(hb);
    var vb = new THREE.Mesh(H.planeGeo(0.045, small ? 0.62 : 0.8), barMat);
    vb.position.set(x, y, z);
    vb.rotation.y = ry;
    vb.translateZ(0.03);
    group.add(vb);
    // 百叶窗板（shut）
    if (shut) {
      var dirX = Math.cos(ry), dirZ = -Math.sin(ry);
      var sw2 = small ? 0.42 : 0.55;
      var off = sw2 / 2 + 0.1;
      for (var sI = -1; sI <= 1; sI += 2) {
        var sh = new THREE.Mesh(H.planeGeo(0.17, small ? 0.52 : 0.7), H.mat('#8a6a4a'));
        sh.position.set(x + dirX * off * sI, y, z + dirZ * off * sI);
        sh.rotation.y = ry;
        sh.translateZ(0.012);
        group.add(sh);
      }
    }
  }
  function gableRoof(w, h, d, color) {
    var shape = new THREE.Shape();
    shape.moveTo(-w / 2, 0); shape.lineTo(w / 2, 0); shape.lineTo(0, h); shape.closePath();
    var geo = new THREE.ExtrudeGeometry(shape, { depth: d, bevelEnabled: false });
    geo.translate(0, 0, -d / 2);
    var m = new THREE.Mesh(geo, H.mat(color));
    m.castShadow = true; m.receiveShadow = true;
    return m;
  }

// Bake static pieces into one indexed mesh per moving parent.
function craftMesh(T, parent, name) {
  const xyz=[], colors=[], indices=[], v=new T.Vector3(), e=new T.Euler(), c=new T.Color();
  function shape(geo,color,x,y,z,w,h,d,rx=0,ry=0,rz=0) {
    const p=geo.attributes.position, base=xyz.length/3;
    e.set(rx,ry,rz,'YXZ'); c.set(color);
    for(let i=0;i<p.count;i++){
      v.fromBufferAttribute(p,i).set(v.x*w,v.y*h,v.z*d).applyEuler(e);
      xyz.push(x+v.x,y+v.y,z+v.z);colors.push(c.r,c.g,c.b);
    }
    if(geo.index)for(const n of geo.index.array)indices.push(n+base);
    else for(let i=0;i<p.count;i++)indices.push(base+i);
  }
  const parts=craftMesh.parts??= {
    beam:new T.BoxGeometry(), ball:new T.IcosahedronGeometry(1,0),
    drum:new T.CylinderGeometry(1,1,1,10), cone:new T.CylinderGeometry(.24,1,1,7)
  };
  return {
    beam:(...args)=>shape(parts.beam,...args),ball:(...args)=>shape(parts.ball,...args),
    drum:(...args)=>shape(parts.drum,...args),cone:(...args)=>shape(parts.cone,...args),
    finish(){
      const geo=new T.BufferGeometry();
      geo.setAttribute('position',new T.Float32BufferAttribute(xyz,3));
      geo.setAttribute('color',new T.Float32BufferAttribute(colors,3));
      geo.setIndex(indices);geo.computeVertexNormals();
      const mesh=new T.Mesh(geo,craftMesh.mat??=new T.MeshStandardMaterial({vertexColors:true,roughness:.78}));
      mesh.name=name;mesh.castShadow=mesh.receiveShadow=true;parent.add(mesh);return mesh;
    }
  };
}
  H.craftMesh=craftMesh;
  // ---------- 民居 ----------
  function house(x, z, ry, o) {
    o = o || {};
    var g = new THREE.Group();
    var w = o.w || H.rand(2.8, 3.6), d = o.d || H.rand(2.8, 3.6), h = o.h || H.rand(2.6, 3.5);
    var wall = o.wall || H.pick(['#f2e7d3', '#f7d9c4', '#cfe8d8', '#dbe7f2', '#f3efe4']);
    var roof = o.roof || H.pick(['#c96f4a', '#5b7080', '#4f8a8b', '#6b4a3a', '#a5624a']);
    // 依据四角地形自适应石基：低角落地、高角埋入，石基完整包住高差
    var bi = H.baseInfo(x, z, w, d, ry);
    var ft = (bi.max - bi.min) + 0.35;
    g.position.set(x, bi.min, z);
    g.rotation.y = ry;
    var plinth = box(w + 0.22, ft + 0.9, d + 0.22, '#b7b2a7');
    plinth.position.y = (ft - 0.9) / 2;
    g.add(plinth);
    var base = box(w, h, d, wall);
    base.position.y = ft + h / 2;
    g.add(base);
    var roofM = gableRoof(w + 0.7, h * 0.55 + 0.4, d + 0.7, roof);
    roofM.position.y = ft + h;
    g.add(roofM);
    const detail=craftMesh(THREE,g,'tilework');
    const pitch=Math.atan2(h*.55+.4,w/2+.35);
    const run=Math.hypot(w/2+.35,h*.55+.4);
    for(const side of [-1,1]){
      const a=side*(w/4+.175),y=ft+h+(h*.55+.4)/2;
      for(let row=0;row<9;row++){
        const t=(row+.5)/9;
        detail.beam(row%3===1?new THREE.Color(roof).multiplyScalar(.84):roof,
          side*t*(w/2+.35),ft+h+(1-t)*(h*.55+.4)+.032,0,run/9+.052,.08,d+.74,0,0,-side*pitch+.045*side);
      }
      for(const end of [-1,1]){
        detail.beam('#ffebc2',a,y,end*(d/2+.406),run+.14,.144,.11,0,0,-side*pitch);
        detail.beam('#79513d',side*(w/2-.052),ft+h/2,end*d/2,.146,h,.14);
      }
      detail.beam('#594438',side*(w/2+.31),ft+h-.044,0,.143,.13,d+.78);
      for(let k=-4;k<=4;k++)detail.beam('#73503d',side*(w/2+.13),ft+h-.127,k*d/8,.31,.13,.12);
    }
    for(const end of [-1,1]){
      detail.beam('#79513d',0,ft+h, end*(d/2+.38),w+.39,.127,.098);
      detail.drum('#ffedce',0,ft+h+.594,end*(d/2+.388),.392,.083,.392,Math.PI/2);
      detail.drum('#394657',0,ft+h+.594,end*(d/2+.44),.315,.051,.315,Math.PI/2);
      for(let k=0;k<2;k++)detail.beam('#dbb588',0,ft+h+.594,end*(d/2+.48),.63,.052,.04,0,0,k*Math.PI/2);
    }
    detail.finish();
    var ridgeCap = box(0.18, 0.2, d + 0.84, '#5a4a3a');
    ridgeCap.position.y = ft + h + (h * 0.55 + 0.4) + 0.04;
    g.add(ridgeCap);
    // Stagger the roof line with a timber loft or an open bell lantern.
    var peak = ft + h + h * .55 + .4;
    if (Math.cos(x * 5 + z) > .36) {
      var loft = new THREE.Group();
      loft.position.set(0,peak-.12,-d*.16);
      g.add(loft);
      for(var postX of [-.39,.39]) for(var postZ of [-.39,.39]){
        var post=box(.084,.94,.084,'#77503c');
        post.position.set(postX,.37,postZ);
        loft.add(post);
      }
      var cap=new THREE.Mesh(H.cylGeo(.024,.84,.76,4),H.mat(roof));
      cap.rotation.y=Math.PI/4;
      cap.position.y=1.18;
      var bell=new THREE.Mesh(H.cylGeo(.146,.264,.39,12),H.mat('#bc8741'));
      bell.position.y=.54;
      var clapper=sph(.078,'#735137');
      clapper.position.y=.31;
      loft.add(cap,bell,clapper);
    } else {
      var attic=box(1.04,.94,.3,'#eddac0');
      attic.position.set(0,ft+h+.42,d/2+.12);
      g.add(attic);
      addWin(g,0,ft+h+.47,d/2+.286,0,winWarm2,false,true);
      var hood=gableRoof(1.34,.45,.62,roof);
      hood.position.set(0,ft+h+.89,d/2+.16);
      g.add(hood);
    }
    // 檐口饰边
    var fas1 = box(0.12, 0.14, d + 0.82, '#efe6d2');
    fas1.position.set(-(w + 0.7) / 2, ft + h + 0.02, 0);
    g.add(fas1);
    var fas2 = box(0.12, 0.14, d + 0.82, '#efe6d2');
    fas2.position.set((w + 0.7) / 2, ft + h + 0.02, 0);
    g.add(fas2);
    // 墙角饰线
    var cornerCols = [[-w / 2, -d / 2], [w / 2, -d / 2], [-w / 2, d / 2], [w / 2, d / 2]];
    for (var ci = 0; ci < cornerCols.length; ci++) {
      var cor = box(0.12, h + 0.12, 0.12, '#efe6d2');
      cor.position.set(cornerCols[ci][0], ft + h / 2, cornerCols[ci][1]);
      g.add(cor);
    }
    // 门（带门框）
    var door = box(0.72, 1.35, 0.08, o.door || '#8a5a3b');
    door.position.set(0, ft + 0.675, d / 2 + 0.04);
    g.add(door);
    var postL = box(0.1, 1.5, 0.1, '#6b4a3a');
    postL.position.set(-0.43, ft + 0.75, d / 2 + 0.05);
    g.add(postL);
    var postR = box(0.1, 1.5, 0.1, '#6b4a3a');
    postR.position.set(0.43, ft + 0.75, d / 2 + 0.05);
    g.add(postR);
    var lintel = box(0.96, 0.12, 0.1, '#6b4a3a');
    lintel.position.set(0, ft + 1.46, d / 2 + 0.05);
    g.add(lintel);
    var knob = sph(0.06, '#e8c66a', { metalness: 0.6, roughness: 0.3 });
    knob.position.set(0.22, ft + 0.7, d / 2 + 0.1);
    g.add(knob);
    // 窗（正/背/侧）
    addWin(g, -w / 4, ft + 1.75, d / 2 + 0.02, 0, winWarm, false, true);
    addWin(g, w / 4, ft + 1.75, d / 2 + 0.02, 0, winCool, false, true);
    addWin(g, 0, ft + 1.75, -d / 2 - 0.02, Math.PI, winWarm2, false, true);
    addWin(g, w / 2 + 0.02, ft + 1.75, -d / 4, Math.PI / 2, winCool);
    addWin(g, -w / 2 - 0.02, ft + 1.75, -d / 4, -Math.PI / 2, winWarm);
    // 烟囱
    if (o.chimney !== false) {
      var ch = box(0.38, 1.15, 0.38, '#9a6a52');
      ch.position.set(w * 0.28, ft + h + 0.75, -d * 0.15);
      g.add(ch);
      var cap = box(0.5, 0.12, 0.5, '#6b4a3a');
      cap.position.set(w * 0.28, ft + h + 1.36, -d * 0.15);
      g.add(cap);
      H.smokeOrigins.push(H.worldPos(g, w * 0.28, ft + h + 1.5, -d * 0.15));
    }
    // 花坛
    var fb = cyl(0.55, 0.62, 0.3, '#b7b2a7', 8);
    fb.position.set(w / 2 + 0.5, ft + 0.15, d / 2 + 0.3);
    g.add(fb);
    var fbFlower = sph(0.4, H.pick(['#e78ab8', '#f0b8cc', '#f5d76e']), { roughness: 0.9 });
    fbFlower.scale.y = 0.55;
    fbFlower.position.set(w / 2 + 0.5, ft + 0.45, d / 2 + 0.3);
    g.add(fbFlower);
    H.addShadowDisc(scene, x, z, Math.max(w, d) * 0.95, 0.38);
    scene.add(g);
    return g;
  }

  // ---------- 店铺（带发光招牌与条纹遮阳篷） ----------
  function shop(x, z, ry, name, wall, roof) {
    var g = new THREE.Group();
    var w = 4.2, d = 3.6, h = 3.4;
    var bi = H.baseInfo(x, z, w, d, ry);
    var ft = (bi.max - bi.min) + 0.3;
    g.position.set(x, bi.min, z);
    g.rotation.y = ry;
    var plinth = box(w + 0.24, ft + 0.9, d + 0.24, '#b7b2a7');
    plinth.position.y = (ft - 0.9) / 2;
    g.add(plinth);
    var base = box(w, h, d, wall);
    base.position.y = ft + h / 2;
    g.add(base);
    var roofSlab = box(w + 0.5, 0.28, d + 0.5, roof);
    roofSlab.position.y = ft + h + 0.14;
    g.add(roofSlab);
    var parapet = box(w + 0.5, 0.35, 0.2, roof);
    parapet.position.set(0, ft + h + 0.45, -d / 2 - 0.15);
    g.add(parapet);
    H.addShadowDisc(scene, x, z, 3.1, 0.36);
    // 招牌（夜间发光）
    var tex = H.signTexture(name, '#2f3a52', '#ffe9b8');
    var signMat = new THREE.MeshStandardMaterial({
      map: tex, emissive: 0xffffff, emissiveMap: tex, emissiveIntensity: 0, roughness: 0.6
    });
    H.signMats.push(signMat);
    var sign = new THREE.Mesh(H.boxGeo(2.6, 0.72, 0.12), signMat);
    sign.position.set(0, ft + h - 0.55, d / 2 + 0.1);
    g.add(sign);
    var signFrame = box(2.9, 0.12, 0.18, '#5a4636');
    signFrame.position.set(0, ft + h - 0.12, d / 2 + 0.08);
    g.add(signFrame);
    // Set the shop display forward of the wall, under a pitched canvas canopy.
    const stall=new THREE.Group();
    stall.position.set(0,ft,d/2);g.add(stall);
    const {beam,drum,ball,cone,finish}=craftMesh(THREE,stall,'market-'+name);
    const tea=name==='茶屋', bread=name==='面包房';
    const trim=tea?'#396b68':bread?'#b35437':'#ae5166',wood='#6a4332',cream='#ffe6bc';
    beam(wood,0,1,.08,1,2,.16);
    beam('#334249',0,1.32,.17,.78,1.07,.045);
    for(let k=-1;k<=1;k++)beam('#ac7652',k*.20,1.32,.198,.025,1.06,.024);
    beam('#c08c61',0,1.24,.203,.83,.04,.03);
    beam('#9b694b',0,.415,.17,.78,.56,.044);
    drum('#f5bc57',.35,.84,.24,.042,.21,.042);
    beam('#b59a7c',0,-.1,.32,1.45,.19,.64);
    beam('#907562',0,-.24,.48,1.74,.14,.87);
    for(const side of [-1,1]){
      const cx=side*1.31;
      beam(wood,side*2,1.7,.06,.14,3.4,.2);
      beam(wood,side*.565,1.16,.08,.12,2.32,.19);
      beam('#303e45',cx,1.3,.05,1.26,1.76,.10);
      for(let k=0;k<7;k++)beam('#a67550',cx,.54+k*.074,.12,1.25,.064,.075);
      for(let row=0;row<2;row++){
        const y=.78+row*.65;
        beam('#cc925d',cx,y,.25,1.32,.086,.52);
        for(let j=0;j<4;j++){
          const px=cx+(j-1.5)*.294;
          if(tea){
            const glaze=['#b7623d','#6c9285','#dfb459','#dccca6'][j];
            drum(glaze,px,y+.186,.27,.113,.28,.113);
            drum(cream,px,y+.178,.27,.116,.095,.116);
            drum('#ad874e',px,y+.342,.27,.118,.04,.118);
            ball(wood,px,y+.38,.27,.034,.035,.034);
          }else if(bread){
            beam('#9c522e',px,y+.08,.29,.29,.083,.38);
            for(const dx of [-.061,.061]){
              ball('#e99540',px+dx,y+.208,.295,.077,.098,.195,-.47);
              for(let m=-1;m<=1;m++)beam('#ffdb8d',px+dx,y+.292+m*.034,.277+m*.065,.097,.022,.022,-.47,.25);
            }
          }else{
            cone('#b05d43',px,y+.133,.29,.126,.185,.126,Math.PI);
            drum('#ed9d76',px,y+.216,.29,.12,.036,.12);
            for(let k=-1;k<=1;k++){
              ball('#59955a',px+.056*k,y+.293,.29,.055,.14,.069,0,0,-.48*k);
              ball(['#f57579','#ffdf73','#ffb5b5'][(j+k+1)%3],px+.083*k,y+.42-.055*Math.abs(k),.31,.076,.08,.08);
            }
          }
        }
      }
      beam(wood,cx,1.98,.12,1.35,.1,.26);
      beam(wood,side*1.86,1.91,.51,.059,.059,1.18,-.42);
      for(let j=0;j<4;j++)beam(cream,side*(.69+j*.33),.721,.531,.165,.096,.025);
    }
    for(let j=0;j<14;j++){
      const px=(j-6.5)*.284, dye=j%2?cream:trim;
      beam(dye,px,2.331,.548,.285,.063,1.22,.31);
      beam(dye,px,2.06,1.124,.285,.19,.072);
      drum(dye,px,1.973,1.124,.142,.071,.142,Math.PI/2);
    }
    for(let j=-6;j<=6;j++)beam(wood,j*.34,3.345,.185,.135,.13,.49);
    for(const y of [2.46,3.24])beam('#c89556',0,y,.162,2.78,.066,.095);
    finish();
    const lamp=new THREE.Mesh(H.sphGeo(.155,10,8),H.lanternGlowMat);
    lamp.scale.y=1.48;lamp.position.set(.565,1.682,.48);stall.add(lamp);
    for(const y of [1.45,1.91]){
      const cap=cyl(.105,.105,.062,wood,10);cap.position.set(.565,y,.48);stall.add(cap);
    }
    H.marketViews=H.marketViews||[];
    H.marketViews.push({name,point:new THREE.Vector3(x,bi.min+ft+1.37,z+d/2)});
    scene.add(g);
    return g;
  }

  // ---------- 钟楼 ----------
  function clockTower(x, z, ry) {
    var g = new THREE.Group();
    var w = 3.2, d = 3.2;
    var bi = H.baseInfo(x, z, w, d, ry);
    var ft = (bi.max - bi.min) + 0.35;
    g.position.set(x, bi.min, z);
    g.rotation.y = ry;
    var plinth = box(3.7, ft + 0.9, 3.7, '#b7b2a7');
    plinth.position.y = (ft - 0.9) / 2;
    g.add(plinth);
    var base = box(3.2, 7.4, 3.2, '#cfc8bb');
    base.position.y = ft + 3.7;
    g.add(base);
    var ledge = box(4.0, 0.5, 4.0, '#b7b2a7');
    ledge.position.y = ft + 7.65;
    g.add(ledge);
    var top = box(2.6, 1.6, 2.6, '#d8d2c6');
    top.position.y = ft + 8.7;
    g.add(top);
    H.addShadowDisc(scene, x, z, 3.0, 0.38);
    // 四面钟面
    var faceGeo = H.circleGeo(0.95, 24);
    var faceMat = new THREE.MeshStandardMaterial({ color: 0xfdf6e3, emissive: 0xfff3c9, emissiveIntensity: 0, roughness: 0.5 });
    H.winMats.push(faceMat);
    var hands = { hour: [], minute: [] };
    for (var i = 0; i < 4; i++) {
      var ang = i * Math.PI / 2;
      var face = new THREE.Mesh(faceGeo, faceMat);
      face.position.set(Math.sin(ang) * 1.35, ft + 8.9, Math.cos(ang) * 1.35);
      face.rotation.y = ang;
      g.add(face);
      // 每面配一组指针（挂在各自朝向的组里）
      var hg = new THREE.Group();
      hg.position.set(Math.sin(ang) * 1.41, ft + 8.9, Math.cos(ang) * 1.41);
      hg.rotation.y = ang;
      // 指针绕根部旋转：几何体只创建一次并沿自身 Y 轴偏移半长
      // （不能用共享缓存的几何体做 translate，否则每面钟都会把同一份几何再推一次）
      var hh = new THREE.Mesh(H.geo('handHour', function () {
        var gh = new THREE.BoxGeometry(0.09, 0.5, 0.03);
        gh.translate(0, 0.2, 0);
        return gh;
      }), H.mat('#3a3a44'));
      hg.add(hh);
      var mm = new THREE.Mesh(H.geo('handMin', function () {
        var gm = new THREE.BoxGeometry(0.06, 0.7, 0.03);
        gm.translate(0, 0.28, 0);
        return gm;
      }), H.mat('#3a3a44'));
      hg.add(mm);
      g.add(hg);
      hands.hour.push(hh); hands.minute.push(mm);
    }
    H.clockHands = hands;
    // 尖顶
    var spire = cone(1.7, 2.8, '#5b7080', 4);
    spire.position.y = ft + 10.9;
    g.add(spire);
    var ball = sph(0.22, '#e8c66a', { metalness: 0.7, roughness: 0.25 });
    ball.position.y = ft + 12.5;
    g.add(ball);
    // 钟楼门（带门框）
    var door = box(1.0, 1.9, 0.1, '#6b4a3a');
    door.position.set(0, ft + 0.95, 1.65);
    g.add(door);
    var postL = box(0.1, 2.0, 0.1, '#5a4636');
    postL.position.set(-0.57, ft + 1.0, 1.66);
    g.add(postL);
    var postR = box(0.1, 2.0, 0.1, '#5a4636');
    postR.position.set(0.57, ft + 1.0, 1.66);
    g.add(postR);
    var lintel = box(1.24, 0.12, 0.1, '#5a4636');
    lintel.position.set(0, ft + 2.03, 1.66);
    g.add(lintel);
    addWin(g, -0.9, ft + 2.6, 1.62, 0, winWarm);
    addWin(g, 0.9, ft + 2.6, 1.62, 0, winCool);
    addWin(g, 0, ft + 2.6, -1.62, Math.PI, winWarm2);
    scene.add(g);
    return g;
  }

  // ---------- 灯塔 ----------
  function lighthouse(x, z) {
    var g = new THREE.Group();
    var y0 = H.groundHeight(x, z);
    g.position.set(x, y0, z);
    var base = cyl(2.3, 2.7, 2.2, '#b7b2a7', 14);
    base.position.y = 0.3;
    g.add(base);
    var cols = ['#f5f1e8', '#c9564e'];
    for (var i = 0; i < 4; i++) {
      var t = cyl(1.7 - i * 0.12, 1.95 - i * 0.12, 2.5, cols[i % 2], 14);
      t.position.y = 1.4 + 2.5 * i + 1.25;
      g.add(t);
    }
    var room = cyl(1.3, 1.5, 1.7, '#3a4a5e', 12);
    room.position.y = 11.9;
    g.add(room);
    var glass = cyl(1.15, 1.15, 1.2, '#bfe6ff', 12, { emissive: 0xffe9b8, emissiveIntensity: 0, transparent: true, opacity: 0.85 });
    glass.position.y = 11.9;
    g.add(glass);
    H.winMats.push(glass.material);
    var roof = cone(1.6, 1.4, '#c9564e', 12);
    roof.position.y = 13.4;
    g.add(roof);
    // 灯室观景台护栏
    var gallery = new THREE.Mesh(H.torusGeo(1.55, 0.07, 8, 24), H.mat('#b7b2a7'));
    gallery.rotation.x = Math.PI / 2;
    gallery.position.y = 12.78;
    g.add(gallery);
    var lamp = sph(0.55, '#fff7dc', { emissive: 0xfff1c4, emissiveIntensity: 0 });
    lamp.position.y = 11.9;
    g.add(lamp);
    H.winMats.push(lamp.material);
    // 旋转光束
    var beam = new THREE.Mesh(H.geo('beamcone', function () { return new THREE.ConeGeometry(1.7, 24, 20, 1, true); }), H.beamMat);
    beam.rotation.x = Math.PI / 2;
    beam.position.set(0, 11.9, 14);
    g.add(beam);
    H.beam = beam;
    // 门与窗
    var door = box(0.9, 1.5, 0.1, '#6b4a3a');
    door.position.set(0, 0.75, 2.6);
    g.add(door);
    addWin(g, 0, 5.2, 2.15, 0, winWarm);
    addWin(g, 0, 8.2, 1.98, 0, winCool);
    scene.add(g);
    return g;
  }

  // ---------- 风车 ----------
  function windmill(x, z) {
    var g = new THREE.Group();
    var wbi = H.baseInfo(x, z, 3.6, 3.6, 0);
    var bodyH = 5.4 + (wbi.max - wbi.min) + 1.2;
    g.position.set(x, wbi.min, z);
    var body = cyl(1.15, 1.75, bodyH, '#b08968', 12);
    body.position.y = 5.4 - bodyH / 2;
    g.add(body);
    var band1 = cyl(1.2, 1.35, 0.5, '#8a5a3b', 12);
    band1.position.y = 3.4;
    g.add(band1);
    var cap = cone(1.5, 1.6, '#6b4a3a', 12);
    cap.position.y = 6.1;
    g.add(cap);
    // 叶片
    var blades = new THREE.Group();
    blades.position.set(0, 5.8, 1.5);
    for (var i = 0; i < 4; i++) {
      var blade = new THREE.Group();
      var arm = box(0.24, 4.3, 0.1, '#7a5a3e');
      arm.position.y = 2.15;
      blade.add(arm);
      var sail = box(0.9, 3.2, 0.06, '#f3efe4');
      sail.position.set(0.42, 2.0, 0.06);
      blade.add(sail);
      blade.rotation.z = i * Math.PI / 2;
      blades.add(blade);
    }
    g.add(blades);
    H.windmillBlades = blades;
    var hub = sph(0.3, '#4a3a2c');
    hub.position.set(0, 5.8, 1.55);
    g.add(hub);
    var door = box(0.8, 1.4, 0.1, '#5a4636');
    door.position.set(0, 0.7, 1.75);
    g.add(door);
    addWin(g, 0, 2.6, 1.9, 0, winWarm);
    scene.add(g);
    return g;
  }

  // ---------- 摩天轮 ----------
  function ferrisWheel(x, z, ry) {
    var g = new THREE.Group();
    var R = 5.0;
    var fbi = H.baseInfo(x, z, 6.4, 6.4, ry);
    var legH = (R + 2.6) + (fbi.max - fbi.min) + 0.9;
    g.position.set(x, fbi.min, z);
    g.rotation.y = ry;
    // 支架（自适应坡地高差，加横撑）
    var leg1 = box(0.45, legH, 0.45, '#5b7080');
    leg1.position.set(-2.6, (R + 2.6) - legH / 2, 0);
    leg1.rotation.z = 0.18;
    g.add(leg1);
    var leg2 = box(0.45, legH, 0.45, '#5b7080');
    leg2.position.set(2.6, (R + 2.6) - legH / 2, 0);
    leg2.rotation.z = -0.18;
    g.add(leg2);
    var cross = box(5.4, 0.28, 0.3, '#4a4a55');
    cross.position.set(0, 2.3, 0);
    g.add(cross);
    var axle = cyl(0.35, 0.35, 0.8, '#4a4a55', 10);
    axle.rotation.x = Math.PI / 2;
    axle.position.set(0, R + 0.4, 0);
    g.add(axle);
    // 轮盘
    var wheel = new THREE.Group();
    wheel.position.set(0, R + 0.4, 0.3);
    var ring1 = new THREE.Mesh(H.torusGeo(R, 0.22, 8, 40), H.mat('#e2685f'));
    ring1.castShadow = true;
    wheel.add(ring1);
    var ring2 = new THREE.Mesh(H.torusGeo(R * 0.55, 0.16, 8, 30), H.mat('#5b7080'));
    wheel.add(ring2);
    var spokeGeo = H.cylGeo(0.09, 0.09, R, 6);
    for (var i = 0; i < 8; i++) {
      var sp = new THREE.Mesh(spokeGeo, H.mat('#4a4a55'));
      var a = i * Math.PI / 4;
      sp.position.set(Math.sin(a) * R / 2, Math.cos(a) * R / 2, 0);
      sp.rotation.z = -a;
      wheel.add(sp);
    }
    // 吊舱与彩灯
    var lightMats = [
      new THREE.MeshStandardMaterial({ color: 0x6fd8ff, emissive: 0x6fd8ff, emissiveIntensity: 0 }),
      new THREE.MeshStandardMaterial({ color: 0xffd76f, emissive: 0xffd76f, emissiveIntensity: 0 }),
      new THREE.MeshStandardMaterial({ color: 0xff8fb8, emissive: 0xff8fb8, emissiveIntensity: 0 })
    ];
    H.ferrisLights = lightMats;
    H.wheelCabins = [];
    var cabinColors = ['#e2685f', '#5b8f8b', '#e8c66a', '#8f7fb8', '#6fa3d8'];
    for (var j = 0; j < 8; j++) {
      var b = j * Math.PI / 4;
      // 吊舱挂在支架（g）上、而不是轮盘（wheel）里：
      // 轮盘只负责转自己，吊舱每帧按轮盘角度重算位置，因此永远保持直立。
      var cab = new THREE.Group();
      cab.userData.a = b;
      var enamel = cabinColors[j % cabinColors.length];
      var ivory = '#fff2cd';
      // Profile from the footwell to the suspension bearing.
      [[.55,.38,.32,-.85,enamel],[.57,.55,.06,-.67,ivory],
       [.52,.54,.42,-.43,'#477689'],[.58,.58,.05,-.21,ivory],
       [.32,.59,.12,-.13,enamel],[.08,.12,.10,-.03,'#494055']].forEach(function (band) {
        var layer = new THREE.Mesh(H.cylGeo(band[0],band[1],band[2],10), H.mat(band[4]));
        layer.position.y = band[3];
        cab.add(layer);
      });
      for (var post=0;post<10;post++) {
        var angle=post*Math.PI/5;
        var mullion=box(.042,.45,.042,ivory);
        mullion.position.set(.53*Math.sin(angle),-.43,.53*Math.cos(angle));
        cab.add(mullion);
      }
      var light = new THREE.Mesh(H.sphGeo(0.13, 8, 6), lightMats[j % 3]);
      light.position.y = 0.1;
      cab.add(light);
      cab.position.set(Math.sin(b) * R, R + 0.4 + Math.cos(b) * R, 0.3);  // 与轮盘同一平面
      g.add(cab);
      H.wheelCabins.push(cab);
    }
    g.add(wheel);
    H.wheel = wheel;
    H.wheelR = R;              // 吊舱环绕半径
    H.wheelHubY = R + 0.4;     // 轮心在支架组内的局部高度
    scene.add(g);
    return g;
  }

  // ---------- 神社 ----------
  function shrine(x, z) {
    var g = new THREE.Group();
    // 台基底面按占地范围的最低地形落位，四角不会悬空
    var sbi = H.baseInfo(x, z, 6.4, 6.4, -0.88);
    // 台面固定为局部 0.9（社殿墙体/台阶都以此为基准），
    // 台基向下加深到占地范围内的最低地形，四角不会悬空
    var platTop = 0.9;
    /* 台基高度 = 台面厚度 ×2 + 占地高差 + 余量（前两版公式已被推导取代，勿再回退） */
    var platH = 2 * platTop + (sbi.max - sbi.min) + 0.4;
    g.position.set(x, sbi.max + platTop - platH, z);
    g.rotation.y = -0.88;
    var plat = box(6.4, platH, 6.4, '#b7b2a7');
    plat.position.y = platH / 2;
    g.add(plat);
    var steps = box(3.4, 0.45, 0.9, '#cfc8bb');
    steps.position.set(0, 0.22, 3.65);
    g.add(steps);
    var wall = box(4.6, 2.5, 3.6, '#c9564e');
    wall.position.y = 0.9 + 1.25;
    g.add(wall);
    var trim = box(4.8, 0.3, 3.8, '#f5f1e8');
    trim.position.y = 3.55;
    g.add(trim);
    var roof = gableRoof(5.8, 2.1, 5.0, '#3a3f4a');
    roof.position.y = 3.7;
    g.add(roof);
    var ridge = box(0.18, 0.24, 5.2, '#e8c66a', { metalness: 0.5, roughness: 0.35 });
    ridge.position.y = 5.95;
    g.add(ridge);
    var door = box(1.5, 2.0, 0.12, '#5a3a2c');
    door.position.set(0, 1.9, 1.86);
    g.add(door);
    // 神龛内暖光
    var inner = sph(0.7, '#ffe3a0', { emissive: 0xffc46b, emissiveIntensity: 0 });
    inner.scale.set(1, 0.6, 0.3);
    inner.position.set(0, 2.0, 1.5);
    g.add(inner);
    H.winMats.push(inner.material);
    // 御币/装饰
    var rope = box(2.2, 0.16, 0.16, '#e8d9a8');
    rope.position.set(0, 3.0, 1.95);
    g.add(rope);
    var tassel = box(0.16, 0.6, 0.16, '#f5f1e8');
    tassel.position.set(0, 2.62, 1.95);
    g.add(tassel);
    // 赛钱箱（奉纳箱）
    var offering = box(1.4, 0.55, 0.8, '#8a5a3b');
    offering.position.set(0, 1.18, 2.55);
    g.add(offering);
    var slot = box(1.1, 0.08, 0.12, '#3a2c20');
    slot.position.set(0, 1.5, 2.4);
    g.add(slot);
    var offRoof = gableRoof(1.7, 0.35, 1.05, '#3a3f4a');
    offRoof.position.set(0, 1.5, 2.55);
    g.add(offRoof);
    scene.add(g);
    return g;
  }

  // ---------- 鸟居 ----------
  function torii(x, z, ry) {
    var g = new THREE.Group();
    g.position.set(x, H.groundHeight(x, z), z);
    g.rotation.y = ry;
    var pillarGeo = H.cylGeo(0.22, 0.28, 3.4, 10);
    var p1 = new THREE.Mesh(pillarGeo, H.mat('#c9403a'));
    p1.castShadow = true; p1.position.set(-1.5, 1.7, 0);
    g.add(p1);
    var p2 = new THREE.Mesh(pillarGeo, H.mat('#c9403a'));
    p2.castShadow = true; p2.position.set(1.5, 1.7, 0);
    g.add(p2);
    var top = box(4.3, 0.35, 0.4, '#c9403a');
    top.position.set(0, 3.55, 0);
    top.rotation.z = 0.03;
    g.add(top);
    var mid = box(3.5, 0.26, 0.32, '#c9403a');
    mid.position.set(0, 2.65, 0);
    g.add(mid);
    var plate = box(0.5, 0.5, 0.2, '#5a3a2c');
    plate.position.set(0, 3.35, 0);
    g.add(plate);
    scene.add(g);
    return g;
  }

  // ---------- 石灯笼 ----------
  function stoneLantern(x, z) {
    var g = new THREE.Group();
    g.position.set(x, H.groundHeight(x, z), z);
    var base = cyl(0.42, 0.5, 0.3, '#9a968c', 8);
    base.position.y = 0.15;
    g.add(base);
    var pillar = cyl(0.14, 0.18, 0.9, '#9a968c', 8);
    pillar.position.y = 0.75;
    g.add(pillar);
    var boxPart = box(0.5, 0.4, 0.5, '#9a968c');
    boxPart.position.y = 1.4;
    g.add(boxPart);
    var light = new THREE.Mesh(H.planeGeo(0.26, 0.24), H.lanternGlowMat);
    light.position.set(0, 1.4, 0.26);
    g.add(light);
    var cap = cone(0.55, 0.35, '#8b877c', 4);
    cap.position.y = 1.78;
    g.add(cap);
    scene.add(g);
    return g;
  }

  // ---------- 城堡（两层天守：下层宽檐四坡顶，上层从屋顶中央升起） ----------
  function castle(x, z, ry) {
    var g = new THREE.Group();
    g.position.set(x, H.groundHeight(x, z), z);
    g.rotation.y = ry;
    // 斜面石裙座 + 石板平台（向下加深贴合山坡）
    var skirt = new THREE.Mesh(H.cylGeo(6.4, 8.4, 3.2, 4), H.mat('#9a958f'));
    skirt.rotation.y = Math.PI / 4;
    skirt.position.y = -0.9;
    skirt.castShadow = true;
    g.add(skirt);
    var plat = box(11, 1.1, 11, '#a5a0a0');
    plat.position.y = 0.55;
    g.add(plat);
    // ---- 底层（一层）----
    var tier1 = box(7.2, 3.1, 7.2, '#f2ede4');
    tier1.position.y = 1.1 + 1.55;
    g.add(tier1);
    // 底层宽檐四坡顶（浅而宽，檐口出挑）
    var eaveTrim1 = box(8.1, 0.22, 8.1, '#e8dfc8');
    eaveTrim1.position.y = 4.2;
    g.add(eaveTrim1);
    var roof1 = cone(6.0, 1.7, '#4f7d8a', 4);
    roof1.rotation.y = Math.PI / 4;
    roof1.position.y = 4.2 + 0.85;
    g.add(roof1);
    // ---- 上层塔楼：底边下沉嵌入屋面（屋面从墙身四周露出，浑然一体）----
    var tier2 = box(4.3, 2.6, 4.3, '#f2ede4');
    tier2.position.y = 4.9 + 1.3;
    g.add(tier2);
    var eaveTrim2 = box(5.0, 0.2, 5.0, '#e8dfc8');
    eaveTrim2.position.y = 7.5;
    g.add(eaveTrim2);
    var roof2 = cone(3.8, 1.7, '#4f7d8a', 4);
    roof2.rotation.y = Math.PI / 4;
    roof2.position.y = 7.5 + 0.85;
    g.add(roof2);
    // 顶层屋脊金饰与天守台
    var crown = box(1.7, 0.4, 1.7, '#e8c66a', { metalness: 0.5, roughness: 0.3 });
    crown.position.y = 9.2 + 0.2;
    g.add(crown);
    var goldTip = sph(0.16, '#e8c66a', { metalness: 0.7, roughness: 0.2 });
    goldTip.position.y = 9.75;
    g.add(goldTip);
    // ---- 角楼（立于平台四角，各有伞顶金球）----
    var corners = [[-4.2, -4.2], [4.2, -4.2], [-4.2, 4.2], [4.2, 4.2]];
    for (var i = 0; i < 4; i++) {
      var t = cyl(0.72, 0.85, 2.7, '#f2ede4', 10);
      t.position.set(corners[i][0], 1.1 + 1.35, corners[i][1]);
      g.add(t);
      var cap = cone(1.0, 1.3, '#4f7d8a', 4);
      cap.position.set(corners[i][0], 1.1 + 2.7 + 0.65, corners[i][1]);
      g.add(cap);
      var tip = sph(0.12, '#e8c66a', { metalness: 0.7, roughness: 0.2 });
      tip.position.set(corners[i][0], 1.1 + 2.7 + 1.32, corners[i][1]);
      g.add(tip);
    }
    // ---- 窗（深色窗缝 + 白框）----
    addWin(g, -1.7, 2.7, 3.5, 0, winCool);
    addWin(g, 1.7, 2.7, 3.5, 0, winCool);
    addWin(g, 0, 3.6, 3.5, 0, winWarm);
    addWin(g, -3.5, 2.7, 0, -Math.PI / 2, winWarm2);
    addWin(g, 3.5, 2.7, 0, Math.PI / 2, winCool);
    addWin(g, -1.1, 7.6, 2.2, 0, winWarm);
    addWin(g, 1.1, 7.6, 2.2, 0, winCool);
    // ---- 金饰大门 ----
    var door = box(1.7, 2.3, 0.14, '#6b4a3a');
    door.position.set(0, 1.1 + 1.15, 3.5);
    g.add(door);
    var doorTrim = box(2.0, 0.18, 0.16, '#e8c66a', { metalness: 0.5, roughness: 0.35 });
    doorTrim.position.set(0, 1.1 + 2.35, 3.5);
    g.add(doorTrim);
    // ---- 前墙 + 垛口 + 城门楼 ----
    var wallL = box(4.8, 2.6, 0.8, '#a5a0a0');
    wallL.position.set(-5.4, 0.3, 5.4);
    g.add(wallL);
    var wallR = box(4.8, 2.6, 0.8, '#a5a0a0');
    wallR.position.set(5.4, 0.3, 5.4);
    g.add(wallR);
    for (var wI = -1; wI <= 1; wI++) {
      var merlonL = box(0.5, 0.4, 0.5, '#8f8a84');
      merlonL.position.set(-5.4 + wI * 1.5, 1.75, 5.4);
      g.add(merlonL);
      var merlonR = box(0.5, 0.4, 0.5, '#8f8a84');
      merlonR.position.set(5.4 + wI * 1.5, 1.75, 5.4);
      g.add(merlonR);
    }
    var gateTop = box(3.6, 0.9, 1.0, '#a5a0a0');
    gateTop.position.set(0, 1.9, 5.4);
    g.add(gateTop);
    var gateRoof = gableRoof(4.0, 0.9, 1.3, '#4f7d8a');
    gateRoof.position.set(0, 2.3, 5.4);
    g.add(gateRoof);
    var gateDoor = box(2.7, 1.5, 0.1, '#6b4a3a');
    gateDoor.position.set(0, 0.75, 5.4);
    g.add(gateDoor);
    var gateTrim = box(2.9, 0.14, 0.12, '#e8c66a', { metalness: 0.5, roughness: 0.35 });
    gateTrim.position.set(0, 1.5, 5.4);
    g.add(gateTrim);
    // ---- 天守旗 ----
    var pole = cyl(0.06, 0.06, 2.2, '#4a4a55', 6);
    pole.position.y = 9.6 + 1.0;
    g.add(pole);
    var flag = new THREE.Mesh(H.planeGeo(1.4, 0.85), new THREE.MeshStandardMaterial({ color: 0xc9403a, side: THREE.DoubleSide }));
    flag.position.set(0.72, 9.6 + 1.85, 0);
    flag.castShadow = true;
    g.add(flag);
    H.flags.push({ mesh: flag, phase: 0 });
    H.addShadowDisc(scene, x, z, 6.4, 0.4);
    scene.add(g);
    return g;
  }

  // ---------- 五重塔 ----------
  function pagoda(x, z) {
    var g = new THREE.Group();
    // 台基同样按占地范围最低点落位
    var pbi = H.baseInfo(x, z, 4.2, 4.2, -0.4);
    // 台面固定为局部 0.7（塔身以此为基准），台基向下加深到最低地形
    var pPlatTop = 0.7;
    var pPlatH = 2 * pPlatTop + (pbi.max - pbi.min) + 0.4;
    g.position.set(x, pbi.max + pPlatTop - pPlatH, z);
    g.rotation.y = -0.4;
    var plat = box(4.2, pPlatH, 4.2, '#b7b2a7');
    plat.position.y = pPlatH / 2;
    g.add(plat);
    var bodyCols = ['#f2ede4', '#f6efe2', '#f2ede4', '#f6efe2', '#e8dcc6'];
    var roofCol = '#4f7d8a';
    var y = 0.7;
    var bw = 3.0;
    for (var i = 0; i < 5; i++) {
      var body = box(bw, 0.9, bw, bodyCols[i]);
      body.position.y = y + 0.45;
      g.add(body);
      addWin(g, 0, y + 0.5, bw / 2 + 0.02, 0, winWarm);
      var roof = cone(bw * 1.25, 0.7, roofCol, 4);
      roof.rotation.y = Math.PI / 4;
      roof.position.y = y + 0.9 + 0.35;
      g.add(roof);
      y += 1.25;
      bw -= 0.32;
    }
    var spire = cyl(0.09, 0.14, 1.5, '#e8c66a', 8, { metalness: 0.5, roughness: 0.3 });
    spire.position.y = y + 0.55;
    g.add(spire);
    var tip = sph(0.18, '#e8c66a', { metalness: 0.7, roughness: 0.2 });
    tip.position.y = y + 1.35;
    g.add(tip);
    H.addShadowDisc(scene, x, z, 3.0, 0.4);
    scene.add(g);
    return g;
  }

  // ---------- 喷泉 ----------
  function fountain(x, z) {
    var g = new THREE.Group();
    g.position.set(x, H.groundHeight(x, z), z);
    var basin = cyl(2.4, 2.6, 0.68, '#b7b2a7', 24);
    basin.position.y = 0.34;
    g.add(basin);
    var rim = new THREE.Mesh(H.torusGeo(2.4, 0.16, 8, 32), H.mat('#cfc8bb'));
    rim.rotation.x = Math.PI / 2;
    rim.position.y = 0.8;
    g.add(rim);
    var water = new THREE.Mesh(H.circleGeo(2.34, 32),
      new THREE.MeshStandardMaterial({ color: 0x6fc0dc, transparent: true, opacity: 0.8, roughness: 0.15, metalness: 0.1 }));
    water.rotation.x = -Math.PI / 2;
    water.position.y = 0.79;
    g.add(water);
    var pillar = cyl(0.32, 0.45, 1.4, '#b7b2a7', 12);
    pillar.position.y = 1.4;
    g.add(pillar);
    var bowl = cyl(0.95, 0.4, 0.35, '#cfc8bb', 14);
    bowl.position.y = 2.2;
    g.add(bowl);
    var bowlWater = new THREE.Mesh(H.circleGeo(0.85, 16),
      new THREE.MeshStandardMaterial({ color: 0x7fd4f0, transparent: true, opacity: 0.85, roughness: 0.1 }));
    bowlWater.rotation.x = -Math.PI / 2;
    bowlWater.position.y = 2.4;
    g.add(bowlWater);
    // Each spillway follows the same arc as its droplets.
    var flow = new THREE.MeshStandardMaterial({
      color: 0x91e0ef, roughness: 0.18, transparent: true, opacity: 0.75, depthWrite: false
    });
    var arc = new THREE.QuadraticBezierCurve3(
      new THREE.Vector3(.81, 2.39, 0), new THREE.Vector3(1.32, 2.62, 0),
      new THREE.Vector3(1.83, .79, 0)
    );
    var stream = new THREE.TubeGeometry(arc, 14, .026, 5, false);
    var rings = [];
    for (var j = 0; j < 8; j++) {
      var angle = j * Math.PI / 4;
      var jet = new THREE.Mesh(stream, flow);
      jet.rotation.y = -angle;
      g.add(jet);
      var ring = new THREE.Mesh(H.torusGeo(.17, .012, 4, 16), flow);
      ring.position.set(1.83 * Math.cos(angle), .807, 1.83 * Math.sin(angle));
      ring.rotation.x = Math.PI / 2;
      g.add(ring);
      rings.push(ring);
    }
    var N = 48;
    var pos = new Float32Array(N * 3);
    var geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    var mat = new THREE.PointsMaterial({
      map: H.glowTexture("#fff", "rgba(211,248,255,0.86)"),
      color: 0xdff4ff, size: 0.105, transparent: true, opacity: 0.85,
      blending: THREE.AdditiveBlending, depthWrite: false
    });
    var points = new THREE.Points(geo, mat);
    points.frustumCulled = false;
    g.add(points);
    H.fountain = { points: points, count: N, arc: arc, rings: rings, drop: new THREE.Vector3() };
    scene.add(g);
    return g;
  }

  // ---------- 木箱 / 木桶 ----------
  function crate(x, z, s) {
    s = s || 0.6;
    var g = new THREE.Group();
    g.position.set(x, H.groundHeight(x, z), z);
    var c = box(s, s, s, '#a08059');
    c.position.y = s / 2;
    g.add(c);
    var e1 = box(s + 0.05, s * 0.16, s + 0.05, '#6b4a3a');
    e1.position.y = s * 0.5;
    g.add(e1);
    var e2 = box(s + 0.05, s * 0.16, s + 0.05, '#6b4a3a');
    e2.position.y = s * 0.16;
    g.add(e2);
    scene.add(g);
    H.addShadowDisc(scene, x, z, s * 0.95, 0.3);
  }
  function barrel(x, z) {
    var g = new THREE.Group();
    g.position.set(x, H.groundHeight(x, z), z);
    var b = cyl(0.3, 0.35, 0.8, '#8a5a3b', 10);
    b.position.y = 0.4;
    g.add(b);
    var r1 = cyl(0.33, 0.35, 0.08, '#4a4a55', 10);
    r1.position.y = 0.22;
    g.add(r1);
    var r2 = cyl(0.33, 0.35, 0.08, '#4a4a55', 10);
    r2.position.y = 0.6;
    g.add(r2);
    scene.add(g);
    H.addShadowDisc(scene, x, z, 0.62, 0.3);
  }

  // ---------- 长椅 / 路灯 / 码头 / 小船 ----------
  function bench(x, z, ry) {
    var g = new THREE.Group();
    g.position.set(x, H.groundHeight(x, z), z);
    g.rotation.y = ry;
    const {beam,drum,finish}=craftMesh(THREE,g,'park-bench');
    for(let i=0;i<4;i++){
      beam(i%2?0xb36c3e:0x99542e,0,.465,i*.139-.207,1.84,.078,.124);
      if(i<3)beam(i%2?0xc48249:0xa85c31,0,.69+i*.155,-.254-i*.026,1.84,.13,.064,-.16);
    }
    for(const side of [-1,1]){
      const a=side*.712;
      beam(0x274043,a,.39,0,.086,.088,.581);
      beam(0x274043,a,.687,-.322,.07,.8,.068,-.16);
      beam(0x274043,a,.642,.12,.062,.385,.064);
      beam(0x92522d,a,.839,-.049,.116,.061,.488);
      for(const end of [-1,1]){
        beam(0x254047,a,.19,end*.215,.09,.395,.076,-.18*end);
        beam(0x253338,a,.022,end*.25,.154,.044,.12);
        for(let i=0;i<2;i++)drum(0xe5b76b,a,.507,end*(.07+i*.139),.014,.008,.014);
      }
    }
    finish();
    scene.add(g);
    H.addShadowDisc(scene, x, z, 1.15, 0.3);
    return g;
  }

  function lamp(x, z, withLight) {
    var g = new THREE.Group();
    var y0 = H.groundHeight(x, z);
    g.position.set(x, y0, z);
    var basePlate = cyl(0.2, 0.27, 0.16, '#3a3f4a', 8);
    basePlate.position.y = 0.08;
    g.add(basePlate);
    var pole = cyl(0.07, 0.1, 2.9, '#3a3f4a', 8);
    pole.position.y = 1.45;
    g.add(pole);
    var arm = box(0.06, 0.06, 0.7, '#3a3f4a');
    arm.position.set(0, 2.86, 0.3);
    g.add(arm);
    var bulb = new THREE.Mesh(H.sphGeo(0.22, 10, 8), H.lampBulbMat);
    bulb.position.set(0, 2.8, 0.62);
    g.add(bulb);
    var cap = cone(0.3, 0.24, '#3a3f4a', 8);
    cap.position.set(0, 3.05, 0.62);
    g.add(cap);
    // 灯光光晕（夜晚可见）
    var glowSpr = new THREE.Sprite(new THREE.SpriteMaterial({
      map: H.glowTexture('rgba(255,233,160,0.9)', 'rgba(255,210,120,0.35)'),
      transparent: true, opacity: 0, depthWrite: false
    }));
    glowSpr.position.set(0, 2.8, 0.62);
    glowSpr.scale.set(2.8, 2.8, 1);
    g.add(glowSpr);
    H.lampGlows.push(glowSpr.material);
    if (withLight) {
      var pl = new THREE.PointLight(0xffd9a0, 0, 13, 2);
      pl.position.set(0, 2.75, 0.62);
      g.add(pl);
      H.lampLights.push(pl);
    }
    scene.add(g);
    return g;
  }

  function dock(x, z, ry) {
    var g = new THREE.Group();
    g.position.set(x, 0.12, z);
    g.rotation.y = ry;
    const {beam,drum,finish}=craftMesh(THREE,g,'pier');
    for(let i=-15;i<=15;i++){
      const x=i*.296;
      beam([0xaa7048,0xc38e5d,0xb57a51,0xc48b5c][(i+16)%4],x,.113,0,.28,.116,3.02);
      for(const end of [-1,1])drum(0x533c30,x,.173,end*1.16,.025,.012,.025);
    }
    for(const side of [-1,1]){
      beam(0x70412c,0,-.083,side*1.17,9.18,.291,.225);
      for(let i=-4;i<=4;i+=2){
        drum(0x543f33,i,-.78,side*1.474,.138,2.92,.138);
        drum(0xc79462,i,.68,side*1.474,.146,.046,.146);
        for(let k=0;k<3;k++) drum(0xd4ba83,i,.48+k*.046,side*1.474,.154,.039,.154);
        if(side===1 && i!==0){
          drum(0x3a3d3c,i,.13,1.62,.108,.58,.108);
          drum(0xf5dfb5,i,.28,1.62,.115,.068,.115);
        }
      }
    }
    for(let i=0;i<4;i++){
      beam(0x895137,-3.37+i*.09,.37+i*.385,-.64,.72,.37,.69);
      for(const d of [-1,1])beam(0xe0b47d,-3.37+i*.09+d*.24,.37+i*.385,-.64,.055,.386,.701);
    }
    finish();
    scene.add(g);
    return g;
  }

  H.sloops=[];
  function mooredBoat(offset,trim) {
    const g=new THREE.Group(), angle=.55, c=Math.cos(angle), s=Math.sin(angle);
    g.name='harbour-sloop';
    g.position.set(26.5+c*offset+s*2.64,H.WATER_Y,52.5-s*offset+c*2.64);
    g.rotation.order='YXZ';g.rotation.y=angle;
    const {beam,drum,ball,finish}=craftMesh(THREE,g,'teak-and-rigging');
    const wire=(a,b,width,color)=>{
      const dx=b[0]-a[0],dy=b[1]-a[1],dz=b[2]-a[2];
      beam(color,(a[0]+b[0])/2,(a[1]+b[1])/2,(a[2]+b[2])/2,
        Math.hypot(dx,dy,dz),width,width,0,Math.atan2(-dz,dx),Math.atan2(dy,Math.hypot(dx,dz)));
    };
    // Longitudinal stations, chine, boot stripe, gunwale and inset deck.
    const stations=[[-1.58,.28,.48],[-1.18,.525,.41],[-.42,.616,.377],[.38,.591,.392],[1.05,.394,.445],[1.64,.018,.604]];
    const points=[],colors=[],col=new THREE.Color();
    function quad(a,b,c,d,tint){
      col.set(tint);
      for(const p of [a,b,c,c,d,a]){points.push(...p);colors.push(col.r,col.g,col.b);}
    }
    const rows=stations.map(([x,w,h])=>[[x,-.27,0],[x,.014,w*.78],[x,.104,w*.88],[x,h-.07,w],[x,h,w],[x,h,-w],[x,h-.07,-w],[x,.104,-w*.88],[x,.014,-w*.78],[x,-.27,0]]);
    for(let i=1;i<rows.length;i++){
      const a=rows[i-1], b=rows[i];
      [0x402523,trim,0xfff2d2,trim,0xc28c56,trim,0xfff2d2,trim,0x402523].forEach((color,j)=>quad(a[j],b[j],b[j+1],a[j+1],color));
      for(const j of [4,5])wire(a[j],b[j],.045,0x673d2b);
    }
    for(const r of [rows[0],rows.at(-1)])for(let j=0;j<4;j++)quad(r[j],r[j+1],r[8-j],r[9-j],trim);
    for(const x of [-.91,-.34,.26,.83])beam(0x945334,x,.45,0,.137,.088,x>.6?.725:.963);
    beam(0x523328,-.614,.427,0,.41,.072,.642);
    drum(0x744830,.28,1.673,0,.041,2.56,.041);
    beam(0x78492e,-.463,.882,0,1.57,.055,.055);
    ball(0xf5b548,.28,2.978,0,.076,.076,.076);
    for(const side of [-1,1]){
      wire([.28,2.67,0],[.19,.405,side*.588],.012,0x503f33);
      for(let i=0;i<3;i++){
        const x=-.87+.489*i;
        wire([x,.446,side*.535],[x,.198,side*.621],.023,0x574231);
        ball(i===1?trim:0xf6e8cb,x,.211,side*.622,.074,.147,.071);
      }
    }
    wire([.28,2.813,0],[1.57,.57,0],.014,0x5b4636);
    wire([.28,2.813,0],[-1.48,.49,0],.014,0x5b4636);
    // Bias-cut panels. The camber goes to zero along all three edges.
    function sail(x,y,span,rise){
      function pt(u,v){return [x+u*span*(1-v),y+rise*v,.03+.218*Math.sin(Math.PI*u)*(1-v)];}
      for(let j=0;j<9;j++)for(let i=0;i<8;i++){
        const u=i/8,v=j/9;
        quad(pt(u,v),pt(u+.125,v),pt(u+.125,v+1/9),pt(u,v+1/9),j===1||j===7?trim:i%2?0xfff1cd:0xffeac1);
      }
    }
    sail(.216,.939,-1.31,1.796);sail(.348,.753,1.02,1.816);
    quad([.27,2.936,0],[-.352,2.82,.084],[.27,2.71,0],[.27,2.936,0],trim);
    const geo=new THREE.BufferGeometry();
    geo.setAttribute('position',new THREE.Float32BufferAttribute(points,3));
    geo.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));geo.computeVertexNormals();
    const shell=new THREE.Mesh(geo,new THREE.MeshStandardMaterial({vertexColors:true,roughness:.66,side:THREE.DoubleSide}));
    shell.castShadow=shell.receiveShadow=true;g.add(shell);finish();
    H.sloops.push(g);
    scene.add(g);
    return g;
  }

  // ---------- 石路 ----------
  // 道路统一交给 terrain.js 的 H.buildRoads 生成单个贴合地形的带状网格，
  // 这里只负责收集路径（见 H.buildTown 末尾）。
  var roadPaths = [];
  function road(points, width) {
    roadPaths.push({ pts: points, width: width || 2.6 });
  }

  function stairs(x0, z0, x1, z1, n, width) {
    scene.add(H.buildStairs(x0, z0, x1, z1, n, width));
  }

  // ---------- 木栅栏 ----------
  function fence(x0, z0, x1, z1, n) {
    n = n || Math.max(2, Math.ceil(Math.hypot(x1 - x0, z1 - z0)));
    var i, x, z, y, nx, nz, mx, mz, my, len;
    for (i = 0; i <= n; i++) {
      var f = i / n;
      x = H.lerp(x0, x1, f); z = H.lerp(z0, z1, f);
      y = H.groundHeight(x, z);
      var post = box(0.12, 1.0, 0.12, '#8a5a3b');
      post.position.set(x, y + 0.5, z);
      scene.add(post);
      if (i < n) {
        nx = H.lerp(x0, x1, (i + 1) / n); nz = H.lerp(z0, z1, (i + 1) / n);
        mx = (x + nx) / 2; mz = (z + nz) / 2;
        my = (y + H.groundHeight(nx, nz)) / 2;
        len = Math.hypot(nx - x, nz - z);
        var rail = box(0.07, 0.07, len + 0.08, '#7a5a3e');
        rail.position.set(mx, my + 0.84, mz);
        rail.lookAt(nx, H.groundHeight(nx, nz) + 0.84, nz);
        scene.add(rail);
        var rail2 = box(0.07, 0.07, len + 0.08, '#7a5a3e');
        rail2.position.set(mx, my + 0.45, mz);
        rail2.lookAt(nx, H.groundHeight(nx, nz) + 0.45, nz);
        scene.add(rail2);
      }
    }
  }

  // ---------- 树木 ----------
  function tree(x, z, type, s) {
    s = s || H.rand(0.85, 1.25);
    var g = new THREE.Group();
    g.position.set(x, H.groundHeight(x, z), z);
    var trunkH = H.rand(1.2, 2.0) * s;
    var trunk = cyl(0.12 * s, 0.18 * s, trunkH, '#6b4a3a', 7);
    trunk.position.y = trunkH / 2;
    g.add(trunk);
    const crown=craftMesh(THREE,g,'boughs');
    const pine=type==='pine', pink=type==='cherry';
    const palette=pine?['#33634e','#427f5b','#63995c']:pink?['#db87a6','#f6b2bf','#ffdfd9']:['#487c49','#71a74e','#aad365'];
    for(let j=0;j< (pine?17:11);j++){
      const angle=j*2.4+x, r=(pine?1.05-j*.045:.91-j*.048)*s;
      const cx=Math.cos(angle),cz=Math.sin(angle), y=trunkH+s*(pine?j*.14:j*.131+.09);
      crown.cone('#73513f',cx*r*.43,y-r*.19,cz*r*.43,.085*s,r*1.12,.085*s,0,-angle,-1.02);
      crown.ball(palette[Math.floor(j/(pine?6:4))],cx*r*.85,y+r*.26,cz*r*.85,
        (.45+r/s*.41)*s,(pine?.36:.64)*s,.56*s,0,-angle,pine?-.32:.1);
    }
    if(pine)crown.cone('#82b664',0,trunkH+2.6*s,0,.47*s,1.27*s,.47*s);
    else crown.ball(palette[2],0,trunkH+1.79*s,0,.87*s,.58*s,.79*s);
    crown.finish();
    scene.add(g);
    H.addShadowDisc(scene, x, z, 1.6 * s, 0.32);
    H.swayTrees.push({ g: g, ph: H.rng() * 6.28, amp: H.rand(0.008, 0.02) });
    return g;
  }

  // ---------- 花与岩石（实例化） ----------
  function flowersAndRocks() {
    var flowerSpots = [];
    var i, a, r, x, z;
    // 喷泉公园 / 广场周边
    for (i = 0; i < 90; i++) {
      a = H.rng() * Math.PI * 2; r = H.rand(8.2, 13);
      flowerSpots.push([Math.cos(a) * r, Math.sin(a) * r * 0.9]);
    }
    // 神社坡道
    for (i = 0; i < 60; i++) { flowerSpots.push([H.rand(18, 32), H.rand(-22, -6)]); }
    // 城堡山坡
    for (i = 0; i < 50; i++) { flowerSpots.push([H.rand(-34, -18), H.rand(8, 26)]); }
    // 湖岸 / 瀑布旁
    for (i = 0; i < 40; i++) { flowerSpots.push([H.rand(2, 16), H.rand(18, 34)]); }
    // 港口岬角
    for (i = 0; i < 30; i++) { flowerSpots.push([H.rand(14, 30), H.rand(30, 48)]); }
    // 随机草地
    for (i = 0; i < 140; i++) {
      a = H.rng() * Math.PI * 2; r = H.rand(8, 42);
      flowerSpots.push([Math.cos(a) * r, Math.sin(a) * r]);
    }
    var spots = [];
    for (i = 0; i < flowerSpots.length; i++) {
      x = flowerSpots[i][0]; z = flowerSpots[i][1];
      var y = H.groundHeight(x, z);
      if (y < 1.2 || y > 13) continue;
      var sl = Math.abs(H.groundHeight(x + 0.6, z) - y) + Math.abs(H.groundHeight(x, z + 0.6) - y);
      if (sl > 1.6) continue;
      // 避开广场
      if (Math.hypot(x, z) < 7.6) continue;
      spots.push([x, y, z]);
    }
    var N = spots.length;
    var stems = new THREE.InstancedMesh(H.cylGeo(0.03, 0.04, 0.36, 5), H.mat('#4c7a3a'), N);
    var heads = new THREE.InstancedMesh(H.sphGeo(0.12, 7, 6), new THREE.MeshStandardMaterial({ roughness: 0.8 }), N);
    var dummy = new THREE.Object3D();
    var palette = [0xe78ab8, 0xf5d76e, 0xffffff, 0xe2685f, 0xb892e0, 0xf0a8c4];
    for (i = 0; i < N; i++) {
      dummy.position.set(spots[i][0], spots[i][1] + 0.18, spots[i][2]);
      dummy.rotation.set(0, H.rng() * 6.28, H.rng() * 0.2 - 0.1);
      dummy.scale.setScalar(H.rand(0.7, 1.4));
      dummy.updateMatrix();
      stems.setMatrixAt(i, dummy.matrix);
      dummy.position.y = spots[i][1] + 0.42;
      dummy.updateMatrix();
      heads.setMatrixAt(i, dummy.matrix);
      heads.setColorAt(i, new THREE.Color(palette[Math.floor(H.rng() * palette.length)]));
    }
    stems.instanceMatrix.needsUpdate = true;
    heads.instanceMatrix.needsUpdate = true;
    if (heads.instanceColor) heads.instanceColor.needsUpdate = true;
    scene.add(stems); scene.add(heads);

    // 草丛（给草地增加层次感）
    var grass = new THREE.InstancedMesh(H.coneGeo(0.09, 0.42, 5), new THREE.MeshStandardMaterial({ roughness: 0.95 }), N);
    for (i = 0; i < N; i++) {
      dummy.position.set(
        spots[i][0] + H.rand(-0.7, 0.7),
        spots[i][1] + 0.2,
        spots[i][2] + H.rand(-0.7, 0.7)
      );
      dummy.rotation.set(H.rand(-0.16, 0.16), H.rng() * 6.28, H.rand(-0.16, 0.16));
      dummy.scale.set(H.rand(0.8, 1.6), H.rand(0.9, 2.1), H.rand(0.8, 1.6));
      dummy.updateMatrix();
      grass.setMatrixAt(i, dummy.matrix);
      var gc = new THREE.Color().setHSL(0.28 + H.rng() * 0.06, 0.45, 0.3 + H.rng() * 0.14);
      grass.setColorAt(i, gc);
    }
    grass.instanceMatrix.needsUpdate = true;
    if (grass.instanceColor) grass.instanceColor.needsUpdate = true;
    scene.add(grass);

    // 岩石
    var rocks = [];
    for (i = 0; i < 260; i++) {
      a = H.rng() * Math.PI * 2; r = H.rand(14, 56);
      x = Math.cos(a) * r; z = Math.sin(a) * r;
      var ry = H.groundHeight(x, z);
      if (ry < -1.5) continue;
      var slr = Math.abs(H.groundHeight(x + 0.8, z) - ry) + Math.abs(H.groundHeight(x, z + 0.8) - ry);
      if (slr > 3.2) continue;
      if (ry < 1.2 || slr > 0.9 || H.rng() < 0.35) rocks.push([x, ry, z]);
    }
    var RN = rocks.length;
    var rockGeo = H.geo('rock', function () { return new THREE.DodecahedronGeometry(1, 0); });
    var rockMesh = new THREE.InstancedMesh(rockGeo, new THREE.MeshStandardMaterial({ roughness: 0.95 }), RN);
    for (i = 0; i < RN; i++) {
      dummy.position.set(rocks[i][0], rocks[i][1] + 0.15, rocks[i][2]);
      dummy.rotation.set(H.rng() * 3, H.rng() * 3, H.rng() * 3);
      dummy.scale.set(H.rand(0.4, 1.6), H.rand(0.3, 1.1), H.rand(0.4, 1.6));
      dummy.updateMatrix();
      rockMesh.setMatrixAt(i, dummy.matrix);
      var shade = 0.45 + H.rng() * 0.3;
      rockMesh.setColorAt(i, new THREE.Color(shade, shade * 0.98, shade * 1.02));
    }
    rockMesh.instanceMatrix.needsUpdate = true;
    if (rockMesh.instanceColor) rockMesh.instanceColor.needsUpdate = true;
    rockMesh.castShadow = true; rockMesh.receiveShadow = true;
    scene.add(rockMesh);
  }

  // ---------- 灌木 ----------
  function bush(x, z, s) {
    s = s || 1;
    var g = new THREE.Group();
    g.position.set(x, H.groundHeight(x, z), z);
    var b1 = sph(0.5 * s, '#4c7a3a');
    b1.scale.y = 0.75;
    b1.position.y = 0.35 * s;
    g.add(b1);
    var b2 = sph(0.38 * s, '#5e9e4e');
    b2.scale.y = 0.7;
    b2.position.set(0.4 * s, 0.3 * s, 0.15 * s);
    g.add(b2);
    scene.add(g);
    H.addShadowDisc(scene, x, z, 0.8 * s, 0.3);
    H.swayTrees.push({ g: g, ph: H.rng() * 6.28, amp: H.rand(0.01, 0.02) });
    return g;
  }

  // ---------- 布局 ----------
  H.buildTown = function (sceneRef) {
    scene = sceneRef;
    roadPaths.length = 0;

    // 广场地面
    var plaza = new THREE.Mesh(H.circleGeo(7.6, 48), H.mat('#b9b4a9'));
    plaza.rotation.x = -Math.PI / 2;
    plaza.position.set(0, H.groundHeight(0, 0) + 0.06, 0);
    plaza.receiveShadow = true;
    scene.add(plaza);
    var plazaInner = new THREE.Mesh(H.circleGeo(5.6, 40), H.mat('#aaa599'));
    plazaInner.rotation.x = -Math.PI / 2;
    plazaInner.position.set(0, H.groundHeight(0, 0) + 0.08, 0);
    plazaInner.receiveShadow = true;
    scene.add(plazaInner);

    const paving=craftMesh(THREE,scene,'hand-set plaza');
    for(let row=0;row<11;row++){
      const r=2.76+row*.398,count=Math.round(2*Math.PI*r/.66);
      for(let j=0;j<count;j++){
        const a=(j+(row%2)*.5)*2*Math.PI/count;
        paving.beam(row===7?'#996958':['#c3b39c','#ded0b8','#d5c4ab','#c8b8a6'][(j*7+row*3)%4],
          Math.sin(a)*r,H.groundHeight(0,0)+.081,Math.cos(a)*r,2*Math.PI*(r-.16)/count-.011,.026,.384,0,a);
      }
    }
    paving.finish().castShadow=false;
    // 喷泉 / 长椅
    fountain(0, 0);
    bench(4.6, 1.8, Math.PI * 0.75);
    bench(-4.6, 1.8, -Math.PI * 0.75);
    bench(4.6, -1.8, Math.PI * 0.25);
    bench(-4.6, -1.8, -Math.PI * 0.25);

    // ---- 民居：沿街两侧整齐排列，门朝向街道（不再压路） ----
    // 东街北侧（面朝南）
    house(11, -5.2, 0, { w: 3.2, roof: '#c96f4a' });
    house(15, -5.2, 0, { w: 2.9, roof: '#5b7080' });
    // 东街南侧（面朝北）
    house(11, 5.2, Math.PI, { w: 3.3, roof: '#4f8a8b' });
    house(15, 5.2, Math.PI, { w: 3.0, roof: '#a5624a' });
    house(19, 5.2, Math.PI, { w: 3.4, roof: '#c96f4a' });
    // 西街北侧（面朝南）
    house(-11, -5.2, 0, { w: 3.1, roof: '#a5624a' });
    house(-15, -5.2, 0, { w: 2.8, roof: '#6b4a3a' });
    house(-19, -5.2, 0, { w: 3.3, roof: '#c96f4a' });
    // 西街南侧（面朝北）
    house(-11, 5.2, Math.PI, { w: 3.2, roof: '#5b7080' });
    house(-15, 5.2, Math.PI, { w: 3.4, roof: '#4f8a8b' });
    house(-19, 5.2, Math.PI, { w: 2.9, roof: '#a5624a' });
    // 南街（面朝北）
    house(-6, 14.5, Math.PI, { w: 3.0, roof: '#5b7080' });
    house(-2, 15, Math.PI, { w: 3.2, roof: '#4f8a8b' });
    // 山坡小屋（风车脚下，门朝道路）
    house(10.5, -20, 1.21, { w: 2.7, roof: '#a5624a' });
    // 港口仓库（岬角，门朝海港路）
    house(21, 29, -0.98, { w: 3.4, roof: '#6b4a3a', wall: '#f2e7d3' });

    // ---- 店铺：面向商业街 ----
    shop(-5, -14.5, 0, '茶屋', '#dbe7f2', '#5b7080');
    shop(0, -15.5, 0, '花屋', '#f7d9c4', '#c96f4a');
    shop(5, -14.5, 0, '面包房', '#f3efe4', '#4f8a8b');

    // 钟楼（东北街区，面向小镇）
    clockTower(13, -9, -0.5);

    // ---- 神社（东丘）与鸟居、石灯笼 ----
    shrine(28, -16);
    torii(22.3, -7.5, 2.74);
    stoneLantern(21.6, -9.0);
    stoneLantern(23.9, -8.4);
    stoneLantern(26.2, -17.5);
    stoneLantern(28.5, -18.5);

    // 城堡（西丘，城门正对小镇方向）
    castle(-27, 19, 2.2);

    // 风车（东北林丘）
    windmill(16, -21);

    // 摩天轮（西南公园）
    ferrisWheel(-17, 10, 0.35);

    // 灯塔（东南海角）
    lighthouse(43, 9);

    // 五重塔（神社丘陵东侧，面朝大海）
    pagoda(35, -17);

    // ---- 港口与船只 ----
    dock(26.5, 52.5, 0.55);
    mooredBoat(-2.08,0x176c76);
    mooredBoat(2.08,0xc44033);
    crate(22.6, 28.5, 0.7);
    crate(20, 27.8, 0.5);
    barrel(22.4, 30.2);
    crate(1.6, -13.3, 0.55);
    barrel(2.4, -13.6);

    // ---- 道路：十字主街 + 放射状通往各区 ----
    road([[6.5, 0], [11, 0], [15, 0], [19, 0]], 2.6);                      // 东街（连广场）
    road([[-6.5, 0], [-11, 0], [-15, 0], [-19, 0]], 2.6);                    // 西街（连广场）
    road([[0, -7.5], [0, -11]], 2.4);                                        // 广场→商业街联络路
    road([[0, 7.5], [0, 11]], 2.4);                                          // 广场→南街联络路
    road([[-8, -11], [0, -11], [8, -11]], 2.4);                              // 商业街
    road([[-8, 11], [0, 11], [8, 11]], 2.4);                                 // 南街
    road([[19, 0], [20.5, -3.5], [22, -7], [23.5, -10.5], [25, -13]], 2.4);  // 神社参道
    road([[-8, 11], [-12, 12.5], [-16, 14], [-20, 15.5], [-23, 16.8]], 2.4); // 城堡道
    road([[0, 11], [4, 15], [8, 20], [12, 25], [16, 30], [19, 35], [21, 40], [22.5, 45], [23.5, 48]], 2.8); // 海港道
    road([[8, -11], [10.5, -14], [13, -17], [14.5, -18.5]], 2.2);            // 风车道
    road([[19, 0], [21.5, 1], [24, 2], [27.5, 3], [31, 4.5], [35, 6], [39, 7.5]], 2.2); // 灯塔道
    stairs(25, -13, 27.5, -15.5, 10, 3.0);
    stairs(-23, 16.8, -25.5, 18.2, 8, 3.0);

    // ---- 路灯（沿街布置，不占路面） ----
    lamp(4.6, 4.6, true);
    lamp(-4.6, 4.6, true);
    lamp(4.6, -4.6, true);
    lamp(-4.6, -4.6, true);
    lamp(9.8, 2.8, true);
    lamp(-9.8, 2.8, true);
    lamp(9.8, -2.8, true);
    lamp(-9.8, -2.8, true);
    lamp(2.2, -9.2, true);
    lamp(2.2, 9.2, true);
    lamp(15.5, 26.5, true);
    lamp(21.5, 37.5, true);

    // 木栅栏（码头栈道边 / 灯塔观景台边）
    fence(21.5, 45.5, 23.0, 48.5, 4);
    fence(34.5, 8.2, 39.2, 9.0, 6);

    // ---- 树木（樱花/松树/阔叶 + 海岸新植） ----
    var i, a, r;
    for (i = 0; i < 7; i++) {
      a = H.rng() * Math.PI * 2; r = H.rand(6, 9);
      tree(28 + Math.cos(a) * r, -16 + Math.sin(a) * r, 'cherry', H.rand(0.9, 1.2));
    }
    for (i = 0; i < 7; i++) {
      a = H.rng() * Math.PI * 2; r = H.rand(6, 10);
      tree(-27 + Math.cos(a) * r, 19 + Math.sin(a) * r, 'pine', H.rand(0.9, 1.3));
    }
    for (i = 0; i < 6; i++) {
      a = H.rng() * Math.PI * 2; r = H.rand(4, 9);
      tree(16 + Math.cos(a) * r, -24 + Math.sin(a) * r, H.pick(['pine', 'leaf']), H.rand(0.85, 1.25));
    }
    for (i = 0; i < 4; i++) {
      a = H.rng() * Math.PI * 2; r = H.rand(4.5, 7);
      tree(-17 + Math.cos(a) * r, 10 + Math.sin(a) * r, 'leaf', H.rand(0.85, 1.15));
    }
    var ringSpots = [[-24, -4], [-21, -12], [-13, -19], [-6, -24], [4, -25], [12, -24], [-27, 2], [24, 4], [31, -3], [35, -9], [-31, -11], [-34, 5], [30, -20], [-20, -24], [38, 16], [-38, 12], [36, -6], [33, 12], [40, 14], [26, 20], [12, 22], [2, 22], [-14, 22], [-24, 22], [-32, 14], [-34, 4], [-30, -10], [-20, -26], [10, -28], [24, -24], [36, -20], [42, -2]];
    for (i = 0; i < ringSpots.length; i++) {
      var t = H.rng() < 0.5 ? 'leaf' : 'pine';
      tree(ringSpots[i][0], ringSpots[i][1], t, H.rand(0.9, 1.35));
    }
    // ---- 灌木（房屋前院与街角） ----
    bush(11, -7.5); bush(15, -7.5); bush(-11, -7.5); bush(-15, -7.5);
    bush(11, 7.5); bush(15, 7.5); bush(-11, 7.5); bush(-15, 7.5);
    bush(0, 13.2); bush(-10, -13); bush(7, -15);
    bush(25, 40); bush(21, 41); bush(16, 35);
    bush(37, -14); bush(39, -18);

    // ---- 道路：合并为单个贴合地形的网格（原先每段一个水平方块，会扎进坡地） ----
    scene.add(H.buildRoads(roadPaths));

    flowersAndRocks();
  };
})();
