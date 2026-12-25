'use strict';
const Music = (() => {
  const limit=45;
  const tones=['古筝','水滴','风铃'];
  const demos=['荷风入弦','石上清泉','月落满池'].map((title,i)=>({title,clip:i+3}));
  const index = x=>Math.max(0,Math.min(14,Math.floor(x*15)));
  const label = x=>'宫商角徵羽'[index(x)%5];
  // Transpose the selected recording to the key the visitor pressed.
  function rate(x,voice) {
    const k=index(x);
    return 2**((Math.floor(k/5)*12+[0,2,4,7,9][k%5]-[5,16,17][voice])/12);
  }
  async function decode(ctx,assets){
    const clips=await Promise.all(assets.map(b64=>{
      const bytes=Uint8Array.from(atob(b64),c=>c.charCodeAt(0));
      return ctx.decodeAudioData(bytes.buffer);
    }));
    demos.forEach(d=>{d.length=clips[d.clip].duration});
    return clips;
  }

  function playSample(ctx,out,clips,voice,e,time,skip=0){
    const source=ctx.createBufferSource(),pan=ctx.createStereoPanner(),gain=ctx.createGain();
    source.buffer=clips[voice];
    source.playbackRate.value=rate(e.x,voice);
    pan.pan.value=(e.x-.5)*1.4;
    gain.gain.value=.85-.52*e.y;
    source.connect(pan).connect(gain).connect(out);
    source.start(time,skip);
    return source;
  }

  // Schedule a captured gesture against the audio clock. Reuse for WAV export.
  function schedule(ctx,out,clips,song,voice,start,offset=0){
    if(song.clip!==undefined){
      const source=ctx.createBufferSource();
      source.buffer=clips[song.clip];
      source.connect(out);
      source.start(start,offset);
      return [source];
    }
    const sources=[];
    for(const e of song.events){
      const skip=Math.max(0,offset-e.t)*rate(e.x,voice);
      if(skip<clips[voice].duration){
        sources.push(playSample(ctx,out,clips,voice,e,start+Math.max(0,e.t-offset),skip));
      }
    }
    return sources;
  }

  function duration(song,clips,voice){
    if(song.clip!==undefined)return song.length;
    return Math.max(song.length,...song.events.map(e=>e.t+clips[voice].duration/rate(e.x,voice)));
  }

  async function render(song,clips,voice){
    const ctx=new OfflineAudioContext(2,Math.ceil(duration(song,clips,voice)*44100),44100);
    schedule(ctx,ctx.destination,clips,song,voice,0);
    return wav(await ctx.startRendering());
  }
  function valid(song) {
    if(!song || song.clip!==undefined || typeof song.title!=='string' || song.title.length>30 ||
       !tones[song.voice] || !Number.isInteger(song.voice) ||
       !Number.isFinite(song.length) || song.length<.4 || song.length>limit ||
       !Array.isArray(song.events) || !song.events.length || song.events.length>600) return false;
    return song.events.every((e,i)=>e && [e.x,e.y,e.t].every(Number.isFinite)
      && e.x>=0 && e.x<=1 && e.y>=0 && e.y<=1 && e.t>=0 && e.t<song.length
      && (i===0 || e.t>=song.events[i-1].t));
  }

  function read(raw) {
    try {
      const list=JSON.parse(raw);
      return Array.isArray(list)?list.filter(valid).slice(0,8):[];
    } catch {return []}
  }

  function wav(buffer) {
    const n=buffer.length, rate=buffer.sampleRate;
    const data=new DataView(new ArrayBuffer(44+n*4));
    function str(at,s){for(let i=0;i<s.length;i++)data.setUint8(at+i,s.charCodeAt(i))}
    function u32(at,v){data.setUint32(at,v,true)}
    function u16(at,v){data.setUint16(at,v,true)}
    str(0,'RIFF');u32(4,n*4+36);str(8,'WAVEfmt ');u32(16,16);
    u16(20,1);u16(22,2);u32(24,rate);u32(28,rate*4);u16(32,4);u16(34,16);
    str(36,'data');u32(40,n*4);
    const l=buffer.getChannelData(0),r=buffer.getChannelData(1);
    let peak=.35;
    for(let i=0;i<n;i++) peak=Math.max(peak,Math.abs(l[i]),Math.abs(r[i]));
    for(let i=0;i<n;i++){
      data.setInt16(44+i*4,l[i]*31000/peak,true);
      data.setInt16(46+i*4,r[i]*31000/peak,true);
    }
    return data.buffer;
  }
  return {limit,tones,index,label,rate,demos,decode,playSample,schedule,duration,render,valid,read,wav};
})();
if(typeof module!=='undefined')module.exports=Music;
