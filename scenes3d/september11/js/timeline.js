'use strict';
// Editing time (seconds) and historical time (local minutes) are distinct.
const Chronicle = (() => {
  const chapters = [
    ['08:30','曼哈顿的清晨','纽约，哈德逊河。通勤渡轮驶向曼哈顿下城，世界贸易中心双塔矗立在河岸上。'],
    ['08:46','北塔遭撞击','美国航空 11 号航班撞入世贸中心北塔。纽约消防员、警察与急救人员赶往现场。'],
    ['09:03','南塔遭撞击','联合航空 175 号航班撞入南塔。两座大楼内的人们沿楼梯向下疏散。'],
    ['09:37','五角大楼遇袭','美国航空 77 号航班撞入五角大楼西侧。大楼内的人员撤离，消防队赶到现场。'],
    ['09:59','南塔倒塌','南塔首先倒塌。尘浪涌进附近街道，救援人员和疏散的人群被尘雾笼罩。'],
    ['10:03','93 号航班坠毁','乘客和机组人员反抗劫机者后，联合航空 93 号航班坠毁在宾州尚克斯维尔附近。'],
    ['10:28','北塔倒塌','北塔倒塌。曼哈顿下城的救援行动仍在继续，许多人经水路撤离。'],
    ['10:30','铭记逝者','这一天，2,977 人在恐怖袭击中遇难。谨以此作悼念逝者，致敬救援者。']
  ].map(([time,title,text],i)=>({
    time,title,text, at:i*16, minute:60*Number(time.slice(0,2))+Number(time.slice(3))
  }));
  const duration=chapters.at(-1).at;
  const clamp=(x,min=0,max=1)=>Math.min(max,Math.max(min,x));
  function frame(seconds){
    const t=clamp(seconds,0,duration);
    const index=Math.floor(t/16);
    const a=chapters[index], b=chapters[index+1]||a;
    // Hold the minute on the two impacts and during the visible collapses.
    const hold=[0,4,4,3,10,3,10,0][index];
    const minute=Math.floor(a.minute+(b.minute-a.minute)*clamp((t-a.at-hold)/(16-hold)));
    const pad=n=>String(n).padStart(2,'0');
    return {t,index,chapter:a,clock:pad(Math.floor(minute/60))+':'+pad(minute%60)};
  }
  function tower(t,i){
    const hit=t-chapters[1+i].at, fall=t-chapters[6-2*i].at;
    const progress=clamp(fall/9);
    return {hit,fall,drop:progress**1.8,approach:hit>=-4.5 && hit<0};
  }
  // 10:15 EDT occurs twelve historical minutes into the fifth interval.
  const facadeFall=chapters[5].at+3+13*12/25;
  const sites=[
    {name:'纽约 · 曼哈顿',views:['河岸全景','双塔近景','高空远眺','塔顶俯瞰','撤离码头']},
    {name:'弗吉尼亚 · 阿灵顿',views:['五环全景','西侧草坪','消防救援']},
    {name:'宾州 · 尚克斯维尔',views:['山谷全景','铁杉林缘','牧场远眺']}
  ];
  const cuts=[
    [0,0,0],[37,0,4],[43,1,0],[52,1,1],[56,1,2],[60,0,0],
    [75,2,0],[84,2,1],[89,1,1],[93,0,0],[106,0,4],[112,0,0]
  ];
  function shot(t){
    const [start,site,view]=cuts.findLast(c=>t>=c[0])||cuts[0];
    return {start,site,view};
  }
  function caption(t,site,view){
    if(t>=duration)return chapters[7];
    const f=frame(t);
    if(site===1){
      if(t<48)return {title:'波托马克河畔',text:'弗吉尼亚州阿灵顿。五座同心五边形楼环绕中央庭院，河对岸是华盛顿特区。'};
      if(t>=facadeFall)return {title:'西侧局部坍塌',text:'约 10:15，五角大楼西侧的部分外环楼体坍塌。消防员继续扑救楼内的火灾。'};
      if(t>=54)return {title:'阿灵顿的救援',text:'来自阿灵顿和周边地区的消防员在大楼外铺设水带，医护人员接应撤出的人们。'};
      return chapters[3];
    }
    if(site===2){
      if(t<80)return {title:'尚克斯维尔附近',text:'宾夕法尼亚州萨默塞特县。曾经的露天煤矿已复垦为草地，铁杉林沿着草地边缘生长。'};
      if(t>=84)return {title:'林地边缘',text:'当地居民和志愿消防员赶往现场。93 号航班上的 33 名乘客和 7 名机组人员全部遇难。'};
      return chapters[5];
    }
    if(view===4&&t>=32)return {title:'沿水路撤离',text:'渡轮和各类船只往返于曼哈顿与对岸之间，接走聚集在滨水地带的人们。'};
    if(f.index===3||f.index===5)return {title:'曼哈顿下城',text:f.index===3?'双塔仍在燃烧。救援人员进入楼内，人群继续沿楼梯和街道疏散。':'南塔倒塌后的尘雾笼罩着街区，北塔仍在燃烧。'};
    return f.chapter;
  }
  return {chapters,duration,clamp,frame,tower,sites,shot,caption,facadeFall};
})();
if(typeof module!=='undefined') module.exports=Chronicle;
