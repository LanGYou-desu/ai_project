import { voiceRelay } from './voice.js';
import { randomBytes } from 'node:crypto';

// One process owns the room. Only the live stream receives the bearer token.
// Public IDs are unrelated to accounts, cookies, or the private write token.
export function mountLobby(app, clientKey, { iceServers } = {}) {
  const clients = new Map(), history = [], limits = new Map();
  const voice=voiceRelay(clients);
  const byId=new Map();
  const rooms = ['海风露台','雨巷茶室','星空电台'];
  const defaultIce = [
    { urls: 'stun:stun.cloudflare.com:3478' },
    { urls: 'stun:stun.miwifi.com:3478' },
    { urls: 'stun:stun.l.google.com:19302' },
  ];
  const rtcIceServers = Array.isArray(iceServers) && iceServers.length ? iceServers : defaultIce;
  const send = (client, type, data, encoded) => {
    const res = client.res;
    if (res.destroyed || res.writableEnded) return;
    if (res.writableLength > 256000) return res.destroy();
    res.write(encoded || 'data: ' + JSON.stringify({type, data}) + '\n\n');
  };
  function broadcast(type, data) {
    const encoded='data: '+JSON.stringify({type,data})+'\n\n';
    for (const client of clients.values()) send(client,type,data,encoded);
  }
  const members = room => Array.from(clients.values()).filter(c => c.room === room);
  function presence() {
    broadcast('presence', {
      online:clients.size,
      rooms:rooms.map((name,i) => ({name, people:members(i).map(({id,muted,name,socket}) => ({id,muted,name,relay:!!socket}))}))
    });
  }
  function allowed(key, max, duration) {
    const now = Date.now();
    let entry = limits.get(key);
    if (!entry || now >= entry.until) {
      if (!entry && limits.size >= 4096) return false;
      entry = {until:now+duration,count:0};
      limits.set(key,entry);
    }
    return ++entry.count <= max;
  }
  app.get('/api/lobby/events', (req,res) => {
    const ip = clientKey(req);
    if (!allowed('connect:'+ip,40,60000)) return res.sendStatus(429);
    const token = randomBytes(24).toString('hex');
    let id;
    do { id = randomBytes(3).toString('hex').toUpperCase(); }
    while (byId.has(id));
    const name = req.user?.username || null;
    const client = {res,id,name,room:null,muted:false,last:Date.now()};
    res.set({'Content-Type':'text/event-stream','Cache-Control':'private, no-cache, no-store, no-transform',
      'X-Accel-Buffering':'no','Cross-Origin-Resource-Policy':'same-origin'});
    res.flushHeaders();
    clients.set(token,client);
    byId.set(id,client);
    res.on('close', () => {
      if (clients.delete(token)) {voice.detach(client);byId.delete(id);presence();}
    });
    send(client,'hello',{id,name,token,history,relay:true,admin:req.user?.role==='admin',iceServers:rtcIceServers});
    presence();
  });

  app.post('/api/lobby/action', (req,res) => {
    const client = clients.get(req.get('x-lobby-token'));
    const fail = (status,error) => res.status(status).json({error});
    if (!client) return fail(401,'大厅连接已断开，请重新进入');
    const {type,room,target,signal,text,muted} = req.body || {};
    client.last = Date.now();
    if (!allowed('action:'+client.id,180,10000)) return fail(429,'操作太快，请稍后再试');
    if (type === 'ping') return res.sendStatus(204);
    if (type === 'message') {
      if (typeof text !== 'string' || !text.trim() || text.length>300) return fail(400,'请输入 1 到 300 个字符');
      if (!allowed('chat:'+clientKey(req),30,10000) || !allowed('say:'+client.id,5,5000)) return fail(429,'消息发送过快，稍等几秒');
      const message = {id:client.id,name:client.name,text:text.trim(),time:Date.now()};
      history.push(message);
      if (history.length>60) history.shift();
      broadcast('message',message);
    } else if (type === 'signal') {
      if (client.room === null) return fail(409,'请先加入语音房间');
      const peer = byId.get(target);
      if (!peer||peer===client||peer.room!==client.room) return fail(404,'对方已离开');
      if (!signal || JSON.stringify(signal).length>24000) return fail(400,'无效的连接请求');
      // Only relay audio descriptions and ICE to the addressed room member.
      let payload;
      if (signal.candidate && typeof signal.candidate.candidate === 'string') {
        payload = {candidate:signal.candidate};
      } else if (['offer','answer'].includes(signal.type) && typeof signal.sdp==='string'
        && /^m=audio /m.test(signal.sdp) && !/^m=(?!audio )/m.test(signal.sdp)) {
        payload = {type:signal.type,sdp:signal.sdp};
      } else return fail(400,'仅支持音频');
      send(peer,'signal',{from:client.id,signal:payload});
    } else if(type==='remove') {
      if(req.user?.role!=='admin') return fail(403,'需要管理员权限');
      const peer=byId.get(target);
      if(!peer || peer.room===null) return fail(404,'成员已离开');
      res.locals.target=peer.id;
      peer.roomBeforeRemoval=peer.room;
      peer.removedUntil=Date.now()+60000;
      send(peer,'removed',null);
      voice.detach(peer);
      peer.room=null;
      presence();
    } else if (type === 'join') {
      if(client.removedUntil>Date.now() && client.roomBeforeRemoval===room) return fail(429,'请稍后再进入此房间');
      if(req.body.relay && !client.socket) return fail(409,'语音转发连接已中断');
      if (!Number.isInteger(room) || !rooms[room]) return fail(400,'请选择房间');
      if (client.room !== null) return fail(409,'请先离开当前房间');
      if (!allowed('join:'+client.id,8,30000)) return fail(429,'切换过快，请稍后再试');
      const peers = members(room);
      client.room = room;
      client.muted = muted===true;
      voice.attach(client);
      presence();
      for (const peer of peers) if(!peer.socket||!client.socket) send(peer,'offer',client.id);
    } else if (type === 'leave' || type === 'mute') {
      if (client.room !== null) {
        if (type==='leave') {voice.detach(client);client.room = null;}
        else client.muted = muted === true;
        presence();
      }
    } else return fail(400,'未知操作');
    res.sendStatus(204);
  });
  const timer = setInterval(() => {
    for (const [key,entry] of limits) if (entry.until<Date.now()) limits.delete(key);
    for (const c of clients.values()) {
      if (Date.now()-c.last>90000) c.res.end();
      else send(c,'ping',null);
    }
  },15000);
  timer.unref();
  function close() {
    voice.close();
    clearInterval(timer);
    for (const c of clients.values()) c.res.end();
    clients.clear();
    byId.clear();
  }
  close.upgrade=voice.upgrade;
  close.stats=()=>({online:clients.size,voice:[...clients.values()].filter(c=>c.room!==null).length,...voice.stats()});
  return close;
}
