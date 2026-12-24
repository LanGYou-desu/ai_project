// Self-contained extension for the downloadable and hosted editions.
function installEdition(config, mount) {
  const { id, title, standalone } = config;
  if (id === 'bikeArt' && window.parent !== window && location.hash === '#print') return;
  const host = document.createElement('div');
  host.id = 'archive-edition';
  host.style.cssText = 'all:initial;position:fixed;right:0;top:43%;z-index:2147483600';
  const root = host.attachShadow({ mode: 'open' });
  root.innerHTML = `<style>
    *{box-sizing:border-box}
    button,input,textarea,select{font:inherit;color:inherit}
    button,a{cursor:pointer;border:1px solid #f6e9d135;border-radius:5px;padding:10px 14px;color:#f9f5ea;background:#ffffff08;text-decoration:none;transition:background .2s}
    button:hover,a:hover,button[aria-pressed=true]{background:#efd5a8;color:#182329}
    button:focus-visible,a:focus-visible{outline:2px solid #efc683;outline-offset:1px}
    button:disabled{cursor:default;opacity:.65}
    .tab{border-radius:6px 0 0 6px;background:#0a1824cc;color:#f6dfb8;padding:11px 7px;writing-mode:vertical-rl;letter-spacing:3px;font:13px/1.35 system-ui;box-shadow:0 3px 14px #0003;touch-action:manipulation}
    .tab{backdrop-filter:blur(10px);border-right:0;min-height:48px;background:#0a18249c;box-shadow:0 2px 9px #0002}
    @media(hover:hover){.tab:not(:focus-visible):not(:hover){opacity:.68}}
    @media(prefers-reduced-motion:no-preference){.tab{transition:background .2s,opacity .25s}dialog::backdrop{backdrop-filter:blur(3px)}}
    dialog{margin:auto;background:#101e25;color:#f4f2e9;max-height:86dvh;width:min(440px,92vw);border:1px solid #e7c6914d;border-radius:13px;padding:clamp(18px,4vw,30px);font:15px/1.75 system-ui,sans-serif;box-shadow:0 22px 90px #0006;overscroll-behavior:contain}
    dialog::backdrop{background:#050d1666}
    @media(prefers-reduced-motion:no-preference){dialog[open]{animation:in .25s ease-out}@keyframes in{from{opacity:0;transform:translateY(8px)}}}
    header{display:flex;align-items:center;justify-content:space-between;gap:18px}
    h2{font:500 23px/1.4 Georgia,STSong,serif;margin:0}
    .close{border:0;padding:4px 10px;font:24px system-ui}
    small{color:#edcc99;letter-spacing:.06em;display:block;margin-top:12px}
    section{display:flex;flex-wrap:wrap;gap:8px;margin:18px 0 4px}
    main>button{width:100%;text-align:left;margin-top:8px}
    p{margin:14px 0 6px;overflow-wrap:anywhere;white-space:pre-line}
    input,textarea,select{display:block;width:100%;background:#1e303b;border:1px solid #ecdcbd50;border-radius:4px;padding:10px;margin:10px 0}
    textarea{resize:vertical;min-height:140px;user-select:text}
    .note{color:#beccd4;font-size:13px}
    [hidden]{display:none!important}
  </style><button class="tab"></button><dialog><header><h2></h2><button class="close" aria-label="关闭">×</button></header><main></main><div class="note" role="status"></div></dialog>`;
  const $ = selector => root.querySelector(selector);
  const panel = $('dialog');
  const content = $('main');
  const notify = text => $('.note').textContent = text;
  const open = () => {
    if (document.pointerLockElement) document.exitPointerLock?.();
    panel.showModal();
  };
  const close = () => panel.close();
  $('.tab').textContent = config.tab;
  $('.tab').setAttribute('aria-label', config.tab+' · '+title);
  $('.tab').setAttribute('aria-haspopup','dialog');
  $('.tab').onclick = open;
  $('h2').textContent = title;
  panel.setAttribute('aria-label',title);
  $('.close').onclick = close;
  panel.onclick = event => {
    if (event.target !== panel) return;
    const b = panel.getBoundingClientRect();
    if (event.clientX < b.left || event.clientX > b.right || event.clientY < b.top || event.clientY > b.bottom) close();
  };
  for (const event of ['keydown','keyup','mousedown','mouseup','pointerdown','pointerup','click','wheel']) {
    host.addEventListener(event,e=>e.stopPropagation());
  }
  const key = 'archive.edition.'+id;
  function save(data) {
    try { localStorage.setItem(key,JSON.stringify(data)); }
    catch { notify('浏览器限制存储，本页内仍可使用。'); }
  }
  function load() {
    try { return JSON.parse(localStorage.getItem(key)) || {}; } catch { return {}; }
  }
  function add(tag,text,parent = content) {
    const el = document.createElement(tag);
    el.textContent = text;
    parent.append(el);
    return el;
  }
  function action(text,fn,parent) {
    const button = add('button', text, parent);
    button.onclick = fn;
    return button;
  }
  function download(text,name) {
    const href = URL.createObjectURL(new Blob([text],{type:'text/plain;charset=utf-8'}));
    const link = add('a','保存');
    link.href = href;
    link.download = name;
    link.click();
    link.remove();
    setTimeout(()=>URL.revokeObjectURL(href), 30000);
  }
  window.addEventListener('keydown',event=>{
    if (event.code==='F1' && !event.repeat) {
      event.preventDefault();
      if (panel.open) close(); else open();
    }
  },true);
  document.body.append(host);
  mount({config,root,content,panel,open,close,add,action,notify,load,save,download});
  if (standalone) open();
}
