'use strict';
// Editing time (seconds) and historical time (local minutes) are distinct.
const Chronicle = (() => {
  const chapters = [
    ['08:30','曼哈顿的清晨','纽约，哈德逊河。通勤渡轮驶向曼哈顿下城，世界贸易中心双塔矗立在河岸上。'],
    ['08:46','北塔遭撞击','美国航空 11 号航班撞入世贸中心北塔。纽约消防员、警察与急救人员赶往现场。'],
    ['09:03','南塔遭撞击','联合航空 175 号航班撞入南塔。两座大楼内的人们沿楼梯向下疏散。'],
    ['09:37','五角大楼遇袭','在弗吉尼亚州阿灵顿，美国航空 77 号航班撞入五角大楼。画面仍在纽约。'],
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
    const hold=[0,4,4,2,10,2,10,0][index];
    const minute=Math.floor(a.minute+(b.minute-a.minute)*clamp((t-a.at-hold)/(16-hold)));
    const pad=n=>String(n).padStart(2,'0');
    return {t,index,chapter:a,clock:pad(Math.floor(minute/60))+':'+pad(minute%60)};
  }
  function tower(t,i){
    const hit=t-chapters[1+i].at, fall=t-chapters[6-2*i].at;
    const progress=clamp(fall/9);
    return {hit,fall,drop:progress**1.8,approach:hit>=-4.5 && hit<0};
  }
  return {chapters,duration,clamp,frame,tower};
})();
if(typeof module!=='undefined') module.exports=Chronicle;
