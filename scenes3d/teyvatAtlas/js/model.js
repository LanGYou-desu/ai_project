'use strict';
const Atlas=(()=>{
  const areas={
    1:['蒙德','蒙德城','9cc962','7eb350','427842','c65139'],
    2:['璃月','璃月港','d0bd5f','96ae50','d58631','276c6d'],
    3:['稻妻','稻妻城','a4bf85','7da98a','e288aa','5f4781'],
    4:['须弥','须弥城','86b94c','51a367','228257','237a57'],
    8:['枫丹','枫丹廷','8dcfb4','75b985','308c83','2f75af'],
    11:['纳塔','圣火竞技场','efae53','bd7447','bd4e21','c94c37'],
    13:['挪德卡莱','那夏镇','92abb4','659295','356778','3d6381'],
    16:['至冬','至冬宫','effbff','b7d9ee','537e9b','325398'],
    17:['渊下宫','大日御舆','80a2a6','637c91','73e4d6','46889b'],
    18:['地下矿区','无名遗迹','bf846e','86616b','8bebed','825033'],
    19:['旧日之海','卡皮托林山','8bd5ca','518c92','f5977b','b88349'],
    20:['远古圣山','聚火祭验所','c07655','684956','ff7030','e15d2a'],
    21:['空之神殿','柱殿中央区','eee3d0','c3b8ae','dda141','cb9138'],
    22:['霜月','伊比尼伯龙之眼','dddafa','a29cc7','8bf0ff','716d97']
  };
  const principal=Object.values(areas).map(a=>a[1]);
  const highlights=['新基捷城','如翼之峰','赤王陵','龙脊雪山','层岩巨渊','珊瑚宫','鸣神大社·神樱','奥摩斯港','荆夫港','风龙废墟','达马山','清籁岛','霜月之坊','悠悠度假村','安饶之野','翘英庄','庆云顶','望舒客栈','杜南纳深坑','白冕宫','欧庇克莱歌剧院','奥奇卡纳塔'];
  function unpack(data){
    const a=atob(data.grid),grid=new Uint16Array(data.w*data.h);
    let cursor=0;
    for(let i=0;i<a.length;i+=3){
      const n=a.charCodeAt(i);
      grid.fill(a.charCodeAt(i+1)+256*a.charCodeAt(i+2),cursor,cursor+n);
      cursor+=n;
    }
    if(cursor!==grid.length)throw Error('地形数据长度不符');
    return grid;
  }
  function make(data,id){
    const {w,h}=data,grid=unpack(data),blocks=[];
    const cx=w>>1,cz=h>>1;
    const index=(x,z)=>(Math.round(z)+cz)*w+Math.round(x)+cx;
    const height=(x,z)=>(grid[index(x,z)]||0)>>5;
    let seed=78419;
    const rnd=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
    const pick=a=>a[Math.floor(rnd()*a.length)];
    const b=(x,y,z,width,high,depth,color)=>blocks.push([x,y,z,width,high,depth,parseInt(color,16)]);
    const points=data.points.map(([name,x,z,area,parent])=>{
      const region=id?16+id:area;
      return {name,x,z,y:height(x,z),region,parent,level:principal.includes(name)?0:highlights.includes(name)?1:parent?3:2};
    });
    const key=name=>points.find(p=>p.name===name);
    const format=(v)=>Math.max(0,Math.min(255,v|0)).toString(16).padStart(2,'0');
    const colors=new Map();
    function shade(c,amt){
      const name=c+amt;
      if(!colors.has(name)){
        const col=parseInt(c,16);
        colors.set(name,format((col>>16)*amt)+format(((col>>8)&255)*amt)+format((col&255)*amt));
      }
      return colors.get(name);
    }
    function pine(x,y,z,s,c,snow){
      b(x,y,z,.34*s,1.4*s,.34*s,'734b36');
      for(let j=0;j<3;j++){
        const f=(1.9-.46*j)*s;
        b(x,y+(.7+j*.91)*s,z,f,s*1.07,f,shade(c,.84+j*.11));
        if(snow)b(x,y+(1.52+j*.91)*s,z,f+.04,s*.33,f+.04,'f2fbff');
      }
      b(x,y+3.54*s,z,.46*s,.57*s,.46*s,snow?'ffffff':c);
    }
    function tree(x,y,z,s,c){
      b(x,y,z,.48*s,2*s,.56*s,'6b4833');
      b(x,y+1.12*s,z,2.36*s,1.33*s,2*s,shade(c,.88));
      b(x-.22*s,y+2.37*s,z+.18*s,1.77*s,.7*s,1.61*s,c);
      b(x+.82*s,y+1.87*s,z-.35*s,1.16*s,.76*s,1.22*s,shade(c,1.08));
    }
    function crystal(x,y,z,s,c){
      for(let i=-1;i<=1;i++){
        const k=(i===0?1.16:.7)*s;
        b(x+i*s*.84,y,z+i*.28,s*.65,k*3.3,s*.73,shade(c,1+i*.17));
        b(x+i*s*.84,y+k*3.3,z+i*.28,s*.34,k*.57,s*.37,shade(c,1.28));
      }
    }
    const cream='fff1ca',gold='f3b746',wood='79422a',white='f8faf4',ink='293857';
    const protectedSites=points.filter(p=>p.level<2);
    const near=(p,x,z,r)=>p&&(p.x-x)**2+(p.z-z)**2<r*r;
    const desert=key('赤王陵'),snow=key('龙脊雪山'),sea=key('珊瑚宫'),lava=key('安饶之野');
    const chasm=key('层岩巨渊'),tea=key('翘英庄'),birch=key('白桦雪葬地');
    const types=['846d5a','ad895f','8a8080','907752','839595','9b533d','67687b','7289ab'];
    for(let i=0;i<grid.length;i++){
      if(!grid[i])continue;
      const x=i%w-cx,z=Math.floor(i/w)-cz,y=grid[i]>>5,area=grid[i]&31;
      const region=areas[area],sand=area===4&&x<desert.x+42+5*Math.sin(z*.17)+3*Math.sin(z*.36);
      const winter=area===16||near(snow,x,z,15);
      const beach=y===1&&!id&&!winter;
      const volcano=near(lava,x,z,11);
      const stone=area>=17?shade(region[3],.69):types[Object.keys(areas).indexOf(String(area))];
      let c=rnd()<.53?region[2]:region[3];
      if(area===11&&y<6)c=pick(['c1c44d','91bd54','c7b941']);
      if(winter)c=y>8?'f8fdff':pick(['e2f6fa','c5e4f6','a7cce6']);
      if(sand)c=pick(['f5c67a','edb667','ffc979']);
      if(near(sea,x,z,17))c=pick(['eba9cd','d9b2eb','96daf3']);
      if(beach)c='f4d79a';
      if(volcano)c=y<15?'ff6827':'754742';
      if(near(chasm,x,z,18))c=pick(['bd7c62','db9c72','c58c63','aa684e']);
      if(near(tea,x,z,23)&&!beach)c=pick(['76b794','6ba37d','a9c46e']);
      if(y>16&&!winter&&!sand&&!volcano&&area<17)c=area===2?'799463':'acb4b3';
      if(y>22&&!sand&&!volcano&&area<17)c='f9feff';
      const tint=pick([.93,.97,1,1.05]);
      b(x,-.65,z,1,y-.35,1,shade(sand?'c48146':stone,tint));
      b(x,y-1,z,1,1,1,shade(c,tint));
      if(protectedSites.some(p=>near(p,x,z,p.level===0?11:5)))continue;
      if(id){
        if(rnd()<.012&&id!==5)crystal(x,y,z,.32+rnd()*.98,region[4]);
        if(id===5&&rnd()<.016){
          if(x>28)tree(x,y,z,1.72,pick(['d99236','d36e24','be5826']));
          else b(x,y,z,1,rnd()*7+.4,1,'e8d9c2');
        }
      }else if(!sand&&!beach&&!volcano&&y<16){
        if(rnd()<(.022+(area===4?.084:.018))){
          const s=.55+rnd()*.66;
          if(near(birch,x,z,22)){
            b(x,y,z,.36,s*3.6,.38,white);
            for(let h=1;h<=3;h++)b(x,y+s*h,z,.39,.16,.41,ink);
            b(x,y+s*3.1,z,1.7*s,1.9*s,1.54*s,'e4aa43');
            b(x,y+s*5,z,s,.7*s,s,'f6c45a');
          }else if(winter||area===1||area===13)pine(x,y,z,s,region[4],winter);
          else tree(x,y,z,s,region[4]);
        }else if(rnd()<.066)b(x,y,z,.54,.25+rnd()*.5,.52,shade(c,.79));
      }else if(sand&&rnd()<.02)b(x,y,z,.83,rnd()*1.42+.55,.92,'ba713f');
    }
    function house(x,y,z,k,roof,wall=cream){
      b(x,y,z,2.2*k,2.18*k,2*k,wall);
      for(let j=0;j<3;j++)b(x,y+k*(2.15+j*.4),z,2.75*k,.45*k,k*(2.66-j*.83),roof);
      b(x-.41*k,y,z+1.01*k,.53*k,1.28*k,.11*k,wood);
      b(x+.51*k,y+.81*k,z+1.01*k,.55*k,.67*k,.12*k,ink);
      b(x+.8*k,y+2.61*k,z-.34*k,.37*k,1.09*k,.32*k,'a56943');
    }
    function circle(x,y,z,r,height,color){
      for(let dz=-Math.floor(r);dz<=Math.floor(r);dz++){
        const w=2*Math.floor(Math.sqrt(r*r-dz*dz))+.96;
        b(x,y,z+dz,w,height,1,color);
      }
    }
    function spire(x,y,z,k,roof,wall,bulb=false){
      b(x,y,z,2*k,6.4*k,2*k,wall);
      for(let j=0;j<4;j++){
        b(x,y+(1+j*1.41)*k,z+1.01*k,.58*k,.9*k,.12*k,ink);
        b(x+1.01*k,y+(1+j*1.41)*k,z,.12*k,.9*k,.58*k,ink);
      }
      b(x,y+6.32*k,z,2.52*k,.54*k,2.52*k,gold);
      const rings=bulb?[2,3,3.36,3,2.36,1.6,.96]:[2.92,2.22,1.83,1.44,1.09,.71,.49];
      rings.forEach((a,j)=>b(x,y+(6.85+j*.68)*k,z,a*k,.69*k,a*k,bulb&&j===2?gold:roof));
      b(x,y+11.54*k,z,.24*k,1.48*k,.24*k,gold);
    }
    function pagoda(x,y,z,k,n,roof){
      for(let j=0;j<n;j++){
        const r=(5.9-j*.88)*k,Y=y+j*k*3.22;
        b(x,Y,z,r*.71,k*2.32,r*.64,j%2?'f9e0a5':white);
        for(let side of [-1,1]){
          b(x+side*r*.32,Y,z+r*.316,k*.29,2.32*k,k*.29,'ae3122');
          b(x+side*r*.13,Y+k*.74,z+r*.32,r*.16,k*.92,k*.16,wood);
        }
        b(x,Y+1.89*k,z,r+.12,.32*k,r*.92,'cd662c');
        for(let a=0;a<3;a++)b(x,Y+(2.2+a*.34)*k,z,r-a*.88*k,.39*k,r*.94-a*.87*k,roof);
        for(const u of [-1,1])for(const v of [-1,1])b(x+u*r*.46,Y+k*2.49,z+v*r*.43,.64*k,.49*k,.63*k,gold);
      }
      b(x,y+n*k*3.22,z,.31*k,1.88*k,.32*k,gold);
    }
    function pyramid(x,y,z,k){
      for(let i=0;i<13;i++){
        const a=(13-i)*k;
        b(x,y+i*k*.88,z,a,k*.9,a,i===12?gold:i%3?'e3ad68':'ac6533');
      }
      b(x,y+.02,z+6.49*k,2*k,k*1.27,k*.15,'503444');
    }
    function arch(x,y,z,s,wall){
      for(const u of [-1,1]){
        b(x+u*2*s,y,z,1.22*s,s*6,s*1.5,wall);
        b(x+u*2*s,y+5*s,z,1.8*s,s*.7,s*2,gold);
      }
      b(x,y+s*6,z,s*5.64,s*.89,s*1.7,wall);
      b(x,y+s*6.82,z,s*3.47,s*.88,s*1.6,gold);
    }
    function mast(x,z,s,c){
      b(x,.09,z,1.52*s,.72*s,3.7*s,wood);
      b(x,.83*s,z,.17*s,3.6*s,.18*s,wood);
      for(let i=0;i<4;i++)b(x+.18*s,(1.33+i*.64)*s,z,1.7*s-i*.27*s,.59*s,.2*s,c);
    }
    function mill(x,y,z,k){
      for(let j=0;j<3;j++){
        const w=k*(2.4-.32*j);
        b(x,y+j*1.7*k,z,w,1.71*k,w,cream);
        b(x,y+(1.53+j*1.7)*k,z,w+.04,.19*k,w+.04,wood);
      }
      for(let j=0;j<4;j++){
        const w=k*(2.72-.62*j);
        b(x,y+(5.1+j*.45)*k,z,w,.49*k,w,'bd4632');
      }
      const axle=y+4.52*k;
      for(const dir of [-1,1]){
        b(x+dir*1.46*k,axle,z+1.33*k,2.95*k,.23*k,.19*k,wood);
        b(x,axle+(dir-1)*1.48*k,z+1.33*k,.23*k,3.03*k,.2*k,wood);
        b(x+dir*1.98*k,axle+(dir>0?.22:-.65)*k,z+1.26*k,1.96*k,.66*k,.22*k,white);
        b(x-dir*.41*k,axle+(dir>0?1:-2.96)*k,z+1.26*k,.65*k,1.96*k,.22*k,white);
      }
      b(x,axle-.15*k,z+1.47*k,.46*k,.46*k,.34*k,gold);
    }
    for(const p of points){
      const {name,x,z,region,level}=p;
      const roof=areas[region][5],y=Math.max(p.y,1);
      if(id&&name===data.name)continue;
      if(id&&level>0)circle(x,-.61,z,3.5,y+.65,areas[region][3]);
      if(level===0){
        const r=id?[0,8,5,6,8,11,8][id]:9;
        circle(x,-.5,z,r,y+.6,id?areas[region][3]:'ad957b');
        circle(x,y+.08,z,r,.49,id?'d7c4aa':'edcf9a');
        if(!id&&region!==11){
          for(let j=0;j<13;j++){
            const a=j*2.4,d=5.8+rnd()*1.69;
            house(x+Math.sin(a)*d,y+.53,z+Math.cos(a)*d,.59+rnd()*.39,roof);
          }
        }
      }
      if(level>0&&protectedSites.some(q=>q!==p&&q.level<level&&near(q,x,z,q.level===0?11:6)))continue;
      if(id===0&&level>0&&Math.abs(x-key('蒙德城').x)<3&&z>key('蒙德城').z&&z<key('蒙德城').z+22)continue;
      const basin=['安饶之野','达马山','层岩巨渊','杜南纳深坑','清籁岛'].includes(name);
      if(level===1&&!basin)b(x,-.35,z,5.6,y+.43,5.62,areas[region][3]);
      const Y=y+(level===0?.56:.05);
      if(name==='蒙德城'){
        for(let i=0;i<34;i++){
          const a=i*Math.PI/17,u=x+Math.sin(a)*8.55,v=z+Math.cos(a)*8.55;
          if(i===0)continue;
          b(u,Y,v,1.76,1.72,1.76,'dfc7a0');b(u,Y+1.7,v,1.06,.59,1.04,cream);
          if(i%7===1)spire(u,Y,v,.47,roof,cream);
        }
        house(x,Y,z-1,2.43,'346493',white);
        for(const u of [-1,1])spire(x+u*2.64,Y,z-1.53,1.28,'345b83',cream);
        spire(x,Y,z-4.2,1.48,'315580',cream);
        for(const u of [-5,4])mill(x+u,Y,z+2.5,1.05);
        for(let i=9;i<21;i++){
          b(x,Y-.7,z+i,2.58,.68,1,cream);
          if(i%3===0)b(x,0,z+i,1.42,Y-.5,.73,'9e826a');
        }
      }else if(name==='璃月港'||name==='稻妻城'){
        const jp=region===3;
        pagoda(x,Y,z-2,1.65,5,roof);
        for(const side of [-1,1]){
          pagoda(x+side*5,Y,z+.41,.92,3,roof);
          b(x+side*3,Y-.84,z+9,1.57,.64,8,wood);
        }
        if(!jp){
          for(let j=0;j<3;j++)mast(x+8+j*3,z+7-j*2,1.27,'d3532b');
          // A suspended pavilion to the west of the harbour.
          const px=x-16,pz=z+6,base=Y+12;
          for(let j=0;j<6;j++)circle(px,base+j*.89,pz,1+j*.82,.91,j===5?gold:'876345');
          pagoda(px,base+5.42,pz,1.05,3,'366879');
          for(const side of [-1,1])tree(px+side*3.86,base+5.42,pz,1.08,'eea027');
        }else{
          for(const side of [-1,1])tree(x+side*5,Y,z+5,1.67,'ffa2cc');
          for(const side of [-1,1])b(x+side*1.67,Y,z+6,.43,4.13,.46,'c23728');
          b(x,Y+3.23,z+6,4.87,.36,.38,'c23728');
          b(x,Y+4.1,z+6,5.68,.48,.49,ink);
        }
      }else if(name==='须弥城'||name==='鸣神大社·神樱'){
        const big=region===4,k=big?1:.63;
        b(x,Y,z,4*k,14*k,3*k,wood);
        for(let i=0;i<28;i++){
          const a=i*2.4,r=Math.sqrt(i)*1.71*k,u=x+Math.sin(a)*r,v=z+Math.cos(a)*r;
          const t=Y+17*k-r*.8+rnd()*2;
          b((x+u)/2,t-2*k,(z+v)/2,Math.abs(x-u)+k,1.22*k,Math.abs(z-v)+k,wood);
          b(u,t-2*k,v,5*k,(2+rnd()*3)*k,4.6*k,big?pick(['1c8760','369456','74b641','a4c845']):pick(['ef83b2','ffa0c7','da71b9']));
        }
        if(big){pagoda(x,Y+2,z+3,1.27,3,'288066');spire(x+1,Y+15,z,1,'21714d',cream,true);}
        else{arch(x,Y,z+3,.78,'cb3834');}
      }else if(name==='枫丹廷'||name==='欧庇克莱歌剧院'){
        const s=level===0?1:.46;
        for(let i=0;i<16;i++){
          const a=i*Math.PI/8,u=x+Math.sin(a)*6*s,v=z+Math.cos(a)*6*s;
          b(u,Y,v,s*2.79,5*s,s*2.79,white);
          b(u,Y+4.88*s,v,2.86*s,s*.51,s*2.86,roof);
          if(i%4===0)spire(u,Y,v,s*.9,roof,cream);
        }
        spire(x,Y,z,s*1.94,roof,white,true);
        if(level===0)for(let i=8;i<=22;i++){
          if(i%4===0)b(x,0,z+i,1.77,Y+3,1.35,cream);
          b(x,Y+2,z+i,3,.86,1,white);b(x,Y+2.86,z+i,2,.22,1,'35cfe7');
        }
      }else if(name==='圣火竞技场'){
        for(let i=0;i<28;i++){
          const a=i*Math.PI/14,u=x+Math.sin(a)*7,v=z+Math.cos(a)*7;
          b(u,Y,v,2.21,6,2.23,'964632');
          b(u,Y+4.43,v,2.41,1,2.43,i%2?gold:'f6572a');
          b(u,Y+6,v,2.4,1,2.42,'ec995a');
          if(i%4===0)b(u,Y+7,v,1.6,4,1.7,i%3?'da4928':'2da8ae');
        }
        crystal(x,Y,z,3.1,'ff7212');
      }else if(name==='那夏镇'||name==='新基捷城'){
        const k=level===0?1:.76;
        for(let j=-1;j<=1;j++){
          house(x+j*3*k,Y,z,k*1.55,roof,'aa8064');
          b(x+j*3*k,Y,z-1,1.29,10+j*3,1.27,ink);
          b(x+j*3*k,Y+9+j*3,z-1,1.66,.56,1.65,gold);
        }
        if(level===0)spire(x-4,Y,z,1.26,'355b78','cf9554');
        else{
          circle(x,-.5,z,7,Y+.49,'7289ab');
          circle(x,Y-.08,z,7,.09,'cdeaf2');
          crystal(x+3,Y,z+1,2.8,'55e6ff');
          for(let j=-2;j<=2;j++){
            house(x+j*2.35,Y,z+3.65,.82,ink,'c78565');
            b(x+j*2.35,Y,z+5.2,.21,1.7,.25,ink);
            b(x+j*2.35,Y+1.7,z+5.2,.46,.53,.42,'ffbd48');
          }
          spire(x-4.5,Y,z,1.04,'176887','e8b982');
          for(let j=-9;j<=9;j++){
            b(x+j,Y-.82,z+6.5,.88,.88,1.53,wood);
            for(const dir of [-1,1])b(x+j,Y+.05,z+6.5+dir*.5,1,.22,.22,ink);
          }
          for(let j=-2;j<=1;j++)b(x+j*1.68,Y+.32,z+6.5,1.56,1.22,1.29,j===1?ink:'9e362e');
        }
      }else if(name==='至冬宫'||name==='白冕宫'){
        const k=level===0?1:.61;
        b(x,Y,z,10*k,k*7,6*k,white);
        for(let j=-2;j<=2;j++)spire(x+j*k*2.58,Y,z+(j%2?2:-1)*k,(1.78-Math.abs(j)*.33)*k,j%2?gold:'3162a4',white,true);
        arch(x,Y,z+3*k,k,'73a0d2');
      }else if(name==='赤王陵')pyramid(x,Y,z,1.65);
      else if(name==='大日御舆'||name==='柱殿中央区'||name==='卡皮托林山'){
        for(let j=0;j<8;j++)spire(x+Math.sin(j*Math.PI/4)*4,Y,z+Math.cos(j*Math.PI/4)*4,.66,roof,cream);
        spire(x,Y,z,1.74,gold,white);
        arch(x,Y,z+5,1.05,cream);
      }else if(name==='无名遗迹'||name==='聚火祭验所'||name==='伊比尼伯龙之眼'){
        crystal(x,Y,z,3,areas[region][4]);
        for(let j=0;j<6;j++)arch(x+Math.sin(j*Math.PI/3)*4.6,Y,z+Math.cos(j*Math.PI/3)*4.6,.63,cream);
      }else if(['龙脊雪山','如翼之峰','庆云顶','霜殛寒峰'].includes(name)){
        for(let i=0;i<13;i++){
          const u=x+Math.sin(2.4*i)*i*.44,v=z+Math.cos(i*2.4)*i*.44,H=y+9-i*1.21;
          b(u,0,v,2.89,H,2.88,region===2?'aa8059':'7392b1');
          b(u,H,v,2.89,1.81,2.89,region===2?'a4ba4d':white);
        }
        if(region===2)pagoda(x,y+10,z,.64,2,roof);
        if(region===1){b(x,Y+13,z,1.4,8,1.4,white);b(x,Y+17,z,2,1.1,2,'85e6ff');}
      }else if(name==='风车镇'){
        mill(x,Y,z,1.27);
        for(const side of [-1,1])house(x+side*3.24,Y,z-1,.87,roof);
      }else if(name==='风起地'){
        b(x,Y,z,1.7,7,1.7,wood);
        for(let j=0;j<11;j++){
          const a=j*Math.PI/5.5,r=2.5+rnd()*1.5;
          const u=Math.sin(a)*r,v=Math.cos(a)*r,H=Y+4+rnd()*2;
          b(x+u*.5,H,z+v*.5,Math.abs(u)+.8,.86,Math.abs(v)+.8,wood);
          b(x+u,H+.55,z+v,3.27,1.88,3.05,pick(['77b74b','5da33b','4e903c']));
        }
        b(x,Y+7,z,5.8,2.11,5.6,'83bb45');
        b(x-.55,Y+9,z,3.55,.82,3.43,'9bc655');
      }else if(name==='望舒客栈'){
        b(x,Y,z,2.3,9,2.4,wood);
        for(let j=0;j<4;j++){
          b(x-1.4,Y+2+j*1.56,z,6,.48,4.6,'ab622e');
          b(x-1.4+(j%2?2:-2),Y+2+j*1.56,z,1.08,1.56,3.75,wood);
        }
        tree(x-1.8,Y+6,z-1,2.87,'e7931e');
        pagoda(x+1,Y+8,z+1,1,2,roof);
      }else if(name==='珊瑚宫'){
        for(let j=0;j<5;j++)circle(x,Y+j*.83,z,5.4-j*.69,.85,j%2?'f0b9ed':'e8ecff');
        for(let j=0;j<16;j++){
          const a=j*Math.PI/8;
          crystal(x+Math.sin(a)*5.3,Y,z+Math.cos(a)*5.3,.83+rnd()*.76,j%2?'ff87bd':'b194e6');
        }
        pagoda(x,Y+4.15,z,1.28,3,'745eb0');
      }else if(name==='层岩巨渊'){
        for(let j=0;j<3;j++)circle(x,.1+j*.45,z,5.4-j*1.5,.47,['9e5943','714450','302e41'][j]);
        for(let j=0;j<15;j++){
          const a=j*Math.PI/7.5,u=x+Math.sin(a)*7,v=z+Math.cos(a)*7;
          b(u,height(u,v),v,.73,1.62,.73,wood);
          b(u,height(u,v)+1.62,v,1.36,.38,1.36,gold);
        }
      }else if(name==='安饶之野'){
        circle(x,10,z,3.66,.39,'f83918');
        circle(x,10.36,z,2.18,.36,'ffb11b');
      }else if(name==='达马山'){
        for(let j=0;j<80;j++){
          const a=j*.28,r=1.12+.084*j;
          b(x+Math.sin(a)*r,Y+j*.21,z+Math.cos(a)*r,1.55,.8,1.56,j%3?'f8d898':'fff0c8');
        }
      }else if(name==='翘英庄'){
        for(let j=-1;j<=1;j++)house(x+1.8*j,Y,z+Math.abs(j)*1.54,.93,roof);
        for(let j=0;j<5;j++)b(x-4,Y-.37+j*.42,z+j,3.54,.58,.8,j%2?'658642':'84ac46');
      }else if(name==='麓阳书院'){
        pagoda(x,Y,z,1.85,4,'327776');
        for(const n of [-1,1])pagoda(x+n*7,Y,z+3,.96,3,'327776');
      }else if(['月之暗面','旅者环形山','月之高地'].includes(name)){
        for(let j=0;j<38;j++){
          const a=j*Math.PI/19,r=9+rnd()*1.6,s=1.5+rnd()*4;
          b(x+Math.sin(a)*r,0,z+Math.cos(a)*r,3,y+s,3,pick(['948cc2','716596','9ba2c7']));
        }
        crystal(x,Y,z,2.4,'7af4fe');
      }else if(name==='旧基捷城'||name==='风龙废墟'||name==='杜南纳深坑'){
        const pit=name==='杜南纳深坑',n=pit?32:12,r=pit?6:2.2;
        for(let j=0;j<n;j++){
          const a=j*2*Math.PI/n;
          b(x+Math.sin(a)*r,0,z+Math.cos(a)*r,1.58,pit?1+rnd()*2:y+2+rnd()*6,1.58,pit?'526678':'a5a89a');
        }
      }else if(name==='清籁岛'){
        for(let j=0;j<16;j++){
          const a=j*Math.PI/8;
          crystal(x+Math.sin(a)*4,0,z+Math.cos(a)*4,.82+rnd()*1.5,'a583dd');
        }
      }else if(id===2){
        for(const u of [-1,1])b(x+u*2,0,z,1.2,Y+6,1.22,wood);
        b(x,Y+5,z,6,1,2,wood);crystal(x,Y,z,1.24,'53e3ee');
      }else if(level===1||id){
        if(region===2||region===3)pagoda(x,Y,z,.94,3,roof);
        else if(region===1||region===13)spire(x,Y,z,.84,roof,cream);
        else if(region===4||region===11||region===20)pyramid(x,Y,z,.61);
        else if(region===22)crystal(x,Y,z,1.98,'88e0fc');
        else arch(x,Y,z,1.4,cream);
      }else if(p.y>0){
        if(/镇|村|城|港|庄|埠|车站|酒庄|坊|场|营地|工坊|学院|营壁/.test(name)){
          for(let j=-1;j<=1;j++)house(x+j*1.75,Y,z+(j===0?1:0),.78,roof);
        }else if(/殿|宫|阁|庙|院|之门|遗迹|神社/.test(name))arch(x,Y,z,.61,cream);
      }
    }
    return {blocks,points,grid,w,h,id};
  }
  return {make,areas,principal,highlights,unpack};
})();
if(typeof module!=='undefined')module.exports=Atlas;
