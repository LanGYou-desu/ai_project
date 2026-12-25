'use strict';
// A second 3D scene fixes the window frame to the coach while the view looks out.
function createCabin(batch){
  const T=THREE,scene=new T.Scene(),cam=new T.OrthographicCamera(-80,80,50,-50,.1,300);
  const ceiling=new T.HemisphereLight(0xfff3df,0xffd1bc,1.92);
  const sun=new T.DirectionalLight(0xffe7b4,2.32);
  sun.position.set(-40,80,55);cam.position.z=124;
  scene.add(ceiling,sun);
  const coach=new T.Group(),cab=new T.Group(),cat=new T.Group(),mug=new T.Group();
  const left=new T.Group(),right=new T.Group(),lever=new T.Group();
  scene.add(coach,cab);coach.add(left,right,cat,mug);cab.add(lever);
  const oak='#875136',dark='#482c2a',linen='#fae4b3',green='#296662',mint='#549588';
  const metal='#485259',pitch='#232a32';
  for(const [side,group] of [[-1,left],[1,right]]){
    const b=batch(group);
    b.box(0,-50,0,10,100,8,oak);
    b.box(-side*4,-50,3,1.3,100,6,dark);
    b.box(-side*2,-50,4,1.4,100,6,linen);
    for(let i=0;i<5;i++){
      const x=side*(3-i*2),color=i%2?green:mint;
      b.box(x,-8-i*3,7,2.2,55+i*3,2+i%2,color);
      b.box(x,-33,7,2.2,23-i*3,2+i%2,color);
      b.box(x,-9-i*3,8,2.4,1.2,3,linen);
    }
    b.box(-side,-15,9,10,2.8,3,'#d5a050');
    b.finish();
  }
  const trim=batch(coach),b=trim.box;
  b(0,41,0,380,11,8,oak);b(0,39.4,1,380,2,9,dark);b(0,40.6,4,380,.8,5,linen);
  b(0,34.2,1,380,.86,1.3,metal);
  b(0,-76,0,380,44,7,dark);b(0,-34.2,3,380,2.6,4,'#af8158');
  b(0,-32,3,380,1.1,3,metal);
  for(let i=0;i<6;i++)b(0,-39+i*.85,8-i,380,.86,5,i%2?'#c8884b':'#da9d58');
  b(0,-40,10,380,1.9,4,oak);
  for(let i=-18;i<19;i++)b(i*7.6,-76,4,7.3,36,7,i%2?'#995737':'#ab6842');
  trim.finish();
  const tea=batch(mug);
  tea.box(0,0,1,10,1,7,linen);tea.box(0,1,1,6,7,5,'#d53c29');
  tea.box(0,7.8,1,6.4,.8,5.4,'#fff3cf');
  tea.box(0,8.45,1,5.7,.2,4.7,dark);
  tea.box(4.1,2.4,0,2.4,.95,1.4,'#ea5943');
  tea.box(4.1,6.3,0,2.4,.95,1.4,'#ea5943');
  tea.box(5.24,2.4,0,1,4.85,1.4,'#ea5943');
  tea.box(0,4,3.6,2,2,.55,linen);
  tea.finish();
  // Sleeping ginger station cat, tucked paws and a striped tail.
  const pet=batch(cat),fur='#ef8c32',stripe='#af5522',milk='#fff0d0',p=pet.box;
  p(-.8,0,0,19,5,6,fur);p(-1,4,0,16,3,5,fur);p(-1,6,0,12,1.8,4.4,fur);
  p(7,1,3,8.8,6.8,5.2,fur);p(7,1,5.7,7.9,2.8,.8,milk);
  for(let j=0;j<3;j++)p(-7+j*3.5,4.9,1.84,1.68,2.44,1.56,stripe);
  for(const s of [-1,1]){
    p(7+3*s,7,3,2.5,2.99,3,fur);p(7+3.52*s,9,3,1.47,2,2,fur);
    p(7+3*s,7.5,4.6,1.2,1.7,.38,'#ffb481');
    p(7+2.25*s,4.18,5.78,1.63,.47,.52,dark);
    p(7+2.23*s,0,5,3.12,1.78,4,milk);
    p(7+1.12*s,6.12,5.63,1.07,1.72,.34,stripe);
  }
  p(7,3,6.29,1.04,.71,.36,'#de7768');
  p(-4,0,4,14,2.35,3,fur);p(1.66,0,4,3,2.35,3.05,milk);
  for(let i=0;i<3;i++)p(-8+3*i,0,4.3,1.16,2.39,3.05,stripe);
  pet.finish();
  const panel=batch(cab),d=panel.box;
  d(0,43,0,380,9,7,metal);d(0,42,2,380,1,4,pitch);
  d(0,-76,0,380,43,9,'#34464a');d(0,-34,1,380,2,7,pitch);
  d(0,-32,2,380,1.5,7,'#708480');
  for(const s of [-1,1]) {
    d(14*s,-30.6,4,18,8.4,8,metal);d(14*s,-29.8,9,16.3,6.3,2,pitch);
    for(let j=0;j<8;j++)d(14*s+(j-3.5)*1.73,-28.2,10.1,1.04,1.5+Math.sin(j)*1.2,.5,j<6?'#83d3a2':'#ef8731');
    d(30*s,-31,2,8.5,2.8,4,'#202935');d(30*s,-28.2,2,6.8,1.66,3,'#ce4a23');
  }
  panel.finish();
  const handle=batch(lever);
  handle.box(0,0,0,7,2.6,6,pitch);handle.box(0,2,0,1.6,8,2,metal);
  handle.box(0,9,1,6,3.4,3.6,'#bb2c22');handle.finish();
  function draw(renderer,mode,ratio,light,time){
    if(mode!==1 && mode!==2)return;
    const padding=Math.max(0,Math.min(19,((innerWidth<=740&&innerHeight>540?146:innerHeight<=540?70:115)/innerHeight-.15)*120));
    const w=(50+padding/2)*ratio;
    coach.visible=mode===1;cab.visible=mode===2;
    cam.bottom=-50-padding;
    cam.left=-w;cam.right=w;
    cam.position.y=Math.sin(time*6)*.084;
    cam.updateProjectionMatrix();
    left.position.x=2-w;right.position.x=w-2;
    const k=Math.min(1.08,ratio*.95);
    cat.scale.set(k,k*(1+.017*Math.sin(time*2.2)),k);
    cat.position.set(w*.61,-35,16);
    mug.scale.setScalar(k);mug.position.set(-w*.62,-35,16);
    lever.position.set(w*.63,-31,12);
    ceiling.intensity=light===2?1.1:1.88;
    sun.intensity=[2,1.72,.66][light];
    renderer.autoClear=false;
    renderer.clearDepth();renderer.render(scene,cam);renderer.autoClear=true;
  }
  return draw;
}
