'use strict';
function Edition(api){
 const {show,panel,play,say,save,ping,btn,read,log,toast}=api,P=Proofs;
 let board;
 function decide(i){
   const p=read(),a=P.cases[i];
   if(P.count(p,i)<2||p.rulings[i]!=null)return;
   const choose=k=>()=>{
    p.rulings[i]=k;save();
    const n=P.filed(p),lines=[[-1,a[k+5],a[1]+' · 回音']];
    if(n===1)lines.push([0,'第一次落笔，我就懂了莳婆为什么总是把失物簿锁起来。写在这里的每个名字，都可能被别人拿去用。']);
    if(n===4)lines.push([4,'你母亲来站里求我的时候，你还够不到这个柜台。她说，如果做一件失物就能过检票口，先放她过去。'],[0,'那我什么时候才能算一个人？'],[4,'那天我没问她这句话。我该问的。']);
    if(n===7)lines.push([0,'交接簿上印着七只手。妈妈终于可以按时回家了。'],[-1,'接通六城，去合印天门的道岔。你可以申请一次前所未有的全线误点。']);
    say(lines);
   };
   say([[-1,a[2],a[1]],[0,'交出去的稿子就不能收回了。']],null,[[a[3],choose(0)],[a[4],choose(1)],['先保留证词',()=>log('case')]]);
 }
 function complete(){
  const p=read(),id=p.id,a=P.shelves[id],i=P.suit(id);
  const first=!p.records.includes(id);
  Rail.add(p.records,id);save();ping(990,.4);
  const lines=[[-1,a[5],a[3]+' · 校样']];
  if(first){
    if(p.records.length===3)lines.push([-1,'三次校印让指尖沾上了金粉。随行灯点亮了。']);
    if(p.records.length===7)lines.push([-1,'获得工务通行章。此后步行与快跑速度提高两成。']);
    if(p.records.length===21)lines.push([-1,'二十一页终于装订成册。最后一张有两层厚，发车之后才能拆开。']);
    lines.push([-1,'《'+P.cases[i][1]+'》已收录 '+P.count(p,i)+' / 3。'+(P.count(p,i)<2?'打开手账的「校样」页，寻找第二份证词。':'你可以随时在手账里复读这些记录。')]);
  }
  say(lines,()=>{if(P.count(p,i)>=2&&p.rulings[i]==null)decide(i)});
 }
 function use(key){
  const p=read(),id=p.id,a=P.shelves[id];
  if(key==='plate'){
    const first=!p.plates.length;
    Rail.add(p.plates,id);save();
    const lines=[[-1,a[4],a[3]]];
    if(first)lines.unshift([0,'第四百二十一号……这张调查单上的号码，和我的学徒徽章一模一样。'],[4,'登记簿的字能刮掉，压在铜版上的笔迹可还在。找两家对一对，就知道谁改过。','莳婆 · 站内电话']);
    lines.push([-1,'印版已收好。到下层的'+a[2]+'用印刷机还原证词。']);
    return say(lines,null,[['去'+a[2],()=>api.pin(id,'press')],['稍后再去',()=>{}]]);
  }
  if(!p.plates.includes(id))return say([[-1,'印刷机的铜槽空着。先去上层的'+a[1]+'找「'+a[3]+'」。']],null,[['去找印版',()=>api.pin(id,'plate')],['离开',()=>{}]]);
  if(p.records.includes(id))return complete();
  board=P.puzzle(id);display();
 }
 function display(){
  const p=read(),wet=P.path(board.tiles).wet;
  const cells=board.tiles.map((m,j)=>{
   const arms=[1,2,4,8].filter(v=>v&m).map(v=>'<path d="M50 50 L'+({1:'50 0',2:'100 50',4:'50 100',8:'0 50'})[v]+'"/>').join('');
   return btn('pipe-'+j,'<svg viewBox="0 0 100 100">'+arms+'<circle cx="50" cy="50" r="10"/></svg>',wet.includes(j)?'wet':'','aria-label="转动第'+(j+1)+'格"');
  }).join('');
  panel('press','还原印版 · '+P.shelves[p.id][3],'<p>点击方格顺时针旋转，让墨从左上角的左口流向右下角的右口。</p><div class="pipes">'+cells+'</div><div class="bar">'+btn('align','校准一格')+btn('reprint','重新排版')+btn('print','委托印刷')+'</div>');
 }
 function command(a,i){
  if(a==='rule')return decide(i);
  if(a==='print')return complete();
  if(a==='reprint')board=P.puzzle(read().id);
  if(a==='pipe')board.tiles[i]=P.spin(board.tiles[i]);
  if(a==='align'){
    const j=board.goal.findIndex((n,k)=>n!==board.tiles[k]);
    if(j>=0)board.tiles[j]=board.goal[j];
  }
  if(P.path(board.tiles).ok)complete();else display();
 }
 function journal(section){
  const p=read();
  if(p.step<4)return section('失物第四百二十一号','早班结束后，可以前往上层寻找失物的印版。');
  return section('失物第四百二十一号','上层取印版，下层接通墨路。每卷至少需要两站的证词，七卷签完可在天门申请停机。<br>校样 '+p.records.length+' / 21　　签发 '+P.filed(p)+' / 7')+
   P.cases.map((a,i)=>{
     const ready=P.count(p,i)>=2,filed=p.rulings[i]!=null;
     const detail=a[0].map(id=>{
       if(Rail.lock(p,id))return '<p>未明站台 · '+Rail.lock(p,id)+'</p>';
       if(p.records.includes(id))return '<details><summary>✓ '+World.stops[id].name+' · '+P.shelves[id][3]+'</summary>'+P.shelves[id][5]+'</details>';
       const found=p.plates.includes(id);
       return btn('pin-'+id+'-'+(found?'press':'plate'),World.stops[id].name+' · '+(found?'印刷':'找印版'));
     }).join('');
     const witness=P.replies[i][0];
     const visit=filed&&!p.heard.includes(i)?btn('pin-'+witness+'-talk','回访'+World.stops[witness].npc):'';
     return section((i+1)+'　'+a[1]+'　'+P.count(p,i)+'/3',filed?a[p.rulings[i]+5]:ready?a[2]:P.count(p,i)?'还缺一份独立证词。':'从下面三站中任选两站，核对证词。',detail+visit+(ready&&!filed?btn('rule-'+i,'决定如何刊印','primary'):''));
   }).join('');
 }
 return {use,command,journal};
}
