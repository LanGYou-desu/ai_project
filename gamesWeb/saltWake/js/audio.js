'use strict';
function Wind(){
 let ctx,air,grit,mix;
 function init(){
  if(ctx){ctx.resume();return}
  if(!window.AudioContext)return;
  ctx=new AudioContext();mix=ctx.createGain();mix.connect(ctx.destination);
  const b=ctx.createBuffer(1,ctx.sampleRate*3,ctx.sampleRate),v=b.getChannelData(0);
  for(let i=0;i<v.length;i++)v[i]=Math.random()*2-1;
  function noise(hz){
   const src=ctx.createBufferSource(),f=ctx.createBiquadFilter(),g=ctx.createGain();
   src.loop=true;src.buffer=b;f.frequency.value=hz;g.gain.value=0;
   src.connect(f).connect(g).connect(mix);src.start();
   return {g:g.gain,f:f.frequency}
  }
  air=noise(400);grit=noise(1500)
 }
 function tick(v,wet,on){
  if(!ctx)return;
  const t=ctx.currentTime,s=Math.abs(v.v)/44;
  air.f.setTargetAtTime((wet?290:370)+s*630+Math.sin(t)*92,t,.15);
  air.g.setTargetAtTime(on?.23+s*.31+v.slip*.18:0,t,.25);
  grit.g.setTargetAtTime(on?wet?.067*(1+Math.sin(t*1.42)):s*.081+v.hit:0,t,.07)
 }
 function ping(hz=680){
  if(!ctx)return;
  const osc=ctx.createOscillator(),g=ctx.createGain(),t=ctx.currentTime;
  osc.frequency.value=hz;g.gain.setValueAtTime(.087,t);g.gain.exponentialRampToValueAtTime(.0001,t+.48);
  osc.connect(g).connect(mix);osc.start(t);osc.stop(t+.5)
 }
 return {init,tick,ping,mute(v){if(mix)mix.gain.value=v?0:1}}
}
