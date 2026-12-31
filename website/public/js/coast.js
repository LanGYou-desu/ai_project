(() => {
  const root = document.documentElement;
  let paused=false;
  const menu = document.querySelector('#publish');
  const picker = document.querySelector('#theme');
  const canvas = document.querySelector('#breeze');
  const toggle = document.querySelector('#wind');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const scene = () => root.dataset.theme || 'summer';
  const landscape = document.querySelector('.landscape');
  const pen = canvas.getContext('2d');
  const sourceOf = el => getComputedStyle(el).backgroundImage.match(/url\(["']?([^"')]+)/)?.[1];
  let request = 0;

  // Resolve the actual CSS image (including high-DPI breakpoints) without
  // changing the visible theme. Only the most recent choice can commit.
  async function loadScene(mode) {
    const probe = landscape.cloneNode(false);
    probe.hidden = true;
    probe.dataset.theme = mode;
    landscape.after(probe);
    const url = sourceOf(probe);
    probe.remove();
    const image = new Image();
    image.src = url;
    await image.decode();
    return image;
  }

  function fadePrevious() {
    // The sky and its canvas effects must fade as a single opaque layer.
    // On rapid changes the newest snapshot sits below any unfinished fades.
    // A quick series of changes needs only the last two fading layers.
    for (const old of [...canvas.parentElement.querySelectorAll('.scene-fade')].slice(1)) old.remove();
    const layer = canvas.cloneNode(false);
    layer.removeAttribute('id');
    layer.className = 'scene-fade';
    const css = getComputedStyle(landscape);
    layer.style.backgroundImage = css.backgroundImage;
    layer.style.backgroundPosition = css.backgroundPosition;
    layer.style.imageRendering = css.imageRendering;
    const ctx = layer.getContext('2d');
    if (!ctx || !layer.animate) return;
    ctx.drawImage(canvas,0,0);
    canvas.after(layer);
    const fade = layer.animate([{opacity:1},{opacity:0}],{duration:680,easing:'ease-in-out'});
    fade.onfinish = fade.oncancel = () => layer.remove();
  }

  picker.replaceChildren(...Object.entries(window.archiveThemes).map(([id,title])=>new Option(title,id)));
  picker.value = scene();
  picker.onchange = async () => {
    const id = ++request;
    const mode = picker.value;
    const control = document.getElementById('themeButton') || picker;
    if (mode === scene()) return control.removeAttribute('aria-busy');
    control.setAttribute('aria-busy','true');
    let image;
    try {
      image = await loadScene(mode);
    } catch {
      if (id !== request) return;
      picker.value = scene();
      picker.dispatchEvent(new Event('change'));
      notify('场景加载失败，已保留当前主题，请稍后重试。');
      return;
    } finally {
      if (id === request) control.removeAttribute('aria-busy');
    }
    if (id !== request) return;
    if (pen && !reduced.matches && canvas.offsetWidth) fadePrevious();
    root.dataset.theme = mode;
    try { localStorage.setItem('archive.theme', mode); } catch {}
    if (pen) {
      shots.length = 0;
      seconds = 0;
      if (!paused && !reduced.matches) prepareArt(image);
      layout();
      sync();
    }
  };
  for (const type of ['pointerdown','focusin']) document.addEventListener(type, e => {
    if (!menu.contains(e.target)) menu.open = false;
  });
  document.addEventListener('keydown', e => {
    if (menu.open && e.key === 'Escape') {
      menu.open = false;
      menu.querySelector('summary').focus();
    }
  });
  menu.addEventListener('click', e => { if (e.target.closest('a')) menu.open = false; });


  if (!pen) return;
  const {sin,cos,PI,round,floor,abs,min,max} = Math;
  const turn = PI*2;
  const unit = x => x-floor(x);
  const clamp = x => min(1,max(0,x));
  const pulse = x => .5+.5*sin(x);
  const flakes = Array.from({length:232},()=>({
    x:Math.random(),y:Math.random(),z:Math.random(),phase:Math.random()*turn
  }));
  const shots = [];
  let seconds = 0;
  function pixel(x,y,w,h,ink,a=1) {
    if (a<=0) return;
    pen.globalAlpha=min(1,a);
    pen.fillStyle=ink;
    pen.fillRect(round(x),round(y),w,h);
  }
  function glow(x,y,r,color,a) {
    if (a<=.005) return;
    pen.globalAlpha=clamp(a);
    const gradient=pen.createRadialGradient(x,y,0,x,y,r);
    gradient.addColorStop(0,color);
    gradient.addColorStop(1,color+'00');
    pen.fillStyle=gradient;
    pen.fillRect(x-r,y-r,2*r,2*r);
  }
  function spark(x,y,s,color,a) {
    pixel(x-s,y,s*2+1,1,color,a);
    pixel(x,y-s-1,1,s*2+3,color,a);
    pixel(x-1,y-1,3,3,color,.6*a);
  }
  function lamp(x,y,r,id,color='#ffb243') {
    const t=seconds+id*12.9;
    const light=.27+.16*sin(1.48*t+.4*sin(t*2))+.07*cos(3.1*t);
    glow(x,y,r*1.55,color,.65*light);
    glow(x,y,r*.78,color,light);
    glow(x,y,r*.31,'#ffefbf',.32+.52*light);
  }
  // All coordinates refer to the 3:1 panorama, including on narrow cropped screens.
  // Replace the printed meteor streaks with tiny strips of nearby sky when animating.
  const trails=[
    [371,47,432,7,3],[466,93,550,36,4],[544,117,686,48,9],
    [633,41,703,1,4],[782,107,837,71,3],[888,27,932,1,2],
    [998,24,1047,-2,3],[737,165,800,123,3],[440,170,490,137,3],
    [497,172,546,140,3],[583,148,620,122,2]
  ];
  // Cache only the regions behind moving objects. The unmodified artwork
  // remains the fallback on first paint and with reduced motion enabled.
  const plates={festival:{},windmill:{},maple:{},aurora:{}};
  function movingBackdrop(image,mode) {
    if(mode==='aurora') return northernLights(image);
    if(mode==='maple') return mapleArt(image);
    const layer=document.createElement('canvas');
    layer.width=1200;layer.height=400;
    const ctx=layer.getContext('2d');
    const scale=image.naturalWidth/1200;
    if(mode==='festival'){
      // Both original bursts are in unobstructed sky. Match its luminance
      // along each scanline, keeping the distant pagoda and ridge intact.
      ctx.drawImage(image,0,0,1200,400);
      const sky=ctx.getImageData(495,0,315,216);
      ctx.clearRect(0,0,1200,400);
      const data=sky.data;
      for(let y=0;y<216;y++){
        const row=y*315*4;
        const mean=[0,0,0];
        for(let i=0;i<30;i++)for(let c=0;c<3;c++)mean[c]+=data[row+i*4+c]/30;
        for(let i=0;i<315;i++){
          const x=i+495, offset=row+4*i;
          const plume=Math.hypot((x-693)/99,(y-91)/80);
          const blue=Math.hypot((x-590)/34,(y-166)/33);
          const trail=Math.hypot((x-693)/34,max(0,y-166)/53);
          const smallTrail=Math.hypot((x-590)/19,max(0,y-175)/36);
          const a=max((1.18-plume)*5,(1.36-blue)*3,(1-trail)*1.7,(1-smallTrail)*2,clamp(5-abs(x-693))*clamp((214-y)/5),clamp(4-abs(x-590))*clamp((207-y)/6));
          const opacity=clamp(a)*clamp((215-y)/6)*clamp((315-i)/19);
          for(let c=0;c<3;c++) data[offset+c]=mean[c];
          data[offset+3]=255*opacity*opacity*(3-2*opacity);
        }
      }
      ctx.putImageData(sky,495,0);
    }else{
      // Use open sky at the same altitude for the space behind the sails.
      ctx.save();
      ctx.beginPath();
      const outline=[[595,22],[670,22],[692,0],[730,0],[730,29],[704,56],
        [700,52],[699,61],[674,88],[665,90],[655,100],[663,103],
        [663,120],[640,152],[625,150],[618,147],[605,138],[634,105],[642,96],[595,59]];
      ctx.moveTo(...outline[0]);
      for(const point of outline.slice(1))ctx.lineTo(...point);
      ctx.closePath();
      ctx.clip();
      // Stop short of the fingertips below the patch. Sampling the full
      // height here stretches their rim into a white line above the arm.
      ctx.drawImage(image,540*scale,0,27*scale,143*scale,592,0,146,152);
      ctx.restore();
      const rect=(x,y,w,h,c)=>{ctx.fillStyle=c;ctx.fillRect(x,y,w,h);};
      // Rebuild the curved wall in courses, preserving the window and the
      // original foreground silhouette instead of rotating the painted arm.
      const wall=ctx.createLinearGradient(663,131,729,131);
      wall.addColorStop(0,'#fff9e3');wall.addColorStop(.42,'#ffeddc');
      wall.addColorStop(.74,'#b3abc1');wall.addColorStop(1,'#6c7599');
      for(let x=663;x<=728;x++){
        const border=abs(x-698)/33, y=round(100+border*4);
        const top=x<668?108:x<684?102:y;
        const bottom=min(round(164+(x-663)*.23),x<680?149:182);
        rect(x,top,1,bottom-top,wall);
        const balcony=round(126+border*border*6);
        const shift=x%6;
        if(shift<2) rect(x,balcony-6,1,7,shift?'#946b56':'#fff1c9');
        rect(x,balcony-7,1,1,'#c78f58');
        rect(x,balcony,1,2,'#f0c093');
        rect(x,balcony+2,1,2,'#835b4d');
        rect(x,balcony+4,1,4,'#54324948');
      }
      for(let i=0;i<60;i++){
        const x=665+round(58*unit(i*.317)),y=105+round(61*unit(i*.738));
        if(y<120||y>138) rect(x,y,3+i%4,2,i%2?'#ba725a27':'#ffffff48');
      }
      rect(717,110,5,9,'#2c4365');rect(718,108,3,3,'#2c4365');rect(718,112,2,5,'#698ca9');
      for(let i=0;i<28;i++){
        const x=728-i*.42+sin(i*7)*3,y=136+i*1.35;
        rect(round(x),round(y),3,3,i%2?'#507741':'#779452');
      }
      // The windshaft recedes into a fixed bearing just under the eave.
      // Its socket sits behind the four rotating spars.
      rect(663,100,17,9,wall);
      for(let i=0;i<6;i++) rect(663+i,102+i,16-i,1,'#87415338');
      for(let x=656;x<=681;x++){
        const cy=95+round((x-656)*.12);
        const socket=x>=665;
        const end=max(0,x-676,670-x);
        const r=socket?round(Math.sqrt(64-end*end*1.7)):5;
        rect(x,cy-r,1,r*2+1,'#39223a');
        rect(x,cy-r+1,1,r*2-2,socket?'#543747':'#693c37');
        rect(x,cy-r+1,1,r-1,socket?'#825455':'#b06a43');
        rect(x,cy-r+1,1,2,socket?'#b87750':'#f5ba6b');
        if(socket&&x<677) rect(x,cy-r+1,1,1,'#ffdb8b');
        if(x>=669&&x<678) rect(x,cy+2,1,3,'#684251');
      }
      for(let y=-6;y<=6;y++){
        const inset=round(5*Math.sqrt(1-(y/6.2)**2));
        rect(670-inset,97+y,2,1,'#402838');
        rect(672-inset,97+y,1,1,y<-2?'#ffd191':'#925951');
        rect(680-inset,98+y,1,1,y<-2?'#b27a62':'#43283d');
      }
      rect(663,92,1,9,'#543041');
      rect(664,92,1,4,'#e9a366');
    }
    return layer;
  }
  let sky, skySource, lanternMask;
  async function prepareArt(ready) {
    const mode=scene(), cup=cups[mode], plate=plates[mode];
    if (!cup && !plate && mode!=='night') return;
    const source=sourceOf(landscape);
    const art=cup || plate;
    if (!source || source===(art ? art.source : skySource)) return;
    if(art) art.source=source;
    else skySource=source;
    const image=ready?.src===source ? ready : new Image();
    try {
      if(image!==ready){
        image.src=source;
        await image.decode();
      }
      if(plate){
        if(plate.source===source) plate.layer=movingBackdrop(image,mode);
        return;
      }
      if(cup){
        if(cup.source!==source) return;
        cup.patch=cupBackdrop(image,mode);
        cup.ready=source;
        return;
      }
      if (skySource!==source) return;
      const layer=document.createElement('canvas');
      layer.width=1200;layer.height=400;
      const brush=layer.getContext('2d');
      brush.drawImage(image,0,0,1200,400);
      const original=brush.getImageData(0,0,1200,200);
      const mask=brush.createImageData(1200,200);
      for (const [x,y,ex,ey,r] of trails) {
        for (let i=-r*2;i<=ex-x+5;i++) {
          const v=clamp(i/(ex-x));
          const center=round(y+(ey-y)*v);
          const radius=r*(1-v*.62)+2;
          for(let k=-round(radius*1.9);k<=round(radius*1.9);k++) {
            const row=center+k;
            if(row<0 || row>=200) continue;
            const alpha=clamp(2-Math.hypot(k,min(0,i,ex-x-i))/radius);
            if(!alpha) continue;
            const a=4*(1200*abs(row-round(radius*2.7))+x+i);
            const b=4*(1200*(row+round(radius*2.7))+x+i);
            const offset=4*(1200*row+x+i);
            const blend=clamp(.5+.4*k/radius);
            for(let j=0;j<3;j++) mask.data[offset+j]=min(255,
              original.data[a+j]*(1-blend)+original.data[b+j]*blend);
            // Sampling below the rightmost meteor would copy the beacon.
            if(x===998) for(let c=0;c<3;c++) mask.data[offset+c]=original.data[4*(1200*row+x+i+82)+c];
            mask.data[offset+3]=255*alpha;
          }
        }
      }
      brush.clearRect(0,0,1200,400);
      brush.putImageData(mask,0,0);
      sky=layer;
      lanternMask=beamMask(image);
    } catch {
      if(art) art.source=null;
      else skySource=null;
    } // the original panorama is still a complete fallback
  }
  // The key art has a warm, elongated nucleus and a broken rose-gold tail.
  // Rasterize the light profile once, then reveal the growing trail in flight.
  // The same curvature controls both the cached light profile and the flight.
  const goldFlight={slope:.271, profile:.563, bend:.103/144};
  const iceFlight={slope:.55, profile:.68, bend:.037/144};
  function meteorLight(warm) {
    const flight=warm ? goldFlight : iceFlight;
    const atlas=document.createElement('canvas');
    atlas.width=384;atlas.height=236;
    const ctx=atlas.getContext('2d');
    const pixels=ctx.createImageData(atlas.width,atlas.height);
    const exp=Math.exp;
    for(let i=0;i<atlas.width;i++){
      const x=i/2-24;
      const t=clamp(x/144);
      const decay=(1-t)**.85;
      const grit=sin(x*2.83)*sin(x*.73);
      const y0=94-x*(flight.profile-flight.bend*x)+grit*t*.56;
      const r=warm?1.21:.98;
      const radius=r*(1-.84*t)+1.36*exp(-((x-5)**2)/60)+grit*.14;
      for(let j=0;j<atlas.height;j++) {
        const y=j/2-y0;
        const d=Math.hypot(y,min(0,x)*1.24);
        const hot=exp(-((x-5)**2)/290);
        const body=clamp(radius+.38-d)*decay*clamp(1.55-t+grit*t);
        const core=clamp(radius-.14-d)*decay**2;
        const edge=exp(-d*d/(radius*radius*3.7))*decay**2;
        const halo=exp(-d*d/89)*decay**3;
        const bloom=exp(-d*d/196)*hot;
        const white=core*(1.05+.6*hot);
        const k=(j*atlas.width+i)*4;
        if(warm){
          pixels.data[k]=321*body+100*edge+28*halo+45*bloom;
          pixels.data[k+1]=(209-24*t)*body+101*white+34*edge+12*halo+21*bloom;
          pixels.data[k+2]=(33+169*t)*body+122*white+13*edge+23*halo+24*bloom;
        }else{
          pixels.data[k]=198*body+72*white+42*edge+14*halo;
          pixels.data[k+1]=158*body+95*white+21*edge+8*halo;
          pixels.data[k+2]=244*body+104*edge+36*halo+24*bloom;
        }
        // Encode intensity as alpha so that unlit pixels are
        // transparent, including when compositing over the CSS panorama.
        const alpha=Math.max(pixels.data[k],pixels.data[k+1],pixels.data[k+2]);
        if(alpha){
          for(let c=0;c<3;c++) pixels.data[k+c]*=255/alpha;
          pixels.data[k+3]=alpha;
        }
      }
    }
    ctx.putImageData(pixels,0,0);
    return atlas;
  }
  const meteorLights=new Map();
  function meteor(x,y,age,duration,length,gold) {
    const p=age/duration;
    if(p<0 || p>=1) return;
    if(!meteorLights.has(gold)) meteorLights.set(gold,meteorLight(gold));
    const atlas=meteorLights.get(gold);
    const flight=gold ? goldFlight : iceFlight;
    const size=length/191;
    // Ease the horizontal speed slightly as the arc steepens. Fade before
    // the descending end reaches the headline.
    const distance=length*1.35*p*(1+.065*(1-p));
    const curvature=flight.bend/size;
    const u=x-distance, v=y+distance*(flight.slope+curvature*distance);
    const tangent=flight.slope+2*curvature*distance;
    const shear=flight.profile-tangent;
    const alpha=clamp(p*7)*clamp((1-p)*5.8);
    const width=min(atlas.width,round(48+distance*2/size));
    pen.save();
    // Center the shear on the moving head. At offset h behind the head the
    // tail stays on y(d-h) = y(d) - tangent*h + curvature*h² for every frame.
    pen.transform(1,shear,0,1,0,-shear*u);
    pen.imageSmoothingEnabled=true;
    pen.globalAlpha=alpha;
    pen.drawImage(atlas,0,0,width,atlas.height,u-24*size,v-94*size,width*size/2,atlas.height*size/2);
    pen.restore();

    // Embers stay where the head shed them and cool as it moves away.
    for(let n=0;n<27;n++){
      const at=length*(n+.35*sin(n*17))*.05;
      const f=(distance-at)/(132*size);
      if(f<=0 || f>=1) continue;
      const py=y+at*(flight.slope+curvature*at);
      const brightness=alpha*sin(PI*f)*(.35+.35*sin(n*4+age*11));
      pixel(x-at,py+sin(n*13)*f*3,1,1,gold?'#ffc483':'#a497ff',brightness);
    }
  }
  // Read the colour of the artwork once at load time. All masks use the
  // same design coordinates as the animation, including on high-DPI screens.
  function sampleArt(image,x,y,w,h,density=2) {
    const layer=document.createElement('canvas');
    layer.width=w*density;layer.height=h*density;
    const ctx=layer.getContext('2d');
    const s=image.naturalWidth/1200;
    ctx.drawImage(image,x*s,y*s,w*s,h*s,0,0,layer.width,layer.height);
    return ctx;
  }

  // Reconstruct continuous night sky through the beam, with a feather
  // extending beyond BOTH bright edges. Colour-based cutouts alone leave
  // a dark triangle and an orange fringe when the optic turns away.
  function beamMask(image) {
    // Leave a sampling margin beyond the window, even at the right edge.
    const ctx=sampleArt(image,912,12,220,104);
    const {width,height}=ctx.canvas, stride=5*width;
    const frame=ctx.getImageData(0,0,width,height), data=frame.data;
    // Keep the faint stars already within the light cone. A local contrast
    // measurement on both axes separates point sources from the warm edges.
    const blue=new Uint8Array(width*height);
    for(let j=0;j<blue.length;j++) blue[j]=data[4*j+2];
    const smooth=v=>{const a=clamp(v);return a*a*(3-2*a)};
    for(let i=0;i<data.length;i+=4){
      const j=i/4, col=j%width;
      const x=912+col/2,y=12+floor(j/width)/2;
      const dx=1127-x;
      const top=57-dx*.19,bottom=70.5+dx*.267;
      const feather=15+4*clamp(dx/55);
      const edge=min(y-top,bottom-y);
      const sky=smooth((edge+feather+1)/feather)*smooth((x-913)/58);
      // Keep the silhouette of the hair and ribbon and the lamp railing.
      const fringe=46+.38*(x-915)+.007*(x-915)**2;
      const hair=smooth((fringe-y)/6);
      const bow=smooth(max(97-y,x-999.5)/1.5);
      // Follow the eave, window jamb and sloping rail. The last few
      // pixels of the painted beam reach all the way to the glass.
      const jamb=1128.5-4*smooth((56-y)/2);
      const rail=69+max(0,1126-x)*.48;
      const railFade=1+5*smooth((y-74)/6);
      const railing=smooth((y-rail+1)/1.2)*smooth(1+(x-1118)/railFade);
      const tower=smooth((jamb-x)/.9)*(1-railing);
      const alpha=sky*hair*bow*tower;
      const violet=clamp((1010-x)/110);
      const haze=clamp((y-16)/85);
      if(alpha===0 || j<stride || j>=blue.length-stride || col>=width-5 || col<5){
        data[i+3]=0;
        continue;
      }
      const background=max((blue[j-5]+blue[j+5])*.5,(blue[j-stride]+blue[j+stride])*.5);
      const star=clamp((blue[j]-background-6)/108)*smooth((dx-7)/26)*
        smooth((y-29)/6)*smooth((fringe-y-7)/7);
      const mist=sin(.063*x+.081*y)+cos(.033*x-.047*y)+sin(.11*x-.14*y)*.35;
      // The lantern still illuminates the haze when the beam turns away.
      // Match the warm spill above and below it in the cached sky layer.
      const r2=(x-1129)**2+(y-62)**2;
      const spill=122*Math.exp(-r2/210)+18*Math.exp(-r2/680);
      data[i]=5+6*haze+7*violet+mist+179*star+spill;
      data[i+1]=7+6*haze+4*violet+.7*mist+169*star+.44*spill;
      data[i+2]=62+17*haze+13*violet+2*mist+222*star+.14*spill;
      data[i+3]=255*alpha;
    }
    ctx.putImageData(frame,0,0);
    return ctx.canvas;
  }
  // These stars stay fixed as the lens rotates. Use the same sky positions
  // for the dim dust, coloured pinpoints and occasional bright twinkles.
  const beaconStars=[
    [954,37,1],[960,54,0],[966,42,0],[973,49,1],[979,44,0],
    [990,72,2],[984,56,0],[991,79,0],[993,49,0],[995,83,1],
    [1004,61,0],[1008,55,1],[1011,93,0],[1015,48,0],[1018,68,1],
    [1021,71,0],[1024,85,0],[1027,38,1],[1030,58,0],[1032,75,1],
    [1035,46,0],[1039,63,0],[1043,79,0],[1043,49,2],[1050,66,0],
    [1053,73,1],[1057,75,0],[1060,57,0],[1064,42,1],[1081,71,2],
    [1073,67,0],[1074,78,0],[1079,48,0],[1084,61,1],[1089,69,0],
    [1092,53,0],[1097,73,1],[1101,62,0],[1109,58,0]
  ];
  const starTints=['#8685eb','#c6bcff','#fff7ff'];
  const starStrength=[.49,.85,1];
  function beacon() {
    const phase=seconds*.95+.25, facing=max(0,cos(phase));
    const flare=pulse(phase)**14;
    if(lanternMask){
      pen.save();
      pen.imageSmoothingEnabled=true;
      pen.globalAlpha=1-facing**1.45;
      pen.drawImage(lanternMask,912,12,lanternMask.width/2,lanternMask.height/2);
      pen.restore();
    }
    const visibility=1-.9*facing**1.45;
    for(const [x,y,size] of beaconStars){
      const twinkle=pulse(x+y+seconds*(1+.65*sin(x)));
      const a=visibility*(.68+.32*twinkle);
      if(size===2) glow(x+.5,y+.5,2.7+.6*sin(x),'#908dff',a*.38);
      pixel(x,y,1,1,starTints[size],a*starStrength[size]);
    }
    glow(1137,63,33,'#ffc563',.13+flare*.18);
    glow(1145,62,48,'#ffbd42',.14+flare*.38+facing*.12);
    glow(1145,62,18,'#fffdd5',.21+.72*flare);
  }
  function reflection(x,y,h,color,strength) {
    for(let i=0;i<18;i++){
      const wave=i*5.3+seconds*3.8+x;
      const depth=i/18;
      const w=2+round((3+depth*12)*pulse(wave));
      pixel(x-w/2+sin(wave*.45)*(2+depth*5),y+depth*h,w,i%4?1:2,color,
        strength*(.15+.83*pulse(wave*1.4))*(1-depth*.6));
    }
  }
  const harborLights=[[1064,187,21],[1016,229,15],[1109,189,21],[744,246,20],
    [623,262,15],[551,266,15],[722,306,12],[657,278,11],[1159,119,9]];
  const waterLights=[[473,310,41],[513,312,55],[551,319,51],[576,322,62],[590,323,56],
    [633,323,59],[659,339,35],[717,350,18],[170,301,88],[213,296,90]];
  function night() {
    const t=seconds;
    if(sky){pen.globalAlpha=1;pen.drawImage(sky,0,0);}
    beacon();
    for(const p of flakes) {
      const x=p.x*1200,y=p.y*269;
      if(y>282-x*.085 || (x>835 && y>35)) continue;
      const a=pulse(p.phase+t*(1+p.z*2))**4;
      pixel(x,y,1,1,'#e6efff',.3+a);
      if(p.z>.81 && a>.12) {
        glow(x,y,6,'#ae94ff',a*.75);
        spark(x,y,round(2*a),'#fffaff',a);
      }
    }
    // Separate trajectories, sizes and intervals keep the sky from moving in lockstep.
    if(sky){
      meteor(750,30,(t+.8)%5.4,1.8,191,true);
      meteor(472,4,(t+.26)%4.3,1.59,122,false);
      meteor(710,0,(t+.24)%3.9,1.34,111,false);
      meteor(550,36,(t+.19)%6.1,1.73,132,false);
      meteor(778,132,(t+1.87)%4.82,1.32,92,false);
      meteor(835,64,(t+3.1)%4.6,1.28,133,false);
      meteor(609,32,(t+5.9)%8.1,1.52,170,false);
      meteor(1062,-4,(t+.14)%7.4,.74,56,false);
    }
    harborLights.forEach(([x,y,r],i)=>lamp(x,y,r,i));
    waterLights.forEach(([x,y,h],i)=>reflection(x,y,h,i<8?'#ffcf6a':'#d4acff',.88));
    for(const p of flakes){
      const x=p.x*460, y=295+p.y*104;
      pixel(x+sin(2*t+p.phase)*6,y,round(2+p.z*10),1,'#9cb6ff',.64*pulse(t*3+p.phase)**4);
    }
  }

  // Reconstruct only the parts of the sill and sky covered by steam.
  // Ranges run from window glass through the wood to the lip of each cup.
  const cups={
    rain:{x:826,y:256,w:45,h:60,base:314,
      bands:[[261,854,862],[269,849,866],[275,840,866],[282,838,862],
        [286,838,861],[291,840,861],[293,840,861],[296,833,861],
        [299,832,861],[303,831,858],[307,830,852],[312,830,849],[313.9,830,848]]},
    snow:{x:753,y:122,w:57,h:68,base:189,
      bands:[[123,788,808],[137,786,809],[138,769,809],[147,767,809],
        [148,754,798],[166,754,801],[170,767,805],[177,781,805],[188.8,782,802]]}
  };
  function edges(bands,y) {
    for(let i=1;i<bands.length;i++){
      const [a,l,r]=bands[i-1], [b,u,v]=bands[i];
      if(y>=a && y<=b) {
        const f=(y-a)/(b-a);
        return [l+(u-l)*f,r+(v-r)*f];
      }
    }
  }
  function cupBackdrop(image,mode) {
    const cup=cups[mode],winter=mode==='snow';
    const patch=document.createElement('canvas');
    patch.width=cup.w*3;patch.height=cup.h*3;
    const brush=patch.getContext('2d');
    const texture=document.createElement('canvas');
    texture.width=420;texture.height=270;
    const ctx=texture.getContext('2d');
    const ratio=image.naturalWidth/1200;
    const origin=cup.x-49;
    ctx.drawImage(image,origin*ratio,cup.y*ratio,140*ratio,90*ratio,0,0,420,270);
    const raw=ctx.getImageData(0,0,420,270).data;
    const output=brush.createImageData(patch.width,patch.height);
    for(let j=0;j<patch.height;j++) {
      const y=cup.y+j/3;
      const range=edges(cup.bands,y);
      if(!range) continue;
      const [l,r]=range;
      for(let i=0;i<patch.width;i++){
        const x=cup.x+i/3;
        const fade=clamp(min(x-l,r-x)*.62);
        if(!fade) continue;
        const dst=4*(j*patch.width+i);
        const pos=4*(j*420+i+147);
        if(winter) {
          // The blue sky darkens towards the post, the lower rim catches snow light.
          // Leave stars, the mountain and the wood outside the lilac vapor untouched.
          const depth=clamp((y-136)/54);
          const east=clamp((x-755)/55);
          const red=38-6*east+11*depth**2;
          output.data[dst]=red;
          output.data[dst+1]=40+36*depth**2-5*east*depth;
          output.data[dst+2]=159-7*east+26*depth**1.6;
          const edgeDistance=min(x-l,r-x,y-123);
          const cover=clamp((raw[pos]-red)/6);
          output.data[dst+3]=255*fade*max(cover,clamp(edgeDistance/4));
        }else{
          // Continue the sloping grain of the two rails, matching each highlight.
          const shift=y<288 ? 34 : 36;
          const row=j+round(shift*3*(.105+.02*clamp((y-287)/10)));
          const src=4*(row*420+round((x-shift-origin)*3));
          const strength=clamp((y-261)/8);
          const pale=clamp((raw[pos]-112)/58)*clamp((248-raw[pos])/20);
          const edge=clamp((y-282)*.45);
          for(let c=0;c<3;c++) {
            // Keep the reflections and vertical raindrops visible above the wood.
            const glass=raw[pos+c]-(c===0?68:32)*strength*pale;
            output.data[dst+c]=glass*(1-edge)+raw[src+c]*edge;
          }
          output.data[dst+3]=255*fade;
        }
      }
    }
    brush.putImageData(output,0,0);
    return patch;
  }
  // Trace a continuous plume on the pixel grid. Its narrow highlight
  // travels upwards, spreading into separate translucent wisps.
  const vapor=document.createElement('canvas');
  vapor.width=78;vapor.height=82;
  const vaporPen=vapor.getContext('2d');
  const density=new Float32Array(vapor.width*vapor.height);
  const ink=vaporPen.createImageData(vapor.width,vapor.height);
  function steam(mode) {
    const cup=cups[mode];
    if(!cup.patch || cup.ready!==cup.source) return;
    const winter=mode==='snow';
    pen.globalAlpha=1;
    pen.drawImage(cup.patch,cup.x,cup.y,cup.w,cup.h);
    density.fill(0);
    const t=seconds;
    const height=winter?65:52;
    const baseX=winter?794:838;
    for(let j=0;j<height;j++){
      const u=j/height;
      const phase=u*10-t*(winter?1.85:2.4);
      const curl=winter
        ? -20*expCurve(u,.48,.215)+5*expCurve(u,.84,.14)
        : 11*clamp((u-.15)*3.3)+3*u*sin(phase);
      const drift=curl+(1+u*4)*sin(phase)+u*2.3*cos(phase*2.1+t*.47);
      const radius=(winter?5.3:4.1)*(1+1.08*u+.22*sin(phase*2.6));
      const center=39+(winter?min(15-radius,drift):drift);
      const opacity=(winter ? .62 : .68)*(1-.42*u)*clamp((1-u)*3.2);
      const split=clamp((u-.17)*3.6);
      for(let i=max(0,floor(center-radius*2));i<min(78,center+radius*2);i++){
        const d=(i-center)/radius;
        const body=clamp(1-d*d);
        const thread=clamp(1-((d-.42*sin(phase*1.7))/.56)**2);
        const wisp=clamp(1-((d+split*(.93+.39*cos(phase*1.3)))/.48)**2);
        density[(77-j)*78+i]=opacity*(.67*body+.42*thread+.46*wisp*split);
      }
    }
    for(let k=0;k<density.length;k++){
      const a=density[k];
      ink.data[4*k]=winter?245:255;
      ink.data[4*k+1]=winter?208:248;
      ink.data[4*k+2]=winter?255:236;
      ink.data[4*k+3]=round(a*15)*17;
    }
    vaporPen.putImageData(ink,0,0);
    pen.drawImage(vapor,baseX-39,cup.base-78);
  }
  function expCurve(x,center,width) {
    return Math.exp(-(((x-center)/width)**2));
  }
  function windowDrop(x,y,height,phase) {
    const t=unit(phase);
    const d=height*t*t*(.94+.06*sin(t*12));
    const opacity=sin(t*PI);
    const u=x+.85*sin(t*8+phase);
    const tip=y+d;
    const alpha=opacity*glass(u,tip);
    if(!alpha) return;
    pixel(u,tip-min(d,22),1,round(min(d,22)),'#e5ffff',alpha*.25);
    pixel(u-1,tip,3,4,'#397b94',alpha*.36);
    pixel(u,tip+1,1,2,'#ffffff',alpha*.86);
    pixel(u,tip+3,2,1,'#e7ffff',alpha*.74);
  }
  function glass(x,y) {
    // Window frame, trailing ivy, book and sloping sill.
    if(x<565) return clamp(min(565-x,321+28*sin(x*.006)-y)/19);
    return clamp(min(x-700,929-x,290-(x-700)*.11-y,
      max(868-x,233-y),y-(x-878)*.26)/9);
  }
  function cafe() {
    const t=seconds;
    for(const p of flakes) {
      const x=p.x*945, y=unit(p.y+t*(.46+p.z*.64))*435-25;
      const length=round(4+p.z*12);
      const a=glass(x,y+length);
      if(a) pixel(x,y,1,length,'#f6ffff',a*(.16+p.z*.45));
    }
    for(let i=0;i<28;i++){
      const p=flakes[i];
      windowDrop(706+219*p.x,12+p.y*127,82+p.z*22,p.phase+t*(.11+.12*p.z));
    }
    lamp(1089,57,45,1);lamp(1159,82,35,2);
    lamp(858,207,12,4);lamp(818,164,10,7);
    reflection(855,222,44,'#fff3b0',.58);
    reflection(819,241,37,'#ffe28b',.55);
    glow(886,339,23,'#ffc451',.2+.24*pulse(2*t));
    steam('rain');
    // A few bright drips fall from the overhanging ivy.
    for(const [x,y] of [[595,237],[627,218],[650,180],[783,84]]){
      const p=unit(t*.35+x*.83);
      const offset=max(0,p-.63)**2*550;
      const a=clamp(min(p,1-p)*10);
      pixel(x,y+offset,2,round(1+4*p),'#f1ffff',a*.87);
      pixel(x-1,y+offset+2,1,2,'#b8faff',a*.72);
    }
  }
  const village=[[401,366],[421,366],[451,366],[475,330],[506,330],[576,303],[601,340],[627,340],[642,340]];
  function flake(x,y,size,a) {
    pixel(x,y,size,size,'#fffaff',a);
    if(size>=3) {
      pixel(x-1,y+1,size+2,1,'#ecfaff',a*.54);
      pixel(x+1,y-1,1,size+2,'#ecfaff',a*.54);
    }
  }
  function winter() {
    const t=seconds;
    glow(744,69,80,'#ffa743',.24+.2*pulse(1.6*t));
    lamp(744,69,45,0);lamp(1070,105,20,2);
    village.forEach(([x,y],i)=>lamp(x,y,12,i));
    const headlight=.42+.41*pulse(1.7*t);
    for(const x of [1137,1197]){
      glow(x,186,36,'#ff9d3a',headlight);
      glow(x,186,17,'#fff7c9',headlight);
      glow(x,186,6,'#fffaf4',headlight);
    }
    reflection(1105,272,65,'#ffdf9f',headlight);
    steam('snow');
    for(const p of flakes){
      const u=unit(p.y+t*(.034+.096*p.z));
      const y=u*415-8;
      const x=unit(p.x-t*(.009+.013*p.z))*1230-15+15*sin(t*1.2+u*5+p.phase);
      const background=clamp(max(728-x,x-1040)/24);
      const face=clamp((Math.hypot(x-885,y-133)-66)/34);
      const a=(.48+.44*pulse(p.phase+t*1.5))*(p.z<.64?background:face);
      if(a) flake(x,y,p.z>.91?3:p.z>.54?2:1,a);
    }
  }
  function petal(x,y,angle,z,a) {
    // Rotate a folded petal about its stem. Edge-on petals narrow to a sliver.
    const length=z>.82?10:z>.44?7:4;
    const dx=cos(angle*.67),dy=sin(angle*.67);
    const thickness=.5+abs(sin(angle))*length*.22;
    for(let i=0;i<length;i++){
      const u=i/length;
      const half=round(thickness*sin(PI*u)**.67);
      const px=x+i*dx,py=y+i*dy;
      for(let j=-half;j<=half;j++){
        if(i===length-1 && !j) continue;
        const tint=j===half?'#ee7996':j<0?'#fff1f6':'#ffbdcf';
        pixel(px-j*dy,py+j*dx,2,2,tint,a);
      }
    }
  }
  function gull(x,y,span,phase,a) {
    const beat=sin(phase)*(.18+.34*pulse(phase*.32));
    for(let k=-span;k<=span;k++){
      const u=abs(k)/span;
      const h=2.6*sin(PI*u)+span*beat*u**1.35;
      pixel(x+k,y-h+1,1,2,'#376195',a*.8);
      pixel(x+k,y-h,1,u>.68?1:2,'#fffffa',a);
    }
    pixel(x-2,y,4,2,'#fffbde',a);
  }
  function butterfly(x,y,phase,color,a=1) {
    const wing=.16+.84*abs(sin(phase*7+.42*sin(phase*3)));
    for(const n of [-1,1]){
      for(let i=1;i<=6;i++){
        const u=i/6, dx=round(wing*i);
        const top=round(y-2-4*u+2*u**6);
        const h=round(2+3*sin(PI*u));
        pixel(x+n*dx,top,1,h,'#834246',a*.84);
        if(i<6) pixel(x+n*dx,top+1,1,h-1,color,a);
        if(i<5) pixel(x+n*dx,y,1,round(3-u*2),color,a*.91);
      }
      pixel(x+n*round(wing*4),y-3,1,2,'#fffde9',a);
    }
    pixel(x,y-2,1,5,'#60323b',a);
  }
  function coast(sunset) {
    const t=seconds;
    const light=sunset?'#ffedb6':'#ffffff';
    const x0=sunset?131:124;
    glow(x0,264,67,sunset?'#ffe571':'#ffffce',.16+.18*sin(t*1.4));
    for (const p of flakes) {
      const y=277+p.y*79;
      const x=10+p.x*(y>311?397:460)+sin(t*1.5+p.phase)*5;
      const sea=clamp(min(max(abs(x-244)-18,y-310),max(320-y,x-127))/8);
      const a=pulse(t*(2+p.z*3)+p.phase)**4*sea;
      pixel(x,y,round(2+8*p.z),1,light,a*.9);
      if(p.z>.83 && a>.6) pixel(x+2,y-1,3,2,light,a*.78);
    }
    for(let i=-2;i<=2;i++) reflection(x0+i*11,276+abs(i)*3,66-abs(i)*8,light,.82);
    // Wavelets break at the waterline, then dissolve as they recede.
    for(const [x,y,w,slope] of [[415,313,79,-.03],[471,328,103,.19]]){
      for(let n=0;n<30;n++){
        const f=n/30, u=unit(f*1.38+.32*t+.31*sin(n*7));
        const a=sin(PI*u)**2;
        pixel(x+w*f-4*u,y+w*slope*f+sin(n*4)+u*5,2+round(4*a),1,'#fff9ef',a*.84);
      }
    }
    if(sunset){
      for(const [x,y] of [[640,268],[687,259],[674,304],[726,281],[745,281],[694,305]]) lamp(x,y,10,x);
      for(let i=0;i<94;i++){
        const p=flakes[i],wind=sin(.87*t+p.phase);
        const y=unit(p.y+t*(.036+p.z*.075))*426-13;
        const x=unit(p.x-t*(.026+.036*p.z))*1260-30+24*wind;
        const clear=clamp((Math.hypot(x-866,y-126)-53)/30);
        petal(x,y+sin(t*2+p.phase)*8,t*(2+p.z)+p.phase,p.z,clear*(.63+.33*p.z));
      }
    }else{
      // Stagger the wingbeats; the flock glides over the water and clouds.
      const x=745-unit(t/22+.13)*821;
      for(let i=0;i<4;i++){
        const phase=t*(3.6+i*.12)+i*1.45;
        const u=x-i*29+6*sin(t*.64+i);
        const y=53+11*sin(.77*t+i*.6)+i*9+1.4*cos(phase);
        gull(u,y,11-i,phase,clamp((657-u)/60));
      }
      butterfly(1112+42*sin(.96*t),224+29*cos(t*.8)+7*sin(3*t),t,'#fff28d');
      butterfly(499+58*sin(t*.56),325+21*cos(t*1.2)+9*sin(2*t),t+.7,'#ffb239');
      butterfly(359+36*cos(t*.9),335+14*sin(t*2.4),t+1.3,'#fffcd7');
    }
  }
  // Additional panoramas use the same 1200 x 400 design grid as the coast.
  function firefly(x,y,z,light) {
    glow(x,y,6+z*9,'#d3ff41',.56*light);
    glow(x,y,4,'#fff456',light);
    pixel(x-1,y-1,z>.55?3:2,2,'#ffffbf',light);
  }
  function forest() {
    const t=seconds;
    // Each ledge has its own lip, drop and splash pool. The trajectories
    // bend away from the ledge, then accelerate almost vertically.
    for(const [x,y,w,h,bend] of [[733,112,36,54,16],[669,173,49,85,13],
      [650,271,30,17,5],[621,298,27,24,9],[685,305,6,18,2]]){
      for(let i=0;i<24;i++){
        const p=flakes[i], u=unit(p.y+t*(.83+.47*p.z)*91/h);
        const dx=x+p.x*w-bend*(1-(1-u)**3);
        const v=u*(.42+.58*u), length=round(2+(3+4*p.z)*u);
        pixel(dx,y+v*(h-length),1,length,'#dbffff',.65*sin(PI*u));
        const spray=unit(t*1.64+p.phase);
        if(i%2===0) pixel(x-bend+p.x*w+(i%3-1)*spray*6,
          y+h-4*spray*(1-spray)*(2+5*p.z),2,1,'#f2ffff',.8*sin(PI*spray));
      }
    }
    reflection(683,328,55,'#adffb8',.8);
    reflection(620,326,42,'#82ffff',.7);
    for(let i=0;i<42;i++){
      const p=flakes[i], x=55+p.x*740+32*sin(t*.69+p.phase), y=125+p.y*185+17*cos(t+p.phase);
      firefly(x,y,p.z,pulse(p.phase+t*(1.1+p.z))**3);
    }
    const light=.4+.6*pulse(t*2.1);
    glow(837,221,43,'#f6ff75',light*.5);
    glow(837,220,8,'#fffeb7',light*.57);
    for(const [x,y] of [[336,357],[1132,300],[1185,230]]) glow(x,y,18,'#63faff',.37*pulse(x+t));
  }

  // Keep the hand-drawn leaf tips, serrated edges and veins from the three
  // leaves on the open peach sky. Sample once rather than on every frame.
  function mapleArt(image){
    return [[423,125,36,32],[344,174,31,23],[514,85,24,18]].map(([x,y,w,h])=>{
      const ctx=sampleArt(image,x,y,w,h);
      const leaf=ctx.getImageData(0,0,2*w,2*h), data=leaf.data;
      const sky=document.createElement('canvas');
      sky.width=2*w; sky.height=2*h;
      const bg=sky.getContext('2d'), patch=bg.createImageData(2*w,2*h);
      for(let j=0;j<2*h;j++)for(let i=0;i<2*w;i++){
        const offset=4*(j*2*w+i);
        const start=8*j*w,end=start+8*w-4;
        const v=i/(2*w-1);
        const contrast=data[start+1]*(1-v)+data[end+1]*v-data[offset+1];
        const alpha=clamp((contrast-12)/122);
        for(let c=0;c<3;c++){
          const back=data[start+c]*(1-v)+data[end+c]*v;
          patch.data[offset+c]=back;
          data[offset+c]=back+(data[offset+c]-back)/max(.38,alpha);
        }
        patch.data[offset+3]=255*clamp(min(i,j,2*w-1-i,2*h-1-j)/3);
        data[offset+3]=255*alpha;
      }
      bg.putImageData(patch,0,0);
      ctx.putImageData(leaf,0,0);
      return {x,y,w,h,sky,leaf:ctx.canvas};
    });
  }
  function mapleLeaf(x,y,angle,z,a) {
    const art=plates.maple.layer;
    if(!art||a<=.01) return;
    const {leaf,w,h}=art[z>.58?0:z>.25?1:2];
    const scale=.55+.42*z, roll=sin(angle+.38*sin(angle*1.8));
    pen.save();
    pen.translate(x,y);
    pen.rotate(angle*.41+.76*sin(angle*.91));
    pen.transform(scale,scale*.16*roll,0,scale*(1-.61*roll**4),0,0);
    pen.globalAlpha=clamp(a*(1-.14*roll*roll));
    pen.imageSmoothingEnabled=true;
    pen.drawImage(leaf,-w/2,-h/2,w,h);
    pen.restore();
  }
  function maple() {
    const t=seconds;
    if(plates.maple.layer){
      for(const {x,y,w,h,sky} of plates.maple.layer) pen.drawImage(sky,x,y,w,h);
    }
    for(const [x,y] of [[403,274],[651,218],[734,217],[755,263]]) lamp(x,y,15,x);
    for(const x of [65,406,555,623,677,717])reflection(x,x<100?297:353,45,'#ffe191',.73);
    for(let i=0;i<26;i++){
      const p=flakes[i],z=(i%7+.5)/7;
      const u=unit(i*.381966+p.y*.072+t*(.054+.047*z));
      const swing=p.phase+t*(1.5+.54*z);
      const gust=sin(t*.79+u*2);
      const x=unit(i*.236068+.39-t*(.026+.018*z))*1340-68+
        (18+23*z)*sin(swing)+27*gust;
      const y=u*458-30+9*cos(swing*2)+6*sin(swing*.8);
      const angle=p.phase+t*(.95+1.25*p.x)+.46*gust;
      const face=clamp((Math.hypot(x-911,y-132)-82)/39);
      const title=clamp(max((x-510)/80,(abs(y-192)-76)/62));
      mapleLeaf(x,y,angle,z,face*(.64+.36*z)*(.39+.61*title));
    }
    // A staggered group released from the overhanging branch stays in the
    // narrow phone crop. Let the leaves flutter just above the water.
    for(let i=0;i<5;i++){
      const u=unit(t*.091+i/5),phase=turn*u*2.4+i*4;
      const x=734-220*u+32*sin(phase)+23*sin(i*6.9);
      const landing=371+6*cos(i);
      const y=14+(landing-14)*u+10*cos(phase*2)*(1-u);
      const a=clamp(u*9);
      mapleLeaf(x,y,phase*.65,.72+.23*cos(i),a);
      // Continue the same leaf on the water after impact, at its actual
      // landing position. Only the near half of each ripple catches light.
      const age=u*5.45;
      if(age<1){
        const hit=514+32*sin(turn*2.4+i*4)+23*sin(i*6.9);
        const drift=hit+age*11;
        pen.save();
        pen.translate(drift,landing+sin(age*6)*1.4);
        pen.scale(1,.25);
        mapleLeaf(0,0,(turn*2.4+i*4)*.65,.72+.23*cos(i),1-age);
        pen.restore();
        for(let j=0;j<36;j++){
          const angle=j*turn/36;
          pixel(hit+27*age*cos(angle),landing+5*age*sin(angle),2,1,
            '#fff4c1',(.26+.23*sin(angle))*(1-age));
        }
      }
    }
  }

  // Colour pairs for the outer peony, delayed middle ring and bright pistil.
  const shells=[
    ['#ff457b','#ff8eae','#ffb448','#fff1ad'],
    ['#508aff','#59ebff','#a899ff','#e7ffff'],
    ['#9d66ff','#ff84df','#72efff','#fff2ff'],
    ['#ff7325','#ffca52','#ff6579','#fff6b5']
  ];
  function burst(x,y,age,r,colors) {
    if(age<0 || age>=1.52) return;
    const flash=clamp(1-age*1.7);
    glow(x,y,r*1.38,colors[0],.38*clamp(1.34-age));
    glow(x,y,r*.6,colors[2],.73*flash);
    glow(x,y,r*.23,'#fff8cb',.94*flash);
    glow(x,y,6,'#ffffec',flash);
    for(let ring=0;ring<3;ring++){
      const radius=r*[1,.71,.38][ring];
      const count=round(9+radius*.4);
      const duration=1.42-.16*ring;
      const elapsed=age-ring*.105;
      if(elapsed<0||elapsed>duration) continue;
      const drag=3.8+ring*.4;
      const extent=1-Math.exp(-elapsed*drag);
      const start=max(0,elapsed-.78+.08*ring);
      const base=1-Math.exp(-start*drag);
      // Uniform distance sampling keeps the fast section of a trail solid.
      const steps=max(3,round(radius*(extent-base)));
      for(let i=0;i<count;i++){
        const p=flakes[i+ring*47],theta=turn*(i+p.z*.34)/count+ring*.78;
        const fade=clamp((duration-.29*p.y-elapsed)*3.8);
        if(fade<=0) continue;
        const vx=cos(theta)*radius*(.91+.11*p.x);
        const vy=sin(theta)*radius*(.87+.09*p.x);
        const color=ring===0?colors[i%3===0?1:0]:colors[ring+1];
        const glint=pulse(p.phase+elapsed*15);
        const fall=radius*(.031+.022*p.z);
        for(let j=0;j<=steps;j++){
          const f=j/steps, d=extent+(base-extent)*f;
          // Recover the flight time for each point along the fading trail.
          const time=-Math.log(1-d)/drag;
          const u=x+d*vx,v=y+d*vy+fall*time*time;
          const strength=fade*(1-.68*f)*(.81+.19*glint);
          if(!j) glow(u,v,2.4+r*.037,color,(.32+.21*glint)*fade);
          const size=radius>34 && f<.7?2:1;
          pixel(u,v,size,size,j<2?'#fffbe8':f>.75?colors[3]:color,strength);
          if(j%6===1)pixel(u+sin(i+j)*3,v+cos(i*j)*3,1,1,'#ffe8bb',strength*glint);
        }
        // Short-lived coloured tips break into tiny gold pinpricks.
        if(elapsed>.42 && !ring){
          const k=elapsed-.42;
          for(let n=-1;n<=1;n+=2){
            const a=theta+n*(.35+p.x), spread=radius*(.06+p.y*.12)*k;
            const u=x+extent*vx+spread*cos(a);
            const v=y+extent*vy+spread*sin(a)+fall*elapsed*elapsed;
            pixel(u,v,2,1,colors[3],fade*glint);
          }
        }
      }
    }
  }
  function rocket(x,y,phase,r,colors) {
    const color=colors[0];
    if(phase<0 || phase>=2.35) return;
    // Anchor the fading tail to the path of its own rising shell.
    const from=222+sin(x)*7;
    const drift=16*sin(x*.73);
    const trail=clamp((1.16-phase)/.46);
    if(trail>0){
      for(let i=0;i<=125;i++){
        const u=i/125, age=phase-.7*u;
        if(age<0||age>.55) continue;
        const v=y+(from-y)*(1-u)**1.43;
        const dx=x+drift*(1-u)+3*sin(PI*u);
        const a=trail*(1-age/.55)**1.65*clamp(u*9);
        pixel(dx,v,1,2,age<.064?'#fffac7':color,a);
        if(i%5===0) pixel(dx+sin(i)*2,v+age*5,1,1,'#ffbb70',a*.81);
        if(age<.0056 && phase<.7){
          glow(dx,v,5,color,.52*a);
          pixel(dx-1,v,2,3,'#fffadd',a);
        }
      }
    }
    if(phase>=.7) burst(x,y,phase-.7,r,colors);
    reflection(x,360,40,color,.74*clamp(1-abs(phase-1.2))*clamp((phase-.6)/.24));
  }
  function festival() {
    const t=seconds;
    if(plates.festival.layer){
      pen.drawImage(plates.festival.layer,0,0);
      const swap=floor((t+.7)/4)%2;
      rocket(704,101,(t+.7)%4,101,shells[swap?2:0]);
      rocket(589,65,(t+.14)%4,43,shells[1]);
      rocket(558,69,(t+2.58)%4,57,shells[2]);
      rocket(712,94,(t+2.18)%4,78,shells[3]);
    }else glow(693,92,59,'#ff926c',.5*pulse(3*t));
    for(const [x,y,r] of [[1182,77,32],[1144,129,25],[1094,165,17],[1066,194,14],[1083,257,12],[612,303,11],[562,309,9],[377,322,10]])
      lamp(x,y,r,x,'#ff815e');
    for(const x of [169,222,287,379,455,484,560,610,703])
      reflection(x,x<500?341:360,42,'#ffbb68',.85);
  }

  // Paint the fabric once on a small pixel grid. The wooden spars project
  // beyond the edges of the tapered canvas and meet under the axle cap.
  function makeSail() {
    const strip=document.createElement('canvas');
    strip.width=96;strip.height=26;
    const g=strip.getContext('2d');
    function block(x,y,w,h,color){g.fillStyle=color;g.fillRect(x,y,w,h);}
    block(0,2,95,5,'#754330');block(0,2,94,3,'#d99052');block(3,2,90,1,'#ffdb8a');
    // Leave a length of bare timber and a binding at each blade root.
    block(0,1,13,7,'#60333a');block(0,2,13,4,'#bb703f');
    block(0,2,13,1,'#ffca72');block(11,1,2,7,'#713b32');block(11,2,1,3,'#ffe1a1');
    for(let x=17;x<=92;x++){
      const span=7+round((x-17)*.14);
      const seam=(x-17)%15;
      block(x,7,1,span,'#895035');
      block(x,6,1,span,seam===0?'#be7847':seam<3?'#edba77':seam<10?'#fff5ce':'#ffdea0');
      block(x,6,1,1,'#dda15e');
      block(x,span+4,1,1,'#fff0b1');
      if(seam===0){
        block(x,1,2,span+8,'#aa6439');
        block(x,1,1,span+7,'#ffe19e');
      }
    }
    block(92,1,2,24,'#83462c');block(92,1,1,23,'#ffd388');
    return strip;
  }
  // Brass end cap seen obliquely, with a recessed iron pin. Build it on
  // the same half-pixel grid as the high-density rotor, with fixed sunlight.
  function makeHub(){
    const cap=document.createElement('canvas');
    cap.width=40;cap.height=40;
    const g=cap.getContext('2d');
    function oval(cx,cy,rx,ry,color){
      g.fillStyle=color;
      for(let y=-ry;y<=ry;y++){
        const w=round(rx*Math.sqrt(1-(y/(ry+.35))**2));
        g.fillRect(cx-w,cy+y,2*w+1,1);
      }
    }
    oval(23,21,13,15,'#452434');
    oval(22,20,13,14,'#733b33');
    oval(21,18,13,12,'#a85c39');
    oval(17,19,13,15,'#653437');
    oval(17,19,11,13,'#c7763d');
    oval(16,17,11,12,'#ffca73');
    oval(14,15,8,9,'#ffdf93');
    oval(13,10,4,2,'#fff4c0');
    oval(17,19,6,7,'#9e562d');
    oval(17,20,5,6,'#442333');
    oval(16,19,4,4,'#845245');
    oval(15,17,2,2,'#edb16b');
    return cap;
  }
  let sail,hub;
  function windmill() {
    const t=seconds;
    if(plates.windmill.layer){
      pen.drawImage(plates.windmill.layer,0,0);
      sail??=makeSail();
      pen.save();
      pen.beginPath();
      pen.moveTo(569,0);pen.lineTo(750,0);pen.lineTo(750,185);
      pen.lineTo(706,172);pen.lineTo(659,162);pen.lineTo(619,146);
      pen.lineTo(605,137);pen.lineTo(588,133);pen.lineTo(576,123);pen.lineTo(569,121);
      pen.closePath();pen.clip();
      pen.translate(656,95);pen.scale(.81,.91);
      pen.rotate(-.91+t*.40+.12*sin(t*.73));
      for(let i=0;i<4;i++){
        pen.rotate(PI/2);
        pen.drawImage(sail,0,-4);
      }
      pen.restore();
      hub??=makeHub();
      pen.drawImage(hub,646,85,20,20);
    }
    for(let i=0;i<39;i++){
      const p=flakes[i],u=unit(p.x+t*(.086+p.z*.1));
      const x=1250*u-25,y=180+p.y*215+17*sin(t*2+p.phase);
      const visible=clamp(max(756-x,x-1052)/58)*clamp((y-185)/44);
      pixel(x,y,2+round(3*p.z),1,'#fff39a',visible*.67*pulse(p.phase+3*t));
    }
    // Two slipstreams begin behind the right-hand folds. Animate the
    // curvature and fade the tips without detaching the lines from the tail.
    for(let j=0;j<2;j++){
      const len=round((j?43:51)+6*sin(2.2*t+j));
      for(let i=0;i<len;i++){
        const u=i/len;
        const x=(j?522:535)+i;
        const y=(j?117:104)+u*(j?3:-5)+u*3*sin(u*4-t*2.6+j)+sin(PI*u)*3;
        const strength=(1-u)**1.3*(.65+.22*cos(u*5-3*t));
        pixel(x,y,1,1,'#fffefa',strength);
        if(!j && i<26)pixel(x,y+1,1,1,'#d1f5ff',strength*(1-i/26)*.68);
      }
    }
    butterfly(730+43*sin(t),310+19*cos(t*1.3)+4*sin(5*t),t,'#ffe73c');
    butterfly(1104+41*cos(.6*t),222+24*sin(t*1.2)+6*sin(4*t),t+.8,'#fffbe7');
  }
  function northernLights(image) {
    // Derive continuous alpha from the green curtains and the green part of
    // their reflection. No guessed polyline, rectangular rays or sky fill.
    return [[366,0,834,208],[272,302,400,98]].map(([x,y,w,h])=>{
      const ctx=sampleArt(image,x,y,w,h);
      const mask=ctx.getImageData(0,0,2*w,2*h), data=mask.data;
      for(let i=0;i<data.length;i+=4){
        const u=x+(i/4%(2*w))*.5, v=y+floor(i/(8*w))*.5;
        const r=data[i],g=data[i+1],b=data[i+2];
        const green=clamp(min(g-r-12,g-b*.75-9)/58);
        const edge=y===0 ? clamp((210-v)/35)*clamp((u-367)/32) :
          clamp((v-302)/14)*clamp((672-u)/24)*clamp((u-272)/34);
        data[i+3]=255*edge*green*clamp((g-34)/95);
      }
      ctx.putImageData(mask,0,0);
      const buffer=document.createElement('canvas');
      buffer.width=w*2;buffer.height=h*2;
      return {x,y,w,h,shape:ctx.canvas,brush:buffer.getContext('2d')};
    });
  }
  function curtain(band,time) {
    const {x,y,w,h,shape,brush}=band;
    const water=y>0;
    const gradient=brush.createLinearGradient(0,0,2*w,water?-60:102);
    for(let k=0;k<=80;k++){
      // Keep the reflected green band in phase with the sky.
      const u=x+k*w/80+(water?29:0);
      const phase=u*.029-time*.89+.86*sin(u*.014+time*.57);
      const wave=.72*sin(phase)+.28*sin(phase*2.63+time*.5);
      const alpha=(water ? .26 : .34)*abs(wave);
      const tint=wave>0?'148,255,220':'5,141,153';
      gradient.addColorStop(k/80,'rgba('+tint+','+alpha+')');
    }
    brush.globalCompositeOperation='copy';
    brush.drawImage(shape,0,0);
    brush.globalCompositeOperation='source-in';
    brush.fillStyle=gradient;
    brush.fillRect(0,0,w*2,h*2);
    pen.drawImage(brush.canvas,x,y,w,h);
  }
  function aurora() {
    const t=seconds;
    if(plates.aurora.layer){
      pen.save();
      pen.imageSmoothingEnabled=true;
      for(const band of plates.aurora.layer) curtain(band,t);
      pen.restore();
    }
    for(let i=0;i<52;i++){
      const p=flakes[i],a=pulse(t*(1+p.z)+p.phase)**6;
      const x=p.x*495, y=p.y*170;
      pixel(x,y,1,1,'#e1faff',a);
      if(p.z>.75) glow(x+.5,y+.5,3.5,'#c1eaff',.42*a);
    }
    lamp(709,362,32,7);lamp(1116,219,17,4);
    const glint=pulse(.89*t+.74*sin(.57*t));
    glow(737,239,9,'#69fcd4',.56*glint);
    reflection(1114,290,43,'#ffcd88',.84);
    for(let i=0;i<9;i++){
      const p=flakes[i],a=pulse(p.phase+t*1.4)**7;
      pixel(55+580*p.x,305+87*p.y,1+round(5*a),1,'#c4f4ff',a*.71);
    }
  }
  const painters={forest,maple,festival,windmill,aurora,night,rain:cafe,snow:winter,summer:()=>coast(false),sakura:()=>coast(true)};
  function accents(mode) {
    for(const event of shots) {
      const {x,y,start}=event, age=seconds-start;
      if(mode==='festival'){
        burst(x,y,age,min(66,817-x,212-y,x>677?174-y:66),shells[floor(x+y)%4]);
        continue;
      }
      if(mode==='night'){
        meteor(min(840,x+92),min(146,max(3,y-51)),age,1.16,127,true);
        continue;
      }
      if(mode==='rain') {
        windowDrop(x,y,70,age/1.65);
        continue;
      }
      for(let i=0;i<12;i++){
        const p=flakes[i];
        const u=x+sin(p.phase)*age*62;
        const v=y-(24+p.z*60)*age+age*age*46;
        const fade=clamp(1.5-age);
        if(mode==='sakura') petal(u,v,p.phase+age*4,p.z,fade);
        else if(mode==='forest') firefly(u,v,p.z,fade);
        else if(mode==='maple') mapleLeaf(u,v,p.phase+age*4,p.z,fade);
        else if(mode==='windmill'||mode==='summer'){
          if(i<3) butterfly(u,v,age+p.phase,'#ffdf64',fade);
        }
        else if(mode==='snow'||mode==='aurora') flake(u,v,2,fade);
        else spark(u,v,2,'#ffffea',fade);
      }
    }
    while(shots.length && seconds-shots[0].start>1.65) shots.shift();
  }
  let visible=false,frame=0,last=0,scale=1,left=0,top=0;
  try { paused = localStorage.getItem('archive.pause') === 'yes'; } catch {}
  function layout() {
    const rect=landscape.getBoundingClientRect();
    if(!rect.width || !rect.height) return;
    scale=max(rect.width/1200,rect.height/400);
    const css=getComputedStyle(landscape);
    left=(rect.width-1200*scale)*parseFloat(css.backgroundPositionX)/100;
    top=(rect.height-400*scale)*parseFloat(css.backgroundPositionY)/100;
    // One canvas unit is one design pixel. The backing buffer only spans the
    // visible crop, even for retina and ultrawide screens.
    const density=scale*devicePixelRatio>1.45 ? 2 : 1;
    canvas.width=round(rect.width*density/scale);
    canvas.height=round(rect.height*density/scale);
    pen.setTransform(density,0,0,density,round(left*density/scale),round(top*density/scale));
    pen.imageSmoothingEnabled=false;
    if (visible && !reduced.matches && !paused) prepareArt();
    // Resizing clears the canvas, even if only the viewport height changed.
    // Redraw the frozen frame without advancing the animation clock.
    if (visible&&!reduced.matches&&(!paused||seconds>0)) paint();
  }
  function clear(){
    pen.save();
    pen.resetTransform();
    pen.clearRect(0,0,canvas.width,canvas.height);
    pen.restore();
  }
  function paint() {
    clear();
    pen.globalAlpha=1;
    const mode=scene();
    painters[mode]();
    accents(mode);
  }
  function draw(now) {
    frame=requestAnimationFrame(draw);
    const elapsed=now-last;
    if(elapsed<32) return;
    seconds+=min(elapsed,90)/1000;
    last=now;
    paint();
  }
  function sync() {
    cancelAnimationFrame(frame);
    toggle.hidden=reduced.matches;
    toggle.title=paused?'播放场景动效':'暂停场景动效';
    toggle.setAttribute('aria-label',toggle.title);
    root.classList.toggle('paused',paused);
    if(reduced.matches) {
      clear();
      for(const layer of canvas.parentElement.querySelectorAll('.scene-fade')) layer.remove();
    }
    if(visible&&!paused&&!reduced.matches&&!document.hidden) {
      last=performance.now();
      prepareArt();
      frame=requestAnimationFrame(draw);
    }
  }
  document.querySelector('.coast').addEventListener('click',event=>{
    if(paused||reduced.matches||event.target.closest('a,button,.weather')||
       (shots.length && seconds-shots.at(-1).start<.24)) return;
    const bounds=canvas.getBoundingClientRect();
    if(event.clientY>bounds.bottom) return;
    const x=(event.clientX-bounds.left-left)/scale;
    const y=(event.clientY-bounds.top-top)/scale;
    if(scene()==='rain' && !glass(x,y)) return;
    if(scene()==='festival' && (y>191 || x>793 || (x>677 && y>153))) return;
    shots.push({x,y,start:seconds});
  });
  toggle.onclick=()=>{
    paused=!paused;
    try {localStorage.setItem('archive.pause',paused?'yes':'no');} catch {}
    sync();
  };
  new ResizeObserver(layout).observe(landscape);
  new IntersectionObserver(([entry])=>{
    visible=entry.isIntersecting;
    if(visible) layout();
    sync();
  }).observe(canvas);
  reduced.addEventListener('change',sync);
  document.addEventListener('visibilitychange',sync);
  sync();
})();
