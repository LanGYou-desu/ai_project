// A single 24 kHz mono uplink. Use WebRTC for browsers without Opus WebCodecs.
window.openVoice=async function({mic,token,active,lost,speaking}) {
  if(!window.AudioEncoder || !window.AudioDecoder || !window.AudioWorkletNode) return null;
  let socket,context,encoder,closed=false;
  const tracks=new Map();
  function drop(id) {
    const item=tracks.get(id);
    if(!item)return;
    tracks.delete(id);
    if(item.decoder.state!=='closed')item.decoder.close();
    item.audio.srcObject=null;
    item.audio.remove();
    item.output.stream.getTracks().forEach(t=>t.stop());
  }
  function close() {
    closed=true;
    for(const id of tracks.keys())drop(id);
    if(encoder && encoder.state!=='closed')encoder.close();
    socket?.close();
    context?.close().catch(()=>{});
  }
  function failed() {if(!closed){close();lost();}}
  try {
    context=new AudioContext({sampleRate:24000,latencyHint:'interactive'});
    const options={codec:'opus',sampleRate:24000,numberOfChannels:1,bitrate:28000};
    if(!(await AudioEncoder.isConfigSupported(options)).supported)throw Error();
    await context.audioWorklet.addModule('/js/voice-input.js?v=2');
    const input=new AudioWorkletNode(context,'voice-input',{numberOfOutputs:0});
    await context.resume();
    socket=new WebSocket((location.protocol==='https:'?'wss://':'ws://')+location.host+'/api/lobby/audio');
    socket.binaryType='arraybuffer';
    await new Promise((resolve,reject)=>{
      const timer=setTimeout(reject,4000);
      socket.onopen=()=>socket.send(token);
      socket.onerror=socket.onclose=()=>{clearTimeout(timer);reject();};
      socket.onmessage=e=>{clearTimeout(timer);if(e.data==='ready')resolve();else reject();};
    });
    socket.onclose=failed;
    encoder=new AudioEncoder({error:failed,output(chunk){
      if(socket.readyState!==1||socket.bufferedAmount>4096)return;
      const packet=new Uint8Array(chunk.byteLength);
      chunk.copyTo(packet);
      socket.send(packet);
    }});
    encoder.configure(options);
    let clock=0,hold=0;
    input.port.onmessage=({data})=>{
      clock+=20000;
      if(closed||!mic.getAudioTracks()[0]?.enabled||encoder.encodeQueueSize>3)return;
      let energy=0;
      for(const s of data)energy+=s*s;
      if(energy/data.length>0.000018)hold=18;
      if(hold--<=0)return;
      speaking();
      const frame=new AudioData({format:'f32',data,numberOfChannels:1,numberOfFrames:data.length,sampleRate:24000,timestamp:clock});
      encoder.encode(frame);
      frame.close();
    };
    context.createMediaStreamSource(mic).connect(input);
    function receive(id) {
      const output=context.createMediaStreamDestination();
      const audio=document.createElement('audio');
      audio.srcObject=output.stream;
      audio.dataset.speaker=id;
      document.getElementById('lobby').append(audio);
      audio.play().catch(()=>{if(!closed)document.getElementById('hear').hidden=false;});
      const item={output,audio,time:0,next:0};
      item.decoder=new AudioDecoder({error:()=>drop(id),output(frame){
        try {
          if(closed||!tracks.has(id))return;
          const buffer=context.createBuffer(1,frame.numberOfFrames,frame.sampleRate);
          frame.copyTo(buffer.getChannelData(0),{planeIndex:0,format:'f32-planar'});
          const now=context.currentTime;
          if(item.next>now+0.25)return;
          if(item.next<now)item.next=now+0.055;
          const source=context.createBufferSource();
          source.buffer=buffer;
          source.connect(output);
          source.start(item.next);
          item.next+=buffer.duration;
        } finally {frame.close();}
      }});
      item.decoder.configure({codec:'opus',sampleRate:48000,numberOfChannels:1});
      tracks.set(id,item);
      return item;
    }
    const decoder=new TextDecoder();
    socket.onmessage=({data})=>{
      if(closed || !(data instanceof ArrayBuffer)||data.byteLength<=6)return;
      const id=decoder.decode(new Uint8Array(data,0,6));
      if(!active(id))return;
      const item=tracks.get(id)||receive(id);
      speaking(id);
      if(item.decoder.decodeQueueSize<8)item.decoder.decode(new EncodedAudioChunk({type:'key',timestamp:item.time+=20000,data:new Uint8Array(data,6)}));
    };
    return {close,prune(){for(const id of tracks.keys())if(!active(id))drop(id);},resume(){
      context.resume();
      for(const {audio} of tracks.values())audio.play().catch(()=>{});
    }};
  } catch {close();return null;}
};
