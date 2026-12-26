'use strict';
function soundscape(){
  let ctx,output,hiss,beat,volume=.7;
  function gain(target,v){target.gain.setTargetAtTime(v,ctx.currentTime,.065);}
  function start(){
    if(ctx){ctx.resume().catch(()=>{});return;}
    if(!window.AudioContext)return;
    ctx=new AudioContext();
    document.addEventListener('visibilitychange',()=>{
      const change=document.hidden?ctx.suspend():ctx.resume();
      change.catch(()=>{});
    });
    output=ctx.createGain();output.connect(ctx.destination);output.gain.value=volume;
    hiss=ctx.createBuffer(1,ctx.sampleRate*5,ctx.sampleRate);
    const data=hiss.getChannelData(0);
    for(let i=0;i<data.length;i++)data[i]=Math.random()*2-1;
    for(const [frequency,q,amp,pan] of [[4870,.54,.045,.66],[480,.7,.1,.35],[80,1,.17,-.26]]){
      const source=ctx.createBufferSource(),filter=ctx.createBiquadFilter(),level=ctx.createGain(),lr=ctx.createStereoPanner();
      source.buffer=hiss;source.loop=true;
      filter.type='bandpass';filter.frequency.value=frequency;filter.Q.value=q;
      level.gain.value=amp;lr.pan.value=pan;
      source.connect(filter).connect(level).connect(lr).connect(output);source.start();
    }
    beat=ctx.createGain();beat.gain.value=0;beat.connect(output);
    for(const hz of [43,44.5,66.3]){
      const src=ctx.createOscillator();src.frequency.value=hz;src.connect(beat);src.start();
    }
  }
  function hit(hz,end,amp,duration,delay=0,noise=false,pan=0){
    if(!ctx)return;
    const source=noise?ctx.createBufferSource():ctx.createOscillator(),env=ctx.createGain();
    const lr=ctx.createStereoPanner(),t=ctx.currentTime+delay;
    lr.pan.value=pan;
    let param;
    if(noise){
      const filter=ctx.createBiquadFilter();
      source.buffer=hiss;
      source.connect(filter).connect(env);param=filter.frequency;
    }else{source.connect(env);param=source.frequency;}
    param.setValueAtTime(hz,t);param.exponentialRampToValueAtTime(end,t+duration);
    env.gain.setValueAtTime(0,t);env.gain.linearRampToValueAtTime(amp,t+.012);
    env.gain.exponentialRampToValueAtTime(.0001,t+duration);
    env.connect(lr).connect(output);source.start(t);source.stop(t+duration+.03);
  }
  function play(key){
    if(key==='step'){hit(125,38,.15,.27);hit(2600,340,.13,.22,.01,true);}
    if(key==='click')hit(670,360,.042,.09);
    if(key==='torch')hit(3200,690,.16,.12,0,true);
    if(key==='knock')for(const t of [0,.32,.61]){hit(165,82,.23,.29,t,false,-.75);hit(870,180,.27,.21,t,true,-.7);}
    if(key==='phone')for(const t of [0,.2,.8,1])for(const f of [735,959,1468])hit(f,f-14,.037,.34,t,false,-.53);
    if(key==='door'){hit(890,143,.26,1.22,0,true);hit(121,34,.41,1,.27);}
    if(key==='wrong'||key==='appear'){
      hit(82,24,.35,2);hit(357,101,.12,1.84);hit(3166,234,.21,1.38,.05,true);
    }
    if(key==='read')for(const [i,f] of [523,660,784].entries())hit(f,f*.99,.045,1.2,i*.15);
  }
  return {start,play,volume(v){volume=v;if(ctx)gain(output,v);},tension(v){if(ctx)gain(beat,v*.087);}};
}
