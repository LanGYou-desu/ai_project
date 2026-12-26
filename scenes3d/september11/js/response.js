'use strict';
const Response=(()=>{
  const {Batch,random}=Manhattan,{clamp}=Chronicle;
  function contact(width,depth,opacity){
    const shade=new THREE.Mesh(new THREE.PlaneGeometry(width,depth),new THREE.ShaderMaterial({
      uniforms:{opacity:{value:opacity}},transparent:true,depthWrite:false,
      vertexShader:`varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
      fragmentShader:`varying vec2 v;uniform float opacity;
        void main(){gl_FragColor=vec4(.05,.06,.09,opacity*(1.-smoothstep(.2,.5,length(v-.5))));}`
    }));
    shade.rotation.x=-Math.PI/2;
    return shade;
  }
  function truck(material,ambulance=false){
    const b=new Batch(),red=0xc33221,white=0xf4efe5;
    const paint=ambulance?white:red,alloy=0xc6c8c5,seal=0x303538;
    b.box(0,.43,0,8.8,.74,2.48,0x373b3f);
    b.box(-1.31,.95,0,6.02,2.08,2.5,paint);
    b.box(3.09,.8,0,2.64,1.94,2.48,paint);
    b.box(3.14,1.78,0,2.66,.84,2.55,0x24374a);
    b.box(3.1,2.69,0,2.75,.16,2.6,white);
    b.box(4.4,.57,0,.28,.35,2.63,0xb0b2ac);
    b.box(4.42,1,0,.06,.58,1.36,0x495053);
    for(let j=0;j<6;j++)b.box(4.47,1+j*.099,0,.05,.03,1.33,alloy);
    b.box(4.48,1.78,0,.06,.84,.072,white);
    b.box(-4.39,.51,0,.29,.17,2.72,alloy);
    b.box(3.44,2.87,0,.39,.24,1.11,white);
    b.box(-1.65,3.04,0,1.6,.19,1.34,alloy);
    for(const side of [-1,1]){
      // Cab pillars, mirror stalks and steps are visible from both directions.
      for(const x of [1.87,2.97,4.38])b.box(x,1.78,side*1.28,.11,.85,.07,paint);
      b.box(4.18,2.32,side*1.44,.08,.075,.44,alloy);
      b.box(4.18,1.96,side*1.63,.16,.44,.14,seal);
      b.box(2.04,.47,side*1.3,.79,.14,.24,alloy);
      b.box(2.23,1.6,side*1.27,.31,.067,.093,seal);
      b.box(-4.34,1,side*.57,.068,1.91,1.08,alloy);
      b.box(-4.39,1.06,side*.57,.052,1.79,.99,paint);
      b.box(-4.43,1.94,side*.57,.05,.71,.74,0x2c3944);
      b.box(-4.41,2.6,side*1.1,.13,.24,.23,red,13);
      b.box(-4.08,2.59,side*1.26,.31,.23,.07,red,13);
      for(const x of [-3,-1.66,3.05])for(let j=0;j<16;j++){
        const pt=(k,z,r)=>[x+r*Math.sin(k*Math.PI/8),.55+r*Math.cos(k*Math.PI/8),side*z];
        const ring=(z,r,Z,R)=>b.quad(pt(j,z,r),pt(j-side,z,r),pt(j-side,Z,R),pt(j,Z,R),R<.25?0xb3afa9:0x14191e);
        ring(1,.55,1.37,.55);ring(1.37,.55,1.37,.29);ring(1.37,.29,1.39,.01);
      }
      b.box(4.46,1.13,.96*side,.12,.27,.33,0xfff3d3);
      b.box(3.44,2.87,.78*side,.38,.32,.73,red,13);
      b.box(0,1.34,1.27*side,8.61,.22,.055,ambulance?red:white);
      if(!ambulance){
        for(let n=0;n<3;n++){
          const x=-3.49+n*1.43;
          b.box(x,1.75,side*1.26,1.35,1.11,.074,seal);
          for(let r=0;r<8;r++)b.box(x,1.81+r*.119,side*1.3,1.24,.104,.05,0x979b9c);
          b.box(x,1.85,side*1.34,.74,.071,.05,alloy);
        }
        b.box(.88,.82,side*1.3,1.39,1.93,.1,seal);
        for(let n=0;n<3;n++)for(let j=0;j<4;j++)
          b.box(.48+n*.41,1.03+j*.43,side*1.39,.25,.21,.18,j===1?red:alloy);
        b.box(-1.25,3.03,side*.99,5.95,.33,.16,alloy);
        b.box(-.6,3.19,side*.43,8,.17,.09,0xcecdc1);
      }else{
        b.box(.62,1.54,side*1.26,1.29,1.35,.048,alloy);
        b.box(.62,1.61,side*1.3,1.17,1.22,.05,white);
        b.box(.62,1.99,side*1.34,.87,.69,.04,0x293c4c);
        b.box(-2.1,1.64,1.27*side,.33,1.12,.05,red);
        b.box(-2.1,2.05,1.27*side,1.08,.33,.05,red);
      }
    }
    if(!ambulance)for(let n=0;n<15;n++)b.box(-4+n*.5,3.2,0,.08,.08,.85,0xb9b9b3);
    const obj=b.mesh(material),shade=contact(13,5,.72);
    shade.position.set(-.55,.075,-.3);
    obj.add(shade);
    return obj;
  }
  function convoy(scene,material,rural,height){
    const fleet=[];
    const sites=rural?[[32,0],[51,1],[71,0]]:[[-42,0],[43,0],[-66,1],[76,0],[102,1]];
    sites.forEach(([x,a],i)=>{
      const m=truck(material,!!a);
      scene.add(m);fleet.push({x,m});
    });
    const crew=new Batch(),feet=[];
    for(const s of [-1,1]){
      for(let i=0;i<11;i++){
        const x=s*(29+i*1.39+1.23*Math.sin(i*1.97)),z=223+Math.sin(2.7*i)*4+i*.44;
        feet.push([x,z]);
        const suit=i%4===0?0xa98744:0x35342c;
        for(const k of [-1,1]){
          crew.round(x+.14*k,0,z,.102,.79,.13,suit,6);
          crew.round(x+.14*k,.22,z,.113,.096,.12,0xf7c444,6);
          crew.round(x+.235*k,1,z,.086,.48,.073,suit,6);
          if(i===0)crew.box(x+.18*k,1.15,z-.23,.15,.15,.57,suit);
          crew.box(x+.14*k,.035,z-.05,.216,.145,.35,0x151616);
        }
        crew.round(x,.76,z,.268,.79,.207,suit,8);
        crew.round(x,1.01,z,.27,.097,.26,0xffe58e,8);
        crew.round(x,1.5,z,.138,.23,.128,0x876650,8);
        crew.round(x,1.7,z,.24,.065,.248,0xe4aa31,10);
        crew.round(x,1.765,z,.171,.15,.084,0xf7c542,9);
        crew.round(x,.91,z+.225,.126,.56,.114,0x73797a,8);
        crew.round(x,1.17,z+.225,.131,.086,.125,0xbec3b7,8);
      }
      crew.box(s*29,1.21,222.62,.147,.16,.97,0x424342);
      crew.box(s*29,1.23,222.12,.215,.19,.24,0xc4b57f);
      for(let k=0;k<3;k++)for(let j=0;j<50;j++){
        const p=(u,d)=>[s*(39+k*1.1-10*u+Math.sin(u*9+k)*1.29*(1-u))+d,.17+1.06*u**24,238-u*15];
        crew.quad(p(j/50,0),p(j/50,.23),p((j+1)/50,.23),p((j+1)/50,0),0xe0bd68);
      }
    }
    const team=crew.mesh(material);scene.add(team);
    for(const [x,z] of feet){
      const shadow=contact(2.87,1.31,.67);
      shadow.position.set(x-.61,.052,z-.21);
      team.add(shadow);
    }
    const water=new THREE.BufferGeometry(),positions=new Float32Array(900*3);
    water.setAttribute('position',new THREE.BufferAttribute(positions,3));
    const jets=new THREE.Points(water,new THREE.PointsMaterial({color:0xd3e6ee,size:.48,transparent:true,opacity:.69,depthWrite:false}));
    jets.frustumCulled=false;scene.add(jets);
    return age=>{
      fleet.forEach(({x,m},i)=>{
        const a=age-(rural?3.6:3)-i*.81;
        m.visible=a>0;
        const X=x+Math.sign(x)*190*(1-clamp(a/3.8))**2;
        const z=rural?56+16*Math.sin(X*.013):238+i%2*8;
        const dir=(x>0?Math.PI:0)-(rural?.21*Math.cos(X*.013):.03);
        const rise=(height(X+4,z)-height(X-4,z))/8;
        m.position.set(X,height(X,z)+(rural?.07:.16),z);
        m.rotation.set(0,dir,Math.atan(rise)*Math.cos(dir),'YZX');
      });
      team.visible=jets.visible=!rural&&age>7.8;
      if(!jets.visible)return;
      const rand=random(519);
      for(let j=0;j<900;j++){
        const s=j%2?1:-1,k=(j/450+age*.65)%1;
        const spread=.16+1.9*k*k;
        positions.set([s*(29-23*k)+(rand()-.5)*spread,1.33+9*k+42*k*(1-k)+Math.sin(age*1.7)*k+(rand()-.5)*spread,222-30*k+rand()*spread],j*3);
      }
      water.attributes.position.needsUpdate=true;
    };
  }
  function incident(scene,material,rural,height){
    const at=Chronicle.chapters[rural?5:3].at;
    const center=rural?[0,0,0]:[0,6,193];
    const plane=Motion.jet(rural?1:0);
    const shadow=contact(63,26,.45);scene.add(shadow);
    const scars=new Batch(),randomize=random(840);
    for(let i=0;i<395;i++){
      const x=(randomize()-.5)*50,z=center[2]+randomize()*(rural?22:17);
      const size=.06+randomize()**3*(rural?.72:1.83);
      const gray=[0x433d37,0x606264,0x989081,0x3b3836][i%4];
      scars.box(x,height(x,z)+.14,z,size*1.4,size*.51,size*.79,gray,0,randomize()*3,.55);
    }
    const debris=scars.mesh(material);scene.add(debris);
    const rubble=new Batch();
    if(!rural)for(let i=0;i<480;i++){
      const x=(randomize()-.5)*34,z=179+randomize()*22;
      const y=(1-Math.abs(x)/18)*randomize()*6.2;
      rubble.box(x,y,z,1+randomize()*3,1+randomize()*1.8,2,i%2?0x65584e:0x85817a,0,randomize()*3,.63);
    }
    const mound=rural?null:rubble.mesh(material);
    if(mound)scene.add(mound);
    plane.scale.setScalar(.91);
    scene.add(plane,new THREE.HemisphereLight(0xeaf4ff,0x978878,2.96));
    const sun=new THREE.DirectionalLight(0xffefd3,1.7);
    sun.position.set(1,.83,.41);scene.add(sun);
    const drive=convoy(scene,material,rural,height);
    const smoke=Motion.clouds(scene,(age,puff)=>{
      if(age<0)return;
      const [x,y,z]=center;
      const rand=random(192);
      for(let j=0;j<152;j++){
        const birth=j*.109,life=16.568;
        const a=(age-birth+life)%life;
        const r=rand(),w=rand(),v=rand();
        if(birth>age)continue;
        const size=14+21*r+Math.pow(a,.83)*12;
        const X=x+(v-.5)*size*.7+a**1.44*4.4;
        const Y=y+3+a*(12-r*3)+w*a*3;
        const Z=z+(r-.5)*size*.62-a*3;
        const shade=(rural?.23:.135)+w*.155+a*.012;
        const late=rural?clamp(1.6-age*.032,.26,1):clamp(1.56-age*.032,.39,1);
        puff(X,Y,Z,size,[shade,shade*.978,shade*.953],clamp((life-a)/5)*.83*late);
      }
      for(let j=0;j<38;j++){
        const a=j*2.4,r=rand(),v=rand(),w=rand();
        const burst=clamp(1-age/2);
        const d=(1-Math.exp(-(age+.1)*4))*(10+r*18)*burst;
        const size=(6+v*13)*(1+burst*1.18)*(rural?clamp(1.1-age*.1,.08,1):clamp(1-age*.035,.24,1));
        const heat=.47+v*.37-(1-burst)*.62;
        puff(x+Math.cos(a)*d+(w-.5)*32,y+Math.sin(a)*d*.49+age*burst*14+Math.sin(age*4+a)*1.62,z+3+r*4, size,[1,heat,0],.69*(rural?clamp(1-age/13):.91));
      }
      if(!rural&&age+at>Chronicle.facadeFall){
        const delta=age+at-Chronicle.facadeFall;
        for(let j=0;j<23;j++)puff((rand()-.5)*41,5+rand()*11,195+delta*3,17+delta*5,[.62,.61,.57],clamp(1-delta/3.1));
      }
    });
    return (t,camera)=>{
      const age=t-at,d=-age*.73;
      debris.visible=age>=0;
      if(mound){
        mound.visible=t>Chronicle.facadeFall;
        mound.scale.y=clamp(t-Chronicle.facadeFall,.01,1);
      }
      shadow.visible=plane.visible=d>0&&age>-4.8;
      if(plane.visible){
        const s=rural?-1:1;
        plane.position.set(-s*d*109,center[1]+d*(rural?75:9),center[2]+d*61);
        plane.rotation.set(rural?2.79:.12,rural?Math.PI-.51:.51,rural?-.603:-.076,'YZX');
        const {x,y,z}=plane.position;
        shadow.position.set(x-y*.65,height(x,z)+.27,z-y*.22);
        shadow.material.uniforms.opacity.value=.48*clamp(1-y/126);
      }
      drive(age);smoke(age,null,camera);
    };
  }
  return {incident,truck};
})();
