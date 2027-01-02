import * as T from 'three';
export function rain(scene, k) {
  const count = 4600,
    tip = new Float32Array(count * 2),
    xyz = new Float32Array(count * 6);
  for (let i = 0; i < count; i++) {
    const x = (k.rand() - 0.5) * 41,
      y = k.rand() * 20,
      z = (k.rand() - 0.5) * 32 + 3;
    tip[2 * i + 1] = 0.19 + k.rand() * 0.4;
    xyz.set([x, y, z, x, y, z], 6 * i);
  }
  const geo = new T.BufferGeometry();
  geo.setAttribute('tip', new T.BufferAttribute(tip, 1));
  geo.setAttribute('position', new T.BufferAttribute(xyz, 3));
  const mat = new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: T.AdditiveBlending,
    uniforms: { time: { value: 0 }, power: { value: 1 } },
    vertexShader: `attribute float tip;uniform float time;varying float a;
    void main(){
     vec3 p=position;
     p.y=mod(p.y-time*13.,20.)+tip;
     p.x+=p.y*.091;
     a=.18*(1.-smoothstep(10.,20.,p.y));
     if(abs(p.x)<7.6&&p.z<5.43&&p.z>-4.7&&p.y<6.21)a=0.;
     if(p.x< -7.75&&p.z<5.21&&p.y<8.)a=0.;
     gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
    }`,
    fragmentShader: `varying float a;uniform float power;
    void main(){gl_FragColor=vec4(.63,.84,1.,a*power);}`,
  });
  const drops = new T.LineSegments(geo, mat);
  scene.add(drops);
  return {
    drops,
    update(t, power) {
      mat.uniforms.time.value = t;
      mat.uniforms.power.value = power;
    },
  };
}
