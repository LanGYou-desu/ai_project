'use strict';
const Outlook=(()=>{
 const sites=[
  ['云山全境','云下是深谷，云上有三座主峰。九座红桥把坊市、山门和宫阙连在一起。',[221,215,640,0,141,0,36]],
  ['南门灯市','走过挂满红灯的南门，行商在双色布篷下摆开货物。入夜后，灯火会从这里一路亮到山巅。',[22,69,289,0,64,230,67]],
  ['飞瀑虹桥','四道瀑布从临崖的石槽倾泻入云。桥边的红灯，是船工从雾里辨认城门的路标。',[115,112,189,72,83,120,68]],
  ['白玉天阶','越过山门，循九十二级长阶向上。沿路看见的第一面金纹朱旗，就是内城的入口。',[9,100,201,0,138,28,65]],
  ['七重风塔','风塔立在西峰。相传每层檐下的铃声都不同，听到第七声，满载绢帛的云舟便要返航。',[-99,214,86,-219,197,-74,48]],
  ['凌霄金殿','主峰顶上，五重碧瓦飞檐逐层收拢。转过殿角，樱林尽处还能望见更远的山寺。',[79,232,86,0,214,-63,54]]
 ];
 const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
 function pose(i){
  const [x,y,z,a,b,c,fov]=sites[i][2],radius=Math.hypot(x-a,y-b,z-c);
  return {x:a,y:b,z:c,yaw:Math.atan2(x-a,z-c),pitch:Math.asin((y-b)/radius),radius,fov}
 }
 function eye(p){
  const d=p.radius*Math.cos(p.pitch);
  return [p.x+d*Math.sin(p.yaw),p.y+p.radius*Math.sin(p.pitch),p.z+d*Math.cos(p.yaw)]
 }
 function move(p,forward,right,up){
  const s=Math.sin(p.yaw),c=Math.cos(p.yaw);
  p.x=clamp(p.x+right*c-forward*s,-670,670);
  p.y=clamp(p.y+up,-30,620);
  p.z=clamp(p.z-right*s-forward*c,-670,670)
 }
 function orbit(p,a,b){
  p.yaw+=a;p.pitch=clamp(p.pitch+b,-1.39,1.543)
 }
 function zoom(p,factor){p.radius=clamp(p.radius*factor,6,1250)}
 function framing(p,aspect){return 2*Math.atan(Math.tan(p.fov*Math.PI/360)*clamp(1.52/aspect,1,2.38))*180/Math.PI}
 return {sites,pose,eye,move,orbit,zoom,framing,clamp}
})();
if(typeof module!=='undefined')module.exports=Outlook;
