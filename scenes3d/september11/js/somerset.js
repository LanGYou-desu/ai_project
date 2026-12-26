'use strict';
function somerset(scene,U){
  const rand=Manhattan.random(9301),b=new Manhattan.Batch();
  const material=Landscape.surface(U,true);
  const {sin,cos,hypot}=Math;
  function height(x,z){
    const r=hypot(x,z);
    const m=Chronicle.clamp((r-165)/455);
    return (sin(x*.017+z*.011)*6+sin(z*.028-x*.006)*2.6+cos(x*.044+z*.019)*1.31)*Math.min(r/91,1)
       +m*(27+sin(x*.009+z*.01)*19+cos(z*.02)*14+sin(x*.041+z*.007)*5)
       +Chronicle.clamp((-z-585)/1181)*(145+sin(x*.005+z*.014)*47+sin(x*.011)*21);
  }
  Landscape.ground(b,height,true);
  const trees=[];
  for(let i=0;i<4700;i++){
    const x=rand()*2300-1150,z=rand()*1200-1120;
    const patch=sin(x*.019+z*.014)+.55*sin(z*.045)+.42*sin(z*.017-x*.036);
    if(z>-136||patch<-.22)continue;
    trees.push([x,height(x,z)-1,z,11+rand()*17,rand()<.58?0:1,.53+rand()*.71]);
  }
  for(let j=0;j<1050;j++){
    const x=rand()*526-263;
    const edge=-34+12*sin(x*.044)-.0018*x*x;
    const z=edge-rand()*109;
    trees.push([x,height(x,z)-.15,z,11+rand()*17,rand()<.82?0:1,.55+rand()*.59]);
  }
  for(let i=0;i<520;i++){
    const s=i%2?1:-1,z=rand()*400-153,x=s*(205+rand()*130)+sin(z*.036)*41;
    if(z>18&&z<94)continue;
    trees.push([x,height(x,z),z,7+rand()*18,1,.67+rand()*.62]);
  }
  // Farm structures beyond the clearing.
  function barn(x,z){
    const y=height(x,z);
    b.box(x,y-3,z,29,11,17,0x904437);
    for(let j=-13;j<=13;j++)b.box(x+j,y,z+8.51,.1,8,.12,0xb2634e);
    b.box(x,y-.8,z+8.61,7,7, .23,0xd1c5a9);
    b.box(x,y-.7,z+8.79,6,6.4,.27,0x3d3730);
    for(const s of [-1,1]){
      const p=(u,v,w)=>[x+u,y+v,z+w];
      b.quad(p(-15*s,7.8,9.6*s),p(15*s,7.8,9.6*s),p(15*s,13,0),p(-15*s,13,0),0x7b7f80);
      b.quad(p(14.5*s,8,-8.5*s),p(14.5*s,8,8.5*s),p(14.5*s,13,0),p(14.5*s,13,0),0x854233);
    }
    b.round(x+22,y-5,z,4.4,21,4.4,0xbdb8af,20);
    b.round(x+22,y+16,z,4.5,3,.01,0x828685,20);
  }
  barn(-156,-14);barn(162,-168);
  // Posts and double rails follow each change of grade.
  for(let j=-61;j<61;j++){
    const x=j*4,z=98+sin(x*.013)*16;
    const y=height(x,z);
    b.box(x,y-.3,z,.22,1.89,.22,0x64523b);
    if(Math.abs(x+36)<6)continue;
    const Z=98+sin((x+4)*.013)*16,Y=height(x+4,Z);
    for(const h of [.61,1.23])b.quad([x,y+h,z],[x+4,Y+h,Z],[x+4,Y+h+.14,Z],[x,y+h+.14,z],0x77634a);
  }
  const mesh=b.mesh(material);mesh.name='Somerset';mesh.layers.enable(1);scene.add(mesh);
  Landscape.trees(scene,trees,true);
  // Grass blades in clumps near the low camera, wind motion in the vertex shader.
  const grassGeo=new THREE.InstancedBufferGeometry();
  grassGeo.setAttribute('position',new THREE.Float32BufferAttribute([-.035,0,0,.035,0,0,.01,1,0],3));
  const roots=[];
  for(let i=0;i<19500;i++){
    const x=rand()*389-195,z=rand()*186-14;
    if(Math.abs(z-56-16*sin(x*.013))<3)continue;
    const h=.21+rand()*.54;
    for(let j=-2;j<=2;j++)roots.push(x+j*.18,height(x,z)-.18,z+rand()*.81,h*(.74+rand()*.65));
  }
  grassGeo.setAttribute('root',new THREE.InstancedBufferAttribute(new Float32Array(roots),4));
  grassGeo.instanceCount=roots.length/4;
  const grass=new THREE.Mesh(grassGeo,new THREE.ShaderMaterial({
    uniforms:{clock:U.clock},side:THREE.DoubleSide,
    vertexShader:`
      attribute vec4 root;uniform float clock;varying vec3 col;
      void main(){
        float k=position.y;
        vec3 pos=root.xyz+position*root.w;
        pos.x+=k*(.19*sin(root.x*5.7)+.23*sin(root.z*.55+clock*1.9+root.x*.15));
        col=mix(vec3(.27,.294,.116),vec3(.75,.65,.313),k)*(.84+.17*cos(root.x*.4));
        if(clock>80. && length(root.xz)<18.)col*=.21;
        gl_Position=projectionMatrix*viewMatrix*vec4(pos,1.);
      }`,
    fragmentShader:`varying vec3 col;void main(){gl_FragColor=vec4(col,1.);}`
  }));
  grass.frustumCulled=false;scene.add(grass);
  const update=Response.incident(scene,material,true,height);
  return {update,views:[
    [-72,78,391,0,10,0,213,.71],
    [38,28,201,11,5,0,98,.84],
    [-154,38,301,0,8,0,139,.85]
  ]};
}
