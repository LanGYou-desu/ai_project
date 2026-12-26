'use strict';
// Filtered noise only. Gain follows the playhead, including after a seek.
function makeAmbience(){
  const context=new AudioContext();
  const random=Manhattan.random(164);
  const buffer=context.createBuffer(1,context.sampleRate*7,context.sampleRate);
  const samples=buffer.getChannelData(0);
  for(let i=0;i<samples.length;i++)samples[i]=random()*2-1;
  const src=context.createBufferSource();
  src.buffer=buffer;src.loop=true;
  function band(hz,q){
    const filter=context.createBiquadFilter(),gain=context.createGain();
    filter.type='bandpass';filter.frequency.value=hz;filter.Q.value=q;
    gain.gain.value=0;src.connect(filter);filter.connect(gain);gain.connect(context.destination);
    return (value,freq=hz)=>{
      gain.gain.setTargetAtTime(value,context.currentTime,.09);
      filter.frequency.setTargetAtTime(freq,context.currentTime,.16);
    };
  }
  const river=band(875,.62),wind=band(173,1.9),rumble=band(68,1.25),engine=band(415,3);
  src.start();
  return {
    resume(){context.resume()},
    sync(t,playing){
      const hit=Math.min(...[16,32].map(at=>t>=at?t-at:Infinity));
      const fall=Math.min(...[64,96].map(at=>t>=at?t-at:Infinity));
      const plane=Math.min(...[16,32].map(at=>t<=at?at-t:Infinity));
      const {clamp}=Chronicle;
      const g=playing?clamp((112-t)/5):0;
      river(g*(.039+.012*Math.sin(t*1.75)));
      wind(g*.12,155+32*Math.cos(t*.7));
      rumble(g*(.12+.99*Math.exp(-hit*.85)+.86*clamp(fall/5)*clamp((14-fall)/5)));
      engine(g*.44*clamp(1-plane/4),350+175*clamp(1-plane/4));
    }
  };
}
