'use strict';
function createView(canvas) {
  const T=THREE, renderer=new T.WebGLRenderer({canvas,alpha:true,antialias:true,preserveDrawingBuffer:true});
  renderer.shadowMap.enabled=true;
  renderer.shadowMap.type=T.PCFSoftShadowMap;
  const scene=new T.Scene(),cam=new T.OrthographicCamera(-30,30,30,-30,1,300);
  const hemi=new T.HemisphereLight(0xfffaff,0xc9caee,1.91);
  const key=new T.DirectionalLight(0xfff1cf,2.3);
  key.position.set(-30,58,33);
  key.castShadow=true;
  Object.assign(key.shadow.camera,{left:-33,right:33,bottom:-33,top:33,near:2,far:138});
  const shadowSize=typeof matchMedia==='function'&&matchMedia('(max-width: 760px)').matches?1024:2048;
  key.shadow.mapSize.set(shadowSize,shadowSize);
  key.shadow.normalBias=.063;
  key.shadow.bias=-.00016;
  key.shadow.autoUpdate=false;
  scene.add(hemi,key);
  const geo=new T.BoxGeometry(1,1,1),mat=new T.MeshLambertMaterial();
  const bulbs=new T.MeshBasicMaterial({color:0xffdd75});
  const halo=document.createElement('canvas');
  halo.width=halo.height=128;
  const brush=halo.getContext('2d'),gradient=brush.createRadialGradient(64,64,0,64,64,64);
  gradient.addColorStop(0,'#fff5c8');gradient.addColorStop(.28,'#ff9f4799');gradient.addColorStop(1,'#ff721100');
  brush.fillStyle=gradient;brush.fillRect(0,0,128,128);
  const glow=new T.SpriteMaterial({map:new T.CanvasTexture(halo),depthWrite:false,blending:T.AdditiveBlending});
  const lights=new T.Group();
  const porch=new T.PointLight(0xff923e,0,12,1.5);
  porch.position.set(5.5,7.3,.9);
  scene.add(lights,porch);
  const dummy=new T.Object3D(),color=new T.Color();
  const state={index:0,angle:.59,pitch:.48,zoom:1,scatter:0,spin:false,night:false};
  let mesh,lamps,data,animated,field,previous=-1,width,height,clock=0,scatter=0;
  const vector=new T.Vector3();
  const ray=new T.Raycaster(),mouse=new T.Vector2();
  const marker=new T.Mesh(geo,new T.MeshBasicMaterial({transparent:true,opacity:.68,depthWrite:false}));
  marker.visible=false;
  scene.add(marker);
  function hideMarker(){marker.visible=false;}
  function target(clientX,clientY,color) {
    hideMarker();
    if(scatter>0 || previous<0)return null;
    mouse.set(clientX/width*2-1,1-clientY/height*2);
    ray.setFromCamera(mouse,cam);
    const hit=ray.intersectObjects([mesh,lamps],false).find(h=>{
      const block=data[h.instanceId+(h.object===mesh?0:mesh.count)];
      return Blocks.solid(block);
    });
    if(!hit)return null;
    const block=data[hit.instanceId+(hit.object===mesh?0:mesh.count)];
    if(color===null){
      if(block.group!=='custom')return null;
      marker.position.set(block.x,block.y,block.z);
      marker.material.color.set('#ff1538');
      marker.scale.setScalar(1.06);
      marker.visible=true;
      return {remove:block.id};
    }
    const b=Blocks.candidate(block,hit.point,hit.face.normal,color);
    if(!Blocks.valid(b)||data.some(o=>Blocks.overlaps(b,o)))return null;
    marker.position.set(b.x,b.y,b.z);
    marker.material.color.set(color);
    marker.scale.setScalar(1);
    marker.visible=true;
    return {add:b};
  }
  const originals=Isles.themes.map((_,i)=>Isles.world(i));
  function build(index,custom=[]){
    hideMarker();
    if(mesh){scene.remove(mesh,lamps);mesh.dispose();lamps.dispose();}
    state.index=index;
    const items=originals[index].concat(custom.map(Blocks.box)),rand=Isles.random(193);
    data=items.filter(o=>o.group!=='light').concat(items.filter(o=>o.group==='light'));
    const count=data.filter(o=>o.group!=='light').length;
    mesh=new T.InstancedMesh(geo,mat,count);
    lamps=new T.InstancedMesh(geo,bulbs,data.length-count);
    mesh.castShadow=mesh.receiveShadow=true;
    mesh.frustumCulled=lamps.frustumCulled=false;
    animated=[];
    lights.clear();
    data.forEach((o,i)=>{
      const a=rand()*Math.PI*2, speed=4+rand()*11;
      o.move=[o.x*.41+Math.sin(a)*speed,(o.y+3)*.62+rand()*21-6,o.z*.41+Math.cos(a)*speed];
      o.twist=rand()*5-2.5;
      if(o.group && o.group!=='custom' && o.group!=='light') animated.push(i);
      if(i<count)mesh.setColorAt(i,color.set(o.color));
      else {
        const spot=new T.Sprite(glow);
        spot.position.set(o.x,o.y,o.z);
        spot.scale.setScalar(o.y>20?13:5);
        lights.add(spot);
      }
    });
    scene.add(mesh,lamps);
    previous=-1;
    key.shadow.needsUpdate=true;
  }
  function transform(i,t,amount) {
    const o=data[i];
    let {x,y,z,w,h,d,group}=o;
    dummy.rotation.set(0,0,0);
    if(group==='petal'){
      const p=(t*(.069+.006*(i%9))+i*.1321)%1;
      x+=Math.sin(t+i)+p*3;
      y=y*(1-p)+.4;
      z+=Math.sin(t*.84+i)*1.8;
      dummy.rotation.x=t*2+i;dummy.rotation.y=t*1.64;
      w*=Math.sin(Math.PI*p);d*=Math.sin(Math.PI*p);
    }else if(group==='boat'){
      y+=.13*Math.sin(t*1.78);
      z+=.39*Math.sin(t*.76);
    }else if(group==='surf'){
      w*=.92+.65*Math.sin(t*1.55+x+z);
      x+=.28*Math.sin(t*.99+z);
    }else if(group==='mill'){
      const a=t*.46+.42,dx=x+6,dy=y-16.91;
      x=-6+dx*Math.cos(a)-dy*Math.sin(a);y=16.91+dx*Math.sin(a)+dy*Math.cos(a);
      dummy.rotation.z=a;
    }else if(group.startsWith('flag')){
      z+=Math.sin(t*3.8-Number(group[4])*.7)*.33;
    }else if(group.startsWith('smoke')){
      const p=(Number(group[5])*.2+t*.19)%1;
      x+=p*p*3.1;z+=Math.sin(p*4)*.54;y+=p*5.6;
      w=h=d=1.15*Math.sin(Math.PI*p)**.7;
    }
    const s=1-amount*.42;
    dummy.position.set(x+amount*o.move[0],y+amount*o.move[1],z+amount*o.move[2]);
    dummy.scale.set(w*s,h*s,d*s);
    dummy.rotation.y+=amount*o.twist;dummy.rotation.x+=amount*o.twist*.61;
    dummy.updateMatrix();
    if(i<mesh.count)mesh.setMatrixAt(i,dummy.matrix);
    else lamps.setMatrixAt(i-mesh.count,dummy.matrix);
  }
  function resize(w,h,dpr){
    width=w;height=h;
    renderer.setPixelRatio(Math.min(2,dpr));
    renderer.setSize(w,h,false);
  }
  function render(time,thumb=false) {
    const dt=Math.min(.08,(time-clock)*.001);
    clock=time;
    if(!thumb && state.spin)state.angle+=dt*.21;
    scatter+= (state.scatter-scatter)*(1-Math.exp(-5.3*dt));
    if(Math.abs(scatter-state.scatter)<.002)scatter=state.scatter;
    lights.visible=state.night && scatter<.01;
    porch.intensity=lights.visible?21:0;
    if(state.index===1 && Math.floor(time/120)!==Math.floor((time-dt*1000)/120))key.shadow.needsUpdate=true;
    if(previous!==scatter){
      data.forEach((_,i)=>transform(i,time*.001,scatter));
      previous=scatter;
      lamps.instanceMatrix.needsUpdate=true;
      key.shadow.needsUpdate=true;
    }else for(const i of animated)transform(i,time*.001,scatter);
    mesh.instanceMatrix.needsUpdate=true;
    // Keep the highest roof and the cutaway base in frame with room for controls.
    const narrow=width<=780 && height>width;
    const angle=state.angle,pitch=state.pitch;
    field=(thumb?55:Math.max(narrow?76:60, (narrow?54:66)*height/width))*(1+.69*scatter)/state.zoom;
    const center=thumb?5.8:5.6+scatter*7;
    const offset=thumb?0:field*(narrow?(width/height>.53?.038:-.025):.014);
    cam.top=field*.5-offset;cam.bottom=-field*.5-offset;
    cam.left=-field*.5*width/height;cam.right=-cam.left;
    cam.updateProjectionMatrix();
    vector.set(0,center,0);
    cam.position.set(Math.sin(angle)*Math.cos(pitch)*102,center+Math.sin(pitch)*102,Math.cos(angle)*Math.cos(pitch)*102);
    cam.lookAt(vector);
    if(lights.visible)for(let j=0;j<lights.children.length;j++){
      const o=data[mesh.count+j];
      lights.children[j].position.set(o.x,o.y,o.z).addScaledVector(cam.position,o.y>20?.026:.006);
    }
    renderer.render(scene,cam);
  }
  function lighting(night) {
    state.night=night;
    hemi.color.set(night?0x738aff:0xfffaff);
    hemi.groundColor.set(night?0x897cb6:0xc9caee);
    hemi.intensity=night?.86:1.91;
    key.color.set(night?0x9ad2ff:0xfff1cf);
    key.intensity=night?1.07:2.3;
    bulbs.color.set(night?0xffbc49:0xffdd75);
    key.shadow.needsUpdate=true;
  }
  function reset(){
    Object.assign(state,{angle:.59,pitch:.48,zoom:1,scatter:0,spin:false});
  }
  function prepareEdit(){
    state.spin=false;
    state.scatter=scatter=0;
    render(performance.now());
  }
  function thumbnails(){
    resize(144,144,1);
    return Isles.themes.map((_,i)=>{
      build(i);
      render(0,true);
      return canvas.toDataURL();
    });
  }
  return {state,build,resize,render,lighting,reset,thumbnails,target,hideMarker,prepareEdit};
}
