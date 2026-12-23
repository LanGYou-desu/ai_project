'use strict';
// Verified case summaries are stored in the atlas. These optional events,
// logger contents and exhibition labels belong to the fictional dive.
const forks=[
  ['松动的护网','相机底下压着一块练习用的样瓶护网。每次水流经过，网角都会刮起一层浮泥。','扣住护网','扫描网孔里的金属屑','网角固定住了，回程扬沙减轻。','金属屑来自护网上的卡扣，瓶体没有留下破裂的证据。'],
  ['回摆的绳尾','采样架脱落的绳尾在浅廊里来回摆动，绳尾的结里夹着一截蓝纸。','收好架绳','读取褪色的铅笔字','绳尾离开了沉积层，返程浑水带缩小。','纸上标着一个向上的箭头。写字的人还记录了水深变化的方向。'],
  ['电压骤降','主灯一闪，腕表记下了异常负载。备用控制器可接管灯头，也可替相机恢复一张照片。','接入备灯控制器','解码一张底片','再次发生故障时将自动接入备灯，主灯损失减少。','背景里的树影把两张照片拼成了同一片岸边。'],
  ['软泥中的支架','拾音支架在花园段的软泥里摇晃。支架的另一侧还装了一块校准片。','稳住支架','读取校准片','支架不再翻动泥层，折返时的浑水带减弱。','校准片记载了一次同步短闪，水下时钟始终慢了七分钟。'],
  ['旧卷尺','测量卷尺的一端陷入细沙。卷轴上压着一行被水泡淡的手写小字。','固定卷轴','恢复卷轴注记','卷轴停止转动，回程扬沙减轻。','这段注记描述清水区域，没有给出侧洞测点。']
];
function decide(){
  const [title,note,secure,copy,result,bonus]=forks[g.id];
  function apply(choice){
    g.archive=choice;
    const text=choice===1?result:bonus;
    if(choice===1)g.gas-=3;else g.power-=7;
    g.log.push('附记 · '+text);save('save',g);
    panel('额外调查',title,text,[['继续前进']]);
  }
  panel('可选调查　/　返程条件',title,note+'\n\n固定或检修可减轻返程干扰，修复材料会增加档案附记。',[
    ...(g.gas>5?[[secure+'　−3 余气',()=>apply(1)]]:[]),
    ...(g.power>=7?[[copy+'　−7 主电',()=>apply(2)]]:[]),
    ['保留资源，继续前进']
  ]);
}
function exhibition(){
  const checked=read('checked',{}),docs=read('shelf',{});
  const n=Object.keys(checked).length;
  panel('水下档案馆　/　'+n+' of 5',n===5?'展览开放':'事故与测绘',
    '每条线路返航后，选择“校订展签”即可将模拟调查结果收入展览。各卷的事故摘要和测绘资料随时可读。\n\n<small>题材参考神秘园的雅各布井、法国迪翁泉和鹰巢天坑三期视频。调查物和支线故事均为原创。以下资料可在联网时查看。</small>',
    [...caves.map((c,i)=>[(checked[i]?'◆　':'◇　')+c.name+'　·　'+c.date,()=>{
      const story=checked[i]?'\n\n<b>模拟调查 · '+c.title+'</b>\n'+c.outro+'\n\n'+(docs[i]||[]).join('\n'):'';
      panel(c.date+'　/　'+c.name,'卷宗 0'+(i+1),c.history+'\n\n<b>测绘选段</b>\n'+c.zones.map(z=>z[1]).join(' → ')+story+
        '\n\n<small>资料来源　'+sources[i]+'</small>',[['返回档案馆',exhibition],['开始本卷',()=>brief(i)]],exhibition);
    },'']),['地图与资料说明',references],['返回首页',title]],title);
}
const link=(url,title)=>'<a target="_blank" rel="noopener noreferrer" href="'+url+'">'+title+' ↗</a>';
const eagleMap=link('https://floridacaves.com/eaglesmap2.pdf','NSS-CDS 鹰巢洞图');
const eagleFilm=link('https://www.bilibili.com/list/87670515?bvid=BV1qtCbYbE2r&oid=113729559595681','神秘园 · 鹰巢天坑');
const sheriff='https://www.hernandosheriff.org/applications/pressreleases/PressReleases/';
const sources=[
  [link('https://caves.org/wp-content/uploads/2021/10/November_84_ACA83.pdf#page=11','美国洞穴学会事故年报'),
   link('https://watershedassociation.org/wp-content/uploads/2020/04/Zara2011_JWFinalReport.pdf','Zara 测绘报告图 4'),
   link('https://www.bilibili.com/list/87670515?bvid=BV1STtueTEEL&oid=113136032024976','神秘园 · 雅各布井')],
  [link('https://www.scchablis.com/Site/Club/Publications/pdf.php?id=CROTS%2FCY.pdf#page=71','夏布利洞穴俱乐部记录'),
   link('https://www.scchablis.com/Site/Speleo/Invent/89/pdf.php?id=Fosse_Dionne_topo1.pdf','迪翁泉纵剖图'),
   link('https://www.bilibili.com/video/BV15DQ3YFE4q/','神秘园 · 迪翁泉')],
  [link(sheriff+'20131226_Diving%20Accident%20-%20Double%20Drowning.pdf','2013 年警方通报'),eagleMap,eagleFilm],
  [link(sheriff.toLowerCase()+'20161017_Two_More_Divers_Die_in_Eagles_Nest_Dive_Area.pdf','2016 年警方通报'),eagleMap,eagleFilm],
  [eagleMap]
].map(a=>a.join('　'));
function references(){
  panel('地形资料　/　07 CAVES','测绘与创作','雅各布井采用 Zara Environmental 报告图 4。迪翁泉采用 E. Le Guen 1979 年纵剖面，平面方向未测。鹰巢采用 NSS-CDS 的下游、上游和洛克伍德选段。\n\n洞图经人工取点，测点之间插值。鹰巢洞高按平面宽度估算。未复原所有支路，水流、视程、岩面、设备和调查物属于游戏模拟。游戏不标定事故地点，不可用于潜水训练或导航。'+surveys.map(c=>'<br><br><b>'+c.name+'</b>　'+c.note+'　'+link(c.source,'测图')).join(''),[['返回档案馆',exhibition]],exhibition);
}

