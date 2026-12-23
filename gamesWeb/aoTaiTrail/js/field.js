'use strict';
// Relief drawing uses the same sampled DEM as the walkable surface.
const surveyNotes=[
 '鳌山的石海里，一块石头能投下好几道影子。起风之后，石缝里的哨音盖过了脚步。',
 '远处的山脊像一道折痕。云从两边涌上来，只在最高处留下窄窄一线。',
 '站在稍矮的山梁上回头看，才知道刚才走过的坡有多陡。',
 '这里能看出分水岭的形状。一滴水落在山脊两边，会有截然不同的旅程。',
 '西侧的山梁在斜光里分成明暗两半。风过的时候，草叶朝同一个方向低头。',
 '走到高处，视野里只剩云和一层层淡下去的山。把最后一张照片留给身后的来路。'
];
function lookout(i){
  const p=points(i)[2];
  return {...p,title:stages[i][0]};
}
const views=[
  ...stages.map((_,i)=>lookout(i)),
  ...ecology.vistas.map(p=>({...p,title:p.name}))
];
surveyNotes.push(
  '从草丛往林里走，脚边的光会慢慢暗下来。冷杉的针叶终年留在枝头。这里用冷杉林的树高和密度模拟林缘，林下还留有灌丛。',
  '向东看，较高的树冠后面还有一层林子。太白红杉是落叶针叶树，秋天针叶变黄，冬天枝条会露出来。画面表现的是生长季。',
  '转身看看树梢和草甸的交界。沿暴露的山坡向上，林木变得低矮而分散，风从树冠上面直接扫过草叶。',
  '大爷海的湖盆留下了冰川作用的痕迹。站在石坡往下看，试着从湖岸岩块间找出零星的草簇。水边界按卫星像元近似。',
  '二爷海的水面比大爷海小。沿岸转一圈，比较湖盆两侧坡面的高低和碎石的覆盖。湖水轮廓会随季节改变。'
);
function survey(){
  const photos=read('photos',{});
  const target=views.findIndex(p=>dist(p)<17);
  if(target<0){openMap();return}
  photos[target]=Math.round(height(g.x,g.z));save('photos',photos);
  panel('观察记录　/　'+Object.keys(photos).length+' / '+views.length,views[target].title,surveyNotes[target]+'\n\n<b>已记录高程 '+photos[target]+' m</b>',[['继续行走'],['查看地形',openMap]]);
}
function plotTrail(c,x,y){
  c.save();c.beginPath();c.lineCap='round';c.strokeStyle='#74ebdc';c.lineWidth=2;
  for(const [u,v] of g.track||[])c.lineTo(x(v),y(u));
  c.lineTo(x(g.z),y(g.x));c.stroke();c.restore();
}
function openMap(){
  const photos=read('photos',{}),wide=!!g.overview;
  const originX=wide?4900:g.x,originZ=wide?13150:g.z;
  const width=wide?49000:1280,step=width/480;
  const xAt=z=>240+(originZ-z)/step,yAt=x=>114+(x-originX)/step;
  const items=Object.keys(photos).map(i=>views[i].title+' '+photos[i]+'m');
  panel('自由探索　/　地形手记',wide?'秦岭全景':'周围地形',
    '<canvas id="freeMap" width="480" height="228" style="cursor:crosshair"></canvas>白箭头为本人，橙色为山脊，绿色为林地和湖泊，蓝色为已记录点，青线为最近足迹。点击地图设置目标，F 对准目标。\n<b>观察记录 '+items.length+'/'+views.length+'</b>　'+items.join(' · '),
    [['切换至'+(wide?'周围地形':'秦岭全景'),()=>{g.overview=!wide;openMap()}],
     ['鳌太线地名与景观',routeGuide],
     ['前往其他区域',explore],['切换天气 · 晴 / 雾 / 雪',()=>{g.climate=g.climate===.94?0:g.climate===.63?.94:.63;toast(!g.climate?'晴朗':g.climate===.94?'风雪':'薄雾')}],
     ['继续探索']]);
  const el=$('freeMap'),c=el.getContext('2d');
  for(let i=0;i<480;i++)for(let j=0;j<228;j++){
    const x=originX+(j-114)*step,z=originZ-(i-240)*step;
    if(x< -4200||x>14000||z< -11200||z>37500)continue;
    const a=height(x,z),slope=(height(x+23,z-17)-a)/28;
    const val=clamp(17+(a-1600)*.017-slope*28,10,79);
    c.fillStyle='hsl('+(a>3150?36:179)+',21%,'+val+'%)';c.fillRect(i,j,1,1);
  }
  function mark(p,r,color){
    c.fillStyle=color;c.beginPath();c.arc(xAt(p.z),yAt(p.x),r,0,2*pi);c.fill();
  }
  plotTrail(c,xAt,yAt);
  views.forEach((p,i)=>{
    mark(p,4,photos[i]?'#5fffe3':i<6?'#ffc464':'#b6e39a');
    if(wide&&i>=6||xAt(p.z)<0||xAt(p.z)>480)return;
    const label=wide?p.title.split(' · ')[0]:p.title;
    c.font='bold 12px sans-serif';c.lineWidth=3;c.strokeStyle='#09171d';
    const size=c.measureText(label).width;
    const x=clamp(xAt(p.z)-size/2,3,477-size),y=yAt(p.x)+(i%2?19:-10);
    c.strokeText(label,x,y);c.fillText(label,x,y);
  });
  if(g.waypoint)mark(g.waypoint,3,'#fff');
  c.translate(xAt(g.z),yAt(g.x));c.rotate(g.yaw);c.fillStyle='#fff';
  c.beginPath();c.moveTo(10,0);c.lineTo(-6,6);c.lineTo(-3,0);c.lineTo(-6,-6);c.fill();
  el.onclick=e=>{
    const rect=el.getBoundingClientRect();
    const u=(e.clientX-rect.left)*480/rect.width,v=(e.clientY-rect.top)*228/rect.height;
    const id=views.findIndex(p=>Math.hypot(xAt(p.z)-u,yAt(p.x)-v)<10);
    g.waypoint=id>=0?views[id]:{x:clamp(originX+(v-114)*step,-4200,14000),z:clamp(originZ-(u-240)*step,-11200,37500),title:'标记'};
    focusOn(g.waypoint);closePanel();toast('已对准'+g.waypoint.title);
  };
}
function routeGuide(){
  const rows=routeLandmarks.map((p,i)=>'<b>'+String(i+1).padStart(2,'0')+'　'+p[0]+'</b>　'+p[1]+'\n'+p[2]).join('\n\n');
  panel('实地路线　/　公开地名','鳌太线地标册',rows+'\n\n<small>地名和海拔整理自公开路线记录。游戏中的连续 DEM 用于地形外形，地标说明用于识别景观，不用于现实导航。</small>',[['返回地形图',openMap]]);
}
function openHud(){
  const p=g.waypoint||lookout(g.i),d=dist(p);
  $('goal').textContent=d<12?'M　地形图与天气':p.title+'　·　'+Math.round(d)+' m';
  const id=views.findIndex(p=>dist(p)<17);
  if(id>=0)$('hint').textContent='E　记录'+views[id].title;
  if(d<12)return;
  const delta=compass(p)-g.yaw;
  if(Math.cos(delta)<.7)pin(Math.sin(delta)>0?innerWidth-70:70,innerHeight*.45,'F 转向');
  else pin(innerWidth*(.5+.5*Math.tan(delta)),innerHeight*.22,Math.round(d)+' m');
}

// Radio tuning uses a fictional dial, with visual feedback for muted play.
function tune(receive){
  const target=[0,73,0,23,0,86][g.i];
  let signal=0;
  panel('应急电台　/　频道搜索','杂音中的呼号','拖动旋钮，寻找信号最强的频道。信号超过 90% 可直接接收。\n<canvas id="wave" width="440" height="84"></canvas><input id="dial" type="range" min="0" max="100" value="50" aria-label="调谐" style="width:100%;accent-color:var(--gold)"><b id="strength"></b>',[
    ['接收信号',()=>{if(signal<90){tune(receive);toast('信号较弱，尝试向另一侧调谐');return}tone(940,.4);receive()}],
    ['等待自动搜索　−5 热量',()=>{g.heat-=5;if(g.heat<=0){g.over='失温遇难';ending()}else receive()}],['离开电台']]);
  const plot=$('wave').getContext('2d');
  const draw=()=>{
    const n=Number($('dial').value);
    signal=Math.round(100*Math.exp(-Math.abs(target-n)*.036));
    $('strength').textContent='频道 '+n+'　 /　 信号 '+signal+'%';
    plot.clearRect(0,0,440,84);plot.strokeStyle=signal>=90?'#afffd9':'#ffbf65';
    plot.beginPath();
    for(let i=0;i<440;i++)plot.lineTo(i,42+Math.sin(i*.23)*Math.sin(i*.042)*signal*.37+Math.sin(i*i+1.35*n)*(1-signal*.01)*13);
    plot.stroke();
  };
  $('dial').oninput=()=>{draw();tone(200+signal*6,.06,.085)};draw();
}
