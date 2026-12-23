'use strict';
// Only the combined edition owns the bridge. Keep the two survey systems
// separate. Descent uses the game's shallow water mesh, not bathymetry.
const lakeEffect=document.createElement('div');
lakeEffect.id='lakeEffect';document.body.append(lakeEffect);
const sinkButton=document.createElement('button');
sinkButton.id='sink';sinkButton.hidden=true;sinkButton.textContent='下潜';
document.body.append(sinkButton);
sinkButton.onpointerdown=e=>{e.preventDefault();sinkButton.setPointerCapture(e.pointerId);keys.add('KeyC')};
sinkButton.onlostpointercapture=()=>keys.delete('KeyC');
let crossing=false,lakeState=null;
function updateLake(dt){
  lakeState=null;sinkButton.hidden=true;
  lakeEffect.style.opacity='0';
  if(!joined||home)return;
  const p=shore(g.x,g.z);
  if(!p||p.gap>3){g.sink=0;return}
  const lake=p.lake,d=dist(lake),inWater=p.gap<-.15,central=d<4.5;
  if(inWater)eyes=true;
  if(!panoramic&&!crossing){
    const down=central&&held('KeyC','ControlLeft')&&!held('Space');
    g.sink=clamp((g.sink||0)+dt*(down?.235:-.46),0,1);
    if(down)pitch+=(1.08-pitch)*(1-Math.exp(-dt*2));
  }
  lakeState={lake,d,inWater,central,blend:ecology.smooth(-.3,2.6,-p.gap)};
  if(g.sink>0){
    lakeEffect.style.opacity=String(ecology.smooth(.07,.28,g.sink));
    lakeEffect.style.setProperty('--dark',String(.22+g.sink*.59));
    lakeEffect.style.backgroundPosition='0 '+Math.round(g.sink*450)+'px,center';
  }
  if(g.sink>=1&&!crossing){
    crossing=true;keys.clear();
    if(document.pointerLockElement)document.exitPointerLock();
    if(!g.free)save('save',{...g,sink:0});
    parent.postMessage({field:'sink',lake:ecology.tarns.indexOf(lake),state:{...g,sink:0}},'*');
  }
}
function lakeHud(){
  if(!lakeState||panoramic)return;
  const {lake,d,inWater,central}=lakeState;
  $('goal').textContent=lake.name+'　·　距湖心 '+Math.round(d)+' m';
  $('warn').textContent='';
  $('pin').textContent='';$('extra').hidden=true;
  if(central){
    sinkButton.hidden=false;
    $('hint').textContent=g.sink>0?'下潜　'+Math.floor(g.sink*100)+'%　·　松开上浮':'湖底传来回声　·　按住 C 下潜';
  }else{
    $('hint').textContent=(inWater?'正在游泳':'湖岸')+'　·　F 对准湖心';
    const delta=compass(lake)-g.yaw;
    if(Math.cos(delta)>.5)pin(innerWidth*(.5+.45*Math.tan(delta)),innerHeight*.37,'湖心');
  }
}
function lakeEye(t){
  if(!lakeState||!lakeState.blend)return;
  const {lake,blend}=lakeState;
  const y=lake.level+.33+.041*Math.sin(t*2.62)-1.66*(g.sink||0);
  camera.position.y+=(y-camera.position.y)*blend;
}

