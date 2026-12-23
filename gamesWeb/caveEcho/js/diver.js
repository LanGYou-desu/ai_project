'use strict';
function diver(){
  const root=group(scene),body=group(root),limbs=[];
  const suit=0x121f2d,graphite=0x293848,trim=0x536b76,gold=0xffb425,steel=0xa2b7b8,black=0x081119;
  // Model upright in local coordinates; pitch the entire rig into swimming trim.
  body.rotation.x=-pi/2;
  shell(body,suit,0,0,0,[[-.4,0,0],[-.36,.159,.124],[-.24,.202,.163],[0,.188,.139],[.22,.25,.171],[.33,.24,.156],[.393,.14,.119],[.414,0,0]]);
  oval(body,graphite,0,.49,-.04,.15,.178,.16);
  oval(body,black,0,.568,-.107,.148,.132,.14);
  oval(body,0x247284,0,.61,-.164,.135,.098,.088);
  oval(body,gold,0,.499,.014,.173,.176,.159);
  rod(body,black,[0,.48,.012],[0,.518,.012],.178);
  oval(body,black,0,.549,-.208,.074,.056,.072);
  block(body,black,0,-.18,.024,.426,.094,.32);
  block(body,steel,0,-.18,-.15,.099,.061,.02);
  rod(body,steel,[-.114,.337,.273],[.114,.337,.273],.016);
  for(const s of [-1,1]){
    const x=s*.103;
    oval(body,graphite,s*.164,.005,.179,.141,.341,.117);
    cable(body,black,.03,[s*.14,-.18,-.117],[s*.155,.278,-.142],[s*.194,.363,.01],[s*.11,.305,.197]);
    const tank=group(body,x,0,.277);
    rod(tank,0xb5c6c0,[0,-.317,0],[0,.25,0],.092);
    for(const end of [-.317,.25])oval(tank,steel,0,end,0,.092,.063,.092);
    for(const y of [-.24,.148])rod(tank,graphite,[0,y,0],[0,y+.046,0],.096);
    rod(tank,gold,[0,-.17,0],[0,-.121,0],.093);
    rod(tank,black,[0,-.353,0],[0,-.315,0],.094);
    rod(tank,trim,[0,.29,0],[0,.345,0],.032);
    rod(tank,black,[0,.346,0],[s*.08,.346,0],.027);
    rod(tank,gold,[s*.074,.346,0],[s*.101,.346,0],.031);
    cable(body,s>0?gold:black,.013,[x,.349,.266],[s*.242,.436,.188],[s*.308,.339,-.125],[s*.219,.295,-.266],[0,.549,-.231]);
    cable(body,black,.016,[x,.315,.248],[s*.302,.289,.186],[s*.366,-.108,.048],[s*.259,-.25,-.089]);
    const hip=group(body,s*.107,-.273,0),knee=group(hip,0,-.396,.005);
    oval(hip,suit,0,-.18,0,.108,.287,.118);
    oval(hip,graphite,s*.041,-.182,0,.082,.174,.12);
    rod(hip,gold,[0,-.25,0],[0,-.277,0],.103,.096);
    oval(knee,black,0,0,-.03,.096,.123,.086);
    oval(knee,suit,0,-.169,0,.088,.251,.1);
    oval(knee,black,0,-.379,-.05,.082,.091,.149);
    const fin=group(knee,0,-.386,-.077);
    fin.rotation.x=.36;
    shell(fin,graphite,0,0,0,[[-.53,0,0],[-.527,.128,.012,.046],[-.272,.121,.02],[-.094,.083,.03],[0,.077,.045],[.062,0,0]]);
    for(const j of [-1,1]){
      cable(fin,gold,.012,[j*.073,.03,0],[j*.11,-.211,.016],[j*.127,-.49,.052]);
      rod(fin,trim,[j*.036,-.17,.026],[j*.057,-.46,.047],.009,.004);
    }
    const arm=group(body,s*.243,.249,-.012);arm.rotation.z=s*.76;arm.rotation.x=1.22;
    oval(arm,graphite,0,-.112,0,.092,.231,.089);
    rod(arm,gold,[0,-.118,0],[0,-.162,0],.095);
    const elbow=group(arm,0,-.285,0);elbow.rotation.set(1.53,-s*.56,s*-.6);
    oval(elbow,suit,0,-.131,0,.074,.209,.078);
    rod(elbow,black,[0,-.195,0],[0,-.252,0],.078);
    block(elbow,neon(0x55efec),s*.075,-.224,0,.008,.045,.056);
    oval(elbow,black,0,-.34,0,.064,.099,.062);
    if(s===1){
      rod(body,black,[.16,.415,0],[.16,.662,0],.042,.057);
      rod(body,neon(0xcbffff),[.16,.663,0],[.16,.68,0],.05);
      halo(body,0x7eeaff,.16,.692,0,.66);
    }
    limbs.push({s,hip,knee,fin});
  }
  let kick=0;
  return {root,animate(t,dt,moving){
    kick+=dt*(moving?5.1:1.75);
    for(const {s,hip,knee,fin} of limbs){
      const w=Math.sin(kick)*s*(moving?1:.48);
      hip.rotation.set(.14+w*.36,0,s*.166);
      knee.rotation.x=-.39-w*.34+Math.cos(kick)*s*.27;
      fin.rotation.x=.33+w*.42;
    }
    body.position.y=Math.sin(t*1.85)*.028;
    body.rotation.z=.046*Math.sin(kick);
  }};
}

