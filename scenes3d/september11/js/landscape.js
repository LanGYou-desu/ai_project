'use strict';
// Shared material for the two low-rise landscapes. Coordinates are in metres.
const Landscape=(()=>{
  function surface(U,rural){
    return new THREE.ShaderMaterial({
      uniforms:{...U,rural:{value:rural},collapse:{value:Chronicle.facadeFall}},
      vertexShader:`
        attribute vec3 tint;attribute vec2 kind;
        varying vec2 st;varying vec3 N,p,base;varying vec4 sunPos;varying float code;
        uniform mat4 lightMatrix;
        void main(){
          vec4 w=modelMatrix*vec4(position,1.);
          st=uv;code=kind.x;base=tint;p=w.xyz;N=mat3(modelMatrix)*normal;
          sunPos=lightMatrix*w;gl_Position=projectionMatrix*viewMatrix*w;
        }`,
      fragmentShader:Optics.noise+`
        varying vec2 st;varying vec3 N,p,base;varying vec4 sunPos;varying float code;
        uniform bool rural;
        uniform sampler2D shade;
        uniform float clock,collapse;
        float shadow(){
          vec3 q=sunPos.xyz*.5+.5;
          float inside=step(max(abs(q.x-.5),abs(q.y-.5)),.499);
          float sum=0.;
          for(int i=-1;i<=1;i++)for(int j=-1;j<=1;j++){
            sum+=step(q.z-.00028,texture2D(shade,q.xy+vec2(float(i),float(j))/2048.).r);
          }
          return mix(1.,sum/9.,inside);
        }
        void main(){
          vec3 n=normalize(N);
          vec3 color=base;
          float age=clock-(rural?80.:48.);
          vec3 glow=vec3(0.);
          vec2 xy=p.xz;
          if(code>8.5&&code<10.5){
            float a=fbm(xy*.019);
            float grass=noise2(xy*3.)*.19+noise2(xy*.38)*.16+noise2(xy*12.)*.12;
            if(rural){
              float slope=sin(xy.x*.016+xy.y*.044+2.*a);
              color=mix(vec3(.23,.31,.128),vec3(.75,.585,.277),smoothstep(.17,.82,a+.085*slope));
              float track=abs(xy.y-56.-16.*sin(xy.x*.013));
              color=mix(color,vec3(.69,.55,.37),1.-smoothstep(.57,1.33,abs(track-1.2)));
              float charred=length(xy*vec2(.74,1.))+a*13.;
              if(age>=0.)color*=mix(1.,.19,(1.-smoothstep(17.,29.,charred))*smoothstep(0.,1.9,age));
            }else{
              color=mix(vec3(.24,.32,.12),vec3(.595,.61,.278),a);
              color*=.96+.036*step(.5,fract((xy.x+xy.y*.26)/13.));
              if(xy.y< -455.&&xy.y> -760.){
                color=vec3(.24,.416,.54)+noise2(xy*vec2(.15,.92)+clock*.21)*.085;
                grass=.26;
              }
              if(age>=0.)color*=.25+.75*smoothstep(11.,35.,length(xy-vec2(0.,199.))+a*9.);
            }
            color*=.72+grass;
          }else if(code>10.5&&code<11.5){
            // Limestone panels, five rows of recessed windows, mullions and sill shadows.
            vec2 b=vec2(st.x/3.19,(p.y-.6)/4.23);
            vec2 cell=floor(b),f=fract(b),d=abs(f-.5);
            float id=hash(cell);
            vec2 block=vec2(st.x*.54+floor(p.y*1.4)*.5,p.y*1.4);
            color*=.92+.08*hash(floor(block));
            if(min(fract(block.x),fract(block.y))<.037)color*=.79;
            if(d.x<.321&&d.y<.342&&cell.y>=0.){
              color*=.45;
              if(d.x<.286&&d.y<.306){
                color=mix(vec3(.075,.108,.14),vec3(.38,.46,.51),id*.68+f.y*.26);
                if(d.x<.018||abs(f.y-.61)<.016)color+=.16;
                if(f.y>.73)color*=.65;
              }
              if(f.y<.19)color=base;
            }
            if(p.y>20.6)color*=.81;
          }else if(code>11.5&&code<12.5){
            color*=.86+.15*noise2(p.xz*.4);
            if(fract(st.x*1.64)<.125)color*=.78;
          }else if(code>12.5){
            glow=vec3(1.,.17,.025)*step(.17,sin(clock*16.+p.x*.44));
          }
          if(!rural&&age>=0.&&p.z>169.&&p.z<195.&&abs(p.x)<38.&&p.y>.3){
            float burn=abs(p.x)+noise2(p.xy*.59)*9.+max(0.,p.y-5.)*.42;
            color*=mix(.105,1.,smoothstep(13.,29.,burn));
            if(p.y<10.&&burn<19.)glow=vec3(1.08,.37,.06)*smoothstep(.46,.94,noise2(p.xy*.67-clock*vec2(.2,2.2)))*(1.-smoothstep(6.,10.,p.y));
            if(clock>=collapse && abs(p.x)<14.+noise2(p.xy)*3. && p.y>2.+noise2(p.xz)*4.+max(0.,1.-(clock-collapse)*.85)*21.)discard;
          }
          float key=max(dot(n,normalize(vec3(1.,.83,.41))),0.);
          color*=vec3(.43,.484,.562)*(.79+.27*n.y)+shadow()*key*vec3(1.03,.92,.75);
          color+=glow;
          float haze=1.-exp(-length(cameraPosition-p)*.00025);
          color=mix(color,vec3(.77,.835,.885),haze);
          color=mix(color,vec3(.94,.903,.835),smoothstep(1200.,2950.,length(cameraPosition-p)));
          gl_FragColor=vec4(color,1.);
        }`
    });
  }

  // Procedural cutout foliage: generate conifers and broadleaf crowns once.
  let atlas;
  function canopy(){
    if(atlas)return atlas;
    const c=document.createElement('canvas');c.width=1024;c.height=512;
    const ctx=c.getContext('2d'),rand=Manhattan.random(601);
    for(let type=0;type<2;type++){
      const x=256+512*type;
      ctx.fillStyle='#554b31';ctx.fillRect(x-4,105,9,407);
      const clusters=[];
      for(let i=0;i<130;i++){
        const y=rand(),radius=type?Math.sqrt(1-(2*y-1)**2):.056+y*.84;
        const X=(rand()*2-1)*radius,Y=type?y*344+46:y*399+33;
        const light=.16+.38*(1-y)+.33*X+rand()*.33;
        for(let j=0;j<8;j++){
          const u=j/8,dx=type?(rand()-.5)*47:-X*u*156;
          const dy=type?(rand()-.5)*46:-u*41;
          clusters.push([x+X*202+dx,Y+dy,light+rand()*.28]);
        }
      }
      for(const [X,Y,L] of clusters){
        const scale=type?.81:.26+Y*.00075;
        ctx.strokeStyle='rgba(36,42,21,.51)';ctx.lineWidth=2;
        ctx.beginPath();ctx.moveTo(x,Math.min(Y+26,456));ctx.lineTo(X,Y);ctx.stroke();
        for(let k=0;k<28;k++){
          const dx=rand()-.5,dy=rand()-.5,v=(L+(dx-dy)*.33+rand()*.19)*(type?1:.76);
          ctx.fillStyle='rgb('+[104*v,119*v,59*v].map(Math.floor).join(',')+')';
          ctx.beginPath();ctx.ellipse(X+dx*67*scale,Y+dy*56*scale,rand()*5+2,rand()*3+1,-.6,0,Math.PI*2);ctx.fill();
        }
      }
    }
    atlas=new THREE.CanvasTexture(c);return atlas;
  }
  function trees(scene,points,rural){
    const g=new THREE.InstancedBufferGeometry(),quad=new THREE.PlaneGeometry(1,1);
    g.index=quad.index;g.attributes={...quad.attributes};g.instanceCount=points.length;
    g.setAttribute('root',new THREE.InstancedBufferAttribute(new Float32Array(points.flatMap(p=>p.slice(0,4))),4));
    g.setAttribute('species',new THREE.InstancedBufferAttribute(new Float32Array(points.flatMap(p=>p.slice(4))),2));
    const mat=new THREE.ShaderMaterial({
      uniforms:{leaves:{value:canopy()},rural:{value:rural}},
      vertexShader:`
      attribute vec4 root;attribute vec2 species;
      varying vec2 v;varying float lum,dist;
      void main(){
        v=vec2(.5*(uv.x+species.x),uv.y);lum=species.y;
        vec3 right=normalize(vec3(viewMatrix[0].x,0.,viewMatrix[2].x));
        vec3 p=root.xyz+root.w*(vec3(0.,uv.y,0.)+right*position.x*(species.x>.5?.93:.59));
        dist=distance(cameraPosition,p);
        gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
      }`,
      fragmentShader:`
      uniform sampler2D leaves;uniform bool rural;
      varying vec2 v;varying float lum,dist;
      void main(){
        vec4 c=texture2D(leaves,v);
        if(c.a<.39)discard;
        vec3 color=c.rgb*lum*(.69+.5*v.y);
        color=mix(color,vec3(.765,.83,.88),1.-exp(-dist*.00033));
        color=mix(color,vec3(.94,.903,.835),smoothstep(1200.,2950.,dist));
        gl_FragColor=vec4(color,1.);
      }`
    });
    const obj=new THREE.Mesh(g,mat);obj.frustumCulled=false;scene.add(obj);
    // Elliptical contact shadows stay on the terrain when the viewer orbits.
    const shadowGeo=new THREE.PlaneGeometry(1,1);
    const shadows=new THREE.InstancedMesh(shadowGeo,new THREE.ShaderMaterial({
      transparent:true,depthWrite:false,
      vertexShader:`varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*viewMatrix*instanceMatrix*vec4(position,1.);}`,
      fragmentShader:`varying vec2 v;void main(){gl_FragColor=vec4(.04,.065,.05,.46*(1.-smoothstep(.19,.5,length(v-.5))));}`
    }),points.length);
    const tr=new THREE.Object3D();
    points.forEach(([x,y,z,h],i)=>{
      tr.position.set(x-h*.37,y+.18,z-h*.16);
      tr.scale.set(h*1.49,h*.81,1);tr.rotation.set(-Math.PI/2,-.4,0,'YXZ');
      tr.updateMatrix();shadows.setMatrixAt(i,tr.matrix);
    });
    scene.add(shadows);
  }
  function ground(batch,height,rural){
    const coords=[-2800,-2100,-1650,-1300,-1100,-950,-830,-760,-640,-535,-455,-380];
    for(let i=-360;i<=400;i+=10)coords.push(i);
    coords.push(440,490,550,670,800,940,1200,1590,2200,2800);
    const v=(x,z)=>[x,height(x,z),z];
    for(let i=1;i<coords.length;i++)for(let j=1;j<coords.length;j++){
      const x=coords[i-1],z=coords[j-1],X=coords[i],Z=coords[j];
      batch.quad(v(x,Z),v(X,Z),v(X,z),v(x,z),0x798655,rural?10:9);
    }
  }
  return {surface,trees,ground};
})();
