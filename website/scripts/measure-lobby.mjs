// Optional repeatable browser probe. Uses only generated test noise, no physical microphone.
import assert from 'node:assert/strict';

export async function measureLobby(browser,baseURL) {
  const peers=[];
  let bytes=0,frames=0,received=0,events=0;
  try {
    for (let i=0;i<2;i++) {
      const p=await browser.newPage({baseURL});
      peers.push(p);
      p.on('pageerror',e=>console.log('error',i,e.message));
      if(!i) {
        p.on('websocket',ws=>ws.on('framesent',({payload})=>{
          if(typeof payload!=='string'){frames++;bytes+=payload.length;}
        }));
        const cdp=await p.context().newCDPSession(p);
        await cdp.send('Network.enable');
        cdp.on('Network.eventSourceMessageReceived',({data})=>{events+=Buffer.byteLength(data)});
      } else p.on('websocket',ws=>ws.on('framereceived',({payload})=>{
        if(typeof payload!=='string')received+=payload.length;
      }));
      await p.addInitScript(()=>{
        navigator.mediaDevices.getUserMedia=async()=>{
          const ctx=new AudioContext({sampleRate:48000});
          const dest=ctx.createMediaStreamDestination();
          const src=ctx.createBufferSource();
          const buffer=ctx.createBuffer(1,48000,48000);
          let seed=987654321,noise=0;
          const samples=buffer.getChannelData(0);
          for(let n=0;n<samples.length;n++){
            seed=(Math.imul(1664525,seed)+1013904223)>>>0;
            noise=.8*noise+.2*(seed/2147483648-1);
            samples[n]=.5*noise+.22*Math.sin(n*.043)*(1+.2*Math.sin(n*.001));
          }
          src.buffer=buffer;src.loop=true;
          const gain=ctx.createGain();
          gain.gain.value=window.testGain||0;
          src.connect(gain).connect(dest);
          src.start();
          window.level=value=>gain.gain.value=value;
          await ctx.resume();
          return dest.stream;
        };
      });
      await p.goto('/#lobby');
      await p.waitForSelector('.channel');
      await p.evaluate(x=>window.testGain=x,i?0:1);
      await p.locator('.channel').first().click();
      await p.waitForSelector('#leave');
      assert.match(await p.textContent('#voiceNote'),/转发/);
      if(!i) {
        await p.waitForTimeout(450);
        bytes=frames=events=0;
        await p.waitForTimeout(1600);
        console.log('Solo, 1.6s:',{frames,bytes});
        assert.equal(frames,0);
      }
    }
    const [a,b]=peers;
    await b.waitForFunction(()=>document.querySelector('audio[data-speaker]')?.currentTime>.2);
    await b.evaluate(async()=>{
      const ctx=new AudioContext();
      const analyser=ctx.createAnalyser();
      ctx.createMediaStreamSource(document.querySelector('audio[data-speaker]').srcObject).connect(analyser);
      await ctx.resume();
      const samples=new Float32Array(analyser.fftSize);
      window.readLevel=()=>{
        analyser.getFloatTimeDomainData(samples);
        return Math.sqrt(samples.reduce((sum,v)=>sum+v*v,0)/samples.length);
      };
    });
    await b.waitForFunction(()=>window.readLevel()>.01,null,{timeout:2000});
    bytes=frames=received=0;
    const start=Date.now();
    const levels=await b.evaluate(async()=>{
      const list=[];
      for(let i=0;i<80;i++){await new Promise(r=>setTimeout(r,50));list.push(window.readLevel())}
      return list;
    });
    const secs=(Date.now()-start)/1000;
    console.log('Active, packets/s and payload kbit/s:',{
      fps:+(frames/secs).toFixed(1),up:+(bytes*.008/secs).toFixed(2),down:+(received*.008/secs).toFixed(2),
      audible:levels.filter(x=>x>.005).length,samples:levels.length
    });
    assert(frames/secs<=27);
    assert(levels.filter(x=>x>.005).length>72);
    await a.evaluate(()=>window.level(.035));
    await a.waitForTimeout(1500);
    frames=bytes=0;
    await a.waitForTimeout(2000);
    console.log('Low background, 2s:',{frames,bytes});
    assert.equal(frames,0);
    // A manually lowered gate should pass the same low input with suppression off.
    await a.locator('#denoise').uncheck();
    const threshold=value=>a.locator('#threshold').evaluate((el,val)=>{
      el.value=val;
      el.dispatchEvent(new Event('input'));
    },value);
    await threshold(-60);
    await a.waitForFunction(()=>document.getElementById('micState').textContent==='说话中');
    await a.waitForTimeout(400);
    assert(frames>0);
    await threshold(-25);
    await a.waitForFunction(()=>document.getElementById('micState').textContent==='待机');
    await a.waitForTimeout(250);
    frames=0;
    await a.waitForTimeout(400);
    assert.equal(frames,0);
    await a.locator('#denoise').check();
    await threshold(-46);
    events=0;
    for(let i=0;i<6;i++) {
      await b.click('#mute');
      await a.waitForFunction(m=>document.querySelector('#rooms').textContent.includes('静音')===m,i%2===0);
    }
    console.log('Six mute updates, SSE JSON bytes:',events);
    assert(events>0 && events<650);
    await a.evaluate(()=>window.level(1));
    await b.waitForFunction(()=>window.readLevel()>.01,null,{timeout:2000});
    if(process.env.OPS_SHOTS){
      for(const [p,theme] of [[a,'night'],[b,'sakura']]){
        await p.evaluate(theme=>document.documentElement.dataset.theme=theme,theme);
        await p.waitForTimeout(700);
        await p.locator('#lobby aside').screenshot({path:process.env.OPS_SHOTS+'/voice-'+theme+'.png',style:'#top{visibility:hidden}'});
      }
    }
    await a.click('#mute');
    await a.waitForTimeout(300);
    frames=0;
    await a.waitForTimeout(600);
    assert.equal(frames,0);
  } finally {await Promise.all(peers.map(p=>p.close()))}
}
