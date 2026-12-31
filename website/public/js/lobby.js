(() => {
  const el = id => document.getElementById(id);
  const form = el('chat'), log = el('messages'), peers = new Map();
  let stream, token, me, mic, room = null, busy = false, generation = 0, state;
  let relay,chain,canRelay=false,admin=false,returnTo=null;
  const talking=new Map(),listeners=new Set();
  const threshold=el('threshold'),denoise=el('denoise');
  try {
    const saved=JSON.parse(localStorage.getItem('archive.mic')||'{}');
    if(Number.isFinite(saved.threshold))threshold.value=saved.threshold;
    denoise.checked=saved.denoise!==false;
  } catch {}
  const settings=()=>({threshold:threshold.valueAsNumber,denoise:denoise.checked});
  const position=db=>Math.max(0,Math.min(1,(db-Number(threshold.min))/(threshold.max-threshold.min)));
  function meter({level=0,gate,open=false}={}){
    const live=mic?.getAudioTracks()[0]?.enabled;
    el('inputLevel').style.transform='scaleX('+(live?position(20*Math.log10(level||1e-6)).toFixed(2):0)+')';
    el('gateMark').style.left=(100*position(gate?20*Math.log10(gate):threshold.valueAsNumber))+'%';
    el('micSettings').dataset.open=String(live&&open);
    const label=!live?'已静音':open?'说话中':'待机';
    if(el('micState').textContent!==label)el('micState').textContent=label;
    if(live&&open)speaking();
  }
  function updateSettings(){
    el('thresholdValue').textContent=threshold.value+' dBFS';
    chain?.set(settings());
    if(!chain)meter();
    try{localStorage.setItem('archive.mic',JSON.stringify(settings()));}catch{}
  }
  threshold.oninput=updateSettings;
  const constraints=()=>({echoCancellation:true,noiseSuppression:denoise.checked,autoGainControl:true,channelCount:1});
  denoise.onchange=async()=>{
    updateSettings();
    const track=mic?.getAudioTracks()[0];
    if(!track?.getCapabilities?.().noiseSuppression?.includes(denoise.checked))return;
    denoise.disabled=true;
    try {await track.applyConstraints({...track.getConstraints(),noiseSuppression:{ideal:denoise.checked}});}
    catch {if(mic?.getAudioTracks()[0]===track)say('浏览器未能切换麦克风降噪，音量门槛仍然生效。');}
    finally {denoise.disabled=false;}
  };
  updateSettings();
  function speaking(id=me){
    if(!id)return;
    if(!talking.has(id))el('rooms').querySelector('[data-member="'+id+'"]')?.classList.add('talking');
    talking.set(id,performance.now());
  }
  setInterval(()=>{
    for(const [id,last] of talking)if(performance.now()-last>430){
      talking.delete(id);
      el('rooms').querySelector('[data-member="'+id+'"]')?.classList.remove('talking');
    }
  },250);
  let iceServers = [
    { urls: 'stun:stun.cloudflare.com:3478' },
    { urls: 'stun:stun.miwifi.com:3478' },
    { urls: 'stun:stun.l.google.com:19302' },
  ];
  const say = text => { el('voiceNote').textContent = text; };
  const note = text => { el('chatNote').textContent = text; };
  function node(tag,text) {
    const n = document.createElement(tag);
    n.textContent = text;
    return n;
  }
  async function action(type, data={}) {
    if (!token) throw Error('请等待大厅重新连接');
    const session=token;
    const res = await fetch('/api/lobby/action', {
      method:'POST', headers:{'content-type':'application/json','x-lobby-token':token},
      body:JSON.stringify({type,...data}),signal:AbortSignal.timeout(10000)
    });
    if (!res.ok) {
      if (res.status===401 && stream && token===session) {token=null;connect();}
      throw Error((await res.json().catch(()=>({}))).error || '操作失败，请重试');
    }
  }
  function append(msg) {
    const stick = log.scrollHeight-log.scrollTop-log.clientHeight<48 || msg.id===me;
    const row = node('div','');
    row.classList.toggle('mine', msg.id===me);
    const stamp = new Date(msg.time).toLocaleTimeString('zh-CN',{hour:'2-digit',minute:'2-digit'});
    row.append(node('small',(msg.id===me?'我 · ':'')+(msg.name || '#'+msg.id)+'   '+stamp),node('p',msg.text));
    log.append(row);
    while (log.childElementCount>60) log.firstChild.remove();
    if (stick) log.scrollTop=log.scrollHeight;
  }
  let sending=false;
  form.onsubmit = async e => {
    e.preventDefault();
    const input = form.elements.text;
    const text = input.value.trim();
    if (!text || sending || !token) return;
    sending=true;
    form.querySelector('button').disabled = true;
    try {
      await action('message',{text});
      if (text===input.value.trim()) input.value='';
      note('消息已发送 · 仅保留最近 60 条消息');
      input.focus();
    } catch (err) { note(err.message); }
    finally { sending=false;form.querySelector('button').disabled=!token; }
  };

  function drop(id) {
    const peer = peers.get(id);
    if (!peer) return;
    peers.delete(id);
    peer.pc.close();
    peer.audio.srcObject=null;
    peer.audio.remove();
  }
  function stop() {
    generation++;
    relay?.close();relay=null;talking.clear();listeners.clear();
    chain?.close();chain=null;
    mic?.getTracks().forEach(t=>t.stop());
    mic=null;
    room=null;
    busy=false;
    for (const id of peers.keys()) drop(id);
    el('micSettings').hidden=el('micTools').hidden=el('hear').hidden=true;
    el('mute').disabled=false;
    say('');
  }
  let latency=0,probing=false;
  function showPresence() {
    if(!state)return;
    const quality=latency<160?'良好':latency<350?'一般':'较慢';
    el('presence').textContent=state.online+' 人在线'+(latency?' · '+quality+' '+latency+' ms':'');
  }
  async function probe(){
    if(!token||probing||!state||(document.hidden&&room===null))return;
    const id=token,start=performance.now();
    probing=true;
    try {
      await action('ping');
      if(token!==id)return;
      const ms=performance.now()-start;
      latency=Math.round(latency?latency*.6+ms*.4:ms);
      relay?.network?.(latency);
      showPresence();
    } catch {
      if(token===id && state) {
        relay?.network?.(1000);
        el('presence').textContent=state.online+' 人在线 · 网络波动';
      }
    } finally {probing=false;}
  }
  setInterval(probe,25000);
  function renderRooms() {
    if (!state) return;
    showPresence();
    const here = state.rooms[room]?.people || [];
    const ids=new Set(here.map(person=>person.id));
    listeners.clear();
    for (const p of here) if(p.id!==me && p.relay && !p.muted)listeners.add(p.id);
    relay?.update(here.some(p=>p.id!==me && p.relay));
    for (const id of peers.keys()) if (!ids.has(id)) drop(id);
    el('rooms').replaceChildren(...state.rooms.map(({name,people},i)=>{
      const box = node('div','');
      const btn = node('button',name+'  ·  '+people.length+' 人');
      btn.className='channel';
      btn.disabled=busy || room!==null;
      btn.setAttribute('aria-pressed',i===room);
      btn.onclick=()=>join(i);
      box.append(btn);
      for(const p of people) {
        const connected=peers.get(p.id)?.pc.connectionState;
        const label=p.id===me?'我':i!==room?'':relay&&p.relay?'转发':connected==='connected'?'直连':connected==='failed'?'未连通':'连接中';
        const row=node('small',(p.name||'#'+p.id)+(label?' · '+label:'')+(p.muted?' · 静音':''));
        row.dataset.member=p.id;
        row.classList.toggle('talking',!p.muted&&talking.has(p.id));
        if(admin && p.id!==me) {
          const remove=node('button','移出');
          remove.className='member-remove';
          remove.onclick=()=>action('remove',{target:p.id}).catch(e=>say(e.message));
          row.append(remove);
        }
        box.append(row);
      }
      return box;
    }));
  }
  async function join(i,muted=false,direct=false) {
    if (busy || room!==null) return;
    if (!navigator.mediaDevices?.getUserMedia || !window.RTCPeerConnection) return say('请使用支持麦克风的浏览器和 HTTPS。');
    const ticket = ++generation;
    busy = true;
    renderRooms();
    say('请允许使用麦克风…');
    try {
      const media = await navigator.mediaDevices.getUserMedia({audio:constraints()});
      if (ticket!==generation) return media.getTracks().forEach(t=>t.stop());
      mic=media;
      mic.getAudioTracks()[0].onended=leave;
      mic.getAudioTracks()[0].enabled=!muted;
      const prepared=await window.prepareMic(media,settings(),sample=>{
        if(ticket===generation)meter(sample);
      });
      if(ticket!==generation){prepared?.close();return;}
      chain=prepared;
      if(canRelay && !direct && window.openVoice){
        const session=await window.openVoice({mic,chain,token,speaking,
          active:id=>listeners.has(id),
          lost:async()=>{
            if(ticket!==generation || room===null)return;
            const silent=!mic?.getAudioTracks()[0]?.enabled;
            stop();
            const version=generation;
            try {await action('leave');if(version===generation)join(i,silent,true);}
            catch {say('连接已中断，请重新加入');}
          }
        });
        if(ticket!==generation){session?.close();return;}
        relay=session;
        relay?.network?.(latency);
      }
      room=i;
      await action('join',{room,muted,relay:!!relay});
      if (ticket!==generation) return;
      busy=false;
      el('mute').textContent=muted?'取消静音':'静音';
      el('micTools').hidden=false;
      el('micSettings').hidden=!chain;
      meter();
      say('已加入 '+state.rooms[i].name+(relay?' · 语音转发':' · 直连模式'));
    } catch (err) {
      if (ticket!==generation) return;
      if (room!==null) action('leave').catch(()=>{});
      stop();
      say(err.name==='NotAllowedError'?'未获麦克风权限，可以继续文字聊天。':err.message);
    }
    renderRooms();
  }
  function leave() {
    stop();
    renderRooms();
    action('leave').catch(()=>connect());
  }
  el('leave').onclick=leave;
  el('mute').onclick=async()=>{
    const track=mic?.getAudioTracks()[0];
    if (!track || el('mute').disabled) return;
    const muted=track.enabled,version=generation;
    function apply(enabled){
      track.enabled=enabled;
      chain?.set({enabled});
      meter();
      el('mute').textContent=enabled?'静音':'取消静音';
    }
    el('mute').disabled=true;
    if(muted)apply(false);
    try{
      await action('mute',{muted});
      if(version===generation&&!muted)apply(true);
    } catch(e){if(version===generation)say(e.message);}
    finally{if(version===generation)el('mute').disabled=false;}
  };
  el('hear').onclick=()=>{
    el('hear').hidden=true;
    relay?.resume();
    chain?.context.resume().catch(()=>{});
    for (const p of peers.values()) p.audio.play().catch(()=>{el('hear').hidden=false;});
  };
  function getPeer(id) {
    if (peers.has(id)) return peers.get(id);
    const pc=new RTCPeerConnection({iceServers});
    const peer={pc,audio:document.createElement('audio'),pending:[],restarted:false};
    peers.set(id,peer);
    const audio=chain?.stream||mic;
    const sender=pc.addTrack(audio.getAudioTracks()[0],audio);
    const params=sender.getParameters();
    if(params.encodings?.length){
      params.encodings[0].maxBitrate=navigator.connection?.saveData?16000:26000;
      sender.setParameters(params).catch(()=>{});
    }
    pc.ontrack=event=>{
      peer.audio.srcObject=new MediaStream([event.track]);
      el('lobby').append(peer.audio);
      peer.audio.play().catch(()=>{if(peers.has(id)) el('hear').hidden=false;});
    };
    pc.onicecandidate=({candidate})=>{
      if (candidate) action('signal',{target:id,signal:{candidate}}).catch(e=>say(e.message));
    };
    pc.onconnectionstatechange=()=>{
      renderRooms();
      if (pc.connectionState==='connected') peer.restarted=false;
      else if (pc.connectionState==='disconnected' && !peer.restarted && typeof pc.restartIce==='function') {
        peer.restarted=true;
        if(me<id) {
          pc.restartIce();
          negotiate(id).catch(()=>say('重连失败，请重新加入'));
        }
      } else if (pc.connectionState==='failed') say('与部分成员未能直连，请换个网络或重新加入。');
    };
    return peer;
  }
  async function negotiate(id,signal) {
    if (!mic || !state.rooms[room]?.people.some(p=>p.id===id)) return;
    const {pc,pending}=getPeer(id);
    if (!signal) {
      await pc.setLocalDescription(await pc.createOffer());
    } else if (signal.candidate) {
      if (!pc.remoteDescription) pending.push(signal.candidate);
      else await pc.addIceCandidate(signal.candidate);
      return;
    } else {
      await pc.setRemoteDescription(signal);
      for (const c of pending.splice(0)) await pc.addIceCandidate(c);
      if (signal.type==='answer') return;
      await pc.setLocalDescription(await pc.createAnswer());
    }
    if (peers.get(id)?.pc===pc) await action('signal',{target:id,signal:pc.localDescription});
  }
  function reset() {
    stop();
    token=null;
    latency=0;
    state=null;
    el('rooms').replaceChildren();
    el('visitor').textContent='';
    form.querySelector('button').disabled=true;
  }
  function disconnect() {
    returnTo=null;
    stream?.close();
    stream=null;
    reset();
  }
  function connect() {
    if (stream?.readyState===EventSource.OPEN && token && document.body.dataset.page==='lobby')return;
    disconnect();
    if (document.body.dataset.page!=='lobby') return;
    el('presence').textContent='连接中…';
    const source=stream=new EventSource('/api/lobby/events?v=2');
    stream.onerror=()=>{
      if(source!==stream)return;
      if(room!==null&&!busy)returnTo={room,muted:!mic?.getAudioTracks()[0]?.enabled};
      reset();
      el('presence').textContent='连接中断，正在重连…';
      if (stream?.readyState===EventSource.CLOSED) {
        const pending=returnTo;
        setTimeout(()=>{
          if(stream===source){
            connect();
            if(stream)returnTo=pending;
          }
        },8000);
      }
    };
    stream.onmessage=e=>{
      if(source!==stream)return;
      const {type,data}=JSON.parse(e.data);
      if (type==='hello') {
        token=data.token;me=data.id;admin=data.admin;canRelay=data.relay;
        if (Array.isArray(data.iceServers) && data.iceServers.length) iceServers=data.iceServers;
        el('visitor').textContent=data.name || '你的 ID · #'+me;
        form.querySelector('button').disabled=false;
        if(!data.resume)log.replaceChildren();
        data.history.forEach(append);
        if(!data.resume)log.scrollTop=log.scrollHeight;
      } else if (type==='message') append(data);
      else if(type==='online' && state){
        state.online=data;
        showPresence();
      } else if(type==='mute' && state){
        const [id,muted]=data;
        for(const channel of state.rooms){
          const person=channel.people.find(p=>p.id===id);
          if(!person)continue;
          person.muted=muted;
          if(muted)talking.delete(id);
          renderRooms();
          break;
        }
      } else if(type==='member' && state){
        for(const channel of state.rooms){
          const i=channel.people.findIndex(p=>p.id===data.id);
          if(i<0)continue;
          if(channel===state.rooms[data.room])channel.people[i]=data;
          else channel.people.splice(i,1);
        }
        const people=state.rooms[data.room]?.people;
        if(people&&!people.some(p=>p.id===data.id))people.push(data);
        renderRooms();
      } else if (type==='presence') {
        state=data;renderRooms();probe();
        if(returnTo){const target=returnTo;returnTo=null;join(target.room,target.muted);}
      }
      else if(type==='removed'){returnTo=null;stop();renderRooms();say('管理员已将你移出语音房间');}
      else if (type==='ping') action('ping').catch(()=>{});
      else if (type==='offer' || type==='signal') {
        const task=type==='offer'?negotiate(data):negotiate(data.from,data.signal);
        task.catch(()=>{if(mic) say('语音协商失败，请重新加入。');});
      }
    };
  }
  window.addEventListener('online',()=>{
    if(document.body.dataset.page!=='lobby')return;
    if(stream?.readyState===EventSource.OPEN)return probe();
    const pending=returnTo;
    connect();
    returnTo=pending;
  });
  window.addEventListener('archive-page',connect);
  window.addEventListener('pagehide',disconnect);
  window.addEventListener('pageshow',e=>{if(e.persisted) connect();});
  connect();
})();
