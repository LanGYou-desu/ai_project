import * as T from 'three';
import { planeVertex, planeFragment, reflection } from './utils.js';
export function district(k, scene, renderer, camera, sign) {
  const { batch, lit, rand, pi, halo } = k;
  const road = new T.Mesh(
    new T.PlaneGeometry(284, 284),
    new T.ShaderMaterial({
      uniforms: { time: { value: 0 }, rainfall: { value: 1 } },
      vertexShader: planeVertex,
      fragmentShader:
        planeFragment +
        `
   uniform float rainfall;
   void main(){
    vec2 p=point.xz,uv=ref.xy/ref.w*.5+.5;
    float wet=noise(p*1.1)*.43+.57*noise(p*.46);
    float grain=hash(floor(230.*p));
    vec2 cell=floor(p*2.3),st=fract(p*2.3)-.5;
    float phase=fract(hash(cell)+time*1.69);
    float wave=rainfall*sin((length(st)-phase*.354)*94.)*(1.-phase)*(1.-smoothstep(.026,.057,abs(length(st)-phase*.354)));
    float j=noise(p*vec2(10.,39.)+time*.23);
    vec2 offset=vec2((j-.5)*.009,(noise(p*vec2(5.,36.))-.5)*.047+wave*.046);
    offset*=.5+smoothstep(.34,.66,wet);
    vec3 a=texture2D(mirrorMap,uv+offset).rgb;
    vec3 b=texture2D(mirrorMap,uv+offset*.39+vec2(.003,.009)).rgb;
    vec3 c=vec3(.006,.019,.042)*(.7+grain*.46);
    if(p.y>6.68&&p.y<13.88&&abs(p.x-6.9)<1.76&&fract(p.y*1.32)>.43)c+=vec3(.18,.20,.19);
    if(abs(p.y-10.5)<.053&&abs(p.x-6.9)>2.2)c+=vec3(.19,.116,.027);
    if(abs(p.y-6.53)<.063)c+=.16;
    c+=(.26+.54*smoothstep(.39,.72,wet))*(a*.68+b*.32)*(.73+grain*.27);
    c+=wave*wave*.083;
    gl_FragColor=vec4(c,1.);
    #include <colorspace_fragment>
   }`,
    })
  );
  road.rotation.x = -pi / 2;
  scene.add(road);
  const reflect = reflection(T, renderer, scene, camera, road, 0.82);
  const town = batch('Night district'),
    { box: B, beam: L, cyl: C } = town;
  const dark = 0x152130,
    wire = 0x0c1017,
    wood = 0x592d23,
    red = 0xb63326;
  for (let ring = 0; ring < 2; ring++)
    for (let i = 0; i < 44; i++) {
      const a = (i * pi) / 22,
        r = 35 + ring * 13 + rand() * 3;
      const x = r * Math.cos(a),
        z = r * Math.sin(a),
        h = 8 + rand() * 20;
      if (z > 16 && Math.abs(x) < 24) continue;
      B(0x152137, x, h * 0.5, z, 6.8, h, 7.8);
      B(dark, x, h + 0.86, z, 4, 1.8, 4);
      for (let j = 0; j < 7; j++)
        for (let b = -1; b <= 1; b++) {
          if (j * 3 + 4 > h || rand() < 0.31) continue;
          B(rand() < 0.4 ? 0x426982 : 0xcb9053, x + b * 1.72, 2.5 + j * 3, z, 1.04, 0.86, 8, 0, 0, 0, lit);
          B(0x386176, x, 2.77 + j * 3, z + b * 1.74, 7.04, 1.1, 1.25, 0, 0, 0, lit);
        }
    }
  for (const s of [-1, 1])
    for (let i = 0; i < 6; i++) {
      const x = -20 + i * 7,
        h = 4.6 + rand() * 9,
        z = s < 0 ? -13 : 56;
      B(0x182433, x, h / 2, z, 6.65, h, 7);
      B(0x0b1422, x, h, z, 6.92, 0.32, 7.3);
      for (let j = 0; j < 3; j++)
        for (let u = 0; u < 3; u++) {
          if (j * 3 + 3 > h) continue;
          B(0x081a24, x + (u - 1) * 1.82, 2 + j * 3, z - s * 3.482, 1.52, 1.98, 0.3);
          B(
            rand() < 0.4 ? 0xad632d : 0x1d394e,
            x + (u - 1) * 1.82,
            2 + j * 3,
            z - s * 3.65,
            1.29,
            1.62,
            0.061,
            0,
            0,
            0,
            lit
          );
        }
    }
  // Neighboring timber restaurant, paper lanterns and curtains.
  B(wood, -11.38, 3.8, -0.47, 5.97, 7.6, 8.43);
  B(dark, -11.38, 7.71, -0.47, 6.61, 0.53, 9.01);
  for (const y of [2.14, 5.75]) {
    B(0xf0994a, -11.38, y, 3.79, 5.28, 2.25, 0.16, 0, 0, 0, lit);
    for (let j = 0; j < 14; j++) B(wood, -13.93 + j * 0.391, y, 3.93, 0.13, 2.39, 0.1);
    B(wood, -11.38, y, 3.98, 5.31, 0.12, 0.06);
  }
  B(0x173538, -11.38, 4.03, 4.41, 6.76, 0.246, 2.83, 0, 0, 0.216);
  for (let j = 0; j < 6; j++) {
    B(red, -13.72 + j * 0.93, 2.85, 4.74, 0.876, 1.36, 0.073);
    if (j === 0 || j === 5) {
      const x = -13.72 + j * 0.93;
      C(wire, x, 3.41, 5.22, 0.026, 0.54);
      C(0xfd5119, x, 2.57, 5.22, 0.386, 1.29, lit);
      for (let n = 0; n < 8; n++) C(wood, x, 2.03 + n * 0.156, 5.22, 0.388, 0.023);
      halo(scene, x, 2.57, 5.64, 2.63, 0xff4723);
    }
  }
  sign(-11.41, 2.94, 4.799, 3.41, 1.12, 'ラ ー メ ン', '#b83222', '#ffdfab');
  sign(-8.66, 6.1, 4.31, 1.22, 3.94, '居酒屋', '#fff4d7', '#c6322a', 0, 'vertical');
  for (const x of [-8, 11]) {
    C(0x293442, x, 5.27, 4, 0.145, 10.54);
    for (const y of [8.9, 10.1]) {
      B(dark, x, y, 4, 0.19, 0.162, 3.5);
      for (const z of [2.68, 4, 5.32]) C(0x809297, x, y + 0.18, z, 0.145, 0.26);
    }
    for (const s of [-1, 1]) C(0x394557, x + s * 0.43, 7.98, 4, 0.29, 1.06);
    L(dark, [x, 7.27, 4], [x, 8.17, 6.62], 0.116);
    B(0xbdefff, x, 8.06, 6.52, 0.491, 0.152, 0.981, 0, 0, 0, lit);
    halo(scene, x, 7.93, 6.6, 4.86, 0x8ccfff, 0.75);
  }
  for (let i = 0; i < 6; i++) {
    const point = (t) => [
      -8 + 19 * t,
      (i < 3 ? 9.19 : 10.39) - 4 * t * (1 - t) * (0.76 + i * 0.072),
      2.68 + (i % 3) * 1.32,
    ];
    for (let j = 0; j < 24; j++) L(wire, point(j / 24), point((j + 1) / 24), 0.032);
  }
  // Signals and a row of narrow illuminated signs down the side street.
  for (let i = 0; i < 5; i++) {
    const x = 15 + i * 0.35,
      z = 3 - i * 4.33;
    B(dark, x + 4, 7, z, 7.57, 14, 4.29);
    sign(
      x,
      7,
      z + 0.82,
      1.7,
      5.9,
      ['薬局', '本屋', '歓迎', 'ホテル', '食堂'][i],
      i % 2 ? '#155171' : '#bd3157',
      '#ffedc6',
      -pi / 3,
      'vertical'
    );
  }
  C(dark, 10.31, 3.23, 6.19, 0.097, 6.46);
  B(dark, 10.31, 5.88, 6.27, 2.37, 0.97, 0.72);
  for (let i = -1; i < 2; i++)
    C(i === -1 ? 0x43ffca : 0x102437, 10.31 + i * 0.71, 5.88, 6.686, 0.267, 0.15, lit, 1, 0, pi / 2);
  halo(scene, 9.6, 5.88, 6.89, 2.81, 0x48ffe1, 0.71);
  town.finish();
  return (t, power) => {
    road.material.uniforms.rainfall.value = power;
    road.material.uniforms.time.value = t;
    reflect();
  };
}
