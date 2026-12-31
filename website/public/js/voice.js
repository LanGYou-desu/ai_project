// The same microphone chain feeds the Opus relay and direct WebRTC peers.
window.prepareMic=async function(mic,settings,meter) {
  if(!window.AudioWorkletNode || !window.AudioContext)return null;
  let context;
  try {
    context=new AudioContext({sampleRate:48000,latencyHint:'interactive'});
    await context.audioWorklet.addModule('/js/voice-input.js?v=call3');
    const node=new AudioWorkletNode(context,'voice-input',{
      channelCount:1,channelCountMode:'explicit',outputChannelCount:[1],
      processorOptions:{...settings,enabled:mic.getAudioTracks()[0].enabled,relay:false}
    });
    const highpass=context.createBiquadFilter();
    highpass.type='highpass';
    highpass.frequency.value=85;
    highpass.Q.value=-3;
    const output=context.createMediaStreamDestination();
    output.channelCount=1;
    context.createMediaStreamSource(mic).connect(highpass).connect(node).connect(output);
    await context.resume();
    const chain={
      context,stream:output.stream,
      set(data){
        if(data.enabled!=null)output.stream.getAudioTracks()[0].enabled=data.enabled;
        node.port.postMessage(data);
      },
      close(){
        node.port.close();
        output.stream.getTracks().forEach(t=>t.stop());
        context.close().catch(()=>{});
      }
    };
    node.port.onmessage=({data})=>{
      if(data instanceof Float32Array)chain.send?.(data);
      else meter(data);
    };
    return chain;
  } catch {
    context?.close().catch(()=>{});
    return null;
  }
};

window.openVoice=async function({mic,chain,token,active,lost,speaking}) {
  if(!chain || !window.AudioEncoder || !window.AudioDecoder)return null;
  let socket,encoder,closed=false,audience=false;
  const {context}=chain;
  const tracks=new Map();
  const track=mic.getAudioTracks()[0];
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
    if(closed)return;
    closed=true;
    chain.send=null;
    chain.set({relay:false});
    for(const id of tracks.keys())drop(id);
    if(encoder && encoder.state!=='closed')encoder.close();
    socket?.close();
  }
  function failed() {if(!closed){close();lost();}}
  try {
    const constrained=()=>navigator.connection?.saveData || ['slow-2g','2g'].includes(navigator.connection?.effectiveType);
    const options={codec:'opus',sampleRate:48000,numberOfChannels:1,bitrate:constrained()?16000:24000,
      bitrateMode:'variable',opus:{application:'voip',signal:'voice',frameDuration:40000,usedtx:true,complexity:8}};
    const decoderConfig={codec:'opus',sampleRate:48000,numberOfChannels:1};
    if(!(await AudioEncoder.isConfigSupported(options)).supported ||
       !(await AudioDecoder.isConfigSupported(decoderConfig)).supported)return null;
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
      if(closed||!audience||!track.enabled||socket.readyState!==1||socket.bufferedAmount>640)return;
      const packet=new Uint8Array(chunk.byteLength);
      chunk.copyTo(packet);
      socket.send(packet);
    }});
    encoder.configure(options);
    let clock=0,congestedUntil=0,slow=false;
    chain.send=data=>{
      if(closed||!audience||!track.enabled)return;
      const now=performance.now();
      if(socket.bufferedAmount>360||encoder.encodeQueueSize>2)congestedUntil=now+6000;
      if(socket.bufferedAmount>640||encoder.encodeQueueSize>2)return;
      const bitrate=slow||now<congestedUntil||constrained()?16000:24000;
      if(options.bitrate!==bitrate){
        options.bitrate=bitrate;
        encoder.configure(options);
      }
      const frame=new AudioData({format:'f32',data,numberOfChannels:1,numberOfFrames:data.length,sampleRate:48000,timestamp:clock});
      clock+=40000;
      try {encoder.encode(frame);} finally {frame.close();}
    };
    function receive(id) {
      const output=context.createMediaStreamDestination();
      const audio=document.createElement('audio');
      audio.srcObject=output.stream;
      audio.dataset.speaker=id;
      document.getElementById('lobby').append(audio);
      audio.play().catch(()=>{if(!closed)document.getElementById('hear').hidden=false;});
      const item={output,audio,last:0,next:0,jitter:0,duration:0,arrivals:[]};
      item.decoder=new AudioDecoder({error:()=>drop(id),output(frame){
        try {
          if(closed||tracks.get(id)!==item)return;
          const now=context.currentTime;
          // A decoder may synthesize continuous timestamps across silence.
          const arrival=item.arrivals.shift()??performance.now()/1000;
          const gap=arrival-item.last;
          if(item.last && gap<.25) item.jitter+=(Math.abs(gap-item.duration)-item.jitter)*.12;
          item.last=arrival;
          item.duration=frame.numberOfFrames/frame.sampleRate;
          // Absorb scheduling jitter, but never let a stalled connection queue seconds of speech.
          const target=Math.min(.11,.035+item.jitter*2);
          if(item.next-now>.18 || performance.now()/1000-arrival>.25)return;
          const buffer=context.createBuffer(1,frame.numberOfFrames,frame.sampleRate);
          const pcm=buffer.getChannelData(0);
          frame.copyTo(pcm,{planeIndex:0,format:'f32-planar'});
          if(item.next<now+.002){
            item.next=now+target;
            const fade=Math.min(pcm.length,Math.round(frame.sampleRate*.002));
            for(let i=0;i<fade;i++)pcm[i]*=i/fade;
          }
          const source=context.createBufferSource();
          source.buffer=buffer;
          source.connect(output);
          source.start(item.next);
          item.next+=buffer.duration;
        } finally {frame.close();}
      }});
      item.decoder.configure(decoderConfig);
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
      if(item.decoder.decodeQueueSize>=4)return;
      if(item.arrivals.length>=8){drop(id);return;}
      item.arrivals.push(performance.now()/1000);
      item.decoder.decode(new EncodedAudioChunk({
        type:'key',timestamp:Math.round(performance.now()*1000),data:new Uint8Array(data,6)
      }));
    };
    return {close,network(ms){slow=ms>(slow?230:350);},update(hasListener){
      if(audience!==hasListener){
        audience=hasListener;
        chain.set({relay:audience});
      }
      for(const id of tracks.keys())if(!active(id))drop(id);
    },resume(){
      context.resume();
      for(const {audio} of tracks.values())audio.play().catch(()=>{});
    }};
  } catch {close();return null;}
};
