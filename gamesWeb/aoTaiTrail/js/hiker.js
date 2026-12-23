'use strict';
function mountaineer(){
  const root=group(scene),spine=group(root,0,.91,0),limbs=[];
  const red=0xe04617,orange=0xff701e,dark=0x19252c,black=0x10181f,trim=0x869895,cloth=0x354954,gold=0xf9af43;
  shell(spine,red,0,0,0,[[-.13,0,0],[-.12,.23,.17],[-.035,.23,.16],[0,.215,.155],[.04,.224,.165],[.12,.204,.148],[.35,.229,.164],[.46,.233,.152],[.51,.17,.13],[.53,0,0]]);
  oval(spine,0xb82d12,0,.48,.042,.238,.119,.175);
  oval(spine,dark,0,.64,-.052,.139,.176,.15);
  oval(spine,orange,0,.68,-.014,.17,.19,.167);
  oval(spine,0x21252a,0,.663,-.109,.153,.134,.137);
  oval(spine,0x486274,0,.69,-.155,.155,.067,.11);
  shell(spine,black,0,.706,-.02,[[-.022,.174,.171],[.018,.17,.17]]);
  block(spine,trim,0,.71,-.215,.096,.065,.06);
  block(spine,neon(0xffedb8),0,.71,-.251,.065,.036,.02);
  const pack=group(spine,0,.294,.22);
  shell(pack,cloth,0,0,0,[[-.375,0,0],[-.35,.186,.102],[-.26,.223,.151],[-.1,.235,.166],[.16,.239,.173],[.287,.216,.154],[.31,0,0]]);
  shell(pack,0x536369,0,0,.02,[[.20,.24,.178],[.246,.25,.176],[.33,.216,.155],[.36,0,0]]);
  shell(pack,dark,0,0,.135,[[-.32,0,0],[-.3,.18,.067],[-.13,.185,.074],[.076,.162,.063],[.11,0,0]]);
  for(let i=-1;i<=1;i+=2){
    const s=i;
    cable(spine,dark,.036,[s*.2,.37,.18],[s*.165,.502,.04],[s*.167,.456,-.13],[s*.19,.16,-.125],[s*.21,.01,.06]);
    for(const h of [-.21,.11]){
      block(pack,black,0,h,.213,.39,.032,.014);
      block(pack,trim,s*.137,h,.226,.04,.044,.014);
    }
    cable(pack,black,.015,[s*.136,.34,-.066],[s*.14,.338,.14],[s*.139,.247,.193],[s*.132,.112,.191]);
    block(pack,trim,s*.135,.181,.20,.052,.05,.02);
    block(pack,gold,s*.135,.14,.201,.03,.066,.008);
    rod(pack,0x879594,[s*.233,-.265,0],[s*.233,.04,0],.051);
    rod(pack,dark,[s*.233,.039,0],[s*.233,.076,0],.039);
    oval(pack,dark,s*.214,-.199,0,.091,.138,.114);
    cable(pack,trim,.005,[s*.147,-.09,.21],[-s*.147,-.019,.21],[s*.147,.061,.21]);
    const hip=group(root,s*.113,.88,0),knee=group(hip,0,-.406,0);
    shell(hip,cloth,0,0,0,[[-.46,0,0],[-.412,.079,.091],[-.342,.092,.098],[-.13,.114,.124],[0,.112,.118],[.067,0,0]]);
    block(hip,dark,s*.097,-.19,0,.047,.147,.149);
    oval(knee,dark,0,-.035,-.01,.092,.108,.11);
    shell(knee,0x293943,0,0,0,[[-.388,0,0],[-.36,.085,.089],[-.245,.077,.089],[-.14,.093,.097],[-.10,.086,.096],[0,.081,.089]]);
    rod(knee,black,[0,-.384,0],[0,-.25,0],.086,.089);
    oval(knee,0x563e2b,0,-.377,-.045,.096,.086,.162);
    block(knee,black,0,-.437,-.04,.177,.052,.294);
    block(knee,gold,0,-.37,.081,.036,.039,.012);
    const arm=group(spine,s*.235,.412,0),elbow=group(arm,0,-.312,.012);
    oval(arm,orange,0,-.122,0,.104,.23,.111);
    rod(arm,red,[0,-.19,0],[0,-.31,.009],.1,.081);
    rod(arm,0xeab870,[0,-.127,0],[0,-.151,0],.106);
    oval(elbow,red,0,-.102,0,.087,.194,.095);
    rod(elbow,dark,[0,-.245,0],[0,-.29,0],.076);
    const glove=group(elbow,0,-.32,0);
    oval(glove,black,0,0,0,.061,.086,.073);
    rod(glove,0x353b41,[0,.086,0],[0,-.098,0],.021);
    rod(glove,trim,[0,0,0],[s*.09,-.99,.298],.012,.007);
    rod(glove,gold,[s*.04,-.44,.133],[s*.072,-.8,.241],.013,.01);
    oval(glove,dark,s*.085,-.935,.282,.046,.008,.046);
    limbs.push({hip,knee,arm,elbow,glove,s});
  }
  rod(pack,0x96703a,[-.322,-.35,.125],[.322,-.35,.125],.073);
  for(let i of [-1,1]){
    rod(pack,black,[i*.16,-.35,.125],[i*.204,-.35,.125],.078);
    for(let j=1;j<4;j++)mesh(pack,new T.TorusGeometry(.019*j,.004,6,24),dark,i*.324,-.35,.125).rotation.y=pi/2;
  }
  label(pack,'SAR',0,.263,.206,.266);
  block(pack,red,0,-.163,.222,.062,.064,.008);
  for(let i of [0,1])block(pack,0xfff0ca,0,-.163,.229,i?.012:.045,i?.045:.012,.004);
  let step=0;
  return {root,animate(dt,time,motion,brace){
    step+=motion*dt*9;
    const w=Math.min(1,motion);
    spine.position.y=.91+Math.sin(time*2)*.006+w*.034*Math.cos(step*2)-(brace?.093:0);
    spine.rotation.set(-.1-w*.13-(brace?.22:0),Math.sin(step)*.087*w,.018*Math.cos(step));
    for(const {hip,knee,arm,elbow,glove,s} of limbs){
      const a=s*Math.sin(step)*w;
      hip.rotation.x=.09+a*.56+(brace?.35:0);
      knee.rotation.x=-.165-w*.62*Math.max(0,s*Math.cos(step))-(brace?.44:0);
      arm.rotation.set(-a*.44-.18,0,s*.145);
      elbow.rotation.x=.96+a*.18;
      glove.rotation.x= -.81+a*.33;
    }
  }};
}

