'use strict';
// Standalone campaign. A missing journal indicates a pre-campaign save.
function installStory(G){
 const requireThat=(x,msg='故事进度不正确')=>{if(!x)throw Error(msg)};
 const num=(x,limit=1e12)=>Number.isSafeInteger(x)&&x>=0&&x<=limit;
 const list=(a,n,max)=>Array.isArray(a)&&a.length===n&&a.every(x=>num(x,max));
 const branch=(s,i)=>s.story.path[i],progress=s=>s.story.path.length;
 const command=(label,key,value,disabled=false)=>'<button data-story="'+key+'" data-value="'+value+'" '+(disabled?'disabled':'')+'>'+label+'</button>';
 const entry=(a,b)=>'<div class="journal-entry"><div>'+a+'</div>'+b+'</div>';
 const sum=a=>a.reduce((x,y)=>x+y,0);
 // A scene carries its own objective, readiness check and two decisions.
 const scene=(title,role,text,target,ready,left,right)=>({title,role,text,target,ready,choices:[left,right]});
 const title='春天寄存处',activity='花房工坊';
 const initial=()=>({made:Array(7).fill(0),given:Array(7).fill(0),tray:null});
 const recipes=[
  ['候车花束',[[0,2],[2,1]],1,52,'站长陆叔'],
  ['金盏茶',[[1,3],[0,1]],1,74,'裁缝阿禾'],
  ['晚霞书签',[[3,2],[1,2]],2,112,'老师许青'],
  ['报春信笺',[[4,2],[5,2]],2,196,'邮差豆子'],
  ['落日香囊',[[6,3],[7,2]],2,360,'木匠钟婆婆'],
  ['月下花冠',[[8,2],[9,2]],3,490,'舞者绫'],
  ['还乡花灯',[[10,2],[11,2],[0,3]],3,900,'风栖全镇']
 ];
 function validate(s,b){
  requireThat(list(b.made,7)&&list(b.given,7)&&b.given.every((x,i)=>x<=b.made[i]));
  requireThat(b.tray===null||list(b.tray,2)&&b.tray[0]<7&&b.tray[1]<=s.day+3)
 }
 function action(s,key,i){
  const b=s.story;
  if(key==='make'){
   requireThat(num(i,6)&&!b.tray);const [name,needs,time]=recipes[i];
   requireThat(needs.every(([k,n])=>s.store[k]>=n),'花材不足');
   needs.forEach(([k,n])=>s.store[k]-=n);
   b.tray=[i,s.day+Math.max(1,time-Number(branch(s,3)===0))];return name+'已放入压花架。'
  }
  requireThat(['give','trade'].includes(key)&&b.tray&&b.tray[1]<=s.day);
  const k=b.tray[0],r=recipes[k];
  b.tray=null;b.made[k]++;
  if(key==='give'){
   b.given[k]++;s.cash+=15;
   return r[4]+'收到了'+r[0]+'，回赠 15 花币。'
  }
  const money=r[3]+(branch(s,3)===1?65:0);s.cash+=money;
  return '售出'+r[0]+'，获得 '+money+' 花币。'
 }
 function after(s,cmd){
  if(cmd==='day'&&branch(s,0)===0)s.water++;
 }
 const view=s=>{
  const b=s.story,r=b.tray;
  let out='<p>选好花材后，回到花田按「明天」推进制作。压花架只能放一件作品。赠送可收集回信，出售可赚花币。</p>';
  if(r){
   const [i,d]=r;
   out+='<div class="keepsake">'+recipes[i][0]+' · '+(d>s.day?'还需 '+(d-s.day)+' 天':'制作完成')+
    (d>s.day?'':entry('送给'+recipes[i][4],command('赠送','give',i))+entry('花铺寄卖',command('出售 +'+(recipes[i][3]+(branch(s,3)===1?65:0)),'trade',i)))+'</div>'
  }
  out+=recipes.map(([name,needs,time,price,who],i)=>entry('<b>'+name+'</b> · '+Math.max(1,time-Number(branch(s,3)===0))+' 天<small>'+needs.map(([k,n])=>G.plants[k][0]+' '+s.store[k]+'/'+n).join('　')+'</small><small>赠给'+who+' '+b.given[i]+' 次</small>',command('制作','make',i,!!r||needs.some(([k,n])=>s.store[k]<n)))).join('');
  const letters=['你奶奶当年也是拿这样的花束，跟我换了一张站台票。','茶喝完了，杯底留下一粒种子。我把它种在了线轴里。','孩子们把书签夹在同一页，等你来读。','信箱装满了。明早我得多跑两趟。','香囊挂上门了，进来时当心头。','花冠稳稳的，转了三圈也没掉。','最后一盏灯，我们留给你。'];
  return out+b.given.map((n,i)=>n?'<blockquote>'+recipes[i][4]+'回信　'+letters[i]+'</blockquote>':'').join('')
 };
 const gold=n=>s=>{s.cash+=n};
 const scenes=[
  scene('行李房的钥匙','站长陆叔','开往山下的末班车停了七年。我收拾行李房时，翻出你奶奶寄存的十二个纸袋。只有四袋还看得清花名。她说，谁带着一束雏菊和薰衣草来，就把钥匙给谁。','采摘后在花房制作「候车花束」，过一天再赠给陆叔。',s=>s.story.given[0]>0,
   ['修好她的旧水壶','以后每天多一次浇水。',s=>s.water++],['盘下站台的花摊','从此每张花单多赚 12 币。',()=>{}]),
  scene('雨伞下面','裁缝阿禾',s=>(branch(s,0)?'你那花摊原来是奶奶等人的地方。':'水壶底下还刻着你小时候的名字。')+'她走的那天，把十二个地址缝在了这把伞上。我们试着给其中一个地址写信吧。','交付 3 张花单，再制作一份金盏茶并赠送或出售。',s=>s.orders>=3&&s.story.made[1]>0,
   ['先写给老街邻居','收到 4 枝虞美人。',s=>s.store[3]+=4],['先问山下的报馆','得到 100 币的寻人稿费。',gold(100)]),
  scene('没毕业的孩子','老师许青','第一封回信来自我自己。那年滑坡，整班孩子疏散下山，春游课再没上过。每个人交给你奶奶一包种子，约好毕业时一起取。','在育种手册培育粉雪菊和蓝星花。',s=>s.open[4]&&s.open[5],
   ['把课桌搬进田里','学生帮忙，得到两种新花各 2 枝。',s=>{s.store[4]+=2;s.store[5]+=2}],['办一场公开课','收到 180 花币。',gold(180)]),
  scene('无人签收','邮差豆子','信被原路退回，收件栏写着“此地已改作水库”。我认识他们的笔迹，却找不着他们的新家。让花替我们跑一趟吧。','在工坊做好「报春信笺」并赠给豆子。',s=>s.story.given[3]>0,
   ['组织镇民一起压花','工坊制作缩短一天，最少一天。',()=>{}],['开通山下寄卖专线','此后工坊每件售品多赚 65 币。',()=>{}]),
  scene('十二把椅子','木匠钟婆婆','看到信笺上的蓝花，我就知道是谁寄的了。我已经打好十一把折椅。还有一位同学不肯回来，她说是她把春游那天的集合地点改到了山脚。','至少有 10 块可用花地，制作落日香囊送给钟婆婆。',s=>G.size(s)>=10&&s.story.given[4]>0,
   ['一起打完最后一把椅子','留下 4 枝夜紫罗。',s=>s.store[7]+=4],['请她按自己的时间来','镇上捐出 360 花币。',gold(360)]),
  scene('改过的车票','舞者绫','改集合地点的人就是我。雨后山上塌了，大家却都在山下。明明谁也没受伤，我还是不敢再走那条路。你愿意借我一顶花冠，在车站跳完那支舞吗？','赠送月下花冠，累计完成至少 8 张订单。',s=>s.story.given[5]>0&&s.orders>=8,
   ['关掉站台的灯，陪她排练','绫送来 4 枝月光百合。',s=>s.store[8]+=4],['把舞台搬到山下','义演收入 600 花币。',gold(600)]),
  scene('第十三个袋子','站长陆叔','车站开门了。十二个学生一个不少。绫把手伸进椅背的夹层，又取出一个纸袋。袋上是奶奶的字，写着“留给肯把花种下去的人”。','集齐 12 种种子，并用极光兰、太阳之心和雏菊制作还乡花灯。',s=>s.open.every(Boolean)&&s.story.made[6]>0,
   ['把种子分给每个孩子','每种花的库存增加 2 枝。',s=>s.store=s.store.map(v=>v+2)],['把种子寄往更多车站','得到 900 花币。',gold(900)]),
  scene('毕业照','寄存单背面','“小园丁，花有自己的时辰。别为我把这里一直锁着。”拍完合影，陆叔把寄存处的招牌摘下来。站台尽头还空着一小块地。','累计送出 5 件工坊礼物，在花展赢得至少 1 枚年度奖章。',s=>sum(s.story.given)>=5&&s.medals>0,
   ['给镇上的孩子留一块地','收到 1200 花币的种子基金。',gold(1200)],['开设远方花种交换所','收到 1200 花币的邮资。',gold(1200)])
 ];
 const endings=[
  ['留在站台的春天','第二年，钟婆婆又打了十二把小椅子。小学搬进了行李房，第一课是给陌生人种一朵花。你把奶奶的钥匙挂在门边，下面写着“进来吧”。'],
  ['春天有十二条邮路','装满花种的邮车在黎明出发。第一封回信来自海上的灯塔，守灯人说，在盐雾里，一颗金盏花也发芽了。你把这句话写在新的寄存簿上。'],
  ['一年两次的约定','每年开春，孩子们在站台领取种子；秋天，远方的学生寄回新花。绫在两地之间教舞。毕业照旁边多了一张地图，红线一年比一年长。']
 ];

 const replies=[
 [
  "陆叔把水壶递给你。壶里叮当一声，掉出来一把拴着蓝线的钥匙。",
  "掀开花摊的防雨布，底下写着一串日期。奶奶每来等一次人，就划一笔。"
 ],
 [
  "老街还剩三户人家，家家都养着同一种红花。",
  "两天后，报纸上多了一行小字，署名是“十二个还没毕业的学生”。"
 ],
 [
  "课桌里滚出一截蓝粉笔。许老师用它在石墙上补完了那天的日期。",
  "开课那天，后排坐满了来听课的大人。他们还叫许青“老师”。"
 ],
 [
  "镇里人把旧字典全搬来了，晾衣绳上挂满一片片湿漉漉的花纸。",
  "山下第一张订单只要一张信纸。寄信人的地址是新码头木工铺。"
 ],
 [
  "两个人干到天黑。椅背上，钟婆婆亲手刻了一个“绫”字。",
  "你把椅子放在门外。第二天，椅面多了一双磨白的舞鞋。"
 ],
 [
  "灯熄了，绫轻声数着拍子。转完最后一圈，她拉着你的手笑了。",
  "山下的广场铺了新石板。人群里有十一个人，和绫同时伸出了左手。"
 ],
 [
  "十二双手合起来，刚好托住一盏花灯。有人喊了一声“准备拍照”。",
  "豆子拎着沉甸甸的邮包，看见你举起相机，又跑回了队伍里。"
 ],
 [
  "你把那块地的界桩拔了。第二天，一个孩子用树枝在地上写下了自己的名字。",
  "第一袋种子随着晚车发出。地址只写了四个字，沿途各站。"
 ]
];
 const measure=s=>[s.story.given[0]+'/1 束已送达',s.orders+'/3 张花单 · 金盏茶 '+s.story.made[1]+'/1',sum(s.open.slice(4,6))+'/2 种培育成功',s.story.given[3]+'/1 份信笺',G.size(s)+'/10 块花地 · 香囊 '+s.story.given[4]+'/1',s.orders+'/8 张花单 · 花冠 '+s.story.given[5]+'/1',sum(s.open)+'/12 种花 · 花灯 '+s.story.made[6]+'/1',sum(s.story.given)+'/5 件礼物 · 奖章 '+s.medals+'/1'][progress(s)];
 const ship=typeof G.fresh==='function';
 const first=ship?'fresh':'start',read=ship?'restore':'load',apply=ship?'act':'move';
 const init=G[first],load=G[read],move=G[apply];
 const epilogue=s=>{
  const n=sum(s.story.path);
  return endings[n<=2?0:n>=6?1:2]
 };
 function verify(s){
  const b=s.story;
  requireThat(b&&b.v===1&&Array.isArray(b.path)&&b.path.length<=scenes.length&&b.path.every(x=>num(x,1)));
  validate(s,b);return s
 }
 function attach(s){
  if(s.story===undefined)s.story={v:1,path:[],...initial()};
  return verify(s)
 }
 G[first]=(...args)=>attach(init(...args));
 G[read]=arg=>attach(load(arg));
 G[apply]=(s,cmd,arg,...rest)=>{
  if(cmd!=='story'){
   const value=move(s,cmd,arg,...rest);
   after(s,cmd,arg);return value
  }
  requireThat(!ship||s.event<0,'先完成海上见闻');
  const [key,i]=arg,b=s.story,n=progress(s);
  if(key==='choose'){
   const c=scenes[n];
   requireThat(c&&num(i,1)&&c.ready(s),'请先完成本章目标');
   c.choices[i][2](s);b.path.push(i);
   return c.choices[i][1]
  }
  return action(s,key,i)
 };
 G.book={measure,replies,title,activity,scenes,epilogue,view,progress,verify};
}
if(typeof module!=='undefined')module.exports=installStory;
