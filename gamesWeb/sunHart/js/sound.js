'use strict';
function Echo(){
 let a,out,wind,band;
 function wake(){
  if(!window.AudioContext)return;
  if(a){a.resume();return}
  a=new AudioContext();out=a.createGain();out.connect(a.destination);
  const noise=a.createBufferSource();noise.buffer=a.createBuffer(1,4*a.sampleRate,a.sampleRate);
  const samples=noise.buffer.getChannelData(0);
  for(let i=0;i<samples.length;i++)samples[i]=Math.random()*2-1;
  band=a.createBiquadFilter();band.type='lowpass';band.frequency.value=388;
  noise.loop=true;wind=a.createGain();wind.gain.value=0;
  noise.connect(band).connect(wind).connect(out);noise.start()
 }
 function pulse(hz,duration=.4,vol=.065,fall=1){
  if(!a)return;
  const t=a.currentTime,o=a.createOscillator(),g=a.createGain();
  o.frequency.setValueAtTime(hz,t);o.frequency.exponentialRampToValueAtTime(hz*fall,t+duration);
  g.gain.setValueAtTime(vol,t);g.gain.exponentialRampToValueAtTime(.0001,t+duration);
  o.connect(g).connect(out);o.start();o.stop(t+duration)
 }
 function air(phase,on=true){
  if(!a)return;
  band.frequency.setTargetAtTime((phase?255:490)+sin(a.currentTime)*110,a.currentTime,.42);
  wind.gain.setTargetAtTime(on?.2:0,a.currentTime,.26)
 }
 const sin=Math.sin;
 return {wake,pulse,air,mute:b=>{if(a)out.gain.value=+!b}}
}
