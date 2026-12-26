'use strict';
const Hall = (() => {
  const evidence = [
    {name:'停电通知', x:-1.36, y:1.53, z:-5.6, label:'公告栏',
     text:'槐荫里七号楼将于今晚停电拆除。\n请最后一户住户林秀兰，于零点前交还钥匙。\n\n纸角有一行铅笔字，是我九岁时写的。\n「我妈叫林秀兰。楼上那个也叫林秀兰。」'},
    {name:'红雨伞', x:.86, y:.52, z:-9.9, label:'伞柄上的字',
     text:'一把小学生用的伞。柄上刻着我的小名，小满。\n\n伞布里面，母亲用白线缝了两句话。\n「要是又听见我在楼上叫你，就往楼下跑。\n真正的妈妈在楼下接你。」'},
    {name:'值班电话', x:-1.28, y:1.35, z:-15.4, label:'二十年前的留言',
     text:'「小满，别怕。你已经跑出来了，妈也出来了。\n你听，咱们楼上那个还在叫呢。」\n\n录音带转到头，传来今天早上医院的声音。\n「节哀。您母亲走得很安详。」'}
  ];
  const anomalies = {
    number:'704 的门牌换成了 740。',
    extra:'走廊里多出了两把红伞。',
    glass:'有人从窗外把手按在了玻璃上。',
    lift:'木椅悬在半空。',
    dark:'走廊的灯全部变红了。',
    missing:'702 的铁门消失了。',
    notices:'墙上贴满了寻人启事。',
    visitor:'有个女人走出了楼梯间。'
  };
  const lines = [
    '母亲的遗物里，有一把早已拆掉的老楼钥匙。',
    '我明明下了一层。为什么又是七楼？',
    '楼上有人喊我。那个声音，跟她的一模一样。',
    '小时候，我总梦到自己跑不出这条走廊。',
    '那年夏天，有两个妈妈来接我放学。',
    '两扇门都锁上了。走廊深处的电话响了。'
  ];
  const endings = [
    ['又一场雨','一楼的门开了。母亲正等在屋檐下。\n「怎么这么晚才回来？」\n\n我接过她的伞，跟她走进了七号楼。\n这一次，楼梯上没有通往楼下的门。'],
    ['雨停以后','楼里有人喊我的小名。我没回头。\n天亮时，我站在一片长满野草的空地上。\n\n我把旧伞撑在母亲的墓前。\n二十年了，那天她真的带我跑了出来。']
  ];
  const pool=Object.keys(anomalies).filter(a=>a!=='visitor');
  function start(random=Math.random){
    const bag=pool.slice(), draw=()=>bag.splice(Math.floor(random()*bag.length),1)[0];
    const mid=[draw(),draw(),''];
    for(let i=2;i>0;i--){
      const j=Math.floor(random()*(i+1));
      [mid[i],mid[j]]=[mid[j],mid[i]];
    }
    return {route:['',draw(),...mid,'visitor'],level:0,found:[],errors:0};
  }
  function valid(s){
    return !!s && Array.isArray(s.route) && s.route.length===6 && s.route[0]==='' &&
      s.route[5]==='visitor' && pool.includes(s.route[1]) &&
      s.route.slice(1,5).every(a=>a===''||pool.includes(a)) &&
      new Set(s.route.slice(1,5)).size===4 && s.route.filter(a=>a==='').length===2 &&
      Number.isInteger(s.level) && s.level>=0 && s.level<6 &&
      Array.isArray(s.found) && new Set(s.found).size===s.found.length &&
      s.found.every(i=>[0,1,2].includes(i)) && Number.isSafeInteger(s.errors) && s.errors>=0;
  }
  function exit(s,back,caught=false){
    const a=s.route[s.level];
    if(!caught && !!a===back){
      s.level++;
      return s.level===6 ? 'ending' : 'down';
    }
    s.errors++;
    s.level=Math.max(0,s.level-1);
    return caught?'caught':a?anomalies[a]:'这一层没有异常。';
  }
  function move(x,z,dx,dz,kind){
    const blocks=[[-1.1,-11.7,.43,.39],[-1.26,-19.3,.4,.51],[.86,-9.9,.61,.61]];
    if(kind==='extra') blocks.push([-.79,-6.7,.6,.6],[.78,-16,.6,.6]);
    const clear=(x,z)=>blocks.every(([a,b,w,d])=>Math.abs(x-a)>w||Math.abs(z-b)>d);
    const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
    x=clear(x+dx,z)?clamp(x+dx,-1.06,1.17):x;
    z=clear(x,z+dz)?clamp(z+dz,-20.48,-.52):z;
    return {x,z};
  }
  function chase(distance,lit,dt){
    return Math.max(0,distance-dt*(lit ? 1.42 : 4.85));
  }
  return {start,valid,exit,move,chase,anomalies,lines,endings,evidence};
})();
if(typeof module!=='undefined') module.exports=Hall;
