function challenge({id,intro,draw,btn,grid,rand,report,finish,onDispose}) {
  const spatial=id==='unlit';
  const notes=spatial?['左','前','右']:['低','中','高'];
  intro.textContent=spatial?'戴耳机，按听到的方位依次走出走廊。':'听磁带音高，再按相反顺序还原原带。';
  const audio=window.AudioContext||window.webkitAudioContext;
  let ctx, sequence=[], progress=0, lives=3, timer, round=0, silent=!audio;
  const cue=draw('output','');
  cue.setAttribute('aria-live','polite');
  const control=grid(2);
  const listen=btn('播放',replay,control);
  const mode=btn('',()=>{silent=!silent;refresh();},control);
  const keys=grid(3);
  const pads=notes.map((note,i)=>btn(note,()=>{
    if(i!==sequence[spatial?progress:sequence.length-1-progress]) {
      if(--lives===0)return finish(false,'完成 '+round+' 段');
      progress=0;
      cue.textContent='方向或顺序有误，请重试';
    } else {
      progress++;
      cue.textContent='● '.repeat(progress)+'○ '.repeat(sequence.length-progress);
      if(progress===sequence.length) {
        if(++round===4)return finish(true,'复原四段，剩余 '+lives+' 次机会');
        reset();
      }
    }
    refresh();
  },keys));
  function lock(value) {pads.forEach(p=>p.disabled=value); }
  function refresh() {
    report('第 '+(round+1)+' 段　机会 '+lives);
    mode.textContent=silent?'文字提示':'声音提示';
    mode.disabled=!audio || listen.disabled;
  }
  function reset() {
    sequence=Array.from({length:3+round},()=>rand(3));
    progress=0;
    lock(true);
    cue.textContent='按播放，记住 '+sequence.length+' 次提示';
    refresh();
  }
  function replay() {
    progress=0;
    lock(true);
    listen.disabled=mode.disabled=true;
    if(!silent) {
      try { ctx ||= new audio(); ctx.resume().catch(()=>{silent=true;}); }
      catch { silent=true; }
    }
    let index=0;
    const tick=()=>{
      if(index===sequence.length) {
        listen.disabled=false;
        cue.textContent=spatial?'按原顺序输入':'按倒序输入';
        lock(false);
        refresh();
        return;
      }
      const n=sequence[index++];
      if(!silent && ctx){
        const tone=ctx.createOscillator(), gain=ctx.createGain(), now=ctx.currentTime;
        const pan=ctx.createStereoPanner();
        tone.frequency.value=spatial?475:[262,392,587][n];
        pan.pan.value=spatial?n-1:0;
        gain.gain.setValueAtTime(0,now);
        gain.gain.linearRampToValueAtTime(.09,now+.02);
        gain.gain.linearRampToValueAtTime(0,now+.27);
        tone.connect(gain).connect(pan).connect(ctx.destination);
        tone.start(now);tone.stop(now+.29);
      }
      cue.textContent=index+' / '+sequence.length+(silent?'　'+notes[n]:'　♫');
      timer=setTimeout(tick,590);
    };
    tick();
  }
  onDispose(()=>{clearTimeout(timer);ctx?.close();ctx=null;});
  reset();
}
