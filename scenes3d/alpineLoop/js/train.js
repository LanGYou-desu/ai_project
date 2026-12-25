'use strict';
function createTrain(scene,batch){
  const T=THREE,train=[],accent=new T.MeshBasicMaterial(),glass='#153952',ivory='#fff2cc',trim='#242d3b';
  const red='#e51d13',cherry='#ad1719',metal='#64616a';
  const windows=new T.MeshBasicMaterial();
  for(let n=0;n<4;n++){
    const body=new T.Group(),shell=batch(body),light=batch(body),panes=batch(body),b=shell.box,l=light.box;
    b(0,.56,0,9.58,.59,3.17,trim);
    b(0,.98,0,9.8,1.16,3.36,red);
    b(0,1.62,0,9.85,.2,3.4,ivory);
    b(0,2.14,0,9.79,1.67,3.34,glass);
    b(0,3.8,0,9.82,.48,3.36,red);
    b(0,4.28,0,9.87,.22,3.48,cherry);
    b(0,4.5,0,9.67,.23,3.35,'#c7c4b6');
    b(0,4.73,0,9.32,.16,2.87,'#e7ddcd');
    for(const s of [-1,1]){
      b(3*s,.14,0,2.24,.68,2.52,trim);
      for(const k of [-1,1]){
        b(3*s+.63*k,0,0,.68,.92,2.23,trim);
        b(3*s,.31,1.25*k,1.92,.3,.14,metal);
      }
      b(0,2.11,1.69*s,9.8,.12,.12,ivory);
      b(0,3.72,1.69*s,9.8,.11,.12,ivory);
      for(let j=-2;j<=2;j++){
        const x=j*1.39;
        b(x,2.23,1.678*s,.12,1.49,.09,ivory);
        if(j<2){
          panes.box(x+.695,2.24,1.68*s,1.245,1.46,.032,'#fffefa');
          b(x+.42,2.24,1.715*s,.16,1.47,.04,'#243e49');
          b(x+.7,3.43,1.715*s,1.28,.077,.04,'#385161');
        }
      }
      for(const x of [-3.84,3.84]){
        b(x,1.04,s*1.714,1.52,3.13,.09,cherry);
        b(x,1.12,s*1.76,1.39,3.04,.04,red);
        b(x,2.21,s*1.79,1.02,1.4,.06,glass);
        b(x+.49,1.68,s*1.81,.074,.34,.05,ivory);
        b(x,1.02,s*1.71,1.54,.11,.29,metal);
      }
      for(const j of [-1,1])b(j*4.72,2.12,s*1.55,.42,1.72,.31,red);
      b(0,1.12,s*1.69,9.7,.076,.06,cherry);
      b(s*2.43,4.89,0,1.96,.28,1.85,metal);
      for(let j=0;j<5;j++)b(s*2.43+(j-2)*.32,5.17,0,.14,.062,1.66,trim);
      b(s*4.91,1.09,0,.075,1.07,3.34,red);
      b(s*4.95,2.06,0,.1,.17,3.38,ivory);
      b(s*4.91,2.19,0,.105,1.58,.104,red);
      b(s*5.01,3.76,0,.25,.18,3.28,red);
      b(s*4.95,3.89,0,.09,.31,1.27,trim);
      l(s*5.01,3.96,0,.09,.12,.8,ivory);
      for(const q of [-1,1]){
        b(s*4.995,1.29,q*1.15,.12,.51,.54,trim);
        l(s*5.064,1.36,q*1.15,.1,.34,.36,n===3?'#ff3024':'#fff8a2');
        b(s*5.06,.81,q*1.04,.35,.24,.52,trim);
      }
      b(s*4.99,.55,0,.24,.21,3.24,metal);
    }
    if(n<3)b(-5.17,1,0,.65,2.96,2.26,trim);
    shell.finish();light.finish(accent,false);panes.finish(windows,false);scene.add(body);train.push(body);
  }
  function position(s,mode){
    train.forEach((car,i)=>{
      const p=Line.carriage(s+(1.5-i)*10.58);
      car.position.set(p.x,12.5,p.z);car.rotation.y=p.yaw;
      car.visible=mode!==1||i!==1;
    });
  }
  function light(i){windows.color.set(['#315065','#f6b55a','#ffd373'][i]);}
  return {position,light};
}
