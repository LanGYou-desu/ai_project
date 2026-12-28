'use strict';
(() => {
  const $ = id => document.getElementById(id);
  const {first, palettes, normalize, key, decode, title, layout} = ShanWai;
  const {surface, terrain, paint, living} = Painting;
  const paper = $('paper'), motion = $('motion'), ctx = motion.getContext('2d');
  const storageKey = 'shanwai.v1.favorites';
  const ranges = ['height','mist','woods'];
  let state = decode(location.hash.slice(1)) || {...first};
  let elapsed = 0, paused = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let land, redrawId, noticeTimer, drag, ripples = [], favorites = [], proofLand;
  try {
    const stored = JSON.parse(localStorage.getItem(storageKey) || '[]');
    if (Array.isArray(stored)) favorites = [...new Set(stored.filter(x=>typeof x==='string' && decode(x)))];
  } catch { /* Browsers may restrict file:// storage. Keep an in-memory collection. */ }

  function notify(msg) {
    clearTimeout(noticeTimer);
    $('notice').textContent = msg;
    $('notice').classList.add('visible');
    noticeTimer = setTimeout(()=>$('notice').classList.remove('visible'),1900);
  }
  function address(push=false) {
    const hash = '#'+key(state);
    if (location.hash===hash) return;
    try { history[push ? 'pushState' : 'replaceState'](null,'',hash); }
    catch { if(push) location.hash = hash; }
  }

  const swatches = palettes.map((p,index) => {
    const button = document.createElement('button');
    button.className = 'swatch';
    button.setAttribute('aria-label',p.name);
    button.innerHTML = `<svg viewBox="0 0 32 32"><rect width="32" height="32" fill="${p.paper}"/>
      <circle cx="12" cy="10" r="4.5" fill="${p.sun}"/>
      <path fill="${p.hills[1]}" d="M0 23 10 16 14 18 23 9 32 16V32H0Z"/>
      <path fill="${p.hills[3]}" d="M0 16 6 13 16 21 26 16 32 12V32H0Z"/>
      <path fill="${p.hills[5]}" d="M0 21 10 25 18 23 25 19 32 21V32H0Z"/></svg>`;
    button.onclick = () => {
      if(state.palette!==index) change({...state,palette:index});
    };
    $('colors').append(button);
    return button;
  });
  function sync() {
    const p = palettes[state.palette], [name, verse] = title(state);
    document.body.classList.toggle('night',p.night);
    $('number').textContent = 'NO. '+String(state.seed).padStart(4,'0');
    $('tone').textContent = p.name;
    $('name').textContent = name;
    $('verse').textContent = verse;
    swatches.forEach((b,i)=>b.setAttribute('aria-pressed',state.palette===i));
    ranges.forEach(k=>{
      $(k).value = state[k];
      $(k).nextElementSibling.value = state[k];
    });
    const liked = favorites.includes(key(state));
    $('like').setAttribute('aria-pressed',liked);
    $('like').title = liked ? '取消收藏' : '收藏画作';
    $('like').setAttribute('aria-label',$('like').title);
  }

  function animate() {
    ctx.clearRect(0,0,motion.width,motion.height);
    living(ctx,state,elapsed,ripples);
  }
  let previous = 0;
  function tick(now) {
    const dt = Math.min(.1,(now-previous)*.001);
    if(dt>=1/30) {
      previous = now;
      if(!paused || ripples.length) {
        if(!paused) elapsed += dt;
        ripples = ripples.filter(item=>(item.age+=dt)<2.5);
        animate();
      }
    }
    requestAnimationFrame(tick);
  }
  function draw(rebuild=true) {
    cancelAnimationFrame(redrawId);
    const w = innerWidth,h = innerHeight;
    if (!w || !h) return;
    const scale = Math.min(2880/Math.max(w,h),Math.max(1.25,devicePixelRatio));
    if (rebuild) {
      const pw = Math.round(w*scale), ph = Math.round(h*scale);
      if (paper.width !== pw) paper.width = motion.width = pw;
      if (paper.height !== ph) paper.height = motion.height = ph;
      land = terrain(paper.width,paper.height,state);
    }
    paint(paper,land,state);
    const {sun:{x,y,radius}} = layout(state,w,h);
    Object.assign($('sun').style,{
      left:(x-radius)+'px',top:(y-radius)+'px',width:(radius*2)+'px',height:(radius*2)+'px'
    });
    animate();
  }
  function change(data,push=true) {
    state = normalize(data);
    ripples = [];
    sync(); draw(); address(push);
  }
  function adjust(show) {
    $('controls').hidden = !show;
    $('adjust').setAttribute('aria-expanded',show);
  }
  $('adjust').onclick = () => adjust($('controls').hidden);
  $('done').onclick = $('controls').querySelector('.x').onclick = () => adjust(false);
  $('reset').onclick = () => change({...first,seed:state.seed,palette:state.palette});
  for(const k of ranges) {
    $(k).oninput = e => {
      state[k] = e.target.valueAsNumber; sync();
      cancelAnimationFrame(redrawId);
      redrawId = requestAnimationFrame(()=>draw());
    };
    $(k).onchange = ()=>address(true);
  }
  function generate() {
    adjust(false);
    const seed = (state.seed+Math.floor(Math.random()*9998))%9999+1;
    const r = ShanWai.random(seed*911);
    change({...state,seed,sunX:Math.round(53+r()*15),sunY:Math.round(28+r()*6)});
  }
  $('next').onclick = generate;
  $('scene').onpointerdown = e => {
    adjust(false);
    if(e.target===$('sun')) {
      drag = {id:e.pointerId,x:e.clientX,y:e.clientY,sx:state.sunX,sy:state.sunY};
      $('sun').setPointerCapture(e.pointerId);
    } else if(e.clientY/innerHeight >= layout(state,innerWidth,innerHeight).level) {
      ripples.push({x:e.clientX/innerWidth,y:e.clientY/innerHeight,age:0});
      ripples = ripples.slice(-10);
    } else if(e.clientY/innerHeight<.55) {
      const {narrow} = layout(state,innerWidth,innerHeight);
      moveSun(100*e.clientX/innerWidth,100*e.clientY/innerHeight-6.6*narrow);
      address(true);
    }
  };
  function moveSun(sunX,sunY) {
    state = normalize({...state,sunX,sunY});
    sync(); draw(false);
  }
  $('sun').onpointermove = e => {
    if(drag?.id===e.pointerId)
      moveSun(drag.sx+(e.clientX-drag.x)*100/innerWidth,drag.sy+(e.clientY-drag.y)*100/innerHeight);
  };
  $('sun').onlostpointercapture = () => { drag = null; address(true); };
  $('sun').onkeydown = e => {
    const offset = {ArrowRight:[1,0],ArrowLeft:[-1,0],ArrowUp:[0,-1],ArrowDown:[0,1]}[e.key];
    if (!offset) return;
    e.preventDefault();
    moveSun(state.sunX+offset[0],state.sunY+offset[1]); address();
  };

  function toggleFavorite(id) {
    const removing = favorites.includes(id);
    favorites = removing ? favorites.filter(x=>x!==id) : [id,...favorites];
    try { localStorage.setItem(storageKey,JSON.stringify(favorites)); }
    catch { notify('当前环境无法写入收藏，仅在本页临时保存'); sync(); return; }
    sync();
    if (!$('gallery').open) notify(removing ? '已取消收藏' : '已加入我的收藏');
  }
  $('like').onclick = () => { adjust(false); toggleFavorite(key(state)); };

  function renderShelf() {
    const shelf = $('shelf');
    shelf.replaceChildren();
    if(!favorites.length) {
      shelf.innerHTML = '<p class="empty">还没有藏画，点击画面下方的爱心收藏。</p>';
      return;
    }
    for (const id of favorites) {
      const item = decode(id), [name] = title(item);
      const card = document.createElement('div');
      card.className = 'card';
      card.innerHTML = `<button class="recall" aria-label="打开${name}"></button>
        <div class="row"><span>${name}</span><button aria-label="取消收藏${name}"><svg><use href="#heart"/></svg></button></div>`;
      const canvas = surface(320,208);
      const open = card.firstElementChild;
      open.append(canvas);
      open.onclick = () => { $('gallery').close(); change(item); };
      card.querySelector('.row button').onclick = ()=>{toggleFavorite(id); card.remove(); if(!favorites.length) renderShelf();};
      shelf.append(card);
      thumbnails.observe(canvas);
      canvas.dataset.scene = id;
    }
  }
  const thumbnails = new IntersectionObserver(entries=>{
    entries.forEach(({isIntersecting,target})=>{
      if(!isIntersecting) return;
      thumbnails.unobserve(target);
      const item = decode(target.dataset.scene);
      paint(target,terrain(target.width,target.height,item),item);
      living(target.getContext('2d'),item,0);
    });
  });
  function openDialog(id) {
    adjust(false);
    $(id).showModal();
  }
  $('gallery').onclose = () => { thumbnails.disconnect(); $('shelf').replaceChildren(); };
  $('collection').onclick = ()=>{openDialog('gallery');renderShelf();};
  $('help').onclick = ()=>openDialog('guide');
  document.querySelectorAll('dialog').forEach(dialog=>{
    dialog.querySelector('.x').onclick = ()=>dialog.close();
    dialog.onclick = e=>{
      const box = dialog.getBoundingClientRect();
      if(e.target===dialog && (e.clientX<box.left || e.clientX>box.right || e.clientY<box.top || e.clientY>box.bottom)) dialog.close();
    };
  });

  function inscription(c) {
    const w = c.canvas.width,h = c.canvas.height, narrow = w/h<.85;
    const x = w*.076, size = Math.min(w*(narrow ? .112 : .0535),h*.093);
    const y = h*(narrow ? .18 : .27);
    const p = palettes[state.palette], [name,verse] = title(state);
    c.fillStyle = p.night ? '#fff4dc' : '#172f31';
    c.textBaseline = 'middle';
    c.font = '700 '+size+'px Shan,serif';
    [...name].forEach((char,i)=>c.fillText(char,x+i*size*1.09,y));
    const small = size*(narrow ? .295 : .25);
    c.font = small+'px Verse,"Songti SC",STSong,SimSun,serif';
    [...verse].forEach((char,i)=>c.fillText(char,x+i*small*1.18,y+size*1.07));
    const left = x+size*4.44;
    c.fillStyle = '#bf4029';
    c.fillRect(left,y-size*.235,size*.29,size*.54);
    c.fillStyle = '#fff4dc';
    c.font = '700 '+size*.2+'px Shan,serif';
    c.fillText('山',left+size*.046,y-size*.073);
    c.fillText('外',left+size*.046,y+size*.135);
  }
  let printTime;
  function compose(canvas,background) {
    paint(canvas,background,state);
    const c = canvas.getContext('2d');
    living(c,state,printTime);
    if ($('inscribe').checked) inscription(c);
  }
  function preview() {
    const proof = $('proof');
    const scale = 3840/Math.max(innerWidth,innerHeight);
    const w = Math.round(innerWidth*scale), h = Math.round(innerHeight*scale);
    $('dimensions').textContent = w+' × '+h;
    proof.width = Math.round(w/4); proof.height = Math.round(h/4);
    proofLand = terrain(proof.width,proof.height,state);
    compose(proof,proofLand);
  }
  $('export').onclick = () => {
    printTime = elapsed;
    openDialog('print'); preview();
  };
  $('inscribe').onchange = ()=>compose($('proof'),proofLand);
  $('save').onclick = async () => {
    $('save').disabled = true;
    try {
      await document.fonts.ready;
      const scale = 3840/Math.max(innerWidth,innerHeight);
      const canvas = surface(Math.round(innerWidth*scale),Math.round(innerHeight*scale));
      compose(canvas,terrain(canvas.width,canvas.height,state));
      const blob = await new Promise(resolve=>canvas.toBlob(resolve,'image/png'));
      const link = document.createElement('a');
      link.href = URL.createObjectURL(blob);
      link.download = '山外-'+title(state)[0]+'-'+key(state)+'.png';
      link.click();
      setTimeout(()=>URL.revokeObjectURL(link.href),30000);
      $('print').close();
    } catch { $('print').close(); notify('导出失败，请释放内存后重试'); }
    finally { $('save').disabled = false; }
  };
  function pause(value) {
    paused = value;
    $('freeze').querySelector('use').setAttribute('href',paused ? '#play' : '#pause');
    $('freeze').title = paused ? '继续动态' : '暂停动态';
    $('freeze').setAttribute('aria-label',$('freeze').title);
  }
  function focusMode(enabled) {
    adjust(false);
    document.body.classList.toggle('immersive',enabled);
    document.querySelectorAll('.chrome').forEach(el=>el.inert=enabled);
    $('leave').hidden = !enabled;
  }
  $('freeze').onclick = ()=>pause(!paused);
  $('focus').onclick = ()=>focusMode(true);
  $('leave').onclick = ()=>focusMode(false);
  window.addEventListener('keydown',e=>{
    if (document.querySelector('dialog[open]') || e.altKey || e.metaKey || e.ctrlKey) return;
    if(e.key==='Escape') focusMode(false);
    if(e.key.toLowerCase()==='f') focusMode($('leave').hidden);
    if(e.key.toLowerCase()==='p') pause(!paused);
    if(e.code==='Space' && !e.repeat && !e.target.closest('button,input')) { e.preventDefault();generate(); }
  });
  window.addEventListener('hashchange',()=>{
    const restored = decode(location.hash.slice(1)) || first;
    if(key(restored)!==key(state)) {
      document.querySelector('dialog[open]')?.close();
      change(restored,false);
    }
  });
  let resizeTimer;
  window.addEventListener('resize',()=>{
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(()=>{draw();if($('print').open)preview();},100);
  });
  pause(paused); sync(); draw(); address(); requestAnimationFrame(tick);
})();
