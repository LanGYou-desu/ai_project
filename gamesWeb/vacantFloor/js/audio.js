'use strict';
function soundscape(){
  let ctx,mix,output,hiss,beat,volume=.65,quiet=false;
  const voices=new Set(),last=new Map();
  function gain(target,v){target.gain.setTargetAtTime(v,ctx.currentTime,.035);}
  function silence(value){
    quiet=value;
    if(!ctx)return;
    if(quiet||document.hidden){
      for(const source of voices)source.stop();
      voices.clear();last.clear();
      beat.gain.cancelScheduledValues(ctx.currentTime);
      beat.gain.value=0;
      output.gain.cancelScheduledValues(ctx.currentTime);
      output.gain.value=0;
    }else gain(output,volume);
  }
  function start(){
    if(ctx){if(!document.hidden)ctx.resume().catch(()=>{});return;}
    if(!window.AudioContext)return;
    ctx=new AudioContext();
    document.addEventListener('visibilitychange',()=>{
      silence(quiet);
      const change=document.hidden?ctx.suspend():ctx.resume();
      change.catch(()=>{});
    });
    // Limit the sum, including ambience and pursuit, before the user's volume
    // control. A bounded curve also catches peaks shorter than a compressor attack.
    mix=ctx.createGain();
    const highpass=ctx.createBiquadFilter(),limiter=ctx.createWaveShaper();
    highpass.type='highpass';highpass.frequency.value=36;highpass.Q.value=-3;
    limiter.curve=Float32Array.from({length:4097},(_,i)=>.16*Math.tanh((i/2048-1)/.16));
    output=ctx.createGain();output.gain.value=0;
    mix.connect(highpass).connect(limiter).connect(output).connect(ctx.destination);
    hiss=ctx.createBuffer(1,ctx.sampleRate*5,ctx.sampleRate);
    const data=hiss.getChannelData(0);
    for(let i=0;i<data.length;i++)data[i]=Math.random()*2-1;
    for(const [frequency,q,amp,pan] of [[3800,.54,.029,.66],[480,.7,.079,.35],[80,1,.12,-.26]]){
      const source=ctx.createBufferSource(),filter=ctx.createBiquadFilter(),level=ctx.createGain(),lr=ctx.createStereoPanner();
      source.buffer=hiss;source.loop=true;
      filter.type='bandpass';filter.frequency.value=frequency;filter.Q.value=q;
      level.gain.value=amp;lr.pan.value=pan;
      source.connect(filter).connect(level).connect(lr).connect(mix);source.start();
    }
    beat=ctx.createGain();beat.gain.value=0;beat.connect(mix);
    silence(quiet);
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
    env.gain.setValueAtTime(0,t);env.gain.linearRampToValueAtTime(amp,t+(noise ? .036 : .023));
    env.gain.exponentialRampToValueAtTime(.0001,t+duration);
    voices.add(source);source.onended=()=>voices.delete(source);
    env.connect(lr).connect(mix);source.start(t);source.stop(t+duration+.03);
  }
  function play(key){
    if(!ctx||quiet||document.hidden||!volume)return;
    const now=ctx.currentTime;
    if(last.has(key)&&now-last.get(key)<(key==='phone'?1.4:.105))return;
    last.set(key,now);
    if(key==='step'){hit(125,48,.075,.27);hit(1850,340,.047,.22,.01,true);}
    if(key==='click')hit(670,360,.026,.09);
    if(key==='torch')hit(2100,690,.053,.12,0,true);
    if(key==='knock')for(const t of [0,.32,.61]){hit(165,82,.083,.29,t,false,-.75);hit(870,180,.063,.21,t,true,-.7);}
    if(key==='phone')for(const t of [0,.2,.8,1])for(const f of [735,959,1468])hit(f,f-14,.017,.34,t,false,-.53);
    if(key==='door'){hit(890,143,.075,1.22,0,true);hit(121,45,.125,1,.27);}
    if(key==='wrong'||key==='appear'){
      hit(82,45,.104,2);hit(357,101,.033,1.84);hit(1450,234,.047,1.38,.05,true);
    }
    if(key==='read')for(const [i,f] of [523,660,784].entries())hit(f,f*.99,.024,1.2,i*.15);
  }
  return {start,play,silence,
    volume(v){volume=Math.max(0,Math.min(1,v));if(ctx&&!quiet&&!document.hidden)gain(output,volume);},
    tension(v){if(ctx&&!quiet)gain(beat,Math.min(1,v)*.024);}
  };
}
