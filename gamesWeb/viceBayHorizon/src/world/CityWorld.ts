import * as THREE from 'three';
import { BuildingCollider } from '../types';
import { ProceduralTextures } from './ProceduralTextures';

export interface RoadNode {
  x: number;
  z: number;
}

export interface PickupItem {
  type: 'cash' | 'health' | 'armor';
  mesh: THREE.Group;
  position: THREE.Vector3;
  active: boolean;
  respawnTimer: number;
}

export class CityWorld {
  public scene: THREE.Scene;
  public colliders: BuildingCollider[] = [];
  public roadCoords: number[] = [-240, -160, -80, 0, 80, 160, 240];
  public roadWidth = 22;
  public beachStartX = 258;
  public waterStartX = 335;
  public pickups: PickupItem[] = [];

  private oceanUniforms: {
    uTime: { value: number };
    uSunDir: { value: THREE.Vector3 };
    uSunColor: { value: THREE.Color };
    uSkyColor: { value: THREE.Color };
  };

  private skyUniforms: {
    uTopColor: { value: THREE.Color };
    uHorizonColor: { value: THREE.Color };
    uSunDir: { value: THREE.Vector3 };
    uSunColor: { value: THREE.Color };
  };

  public sunLight!: THREE.DirectionalLight;
  public hemiLight!: THREE.HemisphereLight;
  private streetGlowBulbs: THREE.MeshBasicMaterial;
  private buildingMaterials: THREE.MeshStandardMaterial[] = [];

  // Time of day: 0..24 (start at 18.25 = iconic Albor golden sunset)
  public timeOfDay = 17.45;
  public timeSpeed = 0.025; // subtle progression, press T to jump phases

  constructor(scene: THREE.Scene) {
    this.scene = scene;

    this.oceanUniforms = {
      uTime: { value: 0 },
      uSunDir: { value: new THREE.Vector3(0.6, 0.25, -0.4).normalize() },
      uSunColor: { value: new THREE.Color(0xff7b47) },
      uSkyColor: { value: new THREE.Color(0x2d1c4e) }
    };

    this.skyUniforms = {
      uTopColor: { value: new THREE.Color(0x131138) },
      uHorizonColor: { value: new THREE.Color(0xff5a7e) },
      uSunDir: { value: new THREE.Vector3(0.6, 0.2, -0.35).normalize() },
      uSunColor: { value: new THREE.Color(0xffaa55) }
    };

    this.streetGlowBulbs = new THREE.MeshBasicMaterial({ color: 0xffd2a6 });

    this.setupLighting();
    this.buildSkyDome();
    this.buildGroundAndRoads();
    this.buildBeachAndOcean();
    this.buildDistrictBuildings();
    this.buildPalmTreesAndProps();
    this.buildPickups();
    this.applyTimeOfDay();
  }

  private setupLighting(): void {
    this.hemiLight = new THREE.HemisphereLight(0xff94c2, 0xa78eae, 1.15);
    this.scene.add(this.hemiLight);
    const ambientFill = new THREE.AmbientLight(0xaba4d1, 1.12);
    this.scene.add(ambientFill);

    this.sunLight = new THREE.DirectionalLight(0xff9e68, 2.5);
    this.sunLight.position.set(160, 95, -110);
    this.sunLight.castShadow = true;
    const shadowSize = typeof matchMedia === 'function' && matchMedia('(max-width: 760px)').matches ? 1024 : 2048;
    this.sunLight.shadow.mapSize.set(shadowSize, shadowSize);
    this.sunLight.shadow.camera.near = 10;
    this.sunLight.shadow.camera.far = 520;
    const d = 165;
    this.sunLight.shadow.camera.left = -d;
    this.sunLight.shadow.camera.right = d;
    this.sunLight.shadow.camera.top = d;
    this.sunLight.shadow.camera.bottom = -d;
    this.sunLight.shadow.bias = -0.0005;
    this.scene.add(this.sunLight);
    this.scene.add(this.sunLight.target);

    this.scene.fog = new THREE.FogExp2(0x2a183b, 0.0031);
  }

  private buildSkyDome(): void {
    const skyGeo = new THREE.SphereGeometry(1200, 32, 20);
    const skyMat = new THREE.ShaderMaterial({
      side: THREE.BackSide,
      depthWrite: false,
      uniforms: this.skyUniforms,
      vertexShader: `
        varying vec3 vWorldPos;
        void main() {
          vec4 wp = modelMatrix * vec4(position, 1.0);
          vWorldPos = wp.xyz;
          gl_Position = projectionMatrix * viewMatrix * wp;
        }
      `,
      fragmentShader: `
        uniform vec3 uTopColor;
        uniform vec3 uHorizonColor;
        uniform vec3 uSunDir;
        uniform vec3 uSunColor;
        varying vec3 vWorldPos;
        void main() {
          vec3 dir = normalize(vWorldPos - cameraPosition);
          float h = clamp(dir.y * 1.4, 0.0, 1.0);
          vec3 col = mix(uHorizonColor, uTopColor, pow(h, 0.62));
          float sunAmt = max(dot(dir, normalize(uSunDir)), 0.0);
          float band = sin(dir.x * 19. + dir.z * 9.) * .004 + sin(dir.x * 52.) * .001;
          float clouds = smoothstep(.88, 1., sin((dir.y + band) * 94. + sin(dir.x * 6.)));
          col += uSunColor * (pow(sunAmt, 22.0) * .46 + clouds * .11 * exp(-abs(dir.y)*5.));
          col += vec3(1.0, 0.92, 0.8) * smoothstep(0.9986, 0.9995, sunAmt) * 1.6;
          gl_FragColor = vec4(col, 1.0);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }
      `
    });
    const sky = new THREE.Mesh(skyGeo, skyMat);
    this.scene.add(sky);
  }

  private buildGroundAndRoads(): void {
    const sidewalkTex = ProceduralTextures.createSidewalk();
    sidewalkTex.repeat.set(110, 110);

    // Base city island platform
    const cityBaseGeo = new THREE.PlaneGeometry(590, 680);
    const cityBaseMat = new THREE.MeshStandardMaterial({
      map: sidewalkTex,
      roughness: 0.82,
      metalness: 0.06
    });
    const cityBase = new THREE.Mesh(cityBaseGeo, cityBaseMat);
    cityBase.rotation.x = -Math.PI / 2;
    cityBase.position.set(-36, -0.02, 0);
    cityBase.receiveShadow = true;
    this.scene.add(cityBase);

    // Asphalt Roads Grid
    const { map: roadTex, roughnessMap: roadRough } = ProceduralTextures.createAsphaltRoad();
    const interTex = ProceduralTextures.createIntersection();

    const interMat = new THREE.MeshStandardMaterial({
      map: interTex,
      roughnessMap: roadRough,
      roughness: 0.55,
      metalness: 0.18
    });

    const segLen = 80 - this.roadWidth;
    const nsTex = roadTex.clone();
    nsTex.needsUpdate = true;
    nsTex.repeat.set(1, 2.2);
    const nsMat = new THREE.MeshStandardMaterial({
      map: nsTex,
      roughnessMap: roadRough,
      roughness: 0.83,
      metalness: 0.04
    });

    const ewGeo = new THREE.PlaneGeometry(this.roadWidth, segLen);
    const interGeo = new THREE.PlaneGeometry(this.roadWidth, this.roadWidth);

    for (let i = 0; i < this.roadCoords.length; i++) {
      const rx = this.roadCoords[i];
      for (let j = 0; j < this.roadCoords.length; j++) {
        const rz = this.roadCoords[j];

        // Intersection
        const inter = new THREE.Mesh(interGeo, interMat);
        inter.rotation.x = -Math.PI / 2;
        inter.position.set(rx, 0.015, rz);
        inter.receiveShadow = true;
        this.scene.add(inter);

        // North-South segment
        if (j < this.roadCoords.length - 1) {
          const midZ = (rz + this.roadCoords[j + 1]) * 0.5;
          const seg = new THREE.Mesh(ewGeo, nsMat);
          seg.rotation.x = -Math.PI / 2;
          seg.position.set(rx, 0.012, midZ);
          seg.receiveShadow = true;
          this.scene.add(seg);
        }

        // East-West segment
        if (i < this.roadCoords.length - 1) {
          const midX = (rx + this.roadCoords[i + 1]) * 0.5;
          const seg = new THREE.Mesh(ewGeo, nsMat);
          seg.rotation.x = -Math.PI / 2;
          seg.rotation.z = Math.PI / 2;
          seg.position.set(midX, 0.012, rz);
          seg.receiveShadow = true;
          this.scene.add(seg);
        }
      }
    }

    // Coastal Ocean Drive Boardwalk promenade along X = 254
    const promGeo = new THREE.BoxGeometry(8, 0.35, 560);
    const promMat = new THREE.MeshStandardMaterial({ color: 0xd99bb8, roughness: 0.65 });
    const prom = new THREE.Mesh(promGeo, promMat);
    prom.position.set(254, 0.12, 0);
    prom.receiveShadow = true;
    this.scene.add(prom);
  }

  private buildBeachAndOcean(): void {
    const sandTex = ProceduralTextures.createBeachSand();
    const beachGeo = new THREE.PlaneGeometry(92, 740, 12, 24);
    // Slight slope down into the ocean
    const pos = beachGeo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const lx = pos.getX(i); // -46 .. +46
      const t = (lx + 46) / 92;
      pos.setZ(i, -t * 1.45);
    }
    beachGeo.computeVertexNormals();

    const beachMat = new THREE.MeshStandardMaterial({
      map: sandTex,
      roughness: 0.92,
      metalness: 0.02
    });
    const beach = new THREE.Mesh(beachGeo, beachMat);
    beach.rotation.x = -Math.PI / 2;
    beach.position.set(302, 0.02, 0);
    beach.receiveShadow = true;
    this.scene.add(beach);

    // Wooden Vice Pier extending into the Atlantic Ocean
    const pierGroup = new THREE.Group();
    const deckMat = new THREE.MeshStandardMaterial({ color: 0x6e4b33, roughness: 0.85 });
    const deck = new THREE.Mesh(new THREE.BoxGeometry(68, 0.6, 14), deckMat);
    deck.position.set(356, 1.35, -40);
    deck.castShadow = true;
    deck.receiveShadow = true;
    pierGroup.add(deck);

    // Pier neon arch
    const archMat = new THREE.MeshBasicMaterial({ color: 0xff2e93 });
    const archL = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 8), archMat);
    archL.position.set(325, 5, -46);
    const archR = archL.clone();
    archR.position.set(325, 5, -34);
    const archTop = new THREE.Mesh(new THREE.BoxGeometry(0.6, 1.2, 13), new THREE.MeshBasicMaterial({ color: 0x00f0ff }));
    archTop.position.set(325, 9, -40);
    pierGroup.add(archL, archR, archTop);
    this.scene.add(pierGroup);

    // Animated Tropical Ocean Shader
    const oceanGeo = new THREE.PlaneGeometry(1500, 1800, 90, 90);
    const oceanMat = new THREE.ShaderMaterial({
      transparent: true,
      uniforms: this.oceanUniforms,
      vertexShader: `
        uniform float uTime;
        varying vec3 vWorldPos;
        varying float vWave;
        void main() {
          vec3 p = position;
          float w1 = sin(p.x * 0.08 + uTime * 1.7) * 0.32;
          float w2 = cos(p.y * 0.06 + uTime * 1.3) * 0.26;
          float w3 = sin((p.x + p.y) * 0.14 - uTime * 2.3) * 0.14;
          p.z += (w1 + w2 + w3);
          vWave = w1 + w2 + w3;
          vec4 wp = modelMatrix * vec4(p, 1.0);
          vWorldPos = wp.xyz;
          gl_Position = projectionMatrix * viewMatrix * wp;
        }
      `,
      fragmentShader: `
        uniform vec3 uSunDir;
        uniform vec3 uSunColor;
        uniform vec3 uSkyColor;
        varying vec3 vWorldPos;
        varying float vWave;
        void main() {
          vec3 viewDir = normalize(cameraPosition - vWorldPos);
          vec3 normal = normalize(vec3(-vWave * 0.45, 1.0, -vWave * 0.35));
          float fresnel = pow(1.0 - max(dot(viewDir, normal), 0.0), 3.2);

          // Shallow turquoise near shoreline (X ~ 335), deep ocean further east
          float shoreDist = clamp((vWorldPos.x - 332.0) / 95.0, 0.0, 1.0);
          vec3 shallow = vec3(0.04, 0.68, 0.74);
          vec3 deep = vec3(0.02, 0.13, 0.30);
          vec3 waterCol = mix(shallow, deep, shoreDist);

          // Foam near shore
          float foam = smoothstep(0.18, 0.0, shoreDist) * smoothstep(0.05, 0.35, vWave + 0.25);
          waterCol = mix(waterCol, vec3(0.92, 0.97, 1.0), foam * 0.65);

          // Specular sun path reflection
          vec3 refl = reflect(-normalize(uSunDir), normal);
          float spec = pow(max(dot(viewDir, refl), 0.0), 48.0);
          vec3 finalCol = mix(waterCol, uSkyColor * 1.35, fresnel * 0.55) + uSunColor * spec * 1.45;
          gl_FragColor = vec4(finalCol, 0.92);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }
      `
    });
    const ocean = new THREE.Mesh(oceanGeo, oceanMat);
    ocean.rotation.x = -Math.PI / 2;
    ocean.position.set(1080, -0.75, 0);
    this.scene.add(ocean);
  }

  private buildDistrictBuildings(): void {
    // One instanced draw for street-level shop bays, hotel ledges and loading docks.
    const fittings: {matrix: THREE.Matrix4, color: number}[]=[];
    const part=new THREE.Object3D();
    function frontage(px:number,pz:number,width:number,depth:number,height:number,angle:number,kind:number) {
      const cos=Math.cos(angle),sin=Math.sin(angle);
      const trim=[0x72c4cf,0xf4aa72,0xffdad0,0xc4f3d7,0xffb534][kind];
      const put=(x:number,y:number,z:number,w:number,h:number,d:number,color:number)=>{
        part.position.set(px+x*cos+(depth*.5+z)*sin,y,pz-x*sin+(depth*.5+z)*cos);
        part.rotation.y=angle;part.scale.set(w,h,d);part.updateMatrix();
        fittings.push({matrix:part.matrix.clone(),color});
      };
      put(0,2.14,.04,width,4.28,.121,0x162839);
      const bays=kind===4?3:6;
      for(let j=0;j<=bays;j++){
        const x=width*(j/bays-.5);
        put(x,2.02,.138,.21,4.05,.22,trim);
        if(j===bays)break;
        const cx=x+width/(2*bays);
        if(kind===4){
          for(let k=0;k<9;k++)put(cx,.27+.408*k,.143,width/bays-.29,.36,.114,0x505864);
        }else{
          put(cx,1.5,.114,width/bays-.33,2.89,.092,j%2?0x305469:0x285164);
          put(cx,3.31,.15,width/bays-.25,.39,.065,0xd7956c);
          if(j===2||j===3)put(cx,1.32,.225,.088,1.27,.086,0xe6ce9e);
          else put(cx,.37,.23,width/bays-.2,.73,.38,0x8d898b);
        }
      }
      put(0,4.07,.755,width+.18,.39,1.76,trim);
      put(0,3.82,1.45,width,.1,.16,0x172038);
      if(kind===2||kind===3){
        for(let y=6;y<height-1;y+=3.24){
          put(0,y,.44,width-.58,.214,1.19,trim);
          put(0,y+.92,1,width-.69,.097,.092,0xede2cc);
          for(let k=-3;k<=3;k++)put((width-.8)*k/6,y+.48,1,.101,.96,.092,0x584562);
        }
      }else if(kind===0){
        for(let k=-3;k<=3;k++)put(k*width/7,(height+4)*.5,.164,.163,height-4,.44,0x49657a);
      }
    }
    const palettes = [
      { base: '#21283b', glowA: '#ff2e93', glowB: '#00f0ff' }, // Downtown cyber glass
      { base: '#2c2538', glowA: '#ff944d', glowB: '#ff2e93' }, // Sunset Condo
      { base: '#f0d9e6', glowA: '#ff2e93', glowB: '#00f0ff' }, // Art Deco Pink Hotel
      { base: '#c7efe9', glowA: '#00f0ff', glowB: '#ffe066' }, // Art Deco Mint Hotel
      { base: '#3d332d', glowA: '#ffaa44', glowB: '#ff5533' }  // Industrial Port
    ];

    const facadeMats = palettes.map((p, idx) => {
      const { map, emissiveMap } = ProceduralTextures.createSkyscraperFacade(p);
      const mat = new THREE.MeshStandardMaterial({
        map,
        emissiveMap,
        emissive: new THREE.Color(0xffffff),
        emissiveIntensity: 0.78,
        roughness: idx < 2 ? 0.28 : 0.62,
        metalness: idx < 2 ? 0.55 : 0.15
      });
      this.buildingMaterials.push(mat);
      return mat;
    });

    const neonTrimColors = [0xff2e93, 0x00f0ff, 0xff8c37, 0x9d4edd];

    const billboardConfigs = [
      ['VICE BAY CLUB', 'LIVE SYNTH NIGHTS • OCEAN DR', '#ff1e8a', '#4b117a'],
      ['ALBOR MOTORS', 'INFERNUS V12 TURBO', '#ff7b29', '#b5179e'],
      ['PIBWASSER LAGER', 'TASTE OF FREEDOM', '#0096c7', '#023e8a'],
      ['IFRUIT 16 PRO', 'HOLOGRAM EDITION', '#7209b7', '#3a0ca3']
    ];
    const billboardTextures = billboardConfigs.map(([t, s, a, b]) =>
      ProceduralTextures.createBillboard(t, s, a, b)
    );

    // Populate 6x6 city blocks between roads
    let seed = 1337;
    const rand = () => {
      seed = (seed * 16807) % 2147483647;
      return (seed - 1) / 2147483646;
    };

    for (let bx = 0; bx < this.roadCoords.length - 1; bx++) {
      for (let bz = 0; bz < this.roadCoords.length - 1; bz++) {
        const minRoadX = this.roadCoords[bx];
        const maxRoadX = this.roadCoords[bx + 1];
        const minRoadZ = this.roadCoords[bz];
        const maxRoadZ = this.roadCoords[bz + 1];

        const centerX = (minRoadX + maxRoadX) * 0.5;
        const centerZ = (minRoadZ + maxRoadZ) * 0.5;

        // Leave central block (40, -40) as Neon Palm Plaza Park
        if (bx === 3 && bz === 2) {
          this.buildCentralPlaza(centerX, centerZ);
          continue;
        }

        const isBeachfront = bx === 5; // Ocean Drive Art Deco Hotels
        const isDowntown = bx >= 2 && bx <= 4 && bz >= 2 && bz <= 4;
        const isIndustrial = bx <= 1 && bz >= 4;

        // Subdivide block into 2x2 parcels
        const offsets = [-13.5, 13.5];
        for (const ox of offsets) {
          for (const oz of offsets) {
            if (rand() < 0.12) continue; // occasional courtyard / alley

            const px = centerX + ox;
            const pz = centerZ + oz;
            const w = 18 + rand() * 5;
            const d = 18 + rand() * 5;

            let h = 18 + rand() * 24;
            let matIdx = 1;

            if (isBeachfront) {
              h = 15 + rand() * 16;
              matIdx = rand() < 0.5 ? 2 : 3;
            } else if (isDowntown) {
              h = 42 + rand() * 58;
              matIdx = rand() < 0.65 ? 0 : 1;
            } else if (isIndustrial) {
              h = 10 + rand() * 11;
              matIdx = 4;
            }

            const bGeo = new THREE.BoxGeometry(w, h, d);
            const uv = bGeo.getAttribute('uv');
            const floors = Math.max(3, Math.round(h / 3.25));
            for(let corner=0;corner<uv.count;corner++) {
              uv.setY(corner,uv.getY(corner)*floors/20);
            }
            const bMesh = new THREE.Mesh(bGeo, facadeMats[matIdx]);
            bMesh.position.set(px, h * 0.5, pz);
            bMesh.castShadow = true;
            bMesh.receiveShadow = true;
            this.scene.add(bMesh);
            frontage(px,pz,w,d,h,oz>0?0:Math.PI,matIdx);
            frontage(px,pz,d,w,h,Math.sign(ox)*Math.PI/2,matIdx);

            this.colliders.push({
              minX: px - w * 0.5,
              maxX: px + w * 0.5,
              minZ: pz - d * 0.5,
              maxZ: pz + d * 0.5,
              height: h
            });

            // Rooftop crown / Art Deco neon strips
            const neonCol = neonTrimColors[Math.floor(rand() * neonTrimColors.length)];
            const trimMat = new THREE.MeshBasicMaterial({ color: neonCol });

            if (isBeachfront || isDowntown) {
              const crown = new THREE.Mesh(new THREE.BoxGeometry(w + 0.35, 0.55, d + 0.35), trimMat);
              crown.position.set(px, h + 0.25, pz);
              this.scene.add(crown);

              // Vertical neon edge tubes on beachfront hotels & skyscrapers
              if (rand() < 0.65) {
                const strip = new THREE.Mesh(new THREE.BoxGeometry(0.4, h * 0.85, 0.4), trimMat);
                strip.position.set(px + w * 0.5 + 0.1, h * 0.45, pz + d * 0.5 + 0.1);
                this.scene.add(strip);
              }
            }

            // Rooftop helipad / spire on tall skyscrapers
            if (h > 68) {
              const tier = new THREE.Mesh(new THREE.BoxGeometry(w * 0.6, 8, d * 0.6), facadeMats[matIdx]);
              tier.position.set(px, h + 4, pz);
              this.scene.add(tier);

              const spire = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.45, 14), trimMat);
              spire.position.set(px, h + 15, pz);
              this.scene.add(spire);
            }

            // Illuminated rooftop billboard on selected medium buildings
            if (h > 22 && h < 55 && rand() < 0.22) {
              const bbTex = billboardTextures[Math.floor(rand() * billboardTextures.length)];
              const bbMat = new THREE.MeshBasicMaterial({ map: bbTex, side: THREE.DoubleSide });
              const bbMesh = new THREE.Mesh(new THREE.PlaneGeometry(13, 6.5), bbMat);
              bbMesh.position.set(px, h + 4.2, pz);
              bbMesh.rotation.y = rand() < 0.5 ? 0 : Math.PI / 2;
              this.scene.add(bbMesh);
            }
          }
        }
      }
    }
    const batch=new THREE.InstancedMesh(new THREE.BoxGeometry(),new THREE.MeshStandardMaterial({roughness:.56}),fittings.length);
    fittings.forEach(({matrix,color},i)=>{batch.setMatrixAt(i,matrix);batch.setColorAt(i,new THREE.Color(color));});
    batch.name='Street elevations';batch.receiveShadow=true;this.scene.add(batch);
  }

  private buildCentralPlaza(cx: number, cz: number): void {
    const grass = new THREE.Mesh(
      new THREE.BoxGeometry(54, 0.25, 54),
      new THREE.MeshStandardMaterial({ color: 0x226f54, roughness: 0.9 })
    );
    grass.position.set(cx, 0.1, cz);
    grass.receiveShadow = true;
    this.scene.add(grass);

    // Stunt Jump Ramp in Central Plaza!
    const rampGeo = new THREE.BoxGeometry(7, 0.5, 14);
    const rampMat = new THREE.MeshStandardMaterial({ color: 0xff2e93, roughness: 0.4 });
    const ramp = new THREE.Mesh(rampGeo, rampMat);
    ramp.position.set(cx, 1.3, cz);
    ramp.rotation.x = -0.22;
    this.scene.add(ramp);
  }

  private buildPalmTreesAndProps(): void {
    const trunkMat = new THREE.MeshStandardMaterial({ color: 0x7a563b, roughness: 0.9 });
    const leafMat = new THREE.MeshStandardMaterial({
      color: 0x268b4e,
      roughness: 0.7,
      side: THREE.DoubleSide
    });

    // One shared crown per tree, with drooping leaflets along curved ribs.
    const leaves: number[] = [];
    for (let k=0; k<15; k++) {
      const angle = k*2.39996;
      const radius = k<9 ? 3.5 : 2.55;
      const tip = k<9 ? -1.4 : .55;
      const point = (t:number,side:number) => {
        const r = radius*t + Math.abs(side)*.48;
        const w = side*.52*Math.sin(t*Math.PI);
        return [Math.cos(angle)*r-Math.sin(angle)*w,
          4.6*t*(1-t)+tip*t-Math.abs(side)*.38,
          Math.sin(angle)*r+Math.cos(angle)*w];
      };
      for(let j=0;j<13;j++) {
        const t = j/13;
        for(const side of [-1,1]) {
          leaves.push(...point(t,0), ...point(t+.078,0), ...point(t+.06,side),
                      ...point(t,0), ...point(t+.06,side), ...point(t,side));
        }
      }
    }
    const crown = new THREE.BufferGeometry();
    crown.setAttribute('position',new THREE.Float32BufferAttribute(leaves,3));
    crown.computeVertexNormals();

    const createPalm = (x: number, z: number, scale = 1) => {
      const group = new THREE.Group();
      const segs = 5;
      let curY = 0;
      let curX = 0;
      const lean = (Math.random() - 0.3) * 0.14;

      for (let s = 0; s < segs; s++) {
        const h = 1.65 * scale;
        const rBottom = (0.32 - s * 0.04) * scale;
        const rTop = (0.28 - s * 0.04) * scale;
        const cyl = new THREE.Mesh(new THREE.CylinderGeometry(rTop, rBottom, h, 7), trunkMat);
        cyl.position.set(curX, curY + h * 0.5, 0);
        cyl.rotation.z = -lean * (s + 1);
        cyl.castShadow = true;
        group.add(cyl);
        curY += h * 0.96;
        curX += Math.sin(lean * (s + 1)) * h * 0.85;
      }

      const fronds = new THREE.Mesh(crown,leafMat);
      fronds.position.set(curX,curY,0);
      fronds.scale.setScalar(scale);
      fronds.castShadow = true;
      group.add(fronds);

      group.position.set(x, 0, z);
      group.rotation.y = Math.random() * Math.PI * 2;
      this.scene.add(group);
    };

    // Line Ocean Drive & beachfront with lush palm trees
    for (let z = -255; z <= 255; z += 22) {
      createPalm(252, z, 1.05 + Math.random() * 0.25);
      createPalm(265, z + 9, 0.95 + Math.random() * 0.3);
      if (Math.abs(z) % 44 < 22) {
        createPalm(0 + 13, z, 0.9);
      }
    }

    // Streetlights along major avenues (InstancedMesh for crisp 60FPS performance)
    const poleMat = new THREE.MeshStandardMaterial({ color: 0x2c3242, metalness: 0.7, roughness: 0.3 });
    const poleGeo = new THREE.CylinderGeometry(0.11, 0.16, 7.2, 6);
    const bulbGeo = new THREE.BoxGeometry(1.1, 0.18, 0.35);

    const lampPositions: THREE.Vector3[] = [];
    for (const rx of [-160, 0, 160, 240]) {
      for (let z = -220; z <= 220; z += 40) {
        if (this.roadCoords.some((rc) => Math.abs(rc - z) < 15)) continue;
        lampPositions.push(new THREE.Vector3(rx + 12.2, 0, z));
      }
    }

    const polesInst = new THREE.InstancedMesh(poleGeo, poleMat, lampPositions.length);
    const bulbsInst = new THREE.InstancedMesh(bulbGeo, this.streetGlowBulbs, lampPositions.length);
    const dummy = new THREE.Object3D();

    lampPositions.forEach((p, idx) => {
      dummy.position.set(p.x, 3.6, p.z);
      dummy.updateMatrix();
      polesInst.setMatrixAt(idx, dummy.matrix);

      dummy.position.set(p.x - 0.45, 7.15, p.z);
      dummy.updateMatrix();
      bulbsInst.setMatrixAt(idx, dummy.matrix);
    });
    this.scene.add(polesInst, bulbsInst);
  }

  private buildPickups(): void {
    const specs: Array<{ type: 'cash' | 'health' | 'armor'; pos: [number, number, number]; color: number }> = [
      { type: 'cash', pos: [255, 1.1, -40], color: 0x4dff91 },
      { type: 'armor', pos: [40, 1.1, -40], color: 0x00d9ff },
      { type: 'health', pos: [228, 1.1, 40], color: 0xff3b7f },
      { type: 'cash', pos: [365, 2.5, -40], color: 0x4dff91 }, // End of Vice Pier
      { type: 'armor', pos: [-120, 1.1, 120], color: 0x00d9ff }
    ];

    for (const s of specs) {
      const g = new THREE.Group();
      const mesh = new THREE.Mesh(
        new THREE.OctahedronGeometry(0.65, 0),
        new THREE.MeshBasicMaterial({ color: s.color })
      );
      const ring = new THREE.Mesh(
        new THREE.TorusGeometry(0.95, 0.06, 8, 24),
        new THREE.MeshBasicMaterial({ color: 0xffffff })
      );
      ring.rotation.x = Math.PI / 2;
      g.add(mesh, ring);
      g.position.set(s.pos[0], s.pos[1], s.pos[2]);
      this.scene.add(g);

      this.pickups.push({
        type: s.type,
        mesh: g,
        position: g.position.clone(),
        active: true,
        respawnTimer: 0
      });
    }
  }

  cycleTimePreset(): void {
    // Jump between Golden Sunset (18.8), Neon Midnight (23.0), Sunrise Miami (6.6), Bright Tropical Noon (13.5)
    const presets = [18.85, 23.0, 6.6, 13.5];
    let bestIdx = 0;
    let minDiff = 999;
    presets.forEach((p, idx) => {
      const d = Math.abs(this.timeOfDay - p);
      if (d < minDiff) {
        minDiff = d;
        bestIdx = idx;
      }
    });
    this.timeOfDay = presets[(bestIdx + 1) % presets.length];
    this.applyTimeOfDay();
  }

  private applyTimeOfDay(): void {
    // Angle: noon = PI/2, sunset (18.5) = ~0.08, midnight = -PI/2
    const t = (this.timeOfDay / 24) * Math.PI * 2 - Math.PI * 0.5;
    const sunY = Math.sin(t);
    const sunXZ = Math.cos(t);

    const sunDir = new THREE.Vector3(-sunXZ * 0.29, Math.max(-0.75, sunY), -0.96).normalize();
    this.oceanUniforms.uSunDir.value.copy(sunDir);
    this.skyUniforms.uSunDir.value.copy(sunDir);

    const dayFactor = THREE.MathUtils.clamp((sunY + 0.12) / 0.65, 0, 1);
    const sunsetFactor = THREE.MathUtils.clamp(1 - Math.abs(sunY - 0.06) * 3.2, 0, 1);

    const topNight = new THREE.Color(0x07071a);
    const topDay = new THREE.Color(0x1b6ca8);
    const topSunset = new THREE.Color(0x422570);

    const horNight = new THREE.Color(0x1b1035);
    const horDay = new THREE.Color(0x8be4ff);
    const horSunset = new THREE.Color(0xff9360);

    const topCol = topNight.clone().lerp(topDay, dayFactor).lerp(topSunset, sunsetFactor * 0.75);
    const horCol = horNight.clone().lerp(horDay, dayFactor).lerp(horSunset, sunsetFactor * 0.9);
    const sunCol = new THREE.Color(0xfff1d6).lerp(new THREE.Color(0xffad66), sunsetFactor);

    this.skyUniforms.uTopColor.value.copy(topCol);
    this.skyUniforms.uHorizonColor.value.copy(horCol);
    this.skyUniforms.uSunColor.value.copy(sunCol);

    this.oceanUniforms.uSkyColor.value.copy(horCol);
    this.oceanUniforms.uSunColor.value.copy(sunCol);

    this.sunLight.color.copy(sunCol);
    this.sunLight.intensity = 0.4 + dayFactor * 2.4 + sunsetFactor * 2.2;
    this.hemiLight.intensity = 1.45 + dayFactor * 0.85;
    this.hemiLight.color.copy(horCol).lerp(new THREE.Color(0xc3d6ff), 0.6);

    if (this.scene.fog instanceof THREE.FogExp2) {
      this.scene.fog.color.copy(horCol).multiplyScalar(0.8);
    }

    // Boost building neon emissive at dusk & night
    const nightGlow = 1.05 - dayFactor * 0.94;
    for (const m of this.buildingMaterials) {
      m.emissiveIntensity = nightGlow;
    }
    this.streetGlowBulbs.color.setHex(dayFactor > 0.65 ? 0x8892a4 : 0xffbe7b);
  }

  getDistrictName(x: number, z: number): string {
    if (x > 250) return 'VICE BEACH & OCEAN DRIVE';
    if (x >= 0 && x <= 200 && Math.abs(z) <= 130) return 'DOWNTOWN VICE BAY';
    if (x < -80 && z > 80) return 'PALM HARBOR PORT';
    if (z < -120) return 'NORTH NEON BOULEVARD';
    return 'LITTLE HAVANA HEIGHTS';
  }

  resolveCircleCollision(pos: THREE.Vector3, radius: number): boolean {
    let collided = false;
    // World boundary clamp
    pos.x = THREE.MathUtils.clamp(pos.x, -310, 490);
    pos.z = THREE.MathUtils.clamp(pos.z, -310, 310);

    for (let i = 0; i < this.colliders.length; i++) {
      const b = this.colliders[i];
      const closestX = THREE.MathUtils.clamp(pos.x, b.minX, b.maxX);
      const closestZ = THREE.MathUtils.clamp(pos.z, b.minZ, b.maxZ);
      const dx = pos.x - closestX;
      const dz = pos.z - closestZ;
      const distSq = dx * dx + dz * dz;

      if (distSq < radius * radius) {
        collided = true;
        const dist = Math.sqrt(distSq);
        if (dist > 0.0001) {
          const push = radius - dist;
          pos.x += (dx / dist) * push;
          pos.z += (dz / dist) * push;
        } else {
          // The centre crossed a wall between frames. Recover on the nearest face.
          const edge=Math.min(pos.x-b.minX,b.maxX-pos.x,pos.z-b.minZ,b.maxZ-pos.z);
          if(edge===pos.x-b.minX)pos.x=b.minX-radius;
          else if(edge===b.maxX-pos.x)pos.x=b.maxX+radius;
          else if(edge===pos.z-b.minZ)pos.z=b.minZ-radius;
          else pos.z=b.maxZ+radius;
        }
      }
    }
    return collided;
  }

  raycastBuildings(origin: THREE.Vector3, dir: THREE.Vector3, maxDist: number): number {
    // Fast 3D slab AABB ray intersection
    let closest = maxDist;
    for (let i = 0; i < this.colliders.length; i++) {
      const b = this.colliders[i];
      const invX = dir.x !== 0 ? 1 / dir.x : 1e9;
      const invY = dir.y !== 0 ? 1 / dir.y : 1e9;
      const invZ = dir.z !== 0 ? 1 / dir.z : 1e9;

      const t1 = (b.minX - origin.x) * invX;
      const t2 = (b.maxX - origin.x) * invX;
      const t3 = (0 - origin.y) * invY;
      const t4 = (b.height - origin.y) * invY;
      const t5 = (b.minZ - origin.z) * invZ;
      const t6 = (b.maxZ - origin.z) * invZ;

      const tmin = Math.max(Math.min(t1, t2), Math.min(t3, t4), Math.min(t5, t6));
      const tmax = Math.min(Math.max(t1, t2), Math.max(t3, t4), Math.max(t5, t6));

      if (tmax >= 0 && tmin <= tmax && tmin >= 0 && tmin < closest) {
        closest = tmin;
      }
    }
    return closest;
  }

  update(dt: number, focusPos: THREE.Vector3): void {
    this.oceanUniforms.uTime.value += dt;
    this.timeOfDay = (this.timeOfDay + dt * this.timeSpeed) % 24;
    this.applyTimeOfDay();

    // Keep shadow frustum centered around player for sharp high-res shadows everywhere
    const sunDir = this.skyUniforms.uSunDir.value;
    this.sunLight.target.position.set(focusPos.x, 0, focusPos.z);
    this.sunLight.position.set(
      focusPos.x + sunDir.x * 165,
      Math.max(45, sunDir.y * 175),
      focusPos.z + sunDir.z * 165
    );

    // Rotate pickups
    for (const p of this.pickups) {
      if (p.active) {
        p.mesh.rotation.y += dt * 2.2;
      } else {
        p.respawnTimer -= dt;
        if (p.respawnTimer <= 0) {
          p.active = true;
          p.mesh.visible = true;
        }
      }
    }
  }
}
