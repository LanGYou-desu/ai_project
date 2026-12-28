// Rebuild with node website/scripts/build-motifs.mjs. The browser only needs
// the SVG files. Integer geometry keeps the small artwork sharp at 1x and 2x.
import {writeFileSync, mkdirSync} from 'node:fs';
const out=new URL('../public/assets/motifs/',import.meta.url);
mkdirSync(out,{recursive:true});
const ink='#302941', white='#fffbee', gold='#ffd464', red='#ed5455', sea='#46aedc';
const palette={X:ink,W:white,Y:gold,R:red,B:sea,b:'#31609d',t:'#60ddca',T:'#18847a',
  G:'#739c4e',g:'#b6e479',P:'#ff9aae',p:'#ffd5cf',r:'#ad354c',o:'#fa893f',a:'#8e4b40',
  L:'#9285e9',l:'#c2ceff',n:'#5970b5',C:'#b3ecfa',D:'#754572'};
function grid(w,h){
  const rows=Array.from({length:h},()=>Array(w).fill(''));
  function rect(x,y,width,height,c){
    for(let j=y;j<y+height;j++)for(let i=x;i<x+width;i++)
      if(j>=0&&j<h&&i>=0&&i<w)rows[j][i]=c;
  }
  function stamp(x,y,art){
    art.trim().split('\n').forEach((line,j)=>[...line.trim()].forEach((k,i)=>{
      if(k==='.')return;
      if(!palette[k])throw Error(k);
      rect(x+i,y+j,1,1,palette[k]);
    }));
  }
  function path(x,y,points,c){
    let [a,b]=points[0];
    for(const [u,v] of points.slice(1)){
      const n=Math.max(Math.abs(u-a),Math.abs(v-b));
      for(let i=0;i<=n;i++)rect(x+Math.round(a+(u-a)*i/n),y+Math.round(b+(v-b)*i/n),1,1,c);
      a=u;b=v;
    }
  }
  function save(name){
    const paths=new Map();
    rows.forEach((row,y)=>{
      for(let x=0;x<w;){
        const color=row[x];
        let end=x+1;
        while(end<w && row[end]===color)end++;
        if(color)paths.set(color,(paths.get(color)||'')+'M'+x+' '+y+'h'+(end-x)+'v1H'+x+'z');
        x=end;
      }
    });
    const svg=[...paths].map(([c,d])=>'<path fill="'+c+'" d="'+d+'"/>').join('\n');
    writeFileSync(new URL(name+'.svg',out),'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 '+w+' '+h+'" shape-rendering="crispEdges">\n'+svg+'\n</svg>\n');
  }
  return {rect,stamp,path,save};
}

const badges={
summer:`
.........X
.........XXXXXX
........XRRRXX
.......XWXRX
......XWWXX
.....XWWWX.X
....XWWWCXYX
...XWWWWCXYYX
..XWWWWCCXYYYX
.XWWWCCCCXYYYYX
.XXXXXXXXXXXXXXX
.........X
XXXXXXXXXXXXXXXXXX
.XRRoRRRRRRRRrrrX
..XYYYYYYYYYYYaX
...XXXXXXXXXXXX
.BBBCBBBCCBBBCCBB
...bb..bbb..bbb`,
sakura:`
......XX.XX
.....XWpXpPX
....XWWpppPPX
....XWppppPPX
.XXX.XppppPX.XXX
XWWWXXpPPPpXXpppX
XWppppPYpYPppppPX
.XpppPYooYYPppPX
XWpppPYoYoYPppppX
XpppPPYYooYPppPPX
.XXPPpPYpYPppPXX
...XXppPPpppXX
...XppppPppppX
..XWppppPPpppPX
..XppppPXPPppPX
..XXpPPX.XPPpXX
....XXX...XXX`,
night:`
.........X
........XoX
......XRoRRrX
.....XRRRRRrrX
....XXXXXXXXXXX
.....XYWWYWWYX
.....XoYYoYYoX
....XXXXXXXXXXX
.....XWWWWlllX
.....XWWbblllX
.....XWWWWlllX
....XRoRRRRRrrX
....XRRRRRRrrrX
....XWWWWWWlllX
...XWWWWXXXllllX
...XWWWWXbXllllX
..XGggXXXXXGGGGGX
.XXXXXXXXXXXXXXXXX
BBBCCBBBBCCBBBCCBBB`,
rain:`
.....T....T
....t....t
....t....t
.....T....T
....t....t
.XXXXXXXXXXXXX
XWYYYYYYYYYYWWX
XWaXXXXXXXXaaXXX
XWWaaaaaaaaWWXCWX
XWWWWWWWWWWWWX.WX
XWWtWWWtWWWWCXWCX
XWWWtWtWWWWWCXCX
.XWWtttWWWWCXXX
.XCWWtWWWWCCX
..XCCCCCCCCX
XXXXXXXXXXXXXXXXX
.XtttWWWWWWttttX
..XXXXXXXXXXXXX`,
snow:`
.....XXXXX
....XYYYYYX
..XXXXXXXXXXX
.XRRWWWWWWRRRX
XRRRYYYYYYRRrrX
XRXXXXXXXXXXXrX
XRXWCBCXWCBBXrX
XRXCCbbXCCbbXrX
XRXCbbbXCbbbXrX
XRXXXXXXXXXXXrX
XWWWWWWWWWWWWWX
XRYWRRRRRRRYWrX
XRoYRRRRRRRoYrX
.XrrXXXXXXXrrX
..XXXlllllXXX
..XX.XXXXX.XX
.XlllXXXXXlllX
XX...........XX`,
forest:`
.......XXXX
.....XXggtgXX
....XgWtttttTX
...XgtWttWttTTX
...XtttttWttTXX
..XtWttttttTTX
..XtttttTTTTTXX
.XXTTTTTTTXX
...XXXXXXX...XXX
.....XYYX...XWoRX
....XWWYX..XoRWRRX
....XWYYX..XRRRrrX
..g.XWWYX...XXXXX
X.gGXWpYXgg.XWYXg
XgGGXWpYXGgGXWYXG
.XXXXXXXXXXXXXXX`,
maple:`
........X
.......XoX
...X...XYX...X
...Xo.XYYoX.oX
...XYXXYooXXYX
X..XooooRooooX..X
XYXXoRoRRRoRoXXYX
.XooRRRoRoRRRooX
..XoRRRYoYRRRoX
.XXRRRoRoRoRRRXX
...XrRRoYoRRrX
....XrRoYoRrX
...XrRoYYYoRrX
..XXXXrrXrrXXXX
......XXaXX
........Xa
.........Xa
..........X`,
festival:`
.......X
....XXXXXXX
...XYYYYYYYX
..XXXXXXXXXXX
.XoRRRRRRRRrrX
XoRRoYYYYYoRrrX
XaaaoooooooaaaX
XoRoYYWWWYYoRrX
XoRoYWWWWWYoRrX
XoRoYYWWWYYoRrX
XaaaoooooooaaaX
XoRRoYYYYYoRrrX
.XRRRRRRRRRrrX
..XXXXXXXXXXX
...XYYYYYYYX
....XXXXXXX
......XoX
.....XrRrX
.....XRXRX`,
windmill:`
.XX............XX
XYYX..........XYoX
XWYYX........XYYoX
.XWYYX......XYYoX
..XWYYX....XYYoX
...XoooX..XoooX
....XXXaXXaXXX
.....XXoYYoXX
.....XYYaaooX
.....XooaaooX
.....XXoYooXX
....XXaXWWXaXX
...XooXWWWWXooX
..XYoXXWbbWCXooX
.XYYoXXWbbWCXXooX
XWYoXXWWWWWWCXXooX
XYoX.XWaaXWWCX.XoX
.XX.XXXXXXXXXX..X`,
aurora:`
.....ttt...gggt
...tggg..tggtt
..tgtt..tgt
.tt...ttt....Y
....tt..X
.......XWX
......XWCWX..X
.....XWWCCX.XWX
....XWCWWCCXWCWX
...XWWbWCnCCWCCWX
..XCCbblnnnbbnnCX
.XCbblLlnnbbbnnnbX
XbbblLLnnnbbbnnbbX
XXXXXXXXXXXXXXXXXX
tttCCttttCCCtttttt
..nnbb...nnbb
.....tgggtt`
};
const badgeStrip=grid(20,200);
Object.entries(badges).forEach(([name,art],i)=>{
  const rows=art.trim().split('\n');
  const w=Math.max(...rows.map(line=>line.length));
  if(w>20||rows.length>20)throw Error(name);
  badgeStrip.stamp(Math.floor((20-w)/2),20*i+Math.floor((20-rows.length)/2),art);
});
badgeStrip.save('badges');

const views=grid(112,240);
const {rect,stamp,path}=views;
const cloud=`
....CCCCC
..CCWWWWWCC
.CWWWWWWWWWC
CWWWWWWWWWWWWCC
CCCCCCCCCCCCCCC`;
const bird=`bb...bb
..b.b
...b`;
const glint=`.Y
YWY
.Y`;
const blossom=`.p.
pYp
.p.`;
function waves(y,light,dark){
  for(let i=0;i<7;i++) {
    const x=3+i*15;
    rect(x,y,14,1,dark);
    rect(x+i%3,y,5,1,light);
    rect(x+3+(i%2)*4,y+2,7,1,dark);
  }
}
function pine(x,y,c,highlight){
  rect(x,y,1,11,c);
  for(let j=0;j<3;j++){
    const w=j+1;
    rect(x-w,y+2+j*3,2*w+1,2,c);
    rect(x-w,y+2+j*3,1+w,1,highlight);
  }
}
function star(x,y,c){
  rect(x-2,y,5,1,c);rect(x,y-2,1,5,c);
}
function stone(x,y,light,dark){
  rect(x,y,7,2,dark);rect(x+1,y-1,4,2,light);
}
function house(x,y){
  rect(x+2,y+5,13,8,ink);
  rect(x+3,y+6,11,6,'#ab5450');
  for(let j=0;j<6;j++)rect(x+1+j,y+5-j,15-2*j,1,j===0?ink:'#56619c');
  for(let j=0;j<5;j++)rect(x+j,y+4-j,17-2*j,1,white);
  for(const n of [4,10]){rect(x+n,y+7,3,4,'#f89c42');rect(x+n,y+7,2,3,'#ffef86')}
}
function badge(name,x,y){stamp(x,y,badges[name])}

// The coastline and the cherry branch.
stamp(10,7,cloud);stamp(25,3,bird);stamp(37,6,bird);
badge('summer',48,3);stamp(74,6,cloud);stamp(92,3,bird);
for(let x=0;x<15;x++)rect(20+x,19-Math.round(3*Math.sin(x*.21)),1,1+Math.round(3*Math.sin(x*.21)),'#65af90');
waves(20,'#8cdee2',sea);
for(const flip of [false,true]){
  const px=x=>flip?111-x:x;
  for(let i=0;i<45;i++){
    const y=40-Math.round(5*Math.sin(i*.08)+i*.19);
    rect(px(i),y,1,i>26?1:2,'#994557');
    if(i%5===1){
      const u=px(i)-1;
      stamp(u,y-2,blossom);
      rect(u,y+2,2,1,'#f588a8');
    }
    if(i%9===1){stamp(px(i)-2,y-5,blossom);rect(px(i+3),y-3,3,1,'#96a758')}
  }
}
badge('sakura',48,26);stamp(32,43,blossom);stamp(74,41,blossom);
rect(14,43,3,2,'#ffa1ac');rect(93,42,2,2,'#ffa1ac');

// Beacon, beam and islands.
for(let i=0;i<39;i++){
  const r=Math.floor((38-i)/9);
  rect(15+i,56-r,1,2+r*2,i<10?'#716cb2':i<19?'#ad8aca':i<28?'#ffae81':'#ffe882');
}
badge('night',48,50);
for(let i=0;i<5;i++)stone(63+i*6,67-i%2,'#9285e9','#5263a7');
for(const [x,y] of [[8,57],[29,63],[44,50],[83,55],[102,62]])stamp(x,y,glint);
path(68,51,[[0,7],[9,3],[17,1]],'#aba5f8');stamp(67,57,glint);
waves(69,'#92c8f6','#6e74cc');

// Books and steaming cup on the café sill.
rect(9,91,94,2,'#a45c3e');rect(15,93,82,1,'#66402d');
for(const [x,y,w,c] of [[27,87,16,'#449985'],[29,83,14,'#d66f52'],[65,87,17,'#cb7240']]){
  rect(x,y,w,4,c);rect(x+2,y+1,w-2,2,'#ffe7b6');
}
badge('rain',48,73);
for(const x of [15,89]){
  rect(x,85,8,6,'#995243');rect(x,86,6,4,'#d98560');rect(x-1,85,10,2,'#733f34');
  stamp(x-1,77,`...gg
....G..ggg
.g..G.ggGT
ggg.G..G
.TggG.Gg
...TTGT
....T
....T`);
}
for(const x of [7,28,40,68,79,102]) path(x,74+x%4,[[0,0],[-2,4]],'#46a6b0');

// Snowy rail line.
for(let x=6;x<105;x+=5)rect(x,116,2,3,'#6685be');
rect(4,116,103,1,'#ceeaff');
for(const x of [12,22,37,87,95])pine(x,105,'#5380a7','#d1f2ff');
badge('snow',48,99);house(67,103);
for(const x of [7,33,85,104])star(x,99+x%5,'#b5e7ff');

// Ferns, glow caps and fireflies.
for(let i=0;i<15;i++){
  const x=5+i*7;
  stone(x,140-i%2,'#66b66c','#268177');
  if(i%3!==0)stamp(x,134,`gg...G
.gG.gG
..GGG
...G
...G`);
}
badge('forest',46,126);
for(const [x,y] of [[10,129],[27,125],[38,132],[70,128],[92,124],[102,133]]){
  star(x,y,'#8cbc4b');stamp(x-1,y-1,glint);
}
stamp(22,129,`...ttttt
..tCCCttt
.tCCCCttTT
ttttttttttT
TTTTTTTTTTT
....CW
....CW
....CW
....CW`);

// Arched bridge and maple branches.
for(let i=0;i<63;i++){
  const height=Math.round(8*Math.sin(i/62*Math.PI));
  rect(25+i,163-height,1,3,'#a43c2b');
  rect(25+i,159-height,1,1,'#d74923');
  if(i%10===1){rect(25+i,157-height,2,7,'#b74c2b');rect(25+i,156-height,2,2,'#faaf32')}
}
badge('maple',4,146);badge('maple',90,146);
waves(165,'#ffc65a','#e99053');

// Paper lanterns and two fireworks above the river.
for(const [x,y,r,c] of [[16,180,9,'#ff87ac'],[90,179,8,'#b7a4ff'],[35,182,5,'#7ecdf8'],[73,184,4,'#ffaf62']]){
  for(let i=0;i<12;i++){
    const a=i*Math.PI/6;
    path(x,y,[.29,.81].map(t=>[Math.round(t*r*Math.cos(a)),Math.round(t*r*Math.sin(a))]),c);
    rect(x+Math.round(r*Math.cos(a)),y+Math.round(r*Math.sin(a)),1,1,gold);
  }
  stamp(x-1,y-1,glint);
}
rect(55,168,1,4,'#f59e5c');badge('festival',48,171);
stamp(104,171,glint);stamp(46,171,glint);

// Floating hills and a paper glider.
for(const x of [3,17,32,64,76,92])stamp(x,206-x%4,cloud);
badge('windmill',46,194);
stamp(13,195,`bbbbbbbbbbbbbb
.bWWWWWWWWWbb
...bblbbbbbb
.....bbllb
.......bb`);
path(29,198,[[0,1],[6,0],[10,1]],'#6ca3da');stamp(82,195,bird);stamp(70,197,bird);

// Aurora reflected in the ice.
for(let x=6;x<107;x++){
  const y=Math.round(223+2*Math.sin(x*.17)+1.8*Math.cos(x*.08));
  rect(x,y-3,1,3,'#427baf');rect(x,y,1,2,'#28baa7');
  if(x%4!==1)rect(x,y+2,1,1,'#baffc7');
}
for(const x of [14,21,30,82,94])pine(x,226,'#4479af','#bbeeff');
house(68,224);badge('aurora',45,220);
waves(237,'#79efda','#529bbf');
views.save('horizons');

// Each 24 by 20 cell uses the same light direction, rim and one-pixel bevel.
// Reuse the outlines in all ten palettes so they stay legible at menu sizes.
const controls=[
`
....XXXXX......XXXXX
...XSSSSSXXXXXXSSSSSX
..XWHHHHHHHHHHHHHHHHWX
..XHPPPPPPPPPPPPPPPPHX
.XXPPPPPPPPPPPPPPQPPPXX
.XHPPXXPPPPPPPPPQQQPPHX
.XPPPXKPPPSSSSPPPQPPPPX
.XPXXXXXXPPPPPPPPPPAPPX
.XPXKKXKKPPPPPPPPPAAAPX
XXPPPXXPPPKKKKPPPPPAPPXX
XHPPPXXPPPPPPPPPPPPPPPHX
XPPPPPPPPSSSSSSPPPPPPPPX
XPPPPPPSSXXXXXXSSPPPPPPX
XSPPPPSXX......XXSPPPPSX
XSHPPSXX........XXSPPHSX
.XSSSSX..........XSSSSX
..XXXX............XXXX`,
`
..........XX
.........XHHX
.........XWQX
........XWWQQX
........XWQQQX
.......XWQQQQQX
..XXXXXHQQQQQQHXXXXX
.XHHWQQQQQQQQQQQQQQSX
.XWQQQQQQQQQQQQQQSSSX
..XSQQQQQQQQQQQQSSSX
...XSQQQQQQQQQQSSSX
....XSQQQQQQQQSSSX
.....XPQQQQQQSSPX
.....XQQQQQQQQSSX
....XPQQQQSSQQSSPX
....XQQQSSXXSSQSSX
....XQSSXX..XXSSSX
....XSXX......XXSX
....XX..........XX`,
`
....XXXXXXXXXXXXXXXX
..XXWHHHHHHHHHHHHHHHXX
..XHPPPPPPPPPPPPPPPPHX
.XWPPPPPPPPPPPPPPPPPPPX
.XHPPPPPPPPPPPPPPPPPPPX
.XPPPXXPPPPXXPPPPXXPPPX
.XPPPXKPPPPXKPPPPXKPPPX
.XPPPPPPPPPPPPPPPPPPPPX
.XPPPPPPPPPPPPPPPPPPPPX
.XSPPPPPPPPPPPPPPPPPPSX
..XSSSSPPPPSSSSSSSSSSX
...XXXXPPPSXXXXXXXXXX
......XPPXX
.....XPSX
.....XXX`,
`
........XXXXXXXX
......XXHHHHHHHHXX
.....XWHPPPPPPPPPHX
....XWPPPSSSSSSPPPHX
...XHPSXXXXXXXXXXSPHX
...XPSX..........XSPX
..XHPX............XPHX
..XPSX............XSPX
..XPSXXX........XXXSPX
.XXSXHHHX......XHHHXSXX
.XHPXQPPX......XPPQXPHX
.XPPXQPPX......XPPQXPPX
.XPPXQPPX......XPPQXPPX
.XSSXQPSX......XSPQXSSX
..XXXSSSX......XSSSXXX
.....XXX...XXXX.XXX
..........XAAAAAXX
...........XXXXX`
];
const finishes=[
  ['#53c9f9','#1776bb','#ffcf45','#ed4452'],
  ['#ff9bb3','#c75078','#ffdc62','#bf2852'],
  ['#a596ff','#6259ba','#ffe278','#ff688f'],
  ['#72d8b9','#287c77','#ffc059','#bd4e3b'],
  ['#9bd7ff','#457fc7','#ffbf67','#fa6457'],
  ['#83dc95','#308b6a','#dbf875','#ff9d52'],
  ['#ff9c56','#bc4932','#ffdc63','#bd2839'],
  ['#ff87ae','#bc437c','#ffda73','#7445ce'],
  ['#83dfe6','#3b8bbb','#ffce59','#df5c45'],
  ['#71f0cf','#278daa','#b8baff','#7e57eb']
];
const sheet=grid(96,200);
for(const [i,[P,S,Q,A]] of finishes.entries()){
  Object.assign(palette,{P,S,Q,A,K:'#50506e',H:'#f0fcff'});
  controls.forEach((art,k)=>{
    const rows=art.trim().split('\n');
    const width=Math.max(...rows.map(row=>row.length));
    if(width>24||rows.length>20)throw Error('Icon bounds');
    sheet.stamp(k*24+Math.floor((24-width)/2),i*20+Math.floor((20-rows.length)/2),art);
  });
}
sheet.save('controls');


// Seamless, low-contrast stationery patterns, kept separate from the icons.
const tiles={
 summer:[96,56,'#358eb7',.18,`
<path d="M-8 15h12v-3h6V9h12v3h6v3h12v-3h6V9h12v3h6v3h8v-3h6V9h12v3h6v3h8 M1 23h7v-3h6m10 0h4v3h8m35 1h12v-3h4 M-5 41h21v-3h6v-3h12v3h6v3h10m12 0h6v-3h6v-3h12v3h5v3h9 M19 49h7v-2h6m15 4h9"/>
<path d="M52 31h3v3h3v-3h3"/>`],
 sakura:[108,88,'#d95379',.16,`
<path d="M17 19v-6l4-4 3 2 3-2 4 4v6l5-2 4 4-1 3 1 3-4 3-6-1 1 6-4 4-3-2-3 2-4-4 1-6-6 1-4-3 1-3-1-3 4-4z M21 24h6m-3-3v6"/>
<path fill="#ed7195" stroke="none" d="M56 52h7v4h-3v4h-4v3h-4v-7h4z M86 19h5v4h3v6h-5v-3h-3z M16 64h4v3h3v6h-4v-3h-3z M80 70h6v-3h3v6h-3v2h-6z"/>`],
 night:[184,114,'#a7a7ff',.23,`
<path opacity=".5" d="M14 24l22 6 11-16 25 7 12 17m42 42 15-12 21 13"/>
<path d="M9 24h10m-5-5v10m19 1h6m-3-3v6m8-19h6m-3-3v6m22 4h6m-3-3v6m9 14h6m-3-3v6m37 42h10m-5-5v10m12-12h6m-3-3v6m18 13h6m-3-3v6M93 95h6m-3-3v6M21 68h6m-3-3v6M144 22h8m-4-4v8"/>
<path stroke="#97d8ff" d="M58 82h6v-3h5v-3h5v-3h6v-3h6m30-22h5v-3h5v-3h5 M53 83h6m-3-3v6"/>`],
 rain:[118,96,'#298c82',.17,`
<path d="M21 6v7h-3v9m23 2v6h-3v11M73 3v5h-3v7M103 24v8h-3v8M20 72v6h-3v8m49-26v7h-3v9m38 4v7" />
<path d="M12 46h-5v5h6v3h19v-3h5v-5h-5m-17 2h13 M77 36h-4v4h5v2h12v-2h4v-4h-5m-9 1h6M37 82h13M92 63h12"/>
<path d="M18 40v-5h2v-4h2v4h2v5h-2v2h-2v-2z M82 29v-4h3v4z"/>`],
 snow:[114,92,'#a5e1ff',.16,`
<path id="flake" d="M24 8v32M10 16l28 16m0-16L10 32M19 10l5 5 5-5m0 28-5-5-5 5M11 22l6-2-2-6m18 20-2-6 6-2M15 34l2-6-6-2m26-4-6-2 2-6"/>
<use href="#flake" x="58" y="42"/>
<path d="M73 12v14m-6-10 12 6m0-6-12 6m-52 43h10m-5-5v10M51 43h6m-3-3v6 M105 32h5m-2-3v6"/>`],
 forest:[120,96,'#7fddb4',.19,`
<path id="fern" d="M11 42h4v-5h4v-4h4v-4h4v-4h4v-4h4v-4h4v-4h4 M34 18v-8h5V7h7v7h-4v4z M20 32v-8h-4v-9h5v3h3v10M29 26v-8h-3v-6 M22 33h9v-3h6v5h-4v3h-8M29 26h9v-3h6"/>
<use href="#fern" transform="translate(120 46) scale(-1 1)"/>
<path stroke="#ccff79" d="M87 13h8m-4-4v8M27 71h10m-5-5v10m22-23h6m-3-3v6M5 83h4m96-52h6"/>`],
 maple:[96,96,'#bc6536',.16,`
<path opacity=".6" d="M0 0l96 96M0 96L96 0M0 48L48 0l48 48-48 48z"/>
<path id="leaf" d="M24 56v-6l-8-4 4-1-2-5 5 4 1-7 2 7 5-4-2 5 4 1-8 4M24 50v-7"/>
<use href="#leaf" x="48"/><use href="#leaf" x="24" y="24"/><use href="#leaf" x="24" y="-24"/>`],
 festival:[144,110,'#ff9cba',.18,`
<g id="burst"><path id="ray" d="M34 13v9m0 12v9m-15-15h9m12 0h9m-24-9 5 5m8 8 5 5m0-18-5 5m-8 8-5 5"/><use href="#ray" transform="rotate(22.5 34 28)" opacity=".7"/><path d="M34 8v2m0 36v2m-20-20h2m36 0h2M32 28h4m-2-2v4"/></g>
<use href="#burst" x="72" y="55" stroke="#ffc872"/>
<path d="M92 26h10m-5-5v10M52 82h8m-4-4v8M72 48h6m-3-3v6M12 66h6m-3-3v6m106-26h6m-3-3v6"/>`],
 windmill:[145,96,'#399ecc',.21,`
<path id="cloud" d="M13 31h41v-4h-6v-4h-6v-5h-4v-4h-12v4h-4v7h-6v3h-3zm10 5h16"/>
<use href="#cloud" x="76" y="46"/>
<path d="M84 14h15v-3h10v3h4v3h-9m-30 4h21m-71 49h22v-3h9v4h-4M14 77h15 M60 46h5v3h4v-3h5m39-14h5v3h4v-3h5"/>`],
 aurora:[180,96,'#64d8d7',.12,`
<path d="M-4 42h14v-4h12v-4h12v-6h8v-6h11v-6h17v5h10v6h8v5h12v5h20v4h13v5h22v-4h30"/>
<path stroke="#7f9eff" d="M-4 50h19v-4h12v-4h16v-6h8v-6h21v5h10v6h10v4h12v4h22v5h33v-4h26"/>
<path d="M34 25V15m8 5V8m11 6V5m8 9V9m9 9V6m10 18V13m8 16v-9m11 14V16m10 18V24m11 13V18m13 25V32m10 10v-6m12 3V24M8 73h28l12-6h11m-28 6 19 8h15m37-13h24l9 4h20m-36-4-14 11h-22"/>`]
};
for(const [key,[width,height,color,alpha,paths]] of Object.entries(tiles)){
  const svg='<svg xmlns="http://www.w3.org/2000/svg" width="'+width+'" height="'+height+'" viewBox="0 0 '+width+' '+height+'"><g fill="none" stroke="'+color+'" opacity="'+alpha+'" stroke-width="1.5" stroke-linejoin="round">'+paths+'</g></svg>\n';
  writeFileSync(new URL(key+'.svg',out),svg);
}


