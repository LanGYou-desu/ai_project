'use strict';
// One history per set of four completed campaigns, independent of inventory and gold.
const Crossing=(()=>{
 const ids=['bloomStead','emberSpire','ridgeLine','tideBound'];
 const names=['风栖花田','烬塔行者','山城环线','逐潮商会'];
 const pieces=['花种纸袋','无字铭牌','末班票根','棱镜残片'];
 const ends=[
  ['留在站台的春天','春天有十二条邮路','一年两次的约定'],
  ['晨钟','无名之城','两个守夜人'],
  ['等人的车','越岭夜行','回声环线'],
  ['西塔长明','七盏行灯','一半是海，一半是家']
 ];
 const fragments=[
  '迎着光看，第十三个纸袋背面压着一道浅浅的月牙。那是剪票钳留下的印子。',
  '铭牌上的月牙缺口里嵌着一小片蓝色纸屑，纸上有两个数字，21。',
  '周叔抖开旧夹克，夹层里又掉出半张票。车票只印了到达时间，21:27。',
  '把棱镜对准灯塔，海面上浮起一截铁轨。它的尽头亮着一扇小窗。'
 ];
 const mails=[
  ['钟婆婆从行李房找来一只旧铁盒，里面还留着孩子们按花期排好的种子。','寄往西塔的第十三封信忽然退了回来。信封里多了一张画着花的薄纸。','交换花种的孩子们在站台拼好地图。四条红线都指向一张没人认领的票。'],
  ['弥灯举起刻了名字的钟舌，隔着塔门应了一声。','融雪里的纸船停在钟楼下，船底还压着一枚带月牙的铭牌。','轮值的两位守夜人同时举起火把。铸钟师扶住钟架，弥灯翻开名册。'],
  ['林青把车门留了五分钟。最后一个跑上来的是提着花灯的阿南。','越岭夜班的第一节车厢里，阿南在时刻表的空白处补上了一站。','小羽的琴声刚落，列车绕过旧桥，在本该直行的地方多出了一副道岔。'],
  ['西塔的值班人把汤锅交给澜，转动那枚修好的棱镜。','七艘引水船并排停下。澜把船头的灯罩取下来，罩住了海风。','今天恰是船队换班。澜和岚一个守塔，一个出海，隔着水面校准光束。']
 ];
 function pathOf(s){
  const a=s?.story?.path;
  return Array.isArray(a)&&a.length<=8&&a.every(n=>n===0||n===1)?a.slice():[]
 }
 function outcome(a){
  const score=a.reduce((x,y)=>x+y,0);
  return score<=2?0:score>=6?1:2
 }
 function signature(paths){
  if(paths.length!==4||!paths.every(a=>pathOf({story:{path:a}}).length===8))return null;
  return 'route.'+paths.map(a=>a.join('')).join('.')
 }
 const fresh=()=>({step:0,marks:[],ending:null});
 const distance=(a,b)=>Math.abs(a%4-b%4)+Math.abs((a>>2)-(b>>2));
 const flowers=['小雏菊','金盏花','薰衣草','虞美人'];
 const stations=['花市','书院','北门','南港'];
 const runes=['霜盾','红莲','回响'];
 function script(paths){
  if(!signature(paths))throw Error('四份信物还没有集齐');
  const route=paths.map(outcome),mail=k=>mails[k][route[k]];
  const codes=paths.map(a=>parseInt(a.join(''),2));
  const seq=[0,1,2,3];
  let seed=codes[0]+route[0]*7;
  for(let j=3;j>0;j--){const k=seed%(j+1);[seq[k],seq[j]]=[seq[j],seq[k]];seed=Math.floor(seed/(j+1))}
  const depart=paths[2][7]===0?0:1;
  const rail=paths[2][5]===0?[depart,1-depart,2,3]:[depart,2,1-depart,3];
  const target=(codes[3]+3*codes[2]+5*codes[0]+6)%16;
  const bell=[...rail.map((p,j)=>(seq[p]+(codes[1]>>j)+target)%3),route[1]];
  const glyph=['霜','火','响'];
  return [
   {i:0,place:'风栖站 · 21:17',title:'第十三张车票',body:mail(0)+' 绫把奶奶的纸袋铺在玻璃上。四种花的压痕恰好遮住了票面，纸背写着一行小字。',hint:'“先开的是'+flowers[seq[0]]+'，最后开的是'+flowers[seq[3]]+'。'+flowers[seq[1]]+'比'+flowers[seq[2]]+'早一天。” 按花开的先后次序压印。',labels:flowers,solution:seq,answer:'绫把花纸揭开。油墨下浮出第十三位乘客的名字，弥灯。毕业照里只有十二个孩子，可照片背后一直有个扎辫子的小人，举着一口钟。'},
   {i:2,place:'回程专列 · 21:19',title:'时刻表外的十分钟',body:mail(2)+' 林青听见车载电台传来一个小女孩的声音。“那晚我把桥断了的消息写在纸船上。你们收到了吗？” 司机台上的钟停在七年前。',hint:'复原夜班路线。从'+stations[rail[0]]+'发车，到南港下车。'+stations[rail[2]]+'紧挨南港，途中每站停一次。',labels:stations,solution:rail,answer:'列车通过旧桥时，林青松开了紧握的手。那晚她决定倒车前，确实有一只湿漉漉的纸船卡在雨刷底下。船边画着一座塔。现在，南港站台外就是那片海。'},
   {i:3,place:'晴帆港 · 21:22',title:'海底的钟声',body:mail(3)+' 澜从口袋里取出另一半票。“七年前，我听见海底有钟声，才想起用引水铃给山上报平安。老船员说，那是另一座城借给我们的十分钟。”',hint:'用棱镜定位海底钟影。数字表示横向与纵向格数之和。落点越近，数字越小。',labels:[],solution:[target],answer:'灯光穿过水面，海下浮出一座落雪的城。钟楼里，弥灯正在逐行抄写同一个名字。每抄一遍，外面的雪就往回落一点。她替两座城，守着同一段迟迟没有走完的夜晚。'},
   {i:1,place:'烬塔 · 21:26',title:'交还借来的时间',body:mail(1)+' “师父，借给山下的十分钟，已经够他们过桥了吧？” 她的声音穿过海雾。岸边十二个孩子举起花灯，林青与澜一起举起了手里的半张票。',hint:'从纸袋、票根和棱镜里读出的刻痕是「'+bell.map(x=>glyph[x]).join(' · ')+'」。依次施放铭文，霜对应霜盾，火对应红莲，响对应回响。',labels:runes,solution:bell,answer:'两半票根合在一起，剪口成了一轮完整的月亮。弥灯放下笔，推开塔门。她走进站台的第一句话是，“毕业照，还能再拍一张吗？”'}
  ]
 }
 function solved(scenes,s){
  if(s.step>3)return true;
  const win=scenes[s.step].solution;
  return s.step===2?s.marks.includes(win[0]):win.length===s.marks.length&&win.every((v,i)=>v===s.marks[i])
 }
 function read(scenes,s){
  const step=s?.step,marks=s?.marks;
  if(!Number.isInteger(step)||step<0||step>4||!Array.isArray(marks)||![null,0,1].includes(s.ending)||(step!==4&&s.ending!==null))return fresh();
  if(step===4)return marks.length?fresh():s;
  const valid=step===2?marks.length<=16&&new Set(marks).size===marks.length&&marks.every(v=>Number.isInteger(v)&&v>=0&&v<16):
    marks.length<=scenes[step].solution.length&&marks.every((v,i)=>scenes[step].solution[i]===v);
  return valid?s:fresh()
 }
 function act(scenes,s,cmd,k){
  const c=scenes[s.step];
  if(cmd==='again'&&s.ending!==null){Object.assign(s,fresh());return}
  if(s.ending!==null)return;
  if(cmd==='end'&&s.step===4&&(k===0||k===1)){s.ending=k;return}
  if(!c)return;
  if(cmd==='next'&&solved(scenes,s)){s.step++;s.marks=[];return}
  if(solved(scenes,s))return;
  if(cmd==='clear'){s.marks=[];return}
  if(cmd!=='mark'||!Number.isInteger(k))return;
  if(s.step===2){
   if(k>=0&&k<16&&!s.marks.includes(k))s.marks.push(k);
  }else if(c.solution[s.marks.length]===k)s.marks.push(k);
  else return '这一步没对上。前面的记录还在，按提示再试一次。'
 }
 function resolution(paths,end){
  const replies=[
   ['钟婆婆只好重做长凳。这回她在椅背上，工工整整地刻了十三个名字。','一封附着金盏花种子的信被送到了雪城。弥灯把它种在钟楼向阳的那一边。','毕业照洗了两份，秋天寄来花种时，弥灯在信里夹回了另一座城的春天。'],
   ['城里人念完铸钟师的名字，又念了一遍弥灯。那一晚，钟楼不用谁去守。','城里的孩子们把纸船放进河里，第一只船上只写了两个字，放学。','轮值簿的最后一栏空了下来。守夜人们说，留给偶尔想看看星星的客人。'],
   ['林青把列车多停了五分钟，直到最后一个人笑出来。','阿南把两片票根装进同一个票夹，在新城挂起了一块通往雪城的路牌。','小羽拉完最后一个音，夜班又绕了整座城一圈。'],
   ['窗外，西塔准时亮起。澜把最后一碗热汤递给刚刚赶到的人。','七艘船排成一条光的路，澜把一串小小的引水铃系在弥灯书包上。','澜和岚在值班表上交换了名字，两个人在同一张照片里都笑得眯起了眼。']
  ];
  const title=end?'两岸的站名':'第十三把椅子';
  const text=end?'绫把相机固定在行李架上，让快门晚响十秒。大家一起跑上车，在雪城的第一缕晨光里拍下毕业照。天亮后，时刻表上多了一站。每年花开的那天，两个世界各发一班车。':'绫放下相机，指着最后一个空位。弥灯把书包抱在腿上，往中间挪了一点。陆叔按下快门。这张迟到了七年的照片留在站里，来取照片的人，从此都可以免费洗一张。';
  return {title,text,letters:[0,2,3,1].map(j=>replies[j][outcome(paths[j])])}
 }
 return {ids,names,pieces,fragments,ends,pathOf,outcome,signature,script,fresh,read,act,distance,solved,resolution}
})();
if(typeof module!=='undefined')module.exports=Crossing;
