// Each edition ships just one game plus these controls.
function practice({config,root,content,panel,add,action,load,save,notify}) {
  const [,title,...labels] = config.round;
  add('style',`
    dialog button {transition:none}
    dialog button[aria-pressed=true] {color:#152a30;background:#efcc96}
    .arena .dots {font:17px/1.45 "Segoe UI Symbol",monospace}
    .arena .dots span {display:inline-block;width:17%}
    .arena p:empty {display:none}
    @media(max-height:740px){
      dialog {padding:15px;max-height:94dvh;line-height:1.45}
      .arena {gap:5px;margin:10px 0}
      .arena output {padding:6px}
      .arena button {min-height:38px}
      nav,section,small,p {margin-top:7px}
    }
    nav {display:flex;gap:6px;margin-top:12px;padding-bottom:12px;border-bottom:1px solid #ffffff2e}
    nav button {padding:7px 10px;flex:1}
    .arena {margin:14px 0;display:grid;gap:7px}
    .arena button {min-width:0;padding:8px 3px;min-height:42px;line-height:1.35}
    .arena button:disabled {opacity:.8}
    .arena output {display:block;padding:9px;background:#0a161b;color:#a2d5ce;text-align:center;border-radius:5px;white-space:pre-line}
    .arena .error {color:#ffa795}
    .arena .good {color:#94ddbc}
    .arena output.silk {font-size:clamp(16px,2.6vh,23px);letter-spacing:.13em;line-height:1.15}
    .arena meter {width:100%;height:16px;display:block}
    .arena .tile {font-size:20px}
    .arena .wall {background:repeating-linear-gradient(45deg,#293538 0px 3px,#1c292d 3px 6px)}
    @media(prefers-reduced-motion:no-preference){.arena button:active{transform:scale(.96)}}
  `,root);
  const tabs=add('nav','',panel);
  const book=action('剧情',()=>switchPage(false),tabs);
  const play=action(title,()=>switchPage(true),tabs);
  const area=add('div','',panel);
  panel.insertBefore(tabs,content);
  panel.insertBefore(area,content);
  let initialized=false, dispose=()=>{};
  function switchPage(active) {
    content.hidden=active;
    area.hidden=!active;
    book.setAttribute('aria-pressed',!active);
    play.setAttribute('aria-pressed',active);
    notify('');
    if(active && !initialized) start();
    panel.scrollTop=0;
  }
  const rand=n=>Math.floor(Math.random()*n);
  const pick=a=>a[rand(a.length)];
  function shuffle(a) {
    a=a.slice();
    for(let i=a.length-1;i>0;i--) {
      const j=rand(i+1);
      [a[i],a[j]]=[a[j],a[i]];
    }
    return a;
  }
  const range=n=>Array.from({length:n},(_,i)=>i);
  function start() {
    initialized=true;
    dispose();
    dispose=()=>{};
    area.replaceChildren();
    const status=add('small','',area);
    status.setAttribute('aria-live','polite');
    const intro=add('p','',area);
    const arena=add('div','',area);
    arena.className='arena';
    const draw=(name,value,parent=arena)=>add(name,value,parent);
    const btn=(label,fn,parent=arena)=>action(label,fn,parent);
    const grid=n=>{
      const row=draw('div','');
      row.style.cssText='display:grid;gap:5px;grid-template-columns:repeat('+n+',minmax(0,1fr))';
      return row;
    };
    const footer=add('section','',area);
    const again=action('换一局',start,footer);
    const wins=Number(load().wins)||0;
    function report(text) { status.textContent=text+'　·　已通关 '+wins+' 次'; }
    function finish(success,text) {
      dispose();
      arena.querySelectorAll('button,input').forEach(button=>button.disabled=true);
      status.textContent=(success?'通关':'本轮结束')+'　·　'+text;
      if(success) save({...load(),wins:wins+1});
      again.textContent='再来一局';
      const result=draw('output',status.textContent);
      result.className=success?'good':'error';
      result.setAttribute('role','status');
      again.focus({preventScroll:true});
      result.scrollIntoView({block:'nearest'});
    }
    challenge({id:config.id,labels,rand,pick,shuffle,range,intro,arena,draw,btn,grid,report,finish,
      onDispose:fn=>dispose=fn});
  }
  switchPage(false);
}
