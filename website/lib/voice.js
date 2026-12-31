import { WebSocketServer, WebSocket } from 'ws';

// Forward compressed Opus packets only within a room. No audio is saved.
export function voiceRelay(clients,onDisconnect,secureCookie) {
  const sockets=new WebSocketServer({noServer:true,maxPayload:1600,perMessageDeflate:false});
  const channels=new Map();
  let sent=0,skipped=0;
  function detach(c) {
    channels.get(c.room)?.delete(c);
    c.socket?.close();
    c.socket=null;
  }
  function upgrade(req,socket,head) {
    const origin=req.headers.origin;
    if(req.url!=='/api/lobby/audio'|| !origin || (secureCookie && !origin.startsWith('https://')) ||
      !['https://'+req.headers.host,'http://'+req.headers.host].includes(origin)) return socket.destroy();
    sockets.handleUpgrade(req,socket,head,ws=>{
      let user,windowAt=0,packets=0,bytes=0;
      const timeout=setTimeout(()=>ws.terminate(),5000);
      ws.on('error',()=>ws.terminate());
      ws.on('pong',()=>{ws.awaitingPong=false;});
      ws.on('close',()=>{
        clearTimeout(timeout);
        if(user?.socket===ws) {detach(user);onDisconnect?.(user);}
      });
      ws.on('message',(buf,binary)=>{
        if(!user) {
          const c=!binary && clients.get(buf.toString());
          if(!c || c.socket || c.room!==null) return ws.close(1008);
          clearTimeout(timeout);
          c.socket=ws;
          user=c;
          ws.send('ready');
          return;
        }
        if(!binary || !buf.length || user.socket!==ws) return ws.close(1008);
        if(user.room===null || user.muted) return;
        const now=Date.now();
        if(now-windowAt>=1000){windowAt=now;packets=bytes=0;}
        bytes+=buf.length;
        // Allow bursts of variable-rate speech, bound the cost of fan-out.
        if(++packets>75 || bytes>12000) {skipped++;return;}
        const channel=channels.get(user.room);
        if(!channel?.has(user) || channel.size<2)return;
        const packet=Buffer.concat([Buffer.from(user.id),buf]);
        for(const other of channel) {
          if(other===user || other.socket?.readyState!==WebSocket.OPEN)continue;
          if(other.socket.bufferedAmount>Math.min(4096,512*Math.max(1,channel.size-1))) {skipped++;continue;}
          other.socket.send(packet,{binary:true});
          sent++;
        }
      });
    });
  }
  function attach(c) {
    if(!c.socket)return;
    if(!channels.has(c.room))channels.set(c.room,new Set());
    channels.get(c.room).add(c);
  }
  // A quiet or muted room must still survive reverse-proxy idle timeouts.
  const heartbeat=setInterval(()=>{
    for(const ws of sockets.clients){
      if(ws.readyState!==WebSocket.OPEN)continue;
      if(ws.awaitingPong){ws.terminate();continue;}
      ws.awaitingPong=true;
      ws.ping();
    }
  },30000);
  heartbeat.unref();
  function close() {
    clearInterval(heartbeat);
    for(const ws of sockets.clients)ws.terminate();
    sockets.close();
  }
  return {attach,detach,upgrade,close,stats:()=>({relayed:[...channels.values()].reduce((n,g)=>n+g.size,0),sent,skipped})};
}
