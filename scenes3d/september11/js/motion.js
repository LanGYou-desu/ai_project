'use strict';
const Motion=(()=>{
  const {clamp,tower}=Chronicle;
  function jet(i){
    const plane=new THREE.Group();
    const materials=new Map();
    function part(geo,x,y,z,c,rot=0){
      if(!materials.has(c))materials.set(c,new THREE.MeshStandardMaterial({color:c,side:THREE.DoubleSide}));
      const mesh=new THREE.Mesh(geo,materials.get(c));
      mesh.position.set(x,y,z);mesh.rotation.z=rot;plane.add(mesh);return mesh;
    }
    const body=i?0xb4bac1:0xd0ccbf,navy=0x1d3652,red=0x9d3931;
    const profile=[[-24,.2],[-20,1.28],[-14,2.36],[-11,2.56],[16,2.56],[19.5,2.3],[21,1.8],[23.8,.92],[24.5,.14]];
    part(new THREE.LatheGeometry(profile.map(([x,r])=>new THREE.Vector2(r,x)),24),0,0,0,body,-Math.PI/2);
    function panel(points,color){
      const geo=new THREE.BufferGeometry();
      geo.setAttribute('position',new THREE.Float32BufferAttribute(points.flat(),3));geo.setIndex([0,1,2,0,2,3]);
      geo.computeVertexNormals();part(geo,0,0,0,color);
    }
    for(const s of [-1,1]){
      const wing=[[7,-.6,1.9*s],[-7,-.6,2*s],[-12,1,24*s],[-9,1,24*s]];
      const lower=wing.map(([x,y,z],j)=>[x,y-(j<2?.83:.16),z]);
      panel(wing,body);panel(lower,0x949da4);
      for(let j=1;j<=3;j++){
        const k=(j+1)%4;
        panel([wing[j],wing[k],lower[k],lower[j]],0x939a9e);
      }
      panel([[-16,1,1*s],[-22,1,1*s],[-24,2,9*s],[-22,2,9*s]],body);
      part(new THREE.CylinderGeometry(1.68,1.33,4.6,16),3,-2.62,8*s,body,-Math.PI/2);
      part(new THREE.CylinderGeometry(1.39,1.39,.14,16),5.32,-2.62,8*s,0x303437,-Math.PI/2);
      part(new THREE.CylinderGeometry(.15,.47,.46,12),5.51,-2.62,8*s,0xb3b7bb,-Math.PI/2);
      part(new THREE.CylinderGeometry(1.21,.76,1.47,16),.29,-2.62,8*s,0x525859,-Math.PI/2);
      panel([[18.8,1,2.18*s],[20,1.02,1.92*s],[19.6,1.58,1.75*s],[18.6,1.65,1.82*s]],0x14202e);
      panel([[20,1.02,1.92*s],[21.84,.85,.04*s],[20.9,1.56,.04*s],[19.6,1.58,1.75*s]],0x1c2b34);
      part(new THREE.BoxGeometry(3,2,.41),3,-1.15,8*s,body);
      part(new THREE.BoxGeometry(28,.56,.1),2,.07,s*2.55,navy);
      part(new THREE.BoxGeometry(28,.22,.1),2,-.45,s*2.5,red);
      for(let j=-11;j<=16;j++){
        if(j===-10||j===7||j===15){
          part(new THREE.BoxGeometry(.86,1.86,.14),j,.19,s*2.48,0x747a80);
          part(new THREE.BoxGeometry(.72,1.64,.11),j,.19,s*2.52,body);
        }
        part(new THREE.BoxGeometry(.34,.39,.1),j,.6,s*2.51,0x2e4145);
      }
    }
    panel([[-14,1,0],[-21,11,0],[-24,11,0],[-22,0,0]],i?navy:body);
    panel([[-19,8,.04],[-21,11,.04],[-24,11,.04],[-23.6,8,.04]],red);
    return plane;
  }
  function ferry(material,i){
    const b=new Manhattan.Batch(), white=0xe0dcd2, stripe=i?0xd3923e:0x2e4653;
    b.box(0,.05,0,51,3.4,13,stripe,0,0,1.07,3);
    b.box(0,3,0,52,.4,13,white);
    for(let deck=0;deck<2;deck++){
      const y=3.5+deck*3.47;
      b.box(0,y,0,42-deck*5,3.3,11,white);
      for(let n=-8+deck;n<=8-deck;n++)b.box(n*2.3,y+.81,0,1.88,1.73,11.1,0x203746);
      b.box(0,y+3.1,0,46-deck*6,.43,12,stripe);
    }
    b.box(11,10,0,9,2.5,7,white);
    b.box(11,11,0,9.1,1,7.1,0x2d4247);
    b.box(9,12,0,.32,4,.32,white);
    b.box(9,15,0,3,.3,.3,white);
    for(const z of [-4,4])b.box(-11,10,z,2.3,3,2,stripe);
    const boat=b.mesh(material);
    const rand=Manhattan.random(i+9),pts=[];
    for(let j=0;j<360;j++){
      const u=rand();
      pts.push(-16-128*u,.36+rand()*.4,(rand()-.5)*(17+u*49));
    }
    const geo=new THREE.BufferGeometry();
    geo.setAttribute('position',new THREE.Float32BufferAttribute(pts,3));
    boat.add(new THREE.Points(geo,new THREE.PointsMaterial({color:0xd2dbd8,size:1.02,transparent:true,opacity:.43})));
    return boat;
  }

  // Precompute a density and lighting field for billboarded billows.
  function cloudTexture(){
    const n=192,rand=Manhattan.random(711),grid=Float32Array.from({length:256*256},rand);
    const a=(x,y)=>grid[(x&255)+((y&255)<<8)];
    const mix=(x,y,t)=>x+t*t*(3-2*t)*(y-x);
    function density(x,y){
      let f=0;
      for(let j=3;j<=192;j*=2){
        const u=x*j,v=y*j,i=Math.floor(u),l=Math.floor(v);
        f+=Math.pow(3/j,.69)*(mix(mix(a(i,l),a(i+1,l),u-i),mix(a(i,l+1),a(i+1,l+1),u-i),v-l)-.5);
      }
      return f;
    }
    const data=new Uint8Array(n*n*4);
    for(let i=0;i<n*n;i++){
      const x=i%n/n-.5,y=Math.floor(i/n)/n-.5,r=Math.hypot(x,y);
      const d=density(x+4,y+3),L=d-density(x+4.024,y+3.017);
      const value=Math.round(255*clamp(.5+L*.51+d*.32+x*.52+y*.53));
      data.set([value,value,value,255*clamp((.34-r+d*.15)*6)*clamp((.5-r)*9)],4*i);
    }
    const texture=new THREE.DataTexture(data,n,n);
    texture.needsUpdate=true;texture.magFilter=THREE.LinearFilter;texture.minFilter=THREE.LinearMipmapLinearFilter;texture.generateMipmaps=true;
    return texture;
  }
  function clouds(scene,source){
    const geo=new THREE.InstancedBufferGeometry(),quad=new THREE.PlaneGeometry(1,1);
    geo.index=quad.index;geo.attributes={...quad.attributes};
    for(const key of ['centerSize','tone'])geo.setAttribute(key,new THREE.InstancedBufferAttribute(new Float32Array(4*550),4));
    const mat=new THREE.ShaderMaterial({
      depthWrite:false,transparent:true,uniforms:{map:{value:cloudTexture()}},
      vertexShader:`attribute vec4 centerSize,tone;varying vec2 v;varying vec4 tint;
      void main(){
        v=uv;tint=tone;
        vec4 p=modelViewMatrix*vec4(centerSize.xyz,1.);
        p.xy+=position.xy*centerSize.w;gl_Position=projectionMatrix*p;
      }`,
      fragmentShader:`uniform sampler2D map;varying vec2 v;varying vec4 tint;
      void main(){
        vec4 m=texture2D(map,v);
        vec3 col=tint.rgb*(.5+.95*m.r);
        if(tint.r>.99){
          float heat=clamp(m.r*1.52+tint.g-.52,0.,1.);
          col=mix(vec3(.17,.15,.14),vec3(1.,.28,.025),smoothstep(.1,.54,heat));
          col=mix(col,vec3(1.13,.88,.37),smoothstep(.51,1.,heat));
        }
        gl_FragColor=vec4(col,tint.a*m.a);
      }`
    });
    const mesh=new THREE.Mesh(geo,mat);
    mesh.frustumCulled=false;scene.add(mesh);
    let list=[];
    function puff(x,y,z,size,col,alpha){
      if(alpha>.001)list.push([x,y,z,size,...col,alpha]);
    }
    function column(i,t,center){
      const {hit,fall}=tower(t,i);
      if(hit<0)return;
      const rand=Manhattan.random(213+i), x=center.x, y=i?306:363,z=center.z;
      const fireAge=hit+.23;
      const flameRand=Manhattan.random(850+i);
      if(hit<3.1){
        for(let j=0;j<26;j++){
          const r=(1-Math.exp(-fireAge*3))*(24+flameRand()*42),a=j*2.4;
          const heat=.64+flameRand()*.29-hit*.54;
          puff(x+Math.sin(a)*r,y+Math.cos(a)*r*.48+hit*16,z+32+flameRand()*23,(27+flameRand()*45)*clamp(fireAge*2.2),[1,heat,.05],clamp(1.3-hit*.54+flameRand()*.28));
        }
      }
      // Analytic ages keep plumes reproducible when seeking in either direction.
      for(let j=0;j<94;j++){
        const age=(hit+j*.177)%16.638;
        const r=rand(),v=rand(),w=rand(),size=36+age*19+r*27;
        if(age>hit || fall-age>2)continue;
        const spread=(v-.5)*size*.55;
        const X=x+spread+Math.pow(age,1.47)*9;
        const Y=y+age*33-age*age*.99+(r-.5)*size*.47;
        const darkness=.158+age*.02+w*.12;
        const alpha=clamp((16-age)/6)*clamp((age+2-fall)/2);
        puff(X,Y,z+45+(w-.5)*size-age*8,size,[darkness,darkness*.994,darkness*.97],.87*alpha);
      }
      if(fall<0)return;
      for(let j=0;j<24;j++){
        const age=fall+rand()*8;
        const shade=.47+rand()*.21;
        puff(x+age*17+(rand()-.5)*190,300+age*7+rand()*48,z-age*8,160+rand()*150,[shade,shade,shade],.29*clamp(fall/6)*clamp(2-age/20));
      }
      for(let j=0;j<115;j++){
        const a=j*2.4,r=rand(),w=rand(),v=rand();
        const age=fall-v*8.2;
        if(age<0)continue;
        const start=y*(1-v**1.8)+(r-.5)*60;
        const radius=(28+age*14)*(.31+r*.69);
        const Y=Math.max(16+w*age*5,start-age*age*(2.8+w*2.2));
        const shade=.5+w*.259;
        const alpha=clamp(age*1.6)*clamp(1.6-age/26);
        puff(x+Math.sin(a)*radius+age*3,Y,z+Math.cos(a)*radius+30,43+Math.min(age,16)*16+r*69,[shade,shade*.98,shade*.94],alpha);
      }
    }
    return (t,towers,camera)=>{
      list=[];
      if(source)source(t,puff);
      else for(let i=0;i<2;i++)column(i,t,towers[i].position);
      const m=camera.matrixWorld.elements;
      const depth=p=>p[0]*m[8]+p[1]*m[9]+p[2]*m[10];
      list.sort((a,b)=>depth(a)-depth(b));
      geo.instanceCount=list.length;
      for(let j=0;j<list.length;j++){
        const p=list[j];
        geo.attributes.centerSize.setXYZW(j,p[0],p[1],p[2],p[3]);
        geo.attributes.tone.setXYZW(j,p[4],p[5],p[6],p[7]);
      }
      geo.attributes.centerSize.needsUpdate=geo.attributes.tone.needsUpdate=true;
      mesh.visible=list.length>0;
    };
  }
  // Separate the upper floors from a stationary lower section. Both meshes
  // share one vertex buffer. The cut descends under the expanding dust front.
  function collapse(scene,obj,i,material){
    const cap=new THREE.Mesh(obj.geometry,material);
    scene.add(cap);
    const pivot=i?306:363;
    const rand=Manhattan.random(599+i);
    const fragments=Array.from({length:540},()=>({
      birth:rand()**1.5*7,azimuth:rand()*Math.PI*2,
      speed:7+rand()*26,spin:rand()*2-1,length:.6+rand()**4*7
    }));
    const panels=new THREE.InstancedMesh(new THREE.BoxGeometry(1,1,1),
      new THREE.MeshLambertMaterial({color:0xb9b7b0}),fragments.length);
    panels.frustumCulled=false;
    scene.add(panels);
    const part=new THREE.Object3D();
    return ({fall,drop})=>{
      obj.userData.drop=drop;
      obj.visible=drop<1;
      obj.material.uniforms.limits.value.y=fall<0?600:pivot*(1-drop);
      cap.visible=fall>=0 && fall<6.2;
      if(cap.visible){
        const angle=(i?-.22:.074)*clamp(fall/3.6)**1.45;
        cap.rotation.set(0,obj.rotation.y,angle,'ZXY');
        cap.position.copy(obj.position);
        cap.position.x+=Math.sin(angle)*pivot;
        cap.position.y=pivot*(1-Math.cos(angle))-drop*470;
        cap.material.uniforms.limits.value.x=pivot+clamp((fall-3.2)/3)*200;
      }
      panels.visible=fall>0&&fall<15;
      if(!panels.visible)return;
      let count=0;
      for(const f of fragments){
        const t=fall-f.birth;
        if(t<0)continue;
        const y=pivot*(1-(f.birth/9)**1.8)+f.spin*15-4.9*t*t;
        if(y<2)continue;
        const r=32+f.speed*t;
        part.position.set(obj.position.x+Math.sin(f.azimuth)*r,y,obj.position.z+Math.cos(f.azimuth)*r);
        part.rotation.set(t*f.spin*2,f.azimuth,t*f.spin);
        part.scale.set(.28*f.length,f.length,.25);
        part.updateMatrix();
        panels.setMatrixAt(count++,part.matrix);
      }
      panels.count=count;panels.instanceMatrix.needsUpdate=true;
    };
  }
  function create(scene,material,towers){
    const falling=towers.map((obj,i)=>collapse(scene,obj,i,Optics.surfaces(material.uniforms)));
    const planes=[jet(0),jet(1)],boats=[0,1,2].map(i=>ferry(material,i)),smoke=clouds(scene);
    scene.add(...planes,...boats);
    scene.add(new THREE.HemisphereLight(0xdbe6f6,0x98979a,3.08));
    const key=new THREE.DirectionalLight(0xffedd6,2);
    key.position.set(10,7,-3);scene.add(key);
    return function update(t,camera){
      for(let i=0;i<2;i++){
        const state=tower(t,i),jet=planes[i],obj=towers[i];
        falling[i](state);
        jet.visible=state.approach;
        if(jet.visible){
          const dist=-state.hit*168;
          jet.position.set(obj.position.x+(i?dist:-dist),(i?306:363)+dist*.078,obj.position.z+dist*.27);
          jet.rotation.set(i?-.46:.12,i?Math.PI-.264:.264,-.078,'YZX');
        }
      }
      boats.forEach((boat,i)=>{
        const speed=[7,-5,4][i];
        boat.position.set([-285,192,485][i]+t*speed,.13*Math.sin(t*1.6),[875,563,702][i]);
        boat.rotation.y=(speed<0?Math.PI:0)+.16;
      });
      smoke(t,towers,camera);
    };
  }
  return {create,jet,clouds,ferry};
})();
