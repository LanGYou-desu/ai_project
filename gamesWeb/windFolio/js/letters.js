// Rooms use their own coordinates. The saved surface position never leaves the archipelago.
'use strict';
const Letters=(()=>{
  const sea=typeof module==='undefined'?Sea:require('./world');
  const nav=typeof module==='undefined'?Nav:require('./navigation');
  const door={id:'letterDoor',name:'长椅下的退信',type:'letter',land:0,...nav.towns[0].pos(701,453)};
  function room(i,name,art,roads,foreground,spots){
    const level=nav.build({roads,center:[768,512],lamps:[],foreground},{x:0,y:0},-i,.68);
    const points=spots.map(([id,label,x,y])=>({id,name:label,...level.pos(x,y),type:'letter'}));
    return {i:-i,name,art,level,points,find:id=>points.find(t=>t.id===id)};
  }
  const rooms={
    post:room(1,'无日退信局','post',[
      [93,515,535,1043,535],[61,453,470,1094,470],[36,788,424,768,276],
      [55,525,606,1103,606],[55,768,562,768,753],[38,768,753,768,950],
      [25,517,560,425,569,383,635,216,645],[28,1082,533,1157,573,1322,595],
      [29,1038,457,1143,456],[35,618,561,608,721,706,773,768,753,861,767,953,656,948,560]
    ],[
      [882,92,635,164,647,237,675,444,687,515,670,526,858,112,873],
      [888,1010,861,1013,674,1069,685,1244,687,1420,631,1445,659,1418,871],
      [959,587,835,609,795,639,827,688,824,712,863,712,956,609,959],
      [959,826,865,850,819,891,840,920,796,946,849,939,948,821,958],
      [610,285,566,307,530,353,516,358,579,331,606,317,586,290,583],
      [549,1165,475,1202,439,1243,466,1248,495,1221,541,1187,531]
    ],[['exit','地面出口',768,940],['desk','烛光书桌',402,600],['clock','逆走邮钟',768,279],
       ['gate','青铜门',1314,593],['sort','无主信格',1092,456],['rose','蜡封木箱',209,641]]),
    ferry:room(2,'蝶渡站','ferry',[
      [106,579,549,948,549],[76,614,621,934,621],[55,603,478,933,478],[40,767,440,767,233],
      [57,768,619,768,933],[42,675,706,851,706],[33,610,682,682,741,768,763,882,736,974,659],
      [36,560,568,483,601,397,625,161,625,84,584],[34,966,542,1062,596,1150,638,1312,638,1447,610],
      [24,1245,639,1247,572],[19,329,626,329,598]
    ],[
      [732,0,672,173,676,180,639,191,674,429,677,437,638,455,677,462,719,0,723],
      [734,1087,681,1093,643,1106,676,1342,678,1354,641,1367,680,1535,679,1535,723,1089,721],
      [821,444,673,503,723,518,694,533,748,621,778,640,733,659,791,650,837,519,795,459,737],
      [820,885,779,903,742,919,774,1001,749,1011,696,1027,724,1075,684,1087,721,990,791,887,823],
      [980,864,932,887,925,899,880,915,924,1022,954,925,983,867,979],
      [618,1281,582,1308,539,1355,539,1376,566,1348,592,1303,603]
    ],[['back','退信局阶梯',768,939],['booth','玻璃票亭',328,604],['bench','花树长椅',1247,581],
       ['ship','最后一班船',767,218],['wake','水下的铃声',85,590],['tide','尽头的栏杆',1441,610]])
  };
  const visible=p=>p.talk.includes(0)||!!p.letters?.entered;
  function restore(p){
    const q=p.letters={room:null,items:[],choice:null,entered:false,clues:[],...p.letters};
    if(!Array.isArray(q.items))q.items=[];
    if(!Array.isArray(q.clues))q.clues=[];
    const r=rooms[q.room];
    if(!r?.level||!Number.isFinite(q.x)||!Number.isFinite(q.y)||!nav.road(r.level,q.x,q.y))q.room=null;
    if(q.room==='ferry'&&!q.items.includes('key'))q.room=null;
  }
  function travel(p,name,point){
    const q=p.letters;
    if(name==='ferry'&&!q.items.includes('key'))return false;
    if(name){
      const r=rooms[name],t=r.find(point);
      q.x=t.x;q.y=t.y;q.entered=true;
      if(name==='ferry')q.sailed=true;
    }
    q.room=name;
    if(p.track===door.id)p.track=null;
    return true;
  }
  const items={
    stamp:['倒齿邮戳','钟面上留着三道齿痕。拿到楼梯尽头的邮钟前，照着信纸的顺序盖戳。'],
    key:['零点钥匙','青铜门的钥匙。退信局东墙那扇门通往另一天。'],
    ticket:['半张蝶票','票角印着一棵开白花的树。另一半在等船的人手中。'],
    letter:['第零封信','两张票合在一起，背面是一封还没有决定收信人的信。去北边码头投递。'],
    lantern:['磷光灯芯','白羽把灯芯衔在嘴里。回到群岛后，入夜会照亮周围更大的范围。'],
    bell:['浮潮铃','风吹过时，小船的吃水浅了半寸。海上航速额外提高两成。'],
    seal:['归信印','在手记的「托付」页盖戳，纸船会代你送达未完成的托付。']
  };
  const after={
    home:['没风的第一个冬夜，门外传来三短一长的敲门声。妈妈腾不出手，正用两只胳膊抱着一袋面粉。我给她开了门。','白昼岛的厨房里，妈妈教我敲那串暗号。我在桌子底下敲回去。她俯身来找我，笑得像个小孩。','轮到妈妈搭船那年，她在船舷上轻轻敲了三短一长。码头那头，有人用一只空糖罐应了她。'],
    sea:['人们把退信裁成船桨的图纸。第一把桨上写着「你回来那天，我不去上工」。','我住进云里的第二天，八千户人家寄来八千种天气。轮到麦浪岬，信封里全是烤焦的面包屑。','新节日的第一条规矩是「写错地址也得送」。小孩子们把信寄给海，第二天，滩上开满了纸花。']
  };
  function next(p){
    const q=p.letters,has=id=>q.items.includes(id);
    const id=q.room==='post'?(!has('stamp')?'desk':!has('key')?'clock':q.choice?'exit':'gate'):
      q.choice?'back':!has('ticket')?'booth':!has('letter')?'bench':'ship';
    return rooms[q.room].find(id);
  }
  function near(p){
    const q=p.letters,r=rooms[q.room];
    return r.points.filter(t=>sea.distance(t,q)<42&&nav.segment(q,t,(x,y)=>nav.road(r.level,x,y),1))
      .sort((a,b)=>sea.distance(a,q)-sea.distance(b,q))[0];
  }
  return {door,rooms,visible,restore,travel,items,after,next,near};
})();
if(typeof module!=='undefined')module.exports=Letters;
