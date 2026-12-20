function viewfinder({config,root,content,add,action,load,save,notify,close}) {
  const notes = config.prompts;
  const completed = new Set(load().shots || []);
  const tones = {
    原片:'none',
    琥珀:'sepia(.38) saturate(1.26) contrast(1.04)',
    靛蓝:'hue-rotate(18deg) saturate(.75) contrast(1.15)',
    银盐:'grayscale(1) contrast(1.16)'
  };
  const overlay = document.createElement('div');
  overlay.style.cssText = 'pointer-events:none;position:fixed;inset:0;z-index:2147483599;display:none';
  overlay.style.backgroundImage = 'linear-gradient(90deg,transparent calc(100% - 1px),#fff5 0),linear-gradient(transparent calc(100% - 1px),#fff5 0)';
  overlay.style.backgroundSize = '33.33333% 33.33333%';
  document.body.append(overlay);
  const heading = add('small','');
  const update = () => {
    heading.textContent = '取景练习 · 自评 ' + completed.size + ' / ' + notes.length;
    save({shots:[...completed]});
  };
  update();
  notes.forEach((text,i)=>{
    const button = action(text,()=>{
      if (completed.has(i)) completed.delete(i);
      else completed.add(i);
      button.setAttribute('aria-pressed',completed.has(i));
      update();
    });
    button.setAttribute('aria-pressed',completed.has(i));
  });
  add('small','轻触任务标记完成 · 色调仅作用于画面');
  let filter = 'none';
  const group = add('section','');
  const surfaces = () => document.querySelectorAll(config.id==='naiwaModel' ? '#stage img,#stage canvas,figure img,.turntable img' : 'canvas');
  const styles = new WeakMap();
  for (const [label,css] of Object.entries(tones)) {
    const b = action(label,()=>{
      filter = css;
      for (const img of surfaces()) {
        if (!styles.has(img)) styles.set(img,img.style.filter);
        img.style.filter = css === 'none' ? styles.get(img) : css;
      }
      for (const option of group.children) option.setAttribute('aria-pressed',option===b);
    },group);
    b.setAttribute('aria-pressed',css==='none');
  }
  const tools = add('section','');
  const grid = action('九宫格',()=>{
    overlay.style.display = overlay.style.display === 'none' ? 'block' : 'none';
    grid.setAttribute('aria-pressed',overlay.style.display === 'block');
    close();
  },tools);
  if (config.id==='lumenBay') {
    let timer;
    const cycle = action('轮播昼夜',()=>{
      if (timer) { clearInterval(timer); timer=0; cycle.textContent='轮播昼夜'; return; }
      cycle.textContent='停止轮播';
      timer = setInterval(()=>{
        if (document.hidden) return;
        const modes = [...document.querySelectorAll('.time-btn')];
        const index = modes.findIndex(button=>button.classList.contains('is-active'));
        modes[(index+1)%modes.length]?.click();
      },12000);
      close();
    },tools);
  }
  function capture(retries = 12) {
    if (config.id==='naiwaModel' || config.id==='carShowroom') window.dispatchEvent(new Event('archive:capture'));
    const visible = [...surfaces()].filter(el=>el.clientWidth && el.clientHeight && el.getBoundingClientRect().bottom>0 && el.getBoundingClientRect().top<innerHeight);
    const source = visible.sort((a,b)=>b.clientWidth*b.clientHeight-a.clientWidth*a.clientHeight)[0];
    if (!source) return notify('请在场景加载完成后再取景。');
    const picture = document.createElement('canvas');
    picture.width = source.naturalWidth || source.width;
    picture.height = source.naturalHeight || source.height;
    const ctx = picture.getContext('2d');
    try {
      if (config.id === 'stillwater' && window.__app?.ready) window.__app.renderAt(window.__app.elapsed);
      ctx.filter = filter;
      ctx.drawImage(source,0,0);
      const test = document.createElement('canvas');
      test.width = test.height = 12;
      const probe = test.getContext('2d');
      probe.drawImage(picture,0,0,12,12);
      if (!probe.getImageData(0,0,12,12).data.some((v,i)=>i%4!==3 && v>2)) {
        if (retries) return requestAnimationFrame(()=>capture(retries-1));
        notify('当前帧暂不可用，请转动场景后重试。');
        return;
      }
      picture.toBlob(blob=>{
        if (!blob) return notify('无法生成图片，请重试。');
        const a = add('a','下载照片');
        a.href = URL.createObjectURL(blob);
        a.download = config.id + '-' + Date.now() + '.png';
        a.click();
        a.remove();
        setTimeout(()=>URL.revokeObjectURL(a.href),30000);
        notify('已生成无界面的场景照片。');
      });
    } catch { notify('当前浏览器限制画面导出。'); }
  }
  action('保存画面',()=>requestAnimationFrame(()=>capture()),tools);
  action('继续取景',close,tools);
}
