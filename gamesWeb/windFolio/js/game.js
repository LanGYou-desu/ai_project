'use strict';
(()=>{
  const $=id=>document.getElementById(id);
  const {islands,lands,names,histories,sites,byId,distance,add,goal,mail,available,finished}=Sea;
  const key='windFolio-v1',keys=new Set();
  let p,playing=false,mode='',face=0,flight=null,near=null,land=null,stick=[0,0],dash=false,steer=null;
  let destination=null,path=[],follow=false,lastRoute='',anchor=null,crossing=null,remembered=null;
  let hunt=null,audio,mute=false,noticeTimer,noStore=false,elapsed=0,saveClock=0;
  function read(){
    try{
      const data=JSON.parse(localStorage.getItem(key));
      if(data){
        Letters.restore(data);
        data.rescued??=[];data.heat??=null;
        if(data.version!==2){
          if(!localStorage.getItem(key+'.legacy'))localStorage.setItem(key+'.legacy',JSON.stringify(data));
          Nav.restore(data);
        }
      }
      if(data&&Object.keys(Sea.start()).every(k=>Array.isArray(Sea.start()[k])?Array.isArray(data[k]):k in data)&&Number.isFinite(data.x)&&Number.isFinite(data.y))return data;
    }catch{}
  }
  function save(){
    if(!playing||remembered)return;
    try{localStorage.setItem(key,JSON.stringify(p))}
    catch{if(!noStore)notice('本地存储不可用，进度仅在本次窗口保留');noStore=true}
  }
  function sound(freq=640,len=.11){
    if(mute||!window.AudioContext)return;
    audio??=new AudioContext();
    const o=audio.createOscillator(),g=audio.createGain(),t=audio.currentTime;
    o.frequency.setValueAtTime(freq,t);o.frequency.exponentialRampToValueAtTime(freq*.7,t+len);
    g.gain.setValueAtTime(.052,t);g.gain.exponentialRampToValueAtTime(.0001,t+len);
    o.connect(g).connect(audio.destination);o.start();o.stop(t+len);
  }
  function notice(text){
    $('notice').style.transition='';$('notice').textContent=text;$('notice').style.opacity=1;
    clearTimeout(noticeTimer);noticeTimer=setTimeout(()=>$('notice').style.opacity=0,2400);
  }
  function toggleSound(){mute=!mute;$('audio').classList.toggle('off',mute);sound()}
  function reset(){
    follow=false;lastRoute='';
    keys.clear();stick=[0,0];dash=false;steer=null;$('stick').firstChild.style.transform='';
  }
  function close(){
    crossing=null;mode='';$('shade').hidden=true;$('panel').replaceChildren();reset();save();
    $('hud').hidden=!playing||!!flight;
  }
  function panel(type,html,cls=''){
    clearTimeout(noticeTimer);$('notice').style.opacity=0;$('notice').style.transition='none';
    reset();mode=type;
    $('shade').hidden=false;$('shade').className=type==='story'?'story':'';
    $('panel').className=cls;$('panel').dataset.kind=type;$('panel').innerHTML=html;
    $('panel').scrollTop=0;
    if(type!=='story'){
      const x=document.createElement('button');x.className='close';x.textContent='×';x.ariaLabel='关闭';x.onclick=close;$('panel').append(x);
    }
    $('hud').hidden=true;
  }
  function button(parent,label,fn,style=''){
    if(parent.classList.contains('entry')){
      let actions=parent.querySelector('.entryActions');
      if(!actions){actions=document.createElement('div');actions.className='entryActions';parent.append(actions)}
      parent=actions;
    }
    const el=document.createElement('button');el.textContent=label;el.className=style;
    el.onclick=()=>{sound();fn()};parent.append(el);return el;
  }
  function dialog(title,body,portrait,choices){
    panel('story','<div class="copy"><h2></h2><p></p><div class="row"></div></div>','dialog');
    const root=$('panel');
    root.querySelector('h2').textContent=title;root.querySelector('p').textContent=body;
    if(portrait!=null){
      const f=document.createElement('div');f.className='face';
      f.style.backgroundPosition=(portrait%3*50)+'% '+Math.floor(portrait/3)*50+'%';root.prepend(f);
    }
    for(const [label,fn] of choices||[['继续　›',close]])button(root.querySelector('.row'),label,fn);
  }
  function story(lines,next=close){
    const [id,txt,showRoute]=lines[0];
    dialog(typeof id==='number'?names[id]:id,txt,typeof id==='number'?id:null,[
      [lines.length>1?'继续　›':'收起',lines.length>1?()=>story(lines.slice(1),next):next]
    ]);
    if(showRoute)drawDeliveryRoute(p.morning.signed[0]===1);
  }
  function drawDeliveryRoute(portFirst){
    const a='M172 78 Q137 85 117 62 T51 45 Q106 11 187 35 T321 66 C397 69 390 26 451 39';
    const b='M172 78 Q215 104 254 80 T321 66 C261 62 138 28 51 45 Q151 6 246 22 T451 39';
    $('panel').querySelector('.copy p').insertAdjacentHTML('afterend',
      '<svg class="inkRoute" viewBox="0 0 504 122" aria-hidden="true">'+
      '<path d="'+(portFirst?b:a)+'" fill="none" stroke="#b4a383" stroke-dasharray="4 4" stroke-width="2"/>'+
      '<path class="inkLine" d="'+(portFirst?b:a)+'" pathLength="1" fill="none" stroke="#1d6497" stroke-width="3"/>'+
      [[172,78,'广场'],[51,45,portFirst?'② 磨坊':'① 磨坊'],[321,66,portFirst?'① 东港':'② 东港'],[451,39,'白昼里']].map(([x,y,label],i)=>
        '<g transform="translate('+x+' '+y+')"><circle r="7" fill="'+(i===3?'#1d6497':'#ab442f')+'" stroke="#fff1cc" stroke-width="2"/><text y="26" fill="#502f1e" text-anchor="middle" font-size="17">'+label+'</text></g>').join('')+'</svg>');
  }
  function opening(){
    story([
      ['麦浪岬 · 赶集日','清早六点，面包坊的第一炉刚出。卖鱼的在借秤，磨坊主在找猫。白羽叼着我的左袜子，坐在糖罐旁边等我拿早饭来换。'],
      [0,'我叫绫，给镇上的铺子画送货图。今天只要跑两户，挣够一盒蓝颜料，下午就能去海边画船了。'],
      [1,'绫！赶紧过来，趁皮儿还脆。还有，把你家狐狸从我窗台上领走！']
    ],()=>{close();notice('按 E 和麦洛说话　·　J 查看送货单')});
  }
  function breakfast(){
    const m=p.morning;
    if(!m.flavor){
      const pack=flavor=>{
        m.flavor=flavor;save();
        const first=k=>{m.first=k;p.track=null;close();notice('按 G 跟着送货图走，也可以自己逛逛')};
        dialog('两份早饭','焦边的给磨坊主，松软的给东港引水员。请他们在图上签字，回来领工钱和你的'+flavor+'面包。',1,[
          ['先去磨坊',()=>first(0)],['先去东港',()=>first(1)]
        ]);
      };
      dialog(names[1],'磨坊换了门牌，东港又把栈桥往外挪了一截。你替我送两份早饭，顺手把图改一改。老规矩，两枚铜币，再留一只给你。要什么口味？',1,[
        ['海盐黄油',()=>pack('海盐黄油')],['蜂蜜栗子',()=>pack('蜂蜜栗子')],['酸樱桃',()=>pack('酸樱桃')]
      ]);return;
    }
    if(m.signed.length<2){dialog(names[1],Tale.briefing(p),1,[['接着送',close]]);return}
    const lines=Tale.turning(p);
    story(lines.slice(0,4),()=>{
      crossing=0;
      story(lines.slice(4),()=>{
        crossing=null;m.done=true;p.time=42;p.track=null;save();
        if(remembered){leaveMemory(true);return}
        Paint.render(p,false,0,false);talk(0);
      });
    });
  }
  function deliverBread(s){
    const m=p.morning;
    story(Tale.delivery(p,s.k),()=>{
      add(m.signed,s.k);p.track=null;close();
      notice(m.signed.length===2?'送货图上多了一户　·　回广场找麦洛':'一户签收　·　还有一份早饭');
    });
  }
  function deliveryBook(){
    const m=p.morning;
    panel('book','<small>麦浪岬　／　赶集日　　　麦洛面包坊</small><h2>今日送货单</h2><p>'+Tale.briefing(p)+'</p>'+
      '<p class="muted">工钱　两枚铜币'+(m.flavor?'　＋　'+m.flavor+'面包一只':'')+'</p><div id="ledger"></div><div class="row" id="actions"></div>','invoice');
    for(const v of Tale.jobs){
      const row=document.createElement('div');row.className='entry';
      const done=m.signed.includes(v.k);
      row.innerHTML='<span class="'+(done?'signed':'pending')+'">'+(done?'已签收':'待送达')+'</span>'+v.name+'　·　'+(v.k?'松软的':'焦边的');
      if(!done&&m.flavor)button(row,'先去这里',()=>{m.first=v.k;p.track=null;close();toggleGuide()});
      $('ledger').append(row);
    }
    if(m.signed.length===2)$('ledger').insertAdjacentHTML('beforeend','<div class="entry"><b>？ 白昼里七号　·　每年照送</b>收件人　绫</div>');
    button($('actions'),'引路 · '+Tale.target(p).name,()=>{p.track=null;close();toggleGuide()},'primary');
    if(!remembered)button($('actions'),'翻到海图',()=>chart(0));
    button($('actions'),'收起',close);
  }
  function leaveMemory(complete){
    const morning=p.morning;
    p=remembered;remembered=null;near=null;face=0;
    if(complete&&!p.morning)p.morning=morning;
    close();update(0);notice('已回到原来的旅途');
  }
  function start(fresh){
    p=fresh?Sea.start():read()||Sea.start();Nav.restore(p);playing=true;flight=null;face=0;elapsed=0;
    if(fresh)p.morning={signed:[],flavor:null,first:0,done:false};
    crossing=null;Letters.restore(p);Carbon.restore(p);
    $('title').hidden=$('audio').hidden=true;$('flight').hidden=true;
    close();update(0);if(fresh)opening();
  }
  function title(){
    save();playing=false;close();$('title').hidden=$('audio').hidden=false;
    const data=read();FolioUI.title(data);
    $('begin').textContent=data?'继续旅程':'启　程';
  }
  function guide(){
    const traveller=playing?p:read();
    if(!traveller||Tale.active(traveller)){
      panel('help','<h2>麦浪岬 · 新来的绘图师</h2><p>跟麦洛领早饭，替面包坊绘一张送货图。两户的签收顺序由你决定。想去远处看看，也可以从送货单翻到海图。</p><p>方向键或 WASD 移动，Shift 疾行，E 调查。M 或 J 翻看送货单，G 跟随罗盘。手机上可用摇杆和屏幕按钮。旅途自动保存。</p><div id="actions" class="row"></div>');
      button($('actions'),'返回',playing?options:close);
      if(!playing)button($('actions'),mute?'开启音效':'关闭音效',()=>{toggleSound();guide()});
      return;
    }
    panel('help','<h2>旅行指南</h2><p>群岛每隔八年借走一天，换取航海的风。你出生在消失的那天。拜访八位见证人，解开附近的风印，再到余日渡追上渡母。</p>'+
      '<p>WASD 或方向键移动，按住 Shift 疾行。触屏使用左下摇杆。在蓝色船标旁按 E 上下船。按 G 或点罗盘启停引路，沿街道和栈桥前行，靠近目的地会停下。</p>'+
      '<p>E 或点击提示互动。M 海图可选定目的地，也能乘风返回到过的岛。J 手记可查看风印、托付和风物。两枚风印后可翻到「复写纸」找三位证人，听过的证言能带到终章。Esc 返回或打开菜单。</p>'+
      '<p class="muted">海上还有三头历兽。手记里可以追踪，解救它们能获得航行、疾走或护身能力。走访八方、送完所有托付、收集至少 12 件风物，会给终章带来另一条出路。旅途自动保存在本机浏览器。昼夜循环不会让你错过剧情。</p><div class="row" id="actions"></div>');
    button($('actions'),'返回',playing?options:close);
    if(!playing)button($('actions'),mute?'开启音效':'关闭音效',()=>{toggleSound();guide()});
  }
  function options(){
    if(remembered){
      panel('options','<h2>重温序章</h2><p>完成送货并看完广场的异象后，会自动回到原来的旅途。提前离开不保留这段回忆的进度。</p><div id="actions" class="row"></div>');
      button($('actions'),'继续送货',close,'primary');button($('actions'),'结束回忆',()=>leaveMemory(false));return;
    }
    panel('options','<h2>旅途小憩</h2><p>风印 '+p.ink.length+'/8　托付 '+p.delivered.length+'/8　风物 '+p.found.length+'/20</p><p class="muted">'+(noStore?'无法写入本地存档':'进度自动保存在本机')+'</p><div class="row" id="actions"></div>');
    const row=$('actions');
    button(row,'继续',close,'primary');button(row,'指南',guide);
    button(row,'观景模式　H',toggleScenic);
    row.insertAdjacentHTML('afterend','<small class="scenicHelp">观景时用双指、滚轮或 ＋ － 调整远近，点画面或按 H 返回。</small>');
    if(!Tale.active(p))button(row,'重温序章',()=>{save();remembered=p;start(true)});
    button(row,mute?'开启音效':'关闭音效',()=>{toggleSound();options()});
    button(row,'休息至清晨',()=>{p.time=Math.ceil((p.time+1)/210)*210;close()});
    button(row,'回到标题',title);
    button(row,'重新启程',()=>dialog('重新启程','将覆盖当前旅途，包括已经解锁的结局。',null,[['保留进度',options],['从头开始',()=>start(true)]]));
  }
  let scenic=false,scenicZoom=1;
  function toggleScenic(){
    if(mode)close();
    reset();scenic=!scenic;scenicZoom=1;
    Paint.view(scenic);$('hud').hidden=scenic;
    $('notice').hidden=scenic;
    if(!scenic)$('notice').style.opacity=0;
    update(0);
  }
  function zoomScenic(direction){
    scenicZoom=Math.min(2,Math.max(1,scenicZoom+direction*.25));
    Paint.view(true,scenicZoom);update(0);
  }
  $('scene').addEventListener('wheel',e=>{
    if(!scenic)return;
    e.preventDefault();zoomScenic(-Math.sign(e.deltaY));
  },{passive:false});
  let pinch=null;
  const spread=touches=>Math.hypot(touches[0].clientX-touches[1].clientX,touches[0].clientY-touches[1].clientY);
  $('scene').addEventListener('touchstart',e=>{
    if(!scenic)return;
    if(e.touches.length===2){e.preventDefault();pinch=spread(e.touches)}
    else if(e.touches.length===1)pinch=null;
  },{passive:false});
  $('scene').addEventListener('touchmove',e=>{
    if(!scenic||pinch===null||e.touches.length!==2)return;
    e.preventDefault();
    const d=spread(e.touches);
    if(Math.abs(d-pinch)>30){zoomScenic(Math.sign(d-pinch));pinch=d}
  },{passive:false});
  $('scene').addEventListener('click',()=>{if(scenic&&pinch===null)toggleScenic()});
  function focus(s){
    if(p.letters.room){
      dialog('离开夹页','先回麦浪岬，再追踪「'+s.name+'」？进度会保留。',null,[['回到地面',()=>{changeRoom(null);focus(s)}],['留下',close]]);
      return;
    }
    p.track=s.id;close();notice('追踪　·　'+(lands[s.land]?.name||'历兽')+'　'+s.name);
  }
  let atlasSource;
  function loadAtlas(){
    if(!atlasSource)atlasSource=new Promise((resolve,reject)=>{
      const script=document.createElement('script');
      script.src='assets/sea-8k.js';
      script.onload=()=>{
        try{
          const binary=atob(script.dataset.jpeg),bytes=new Uint8Array(binary.length);
          for(let i=0;i<binary.length;i++)bytes[i]=binary.charCodeAt(i);
          resolve(URL.createObjectURL(new Blob([bytes],{type:'image/jpeg'})));
        }catch(err){reject(err)}
        finally{script.remove();delete script.dataset.jpeg}
      };
      script.onerror=()=>{script.remove();reject(new Error('8K atlas'))};
      document.head.append(script);
    });
    return atlasSource;
  }
  function atlas(selected){
    const target=lands[selected]||Sea.beasts[selected-21];
    panel('atlas','<div id="atlasView"><img draggable="false" alt="余日海图 · 二十一座岛屿"></div>'+
      '<div id="atlasBar"><b>余日海图　8K</b><span id="ratio">载入中…</span></div>','atlas');
    const box=$('atlasView'),pic=box.firstChild,bar=$('atlasBar'),points=new Map();
    const w=8192,h=6480,fit=()=>Math.min(box.clientWidth/w,box.clientHeight/h);
    let z=fit(),x=w/2,y=h/2,overview=true;
    function layout(){
      if(!box.isConnected)return;
      const vw=box.clientWidth,vh=box.clientHeight;
      z=overview?fit():Math.max(fit(),Math.min(3,z));
      const bound=(center,extent,half)=>Math.max(half,Math.min(extent-half,center));
      x=bound(x,w,Math.min(w/2,vw/(2*z)));y=bound(y,h,Math.min(h/2,vh/(2*z)));
      pic.style.width=w*z+'px';pic.style.height=h*z+'px';
      pic.style.left=vw/2-x*z+'px';pic.style.top=vh/2-y*z+'px';
      pic.style.imageRendering=z*devicePixelRatio>1.05?'pixelated':'auto';
      if(pic.naturalWidth)$('ratio').textContent=Math.round(z*devicePixelRatio*100)+'%';
    }
    function zoom(value,u=0,v=0){
      const next=Math.max(fit(),Math.min(3,value));
      x+=u*(1/z-1/next);y+=v*(1/z-1/next);
      overview=next===fit();z=next;layout();
    }
    function point(e){
      const r=box.getBoundingClientRect();
      return {x:e.clientX-r.left-r.width/2,y:e.clientY-r.top-r.height/2};
    }
    box.onwheel=e=>{e.preventDefault();const a=point(e);zoom(z*Math.exp(-e.deltaY*.002),a.x,a.y)};
    box.ondblclick=e=>{const a=point(e);zoom(z>fit()*2?fit():1/devicePixelRatio,a.x,a.y)};
    box.onpointerdown=e=>{box.setPointerCapture(e.pointerId);points.set(e.pointerId,point(e))};
    box.onpointermove=e=>{
      const a=points.get(e.pointerId);if(!a)return;
      const b=point(e);points.set(e.pointerId,b);
      if(points.size===1){x-=(b.x-a.x)/z;y-=(b.y-a.y)/z;layout()}
      if(points.size===2){
        const other=Array.from(points.values()).find(q=>q!==b);
        zoom(z*distance(b,other)/Math.max(1,distance(a,other)),other.x,other.y);
      }
    };
    box.onlostpointercapture=e=>points.delete(e.pointerId);
    button(bar,'−',()=>zoom(z/1.5));button(bar,'＋',()=>zoom(z*1.5));
    button(bar,'全图',()=>zoom(fit()));
    button(bar,'原大',()=>zoom(1/devicePixelRatio));
    button(bar,'定位',()=>{
      x=(target.x+3350)*w/6700;y=(target.y+2700)*h/5300;
      zoom(1/devicePixelRatio);
    });
    const download=button(bar,'下载',()=>{
      const a=document.createElement('a');a.href=pic.src;a.download='余日海图-8192x6480.jpg';a.click();
    });
    download.disabled=true;
    button(bar,'返回海图',()=>chart(selected),'primary').id='atlasBack';
    pic.onload=()=>{download.disabled=false;layout()};
    pic.onerror=()=>{if(box.isConnected)$('ratio').textContent='地图加载失败'};
    box.onresize=layout;
    loadAtlas().then(url=>{if(box.isConnected)pic.src=url}).catch(()=>{
      atlasSource=null;pic.onerror();
    });
    layout();
  }
  function chart(initial){
    if(Tale.active(p)&&initial==null){deliveryBook();mode='map';return}
    if(p.letters.room){roomPlan();return}
    const idx=s=>s.land??(21+s.index);
    const active=initial??(p.track?idx(currentGoal()):land?.i)??idx(currentGoal());
    panel('map','<h2>余日海图　<small>到访 '+p.visited.length+'/21　✦ 风印 '+p.ink.length+'/8</small></h2>'+
    '<div class="chartBox"><svg id="chart" viewBox="-3350 -2700 6700 5300"></svg></div><div id="detail"></div>','wide nautical');
    const map=$('chart'),wrap=map.parentElement;
    let zoom=0,selected=active,view={x:0,y:-50},drag=null;
    const region=i=>lands[i]||Sea.beasts[i-21];
    const positions=sites.filter(s=>s.type!=='beast');
    const scale=()=>[1,2,4.3][zoom];
    const controls=document.createElement('div');controls.className='magnify';wrap.append(controls);
    function zoomTo(z){
      zoom=Math.max(0,Math.min(2,z));
      const a=region(selected);view=zoom?{x:a.x,y:a.y}:{x:0,y:-50};
      select(selected);
    }
    button(controls,'−',()=>zoomTo(zoom-1));button(controls,'＋',()=>zoomTo(zoom+1));
    button(controls,'定位',()=>{zoom=1;view={x:p.x,y:p.y};select(land?.i??selected)});
    button(controls,'8K 全图',()=>atlas(selected),'primary');
    function moveView(){
      const w=6700/scale(),h=5300/scale();
      view.x=Math.min(3350-w/2,Math.max(-3350+w/2,view.x));
      view.y=Math.min(2600-h/2,Math.max(-2700+h/2,view.y));
      map.setAttribute('viewBox',[view.x-w/2,view.y-h/2,w,h].join(' '));
    }
    map.onwheel=e=>{e.preventDefault();zoomTo(zoom-Math.sign(e.deltaY))};
    const fingers=new Map();
    map.onpointerdown=e=>{
      fingers.set(e.pointerId,{x:e.clientX,y:e.clientY});
      drag={sx:e.clientX,sy:e.clientY,x:view.x,y:view.y,target:e.target.closest('[data-land]')?.dataset.land};
      if(fingers.size===2)drag.spread=distance(...fingers.values());
      map.setPointerCapture(e.pointerId);
    };
    map.onpointermove=e=>{
      if(!drag||!fingers.has(e.pointerId))return;
      fingers.set(e.pointerId,{x:e.clientX,y:e.clientY});
      if(fingers.size===2){
        const diff=distance(...fingers.values())-drag.spread;
        if(Math.abs(diff)>48){drag=null;zoomTo(zoom+Math.sign(diff))}
        return;
      }
      if(!zoom)return;
      const unit=Math.max(6700/map.clientWidth,5300/map.clientHeight)/scale();
      view={x:drag.x+(drag.sx-e.clientX)*unit,y:drag.y+(drag.sy-e.clientY)*unit};moveView();
    };
    map.onlostpointercapture=e=>{
      fingers.delete(e.pointerId);
      if(drag&&drag.target!==undefined&&Math.hypot(e.clientX-drag.sx,e.clientY-drag.sy)<9)select(+drag.target);
      drag=null;
    };
    function tile(a){
      const l=a.level,pts=l.outline.map(v=>v.x+','+v.y).join(' '),id='coast'+l.i;
      const nameY=a.y+(a.small?204:324);
      return '<g data-land="'+l.i+'" class="'+(a.small?'tiny ':'')+(selected===l.i?'selected':'')+'">'+
        '<clipPath id="'+id+'"><polygon points="'+pts+'"/></clipPath>'+
        '<polygon points="'+pts+'" fill="#208999" stroke="#88ede877" stroke-width="43"/>'+
        '<image href="'+Paint.images[l.chart].src+'" x="'+l.base.x+'" y="'+l.base.y+'" width="'+l.width+'" height="'+l.height+'" clip-path="url(#'+id+')" opacity="'+(l.i===selected||p.visited.includes(a.i)?1:.81)+'"/>'+
        (selected===a.i?'<polygon fill="none" stroke="#ffde7d" stroke-width="'+(24/scale())+'" points="'+pts+'"/>':'')+
        '<text text-anchor="middle" transform="translate('+a.x+' '+nameY+') scale('+1/scale()+')">'+a.name+(p.ink.includes(l.i)?' ✦':'')+'</text>'+
        '<circle cx="'+a.x+'" cy="'+a.y+'" r="'+(a.small?165:235)+'" fill="transparent"/></g>';
    }
    function select(i){
      selected=i;moveView();
      const a=region(i),list=sites.filter(s=>idx(s)===i),seen=p.visited.includes(i),dest=currentGoal();
      let trail=[p,...Nav.plan(p,dest)];
      const last=trail.at(-1);
      if(last.type==='dock')trail.push(last.sea,...Nav.plan(last.sea,dest));
      const entry=trail.at(-1).dock;
      if(entry)trail.push(entry,...Nav.route(entry,dest,Nav.towns[entry.land]));
      const trailPts=trail.map(q=>q.x+','+q.y).join(' ');
      map.innerHTML='<defs><pattern id="net" width="500" height="500" patternUnits="userSpaceOnUse"><path d="M500 0H0V500" fill="none" stroke="#afdfed25" stroke-width="9"/></pattern></defs><rect x="-3350" y="-2700" width="6700" height="5300" fill="url(#net)"/>'+
        '<g opacity=".55" fill="none" stroke="#aad8de" stroke-width="6" stroke-dasharray="14 32"><path d="M-3300 -650 Q-1270 -1200 40 -500 T3200 -1120 M-3100 900 Q-2500 260 -950 729 T2750 1020 M-1900 2490 Q-400 1950 437 2390"/></g>'+
        lands.map(tile).join('')+
        Sea.beasts.map((s,k)=>'<g data-land="'+(21+k)+'" transform="translate('+s.x+' '+s.y+') scale('+1/scale()+')"><circle r="140" fill="#12325288"/><text text-anchor="middle" y="40" style="fill:#ffda87;font-size:142px">'+(finished(p,s)?'✓':'✦')+s.name+'</text></g>').join('')+
        '<g pointer-events="none"><polyline class="course" points="'+trailPts+'" stroke-dasharray="44 26" fill="none" stroke="#ffdf85" stroke-width="'+19/scale()+'"/>'+
        (zoom?Nav.towns.flatMap(t=>t.docks).map(d=>'<text x="'+d.x+'" y="'+d.y+'" style="font-size:'+135/scale()+'px">⚓</text>').join(''):'')+
        (zoom===2?positions.map(s=>'<text x="'+s.x+'" y="'+(s.y-28)+'" style="font-size:31px;stroke-width:7px" text-anchor="middle">'+(s.type==='relic'&&!finished(p,s)?'宝箱':s.name)+'</text>').join(''):'')+
        '<circle cx="'+p.x+'" cy="'+p.y+'" r="'+60/scale()+'" fill="#ec4f3a" stroke="white" stroke-width="'+18/scale()+'"/><circle cx="'+dest.x+'" cy="'+dest.y+'" r="'+32/scale()+'" fill="#ffe496" stroke="#682c21" stroke-width="'+10/scale()+'"/></g>';
      $('detail').innerHTML='<div id="postcard"></div><div class="row"><b>'+a.name+'</b><small>'+(a.type==='beast'?a.gift:seen?'已到访':'尚未登岸')+'</small></div><div class="row" id="pins"></div>';
      const pic=$('postcard');
      if(a.level){
        const l=a.level;
        pic.style.backgroundImage='url("'+(i===0?Paint.market:Paint.images[l.chart]).src+'")';
        if(a.small){
          pic.style.backgroundSize='230% auto';
          pic.style.backgroundPosition=((i-9)%2?96:4)+'% '+((i-9)%4>=2?91:9)+'%';
        }
      }else pic.innerHTML=FolioUI.icon('whale');
      for(const s of list)button($('pins'),(finished(p,s)?'✓ ':'')+(s.type==='relic'&&!finished(p,s)?'寻访风物':s.name),()=>focus(s),dest===s?'primary':'');
      button($('pins'),zoom===2?'总览':'放大此处',()=>zoomTo(zoom===2?0:2));
      if(seen)button($('pins'),'乘风前往',()=>{p.x=a.x-6;p.y=a.y+6;near=null;p.track=null;close();notice('抵达 '+a.name)});
      if(p.track)button($('pins'),'自动指路',()=>{p.track=null;close()});
    }
    select(active);
  }
  function changeRoom(name,point){
    if(!Letters.travel(p,name,point))return;
    near=null;face=2;close();update(0);
  }
  function roomPlan(){
    const q=p.letters,r=Letters.rooms[q.room],l=r.level;
    panel('map','<h2>'+r.name+'　<small>选择调查地点引路</small></h2><div id="floor"></div><div class="row" id="walk"></div>','wide');
    const floor=$('floor');
    floor.style.backgroundImage='url(assets/'+r.art+'.webp)';
    function mark(el,t){
      el.style.left=(50+t.x/l.width*100)+'%';el.style.top=(50+t.y/l.height*100)+'%';
      return el;
    }
    for(const t of r.points){
      const run=()=>{close();destination=t;follow=true;lastRoute=''};
      const pin=mark(button(floor,t.name,run,t===Letters.next(p)?'primary':''),t);
      pin.dataset.pin=t.id;
    }
    const dot=document.createElement('i');floor.append(mark(dot,q));
    button($('walk'),'继续探索',close);
    button($('walk'),'查看夹页',()=>journal(5));
    button($('walk'),'返回麦浪岬',()=>changeRoom(null));
  }
  function letterBook(entry){
    const q=p.letters;
    $('heading').textContent='第零封信'+(q.choice?'　·　已投递':'');
    const intro=q.entered?'有人把一整座邮局藏进了磨盘的齿缝。信封上的年份每隔八年就少一天。':'面包纸上印着半枚邮戳。「麦浪岬，广场北边，风车与面包坊之间。把退信放在红花旁的长椅下。」';
    const row=entry('寄给没有生日的人',intro);
    if(!q.room)button(row,'追踪长椅',()=>focus(Letters.door));
    else{
      button(row,'离开夹页',()=>changeRoom(null));
      button(row,'当地地图',roomPlan);
      if(!q.choice)entry('下一处线索',Letters.next(p).name+'　·　合上手记后按 G 或点罗盘引路。');
    }
    if(q.choice)entry(q.choice==='home'?'投递给妈妈':'投递给八千户人家',replies[q.choice]);
    if(q.clues.includes('sort'))entry('第零号信格','每封信只能投一次。写一个地址，会送去原件。留空，全群岛的人会各做一场梦。');
    for(const id of q.items){
      const [name,info]=Letters.items[id];
      const done=(id==='stamp'&&q.items.includes('key'))||(id==='ticket'&&q.items.includes('letter'))||(id==='letter'&&q.choice);
      const r=entry(name+(done?'　✓':''),info);
      r.classList.add('keepsake');r.prepend(Paint.itemIcon(id));
      if(id==='seal')button(r,'查看托付',()=>journal(1));
    }
    if(q.entered&&(!q.items.includes('lantern')||!q.items.includes('bell')))
      entry('白羽的爪印',!q.items.includes('lantern')?'退信局西边的红地毯旁，有只木箱在发亮。':q.sailed?'蝶渡站西侧的栏杆下，有什么东西在响。':'青铜门后传来一阵铃声。');
  }
  function postParcel(i){
    const h=histories[i];
    dialog('归信印','把「'+h.parcel+'」寄给'+names[h.to]+'？纸船会把回信带回来。',null,[
      ['交给纸船',()=>{
        if(!p.letters.choice||!p.talk.includes(i)||p.delivered.includes(i)){journal(1);return}
        add(p.delivered,i);save();story([[h.to,h.reply]],()=>journal(1));
      }],['暂不寄出',()=>journal(1)]
    ]);
  }
  const replies={
    home:'第三天清晨，门上有了三道浅浅的划痕，第四道很长。信纸边角沾着面粉。背面多了一行字。「绫，我听见了。上次你敲的时候，我也在门那边。」',
    sea:'一夜之间，群岛的门上多了三短一长四道白痕。有人梦见外婆，有人梦见还没有搬走的邻居。麦洛天没亮就把门卸了。「省得他们找错。」'
  };
  function clockPuzzle(){
    let seq=[];
    const marks=['月','日','星'];
    panel('postmark','<h2>逆走邮钟</h2><p>「出门见日，归家见月，睡着才见星。」邮戳的齿是倒着长的。</p><div id="print"></div><div id="dies" class="row"></div><div id="reset" class="row"></div>');
    function show(){
      $('print').textContent=seq.concat(Array(3-seq.length).fill('◇')).join('　');
    }
    for(const mark of marks)button($('dies'),mark,()=>{
      if(seq.length===3)seq=[];
      seq.push(mark);show();
      if(seq.length<3)return;
      if(seq.join('')!=='星月日'){$('print').textContent+='　·　退件，再试一次';return}
      add(p.letters.items,'key');add(p.letters.clues,'clock');save();sound(1040);
      story([['零点钥匙','邮钟吐出一枚温热的钥匙。齿缝间夹着一张收据。「寄件人，绫。年龄，零岁。收件人，待本人填写。」东边的门响了一声。']]);
    });
    button($('reset'),'清除',()=>{seq=[];show()});
    button($('reset'),'看白羽示范',()=>{$('print').textContent='白羽先踩了星，再踩月，最后踩在太阳上。';seq=[]});
    show();
  }
  function deliverLetter(){
    const q=p.letters;
    const send=choice=>{
      if(q.choice)return;
      q.choice=choice;add(q.items,'seal');add(q.clues,'ship');save();sound(1240);
      Paint.render(p,false,face,false);
      story([['第零封信',replies[choice]],['收到 · 归信印','船靠岸时，白羽从舷边叼回一枚带翅膀的邮印。今后可在手记的「托付」页远程寄送包裹。结局里也将多出一段后记。']]);
    };
    dialog('最后一班船','纸上只有四个凸起的小点。一名婴儿用脚跟敲出来的，三短，一长。那是我和妈妈隔着门说「我在」的暗号。船只送一次。写上妈妈的名字，她会收到原件。留白，八千户人家会在梦里听见敲门声。',0,[
      ['写给妈妈',()=>send('home')],['让全群岛听见',()=>send('sea')],['再想想',close]
    ]);
  }
  function letterEvent(t){
    const q=p.letters,has=id=>q.items.includes(id);
    function take(id,txt){
      if(has(id)){story([[Letters.items[id][0],Letters.items[id][1]]]);return}
      add(q.items,id);add(q.clues,t.id);save();sound(920);
      story([['获得 · '+Letters.items[id][0],txt]]);
    }
    switch(t.id){
      case 'letterDoor':
        dialog('长椅下的退信',q.entered?'白羽熟练地把爪子伸进了信封。里面传来齿轮声。':'白羽扒开一块松动的砖。下面压着一封写给「没有生日的人」的信。你刚碰到封口，邮票便向里倒下，露出一阶楼梯。',null,[
          ['走进信封',()=>changeRoom('post','exit')],['暂时离开',close]
        ]);break;
      case 'exit':changeRoom(null);break;
      case 'back':changeRoom('post','gate');break;
      case 'desk':take('stamp','烛泪凝成了一枚邮戳，所有的齿都朝后长。纸上留着儿歌。「出门见日，归家见月，睡着才见星。」北边的钟一格一格地往回走。');break;
      case 'clock':
        if(!has('stamp'))story([['逆走邮钟','钟芯缺了一枚邮戳。西侧的书桌上有一圈新鲜的蜡。']]);
        else if(has('key'))story([['逆走邮钟','钥匙已经取下。顺着东墙的灯走到青铜门前。']]);
        else clockPuzzle();break;
      case 'gate':
        if(!has('key'))story([['青铜门','门上有一圈刻度，唯独缺了零点。去楼梯尽头看看那座钟。']]);
        else dialog('零点钥匙','门缝里飞出一只湿漉漉的蝴蝶。远处传来报站声。「蝶渡站，末班船只收没有寄出过的信。」',null,[['转动钥匙',()=>changeRoom('ferry','back')],['等等',close]]);
        break;
      case 'rose':take('lantern','一团蓝火攀上白羽的胡须。它打了个喷嚏，又小心地把火衔了回去。入夜后，照明范围扩大。');break;
      case 'sort':
        add(q.clues,'sort');save();
        story([['第零号信格','旧时寄信的人若不识字，就把想说的话敲在软蜡上。写明地址，收信人会拿到原件。地址空着，全城人会做同一场梦。']]);break;
      case 'booth':take('ticket','柜台里传出一个小女孩的声音。「大人一人一票，婴儿和抱着她的人合用一张。」票上只有半枚脚印。窗外那棵白花树下，长椅轻轻陷了下去。');break;
      case 'bench':
        if(!has('ticket'))story([['花树长椅','椅缝里卡着半张票。西边的玻璃亭传来一声清脆的剪票声。']]);
        else take('letter','两张票拼在一起，成了一只小小的脚印。妈妈的字从背面浮出来。「你出生那天没有日期。邮局不肯收你的第一封信，我只好把整间邮局寄给长大后的你。」');break;
      case 'wake':take('bell','一只纸船用铃铛做锚。你替它解开绳子，它便把铃铛留在你的掌心。海上航速提高两成。');break;
      case 'tide':
        add(q.clues,'tide');save();
        story([['站台末端',p.found.includes('r12')?'你举起在蝶骨岛找到的蝶翼船票。所有蝴蝶一齐朝你低头。原来那年替你们剪票的孩子，已经做了它们的外婆。':'栏杆上刻着一行小字。「蝶骨岛开出的春船，秋天由孙辈接班。」一只蝴蝶在你指尖歇了好久。']]);break;
      case 'ship':
        if(q.choice)story([['第零封信 · 回执',replies[q.choice]]]);
        else if(!has('letter'))story([['末班船','「乘客请往西边票亭取票。带着另一半票的人，在东边树下等你。」']]);
        else deliverLetter();break;
    }
  }
  function pressBook(entry){
    const q=p.press;
    const r=entry('第四十一行　·　'+Carbon.title(q),p.ink.length<4?'叶迟托我带回一张领粮单。集齐四枚风印，找出王宫保存的另一份文书。':
      q.edition?'号外已印。回东港看看杏和她母亲。':q.compared?'两张纸上的墨点重合了。'+(p.ink.length<6?'六枚风印接通两岸的口信。':'报馆等我交版。决定前可以先去听听三位当事人的说法。'):'一张领粮，一张借风。把两张纸放在灯下比一比。');
    button(r,q.compared?'查看原件':'核对笔迹',()=>lightbox(()=>journal(6)));
    if(Carbon.canPrint(p))button(r,'去排版',()=>pressProof(()=>journal(6)),'primary');
    if(q.edition)button(r,'重读号外',()=>story(Carbon.editions[q.edition],()=>journal(6)));
    if(q.reply)button(r,'回看东港',()=>story(Carbon.followup(p),()=>journal(6)));
    Carbon.sources.forEach(([name,place,hint,lines],i)=>{
      const heard=q.heard.includes(i);
      const row=entry(place+'　·　'+(heard?'已访':'未访'),hint,Carbon.points[i]);
      if(heard)button(row,'重读',()=>story(lines,()=>journal(6)));
    });
  }
  function witness(i){
    const q=p.press,[name,place,hint,lines]=Carbon.sources[i];
    const ask=()=>story(lines,()=>{add(q.heard,i);close();notice('已记进手记　·　复写纸')});
    const opts=[[q.heard.includes(i)?'再问问当年':'问起那张领粮单',ask],['聊点别的',()=>localTalk(Carbon.points[i].local)],['再会',close]];
    if(i===0&&q.edition&&!q.reply)opts.unshift([q.edition==='names'?'帮忙记账':'挂起白帆',()=>{
      story(Carbon.followup(p),()=>{q.reply=true;close();notice('东港的回音已记入手记')});
    }]);
    const body=q.edition?Carbon.responses[q.edition][i]:q.heard.includes(i)?lines.at(-1)[1]:hint;
    dialog(name+'　·　'+place,body,null,opts);
  }
  function lightbox(back){
    const q=p.press;
    const sheet=k=>{
      const over=k===2;
      panel('press','<small>麦浪岬报馆　／　透写台　　　借风历 224 年</small><h2>第四十一行</h2>'+
        '<div class="row" id="sheets"></div><div class="paperProof '+(over?'compare':k?'crown':'wheat')+'">'+
        '<div class="paperTitle">'+['留守户缺勤粮单','街长续借书','缺勤粮单　／　续借书'][k]+'</div>'+
        '<div class="terms">'+(k===0?'船员未归，凭此票支取一户口粮。':k===1?'每八年续借一日，准以本名代全街应允。':'出海领粮的签名，落在了续借书上。')+'</div>'+
        '<div class="autograph"><span>肆拾壹</span><b>叶 迟</b><svg viewBox="0 0 180 48" aria-hidden="true"><path id="flourish" d="M5 29 Q36 45 72 20 T126 16 Q141 21 174 6 M111 34 l1 1" fill="none" stroke-width="4" stroke-linecap="round"/>'+
        (over?'<use href="#flourish" class="copyInk"/>':'')+'</svg></div>'+
        '<div class="paperFoot">'+(over?'经手　白昼里七号　／　执笔人':'白昼岛　·　东街第七巷')+'</div></div>'+
        '<p>'+[q.heard.includes(0)?'一捺长得能拴条船。杏说过，小时候她也这么写。':'末笔拉得很长。底下有一滴甩出来的墨。',q.heard.includes(1)?'底下的笔画稍粗。阿陶说，领粮时要备两支笔。':'这一捺也很长，右下角却像被撕走了。',q.heard.includes(2)?'弥叔的拓片正好能补上缺角。「只借今夜。天明须再问。」骑缝章上是我家的门牌。':'两次签名，连甩出的墨点都在同一个地方。底纸缺了一角。骑缝章上，是我家的门牌。'][k]+'</p><div class="row" id="proofActions"></div>','invoice');
      ['领粮单','续借书','叠在灯上'].forEach((label,i)=>{
        if(i<2||p.ink.length>=4)button($('sheets'),label,()=>sheet(i),i===k?'primary':'');
      });
      if(over&&!q.compared){
        const proof=$('panel').querySelector('.paperProof'),ink=proof.querySelector('.copyInk');
        proof.classList.add('sliding');
        proof.querySelector('.terms').textContent='挪动蓝色底纸，让两边的笔锋和墨点叠在一起。';
        proof.querySelector('.paperFoot').textContent='经手　▧▧▧▧▧';
        $('panel').querySelector('p').innerHTML='<label for="shiftSheet">推移底纸</label><input id="shiftSheet" type="range" min="-9" max="9" value="-7"><small id="inkHint" aria-live="polite"></small>';
        const slider=$('shiftSheet');
        const match=()=>{q.compared=true;save();sound(970);sheet(2)};
        function move(){
          const d=Number(slider.value);
          ink.style.transform='translate('+d*6+'px,'+d*2+'px)';
          $('inkHint').textContent=d===0?'笔迹已重合。':Math.abs(d)<=2?'很近了。看看那一滴墨。':'笔迹还隔着一截。';
        }
        slider.oninput=move;move();
        slider.onchange=()=>{if(slider.value==='0')match()};
        button($('proofActions'),'请白羽压住纸角',match);
      }
      if(Carbon.canPrint(p))button($('proofActions'),'去排版',()=>pressProof(back),'primary');
      button($('proofActions'),'收好原件',back);
    };
    sheet(q.compared?2:0);
  }
  function pressProof(back){
    const preview=edition=>{
      const full=edition==='names';
      panel('press','<small>麦浪岬　／　两岸号外　　　印前校样</small><h2>谁替白昼岛签了字？</h2>'+
        '<p>本报循第四十一行查阅全册，领粮单与续借书共四十一处落款，墨迹相合。'+(p.press.heard.includes(2)?'帆上残页另有一行「只借今夜。天明须再问」。':'续借书下角残缺。')+'</p>'+
        '<div class="entry">第四十一户　<b class="byline">'+(full?'叶迟　·　东街邮差':'████　　████')+'</b></div>'+
        '<p>'+(full?'具名可以让四十一户一起申诉。查账期间，王宫会冻结这些人家的口粮。':'遮名可以保住缺勤粮。王宫只受理具名申诉，旧约上的签押仍然有效。')+'</p>'+
        '<small>可以先听证言。付印后，本次旅程无法改版。</small><div class="row" id="proofActions"></div>','invoice');
      const row=$('proofActions');
      button(row,full?'改成遮名':'改成具名',()=>preview(full?'veil':'names'));
      button(row,full?'付印具名版':'付印遮名版',()=>{
        if(!Carbon.publish(p,edition))return;
        save();sound(360);story(Carbon.editions[edition],back);
      },'primary');
      button(row,'先留稿',back);
    };
    preview('veil');
  }
  function pressScene(n,done){
    if(n===4&&!p.press.compared){lightbox(done);return}
    if(n===6&&!p.press.edition){
      if(p.press.compared)pressProof(done);else lightbox(done);
      return;
    }
    done();
  }
  function questions(){
    const q=p.press;
    const leave=()=>{save();choices()};
    const menu=Carbon.notes(p).map(([ask,a,b,c])=>[ask,()=>{
      story([['母亲',a],[0,b],['母亲',c]],()=>{
        q.conversations[ask]=true;save();questions();
      });
    }]);
    for(const item of menu)if(q.conversations[item[0]])item[0]='✓ '+item[0];
    if(!q.edition)menu.push([q.compared?'再看一眼校样':'取出领粮单',()=>q.compared?pressProof(questions):lightbox(questions)]);
    menu.push(['接过笔',leave]);
    const line=q.edition==='names'?'母亲把报纸对折，恰好在叶迟名字的地方折了一道。她又把它摊平。':q.edition==='veil'?'母亲用指甲刮了刮蓝墨。下面的名字一点也没露出来。':'她把笔往我手里送。我把手收回了袖子里。';
    dialog('白昼里七号　·　桌子的两边',line,null,menu);
  }
  function journal(tab=p.letters.room?5:0){
    if(Tale.active(p)){deliveryBook();return}
    panel('book','<div class="binding"><h2>'+FolioUI.icon('feather')+'旅行手记</h2><div class="row tabs" id="tabs"></div><div class="bookMark">借风历　248 年</div></div><div class="page"><h3 id="heading"></h3><div id="entries"></div></div>','folio');
    const tabs=['风印 '+p.ink.length+'/8','托付 '+p.delivered.length+'/8','风物 '+p.found.length+'/20','终章 '+p.endings.length+'/3','历兽 '+p.rescued.length+'/3'];
    const addTab=(t,n)=>{
      const b=button($('tabs'),t,()=>journal(n),tab===n?'primary':'');
      b.setAttribute('aria-pressed',String(tab===n));FolioUI.tab(b,n);
    };
    tabs.forEach(addTab);
    if(Carbon.open(p))addTab('复写纸',6);
    if(Letters.visible(p))addTab('夹页 · '+(p.letters.choice?'已投递':'未署名'),5);
    $('heading').textContent=['找到母亲留下的八枚风印','把心意送到对方手里','群岛风土志','余日渡 · 故事的尽头','解救被借日困住的海兽'][tab];
    function entry(title,body,s){
      const row=document.createElement('div');row.className='entry';
      const b=document.createElement('b'),copy=document.createElement('div');
      b.textContent=title;copy.append(b,body);row.append(copy);$('entries').append(row);
      if(s)button(row,'指路',()=>focus(s));
      return row;
    }
    if(tab===6){$('heading').textContent='空凳上的半只面包';pressBook(entry)}
    if(tab===5)letterBook(entry);
    if(tab===0){
      if(p.morning?.done)entry(Tale.title[Tale.chapter(p)],'晨间送货图　·　'+p.morning.flavor+'面包，第三户是我。'+(p.ink.length>=6?'　随信附来一盒蓝颜料。':''));
      for(const n of [2,4,6,8])if(p.ink.length>=n){
        const lines=Tale.milestone(p,n),r=entry(Tale.title[n/2+1],lines[0][1]);
        button(r,'重读',()=>story(lines,()=>journal(0)));
      }
    }
    if(tab===0)histories.forEach((h,i)=>{
      const seen=p.talk.includes(i),got=p.ink.includes(i);
      if(i===0&&p.heat)entry('最后一炉余热',p.heat==='port'?'麦洛把港灯重新点亮了。船工告诉我，往东穿过两道浅滩，鲸会在水面换气。':'我听见母亲在窗里说「别用我的名字给你的船起名。它该去我没去过的地方。」');
      entry(islands[i].name+'　'+(got?'✦ '+h.seal:names[i+1]),got?h.echo:seen?h.clue:'前往当地，听听他的故事。',byId((seen?'s':'n')+i));
    });
    if(tab===1)histories.forEach((h,i)=>{
      const done=p.delivered.includes(i),has=p.talk.includes(i);
      const row=entry(has?h.parcel+' → '+names[h.to]+(done?'　✓':''):names[i+1],done?h.reply:has?h.ask:'还未会面。',done?null:byId('n'+(has?h.to-1:i)));
      if(has&&!done&&p.letters.choice)button(row,'盖戳寄出',()=>postParcel(i));
    });
    if(tab===2)for(const s of sites.filter(t=>t.type==='relic').sort((a,b)=>finished(p,b)-finished(p,a))){
      const done=finished(p,s);entry(lands[s.land].name+' · '+(done?s.name:'未发现'),done?s.body:'寻找藏在岛上的宝箱。',done?null:s);
    }
    if(tab===4)Sea.beasts.forEach(s=>entry(s.name+' · '+s.gift,finished(p,s)?s.after:s.intro,finished(p,s)?null:s));
    if(tab===3){
      entry('乘上渡母','集齐八枚风印。送完八份托付并收集十二件风物，可让八方共同承担风债。',byId('gate'));
      Sea.ends.forEach((e,i)=>{
        const open=p.endings.includes(i),r=entry(open?e[0]:'尚未写下的结局',open?e[1]+e[2]:'');
        if(open)button(r,'重读',()=>ending(i));
      });
    }
  }
  function encounter(s){
    if(finished(p,s)){story([[s.name,s.after]]);return}
    dialog('历兽 · '+s.name,s.intro+' 驾船依次触碰六道金环，避开红色弹幕。可用方向键或摇杆，完成后获得「'+s.gift+'」。',null,
      [['解开时间锁',()=>{close();hunt=Trials.hunt(s.index);$('hud').classList.add('hunt');$('flight').hidden=false}],['离开',close]]);
  }
  function endHunt(result){
    const s=Sea.beasts[hunt.index];hunt=null;
    $('hud').classList.remove('hunt');$('flight').hidden=true;Paint.render(p,false,face,false);
    if(result==='win'){add(p.rescued,s.index);save();story([[s.name,s.after]])}
    else if(result==='retry')dialog('被浪推回原处','小船经不起更多碰撞了。白羽帮你把漏水的地方补好。',0,[['再试一次',()=>encounter(s)],['稍后再来',close]]);
    else close();
  }
  function interact(){
    if(hunt||!near||mode||!playing||flight)return;
    follow=false;
    const s=near,i=s.land,h=histories[i];
    if(p.track===s.id||Carbon.lead(p)?.local===s)p.track=null;
    sound(490);save();
    if(s.type==='delivery'){deliverBread(s);return}
    if(Tale.active(p)&&s.id==='n0'){breakfast();return}
    if(remembered&&s.type!=='local'){deliveryBook();return}
    if(Tale.active(p)&&s.type==='npc'){
      const morningLines=['','今早有几张出生证明没有日期。我得去翻翻旧历。','正找人补船帆呢。你要画船？一会儿来，补丁可以画成花的。','赶集日的花环卖光了。我给你编一个草的吧。','风炉烤面包，外头焦，里头生。替我问问麦洛，怎么才能烤好？','线还没捻完。过了午我就能腾出手来。','今早笛塔总慢半拍。听，就像有人隔着墙在学。','今天换岗提前了。马儿盯着天上，怎么也不肯走。'];
      dialog(names[i+1],morningLines[i],i+1,[['翻看送货单',deliveryBook],['再会',close]]);return;
    }
    if(s.type==='letter'){letterEvent(s);return}
    if(s.type==='local'){
      const source=Carbon.points.findIndex(t=>t.local===s);
      if(Carbon.open(p)&&source!==-1){witness(source);return}
      localTalk(s);
    }
    else if(s.type==='dock')cross(s);
    else if(s.type==='beast')encounter(s);
    else if(s.type==='npc'){
      const incoming=mail(p,i);
      if(incoming>=0){
        const item=histories[incoming];
        dialog(names[i+1],'你带来了……'+item.parcel+'？',i+1,[['交给对方',()=>{
          add(p.delivered,incoming);save();
          story([[i+1,item.reply]],()=>{close();notice('完成托付　'+p.delivered.length+' / 8　·　可继续交谈')});
        }],['先聊聊',()=>talk(i)]]);
      }else talk(i);
    }else if(s.type==='relic'){
      if(!finished(p,s)){add(p.found,s.id);sound(1060);save()}
      dialog('风物 '+p.found.length+'/20　·　'+s.name,s.body,null,[['收进手记',close]]);
    }else if(s.type==='seal'){
      if(!i&&p.ink.includes(0)&&!p.heat)heatChoice();
      else if(p.ink.includes(i))story([[h.seal,h.echo]]);
      else if(!p.talk.includes(i))dialog(s.name,'风印紧闭。先去镇里拜访'+names[i+1]+'。',null,[['追踪居民',()=>focus(byId('n'+i))],['返回',close]]);
      else puzzle(i);
    }else gate();
  }
  function localTalk(s){
    const i=s.land;
    if(p.morning?.done&&i===0&&(s.name==='磨坊主'||s.name==='东港引水员')){
      const mill=s.name==='磨坊主';
      const line=p.ink.length>=6?(mill?'船坞的桨是用我的磨轴削的。你瞧，轴心里全是猫爪印。':'我把凳子锯成两块夹在船舷上了。这回爹的手穿过缆绳，还能抓住自己坐惯的木头。'):
        p.ink.length>=2?(mill?'我把门牌翻到白昼里那面了。要是有人找路，至少他认得一扇门。':'爹认出凳子了？我就知道。明天给他留一整只。'):
        (mill?'今天磨出来的面粉有海盐味。先前交给你的门牌拓印，可别弄丢了。':'早上你送来的半只面包不见了。空凳子上留下几粒云一样凉的面包屑。');
      story([[s.name,line]]);return;
    }
    const line=i===0&&s.name==='夜航人'&&p.heat==='window'?'我的铜扣借给夜航的朋友了。你母亲说了什么？坐下讲给我听听吧。':s.lines[p.ink.includes(i)?2:1];
    dialog(s.name,line,null,[['再会',close]]);
  }
  function talk(i){
    const h=histories[i];
    if(i===0&&p.ink.includes(0)&&!p.heat){heatChoice();return}
    if(p.talk.includes(i)){
      const body=i===0&&p.heat?(p.heat==='port'?'你看窗外，那几盏港灯亮起来了。昨晚有三条船跟着它们回了家。':'窗边那张桌子我替她空着。她说你怕苦，我就把糖罐挪到你这头了。'):p.ink.includes(i)?h.after:h.clue;
      dialog(names[i+1],body,i+1,[[p.ink.includes(i)?'查看托付':'追踪风印',()=>p.ink.includes(i)?journal(1):focus(byId('s'+i))],['再会',close]]);
    }else story([[i+1,h.intro],[i+1,h.clue],[i+1,'对了。'+h.parcel+'，'+h.ask]],()=>{
      add(p.talk,i);p.track='s'+i;close();notice(i===0?'面包纸里夹着一张退信　·　J 查看夹页':'收到托付　·　'+h.parcel+'　 J 查看');
    });
  }
  function heatChoice(){
    dialog('麦浪岬 · 面包里的窗','「炉子只够再热一次。」麦洛把最后一块炭交给你。港口的领航灯已经熄了两夜。面包里的那扇窗，也正一点点结霜。',1,[
      ['送到港口',()=>{
        p.heat='port';p.track='b0';save();
        story([[3,'看见了！先亮的是东岸那盏，接着西港也亮了。东边浅滩冒泡的地方，有头鲸困在昨天。要是有人能唤醒它……'],[0,'窗结冰了。我在雾里画下一艘回家的船。']]);
      }],
      ['再见妈妈一面',()=>{
        p.heat='window';save();
        story([['窗内的声音','「绫，别用我的名字给你的船起名。它该去我没去过的地方。」她一边说一边切面包，刀锋在空中停了很久。'],[0,'我把这句话写在了海图背面。再抬起头，窗里只剩下我自己的脸。']]);
      }]
    ]);
  }
  function puzzle(i){
    let b=Trials.board(i),guide=-2;
    const tips=['沿线一笔走遍所有航路。每段只能经过一次，可重复经过同一点。','点一盏灯会翻转自己和上下左右四邻。让九盏灯全部亮起。','点击风向标让它顺时针转动，找回失散的北风。让所有箭头向上。'];
    panel('puzzle','<h2>'+histories[i].site+'</h2><p>'+tips[b.kind]+'</p><div id="board" class="board"></div><div class="row" id="ctrl"></div>');
    function solved(){
      add(p.ink,i);p.track=null;sound(1150,.42);save();
      const h=histories[i],n=p.ink.length;
      const lines=[[h.seal+'　·　风印 '+n+'/8',h.echo]];
      lines.push(...Tale.milestone(p,n));
      story(lines,()=>pressScene(n,()=>{
        if(i===0&&!p.heat){heatChoice();return}
        close();notice(n===2?'J → 复写纸　·　寻找叶迟的家人':n===8?'前往海心　·　余日渡':'下一站已标在罗盘上');
      }));
    }
    function paint(){
      const el=$('board'),coord=n=>[n%3*34+16,(n/3|0)*34+16];
      el.innerHTML='<svg viewBox="0 0 100 100">'+b.edges.map(e=>{
        const [x,y]=coord(e/10|0),[u,v]=coord(e%10);
        const used=b.sequence.some((n,j)=>j&&Trials.edge(b.sequence[j-1],n)===e);
        return '<line x1="'+x+'" x2="'+u+'" y1="'+y+'" y2="'+v+'" stroke="'+(used?'#ffde84':'#69839a')+'" stroke-width="2"/>';
      }).join('')+'</svg>';
      b.cells.forEach((v,n)=>{
        if(b.kind===0&&!b.edges.some(e=>(e/10|0)===n||e%10===n))return;
        const lit=b.kind===0?b.sequence.at(-1)===n:b.kind===1?v:!v;
        const btn=button(el,b.kind===0?String(n+1):b.kind===1?v?'✦':'·':'↑→↓←'[v],()=>{
          if(!Trials.play(b,n)){notice('这段路无法通行，试试其他方向');return}
          guide=-2;if(Trials.solved(b))solved();else paint();
        },(lit?'lit ':'')+(guide===n?'next':''));
        const [x,y]=coord(n);btn.style.left=x+'%';btn.style.top=y+'%';
      });
    }
    button($('ctrl'),'重置',()=>puzzle(i));
    button($('ctrl'),'提示',()=>{guide=Trials.hint(b);if(guide===-1)notice('走入了死路，请重置航路');paint()});
    button($('ctrl'),'请白羽代绘',solved);
    paint();
  }
  function gate(){
    if(!available(p)){dialog('渡母之门','门缝里透出厨房的灯光。还差 '+(8-p.ink.length)+' 枚风印，才能接通天上的河。',null,[['查看手记',()=>journal()],['返回',close]]);return}
    dialog('终章　·　逆飞之海','渡母即将越过天缝。用 ← → 或 A / D 左右飞行，也可按住画面引导。让金羽穿过脚下的光带，收集至少 8 枚，撞上红色风暴须少于 5 次。',0,
      [['追上渡母',launch],['与白羽同飞（辅助）',arrival],['稍后',close]]);
  }
  function launch(){$('notice').style.opacity=0;flight=Trials.flight();flight.shield=p.rescued.includes(2)?2:0;close();$('flight').hidden=false}
  function finishFlight(result){
    const score=flight.lights;
    p.record=Math.max(p.record,score);flight=null;$('flight').hidden=true;save();
    if(result==='win')arrival();
    else dialog('风把你送回岸边','本次接住 '+score+' 枚金羽，最佳 '+p.record+' 枚。白羽抖掉翅膀上的雨水，正等你再次起飞。',0,[['再飞一次',launch],['与白羽同飞',arrival],['回到海边',close]]);
  }
  function arrival(){
    story([['白昼岛 · 第四天','你穿过一道窄窄的门。屋里有八千扇窗，每扇窗外都有一个昨天。桌边的女人比你只大两三岁，正用力压着一张纸。'],
      ['母亲','「绫，你长高了。」她松开手。你终于看清她压住的东西。一张借据，已经被她按出了十个血红的小洞。'],
      [0,'我小时候总在想，见了你一定要问，你凭什么把我丢下？现在我只想问，那时候，有没有人问过你愿不愿意？'],
      ['母亲','「没有。」她把笔递过来，笔杆上缠了厚厚一层棉线。看我不接，她小声说，「你外婆写信说，你学画画的时候，这么缠，手就不疼。」']],questions);
  }
  function choices(){
    const list=[['还清风债，群岛从此无风',()=>ending(0)],['替众人续借，留在岛上',()=>ending(1)]];
    if(available(p)===3)list.push(['把笔传给八方',()=>ending(2)]);
    list.push(['回岸继续寻访',close]);
    dialog('执笔人的名字',available(p)===3?'八方都收到了我的信。有三座岛愿意试着凑出一条渡船的时间。另外五座问，可不可以说不。':'还有一些声音没能传到天上。完成八份托付、找到至少十二件风物，或许能改写借据。',null,list);
  }
  function ending(i){
    const e=Sea.ends[i];
    add(p.endings,i);save();
    const lines=[['终曲　·　'+e[0],e[1]],[0,e[2]]];
    if(p.morning?.done)lines.push(['送货图 · 最后一笔',Tale.homecoming(p,i)]);
    const night=Carbon.nightShift(p,i);
    if(night)lines.push(night);
    lines.push(Carbon.coda(p,i));
    if(p.letters.choice)lines.push(['第零封信 · 后记',Letters.after[p.letters.choice][i]]);
    story(lines,()=>dialog('风迹绘卷　·　完','已写下 '+p.endings.length+' 种结局。你可以回到落笔前的海岸继续探索，或在手记里重读这段旅程。',null,[['继续漫游',close],['重写结局',choices]]));
  }
  function currentGoal(){
    if(Tale.active(p))return byId(p.track)||Tale.target(p);
    return p.letters.room?Letters.next(p):p.track==='letterDoor'?Letters.door:Carbon.lead(p)||goal(p);
  }
  function toggleGuide(){
    follow=!follow;destination=currentGoal();lastRoute='';
    if(follow)notice('正在引路　·　手动移动可停止');
  }
  function cross(d){
    near=null;
    const next=Nav.at(p.x,p.y)?d.sea:d;
    p.x=next.x;p.y=next.y;lastRoute='';save();
    if(next===d.sea)notice('已扬帆　·　靠近蓝色船标可登岸');
  }
  function update(dt){
    const pressed=(a,b)=>Number(keys.has(a)||keys.has(b));
    let dx=pressed('KeyD','ArrowRight')-pressed('KeyA','ArrowLeft')+stick[0];
    let dy=pressed('KeyS','ArrowDown')-pressed('KeyW','ArrowUp')+stick[1];
    if(hunt){
      const before=hunt.count;
      const result=Trials.sail(hunt,dt,dx,dy);
      if(result){endHunt(result);return}
      if(hunt.count!==before)sound(920);
      Paint.arena(hunt);$('flight').textContent='金环 '+hunt.count+' / 6　船体 '+ '♥'.repeat(hunt.life);
      return;
    }
    if(flight){
      const axis=steer===null?dx:Math.min(1,Math.max(-1,(steer-flight.x)*15));
      const result=Trials.step(flight,dt,axis);
      if(flight.hits&&flight.shield){flight.shield--;flight.hits--}
      Paint.fly(flight);$('flight').textContent='金羽 '+flight.lights+' / 8　风暴 '+flight.hits+' / 5　余 '+Math.ceil(26-flight.t)+' 秒';
      if(result)finishFlight(result);return;
    }
    elapsed+=dt;saveClock+=dt;p.time+=dt;
    if(Tale.active(p))p.time%=35;
    if(Math.hypot(dx,dy)>.1)follow=false;
    const room=Letters.rooms[p.letters.room],q=room?p.letters:p;
    const s=follow?destination:currentGoal(),town=room?.level||Nav.at(p.x,p.y),routeId=s.id+'-'+(town?.i??'ocean');
    if(lastRoute!==routeId||(!follow&&(!anchor||distance(anchor,q)>40))){
      lastRoute=routeId;anchor={x:q.x,y:q.y};path=room?Nav.route(q,s,town):Nav.plan(p,s);
    }
    while(path.length>1&&distance(q,path[0])<.03)path.shift();
    const way=path[0]||s;
    if(follow){
      const d=distance(q,way);
      if(!path.length){follow=false;notice('请靠近道路或码头再试')}
      else if(path.length===1&&d<(way.type==='npc'?32:12)){
        if(way.type==='dock'||way.dock)cross(way.dock||way);
        else {follow=false;notice('抵达 · '+s.name)}
      }else{dx=(way.x-q.x)/d;dy=(way.y-q.y)/d}
    }
    const len=Math.hypot(dx,dy),boost=dash||pressed('ShiftLeft','ShiftRight');
    if(len>.1){
      let speed=(town?p.rescued.includes(1)?120:86:p.rescued.includes(0)?241:172)*(boost?1.85:1)*dt/Math.max(len,1);
      if(!town&&p.letters.items.includes('bell'))speed*=1.2;
      if(follow)speed=Math.min(speed,distance(q,way));
      const x0=q.x,y0=q.y;
      Nav.move(q,dx*speed,dy*speed,town);
      if(follow&&speed>0&&q.x===x0&&q.y===y0){lastRoute='';follow=false;notice('路口转弯，按 G 重新规划')}
      face=Math.abs(dy)>Math.abs(dx)?dy<0?2:0:Math.sign(dx);
    }
    land=Paint.render(p,len>.1,face,boost&&len>.1,null,dx,dy);
    if(!room&&land&&!p.visited.includes(land.i)){
      add(p.visited,land.i);notice('踏上 '+land.name+'　·　已开通乘风航线');save();
    }
    const bearing=Math.atan2(way.y-q.y,way.x-q.x);
    const morning=Tale.active(p);
    FolioUI.hud(p,room,land,s,bearing,distance(q,s),follow);
    const townHere=land?.level;
    near=room?Letters.near(p):sites.filter(t=>{
      if(t.type==='beast')return !townHere&&!finished(p,t)&&distance(t,p)<100;
      return t.land===townHere?.i&&distance(t,p)<54&&Nav.segment(p,t,(x,y)=>Nav.road(townHere,x,y),4);
    }).sort((a,b)=>distance(p,a)-distance(p,b))[0]||Nav.dock(p);
    const bystander=townHere?.locals.find(t=>distance(p,t)<32&&Nav.segment(p,t,(x,y)=>Nav.road(townHere,x,y),4));
    if(bystander&&(!near||near.type==='npc'&&finished(p,near)&&distance(p,near)>distance(p,bystander)))near=bystander;
    const lead=Carbon.lead(p);
    if(!room&&lead&&townHere?.i===lead.land&&distance(lead,p)<32&&Nav.segment(p,lead,(x,y)=>Nav.road(townHere,x,y),4))near=lead.local;
    if(!room&&Letters.visible(p)&&town?.i===0&&distance(p,Letters.door)<35)near=Letters.door;
    if(morning&&p.morning.flavor){
      const job=Tale.jobs.find(v=>!p.morning.signed.includes(v.k)&&distance(v,p)<35);
      if(job)near=job;
    }
    $('act').hidden=!near;
    if(near){
      let verb=near.type==='dock'?(land?'扬帆出海':'登岸 · '+lands[near.land].name):near.type==='npc'?(mail(p,near.land)>=0?'转交托付':'交谈 · '+names[near.land+1].split(' · ')[1]):near.type==='relic'?'查看宝箱':near.name;
      if(morning&&near.id==='n0')verb=p.morning.signed.length===2?'交还送货图':'和麦洛说话';
      if(near.type==='delivery')verb='送早饭 · '+near.name.split(' · ')[1];
      if($('verb').textContent!==verb)$('verb').textContent=verb;
    }
    $('hint').hidden=elapsed>22;
    if(saveClock>3){save();saveClock=0}
  }
  for(let j=0;j<23;j++){
    const el=document.createElement('i');el.style.left=(j*109%138)+'%';
    el.style.animationDuration=(9+j%8)+'s';el.style.animationDelay=(-j*3.13)+'s';el.style.opacity=.5+j%4*.12;$('petals').append(el);
  }
  $('begin').onclick=()=>{sound();start(!read())};
  $('guidance').onclick=guide;$('audio').onclick=toggleSound;
  $('bookBtn').onclick=()=>journal();$('option').onclick=options;
  $('mapBtn').onclick=$('place').onclick=()=>chart();$('bearing').onclick=toggleGuide;
  $('act').onclick=interact;
  $('leave').onclick=()=>{if(hunt)endHunt();else{flight=null;$('flight').hidden=true;close()}};
  addEventListener('keydown',e=>{
    if(e.ctrlKey||e.altKey||e.metaKey)return;
    if(e.key==='Tab'||e.key==='F5'||e.key==='F11'||e.key==='F12')return;
    if(e.target.id==='shiftSheet'&&e.key!=='Escape')return;
    if(e.key==='Enter'&&document.activeElement?.tagName==='BUTTON'&&document.activeElement.offsetWidth>0)return;
    e.preventDefault();if(e.repeat)return;
    const k=e.code;
    if(mode){
      if(mode==='atlas'){
        if(k==='Escape')$('atlasBack').click();
        else if(k==='KeyM')close();
        return;
      }
      if(mode==='story'&&k==='Escape'&&$('panel').querySelector('h2').textContent.includes('面包里的窗'))return;
      if(k==='Escape'||mode==='map'&&k==='KeyM'||mode==='book'&&k==='KeyJ')close();
      else if(mode==='story'&&['KeyE','Space','Enter'].includes(k)){
        const opts=$('panel').querySelectorAll('button');
        if(opts.length===1)opts[0].click();else opts[0].focus();
      }
      return;
    }
    if(!playing){if(k==='Enter'||k==='Space')$('begin').click();return}
    if(hunt){if(k==='Escape')endHunt();else keys.add(k);return}
    if(flight){if(k==='Escape'){flight=null;$('flight').hidden=true;close()}else keys.add(k);return}
    if(k==='KeyH'||scenic&&k==='Escape'){toggleScenic();return}
    if(scenic){
      if(k==='Equal'||k==='NumpadAdd')zoomScenic(1);
      else if(k==='Minus'||k==='NumpadSubtract')zoomScenic(-1);
      else keys.add(k);
      return;
    }
    if(k==='KeyG')toggleGuide();else if(k==='KeyM')chart();else if(k==='KeyJ')journal();else if(k==='Escape')options();
    else if(['KeyE','Space','Enter'].includes(k))interact();else keys.add(k);
  });
  addEventListener('keyup',e=>keys.delete(e.code));
  addEventListener('blur',()=>{reset();save()});addEventListener('pagehide',save);
  function drag(el,move,up){
    el.onpointerdown=e=>{el.setPointerCapture(e.pointerId);move(e)};
    el.onpointermove=e=>{if(el.hasPointerCapture(e.pointerId))move(e)};
    el.onlostpointercapture=up;
  }
  drag($('stick'),e=>{
    const b=$('stick').getBoundingClientRect(),x=e.clientX-b.x-b.width/2,y=e.clientY-b.y-b.height/2,d=Math.max(32,Math.hypot(x,y));
    stick=[x/d,y/d];$('stick').firstChild.style.transform='translate('+stick[0]*32+'px,'+stick[1]*32+'px)';
  },()=>{stick=[0,0];$('stick').firstChild.style.transform=''});
  drag($('dash'),()=>dash=true,()=>dash=false);
  drag($('scene'),e=>{if(flight)steer=e.clientX/innerWidth},()=>steer=null);
  let prev=performance.now();
  function frame(now){
    const dt=Math.min(.05,(now-prev)/1000);prev=now;
    if(playing&&!mode)update(dt);
    else if(playing&&crossing!=null&&crossing<8){
      crossing=Math.min(8,crossing+dt);Paint.render(p,false,2,false,crossing);
    }
    requestAnimationFrame(frame);
  }
  function redrawPaused(){
    if(playing&&mode&&!flight&&!hunt)Paint.render(p,false,face,false);
  }
  addEventListener('resize',()=>{
    redrawPaused();
    if(mode==='atlas')$('atlasView').onresize();
  });
  for(const img of [Paint.cast,Paint.market,...Paint.images,...Paint.hidden])img.addEventListener('load',redrawPaused);
  title();requestAnimationFrame(frame);
})();
