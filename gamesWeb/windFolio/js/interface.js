// Shared brass engraving and the little sky inside the navigator's watch.
'use strict';
const FolioUI=(()=>{
  const $=id=>document.getElementById(id);
  const glyphs={
    map:'M2 5l7-3 7 3 6-3v17l-6 3-7-3-7 3zM9 2v17m7-14v17M4 15l2-4m5-1 2 2m5-1 2-3',
    book:'M12 6Q7 2 2 4v15q5-2 10 2 5-4 10-2V4q-5-2-10 2v15M5 8l4 1m-4 3 4 1m7-10v10l2-2 2 2V3',
    options:'M4 6h5m4 0h7M4 12h10m4 0h2M4 18h3m4 0h9M9 4h4v4H9zM14 10h4v4h-4zM7 16h4v4H7z',
    feather:'M3 22L16 9M5 20Q4 9 15 4L22 2l-2 8-5 1 3 2Q14 20 5 20Z',
    seal:'M12 1l3 7 7 4-7 3-3 8-3-8-7-3 7-4zM12 8v8M8 12h8',
    box:'M2 8l10-5 10 5v10l-10 4-10-4zM2 8l10 5 10-5m-10 5v9M7 6l10 5v5',
    jar:'M8 3h8M9 3v5C1 11 3 20 10 21h4c7-1 9-10 1-13V3M7 14q4-3 10 0m-6 3h2',
    flag:'M5 22V3q4-2 8 0t8 0l-4 6 3 6q-3 2-7 0t-8 0',
    whale:'M3 7q2 3 5 0c5-5 13-1 13 5 0 7-15 10-17 1L1 11l3-1zM17 10v1m-9 3 2 6 4-5m1-12 2-2 3 1',
    paper:'M4 4h14v17H4zM7 2h14v16M8 9h6m-6 4h6m-6 4h3',
    mail:'M2 5h20v14H2zM2 5l10 9L22 5M2 19l7-8m6 0 7 8',
    compass:'M12 2a10 10 0 1 1-.01 0M17 6l-2.5 8.5L7 18l3-9zM10 9l4 5'
  };
  function icon(name){
    return '<svg class="glyph" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.55" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="'+glyphs[name]+'"/></svg>';
  }
  const phases=['晨光','白昼','暮色','入夜','黎明'];
  function dial(i){
    const c=$('sky').getContext('2d'),night=i===3;
    const put=(x,y,w,h,col)=>{c.fillStyle=col;c.fillRect(x,y,w,h)};
    const sky=[['#3c90ce','#ffdda2'],['#2461a9','#7ce1ed'],['#674685','#ffb16c'],['#110e49','#467cc9'],['#5a559c','#ffb991']][i];
    const grad=c.createLinearGradient(0,0,0,42);
    grad.addColorStop(0,sky[0]);grad.addColorStop(1,sky[1]);put(0,0,64,64,grad);
    if(night)for(let k=0;k<25;k++)put(k*47%64,k*k*3%33,1,1,'#fff9cb');
    const x=[26,35,42,36,22][i],y=[24,19,30,18,31][i],r=night?10:9;
    for(let j=-r;j<=r;j++){
      const d=Math.round(Math.sqrt(r*r-j*j));
      const end=night&&j<6?3-Math.sqrt(100-(j+3)**2):d;
      put(x-d,y+j,Math.max(0,d+Math.round(end)+1),1,night?'#fffad5':j<6?'#fffad0':'#ffbc54');
    }
    for(const [a,b] of [[4,19],[39,29],[18,35]]){
      const color=night?'#8c9acf':'#fff3d8';
      put(a,b,21,2,color);put(a+6,b-3,10,3,color);put(a+14,b-2,5,2,color);
    }
    for(let j=0;j<64;j++){
      const h=32+Math.floor(Math.sin(j/5)*4+Math.sin(j*.94)*2);
      put(j,h,1,16,night?'#253969':'#487fb0');
      put(j,Math.floor(44-14*Math.abs(32-j)/32),1,11,night?'#12243d':'#154f64');
    }
    put(0,43,64,21,night?'#18376b':'#248699');
    for(let j=0;j<21;j++)put(x-5+(j*19%10),43+j,2+j%7,1,j%3?'#ffeba1':'#79dcdf');
    for(let j=0;j<8;j++)put(j*23%64,46+j*7%15,8,1,'#a0dce5');
    put(14,24,5,13,'#fff5d5');put(13,27,7,3,'#db5144');put(13,22,7,2,'#492f38');put(15,20,3,2,'#d13c29');
    put(10,35,14,3,'#173942');
    if(night)put(15,24,3,2,'#ffce6d');
  }
  const text=(id,s)=>{const el=$(id);if(el.textContent!==s)el.textContent=s};
  function hud(p,room,land,goal,bearing,distance,follow){
    const morning=Tale.active(p),t=p.time%210;
    const i=morning?0:t<57?1:t<77?2:t<173?3:4;
    if($('sky').dataset.phase!==String(i)){$('sky').dataset.phase=i;dial(i)}
    text('phase',room?'夹页':phases[i]);
    text('where',room?.name||land?.name||'余日海');
    text('chapter',room?'第零封信':morning?'赶集日 · 送早饭':Tale.title[Tale.chapter(p)]);
    const total=room?7:morning?2:8,n=room?p.letters.items.length:morning?p.morning.signed.length:p.ink.length;
    text('count',n+' / '+total);
    const mapLabel=room?'当地地图':morning?'送货图':'海图';
    text('mapLabel',mapLabel);
    const name=goal.type==='relic'&&!Sea.finished(p,goal)?'岛上风物':goal.name;
    text('target',name+'　'+Math.round(distance/4)+' 步　'+(follow?'停止':'引路'));
    $('bearing').classList.toggle('following',follow);
    $('pointer').style.transform='rotate('+bearing+'rad)';
  }
  function tab(el,n){
    el.insertAdjacentHTML('afterbegin',icon(['seal','box','jar','flag','whale','mail','paper'][n]));
  }
  function title(data){
    $('logline').hidden=!data;
    if(data){
      const room=Letters.rooms[data.letters.room];
      const a=room?.name||Sea.landAt(data.x,data.y)?.name||'余日海';
      text('logline',a+'　◆　'+(room?'第零封信':Tale.title[Tale.chapter(data)]));
    }
  }
  $('option').innerHTML=icon('options');
  $('mapBtn').insertAdjacentHTML('afterbegin',icon('map'));
  $('bookBtn').insertAdjacentHTML('afterbegin',icon('book'));
  return {icon,hud,tab,title};
})();
