// A shared keyboard-accessible picker. Keep native controls for form submission
// and progressive enhancement. The popup lives outside clipped cards and dialogs.
(() => {
  let closeActive;
  for (const select of document.querySelectorAll('select:not([multiple])')) {
    const button = document.createElement('button');
    const popup = document.createElement('div');
    const label = select.getAttribute('aria-label') || '选择分类';
    button.className = 'choice';
    button.id = select.id+'Button';
    button.type = 'button';
    button.setAttribute('role','combobox');
    button.setAttribute('aria-haspopup','listbox');
    button.setAttribute('aria-expanded','false');
    popup.className = 'choice-list';
    popup.id = select.id+'Options';
    popup.setAttribute('role','listbox');
    popup.setAttribute('aria-label',label);
    popup.hidden = true;
    button.setAttribute('aria-controls',popup.id);
    select.after(button);
    document.body.append(popup);
    select.hidden = true;
    const sync = () => {
      const name = select.selectedOptions[0]?.textContent || '请选择';
      button.textContent = name;
      button.setAttribute('aria-label',label+' · '+name);
      button.disabled = select.disabled || !select.options.length;
    };
    sync();
    select.addEventListener('change',sync);
    select.form?.addEventListener('reset',()=>queueMicrotask(sync));
    new MutationObserver(sync).observe(select,{childList:true,attributes:true,subtree:true});

    const themeMenu = select.id==='theme';
    if(themeMenu){
      // Native overlay scrollbars can disappear. Keep a persistent pixel
      // thumb in the menu padding, while the list itself scrolls natively.
      let grab;
      function syncThumb(){
        const ratio=popup.clientHeight/popup.scrollHeight;
        popup.style.setProperty('--thumb-height',popup.clientHeight*ratio+'px');
        popup.style.setProperty('--thumb-offset',popup.scrollTop*ratio+'px');
      }
      popup.addEventListener('scroll',syncThumb);
      popup.addEventListener('pointerdown',e=>{
        if(e.target!==popup || e.offsetX<popup.clientWidth-14 || e.button!==0) return;
        e.preventDefault();
        popup.setPointerCapture(e.pointerId);
        const ratio=popup.clientHeight/popup.scrollHeight;
        const y=e.clientY-popup.getBoundingClientRect().top-popup.clientTop;
        const thumbTop=popup.scrollTop*ratio, height=popup.clientHeight*ratio;
        if(y<thumbTop || y>thumbTop+height) popup.scrollTop=(y-height/2)/ratio;
        grab={id:e.pointerId,y:e.clientY,top:popup.scrollTop,ratio};
      });
      popup.addEventListener('pointermove',e=>{
        if(grab?.id===e.pointerId) popup.scrollTop=grab.top+(e.clientY-grab.y)/grab.ratio;
      });
      popup.addEventListener('lostpointercapture',()=>{grab=null});
      new ResizeObserver(()=>{if(!popup.hidden) syncThumb()}).observe(popup);
    }
    let index;
    function highlight(i) {
      index = (i+popup.children.length)%popup.children.length;
      const item = popup.children[index];
      for (const row of popup.children) row.classList.toggle('cursor',row===item);
      button.setAttribute('aria-activedescendant',item.id);
      if (item.offsetTop < popup.scrollTop) popup.scrollTop = item.offsetTop;
      if (item.offsetTop+item.offsetHeight > popup.scrollTop+popup.clientHeight) {
        popup.scrollTop = item.offsetTop+item.offsetHeight-popup.clientHeight;
      }
    }
    function close() {
      popup.hidden = true;
      button.setAttribute('aria-expanded','false');
      button.removeAttribute('aria-activedescendant');
      closeActive = null;
    }
    function choose(i) {
      close();
      select.selectedIndex = i;
      select.dispatchEvent(new Event('change',{bubbles:true}));
      button.focus({preventScroll:true});
    }
    function open() {
      closeActive?.();
      closeActive = close;
      popup.replaceChildren(...Array.from(select.options,(opt,i)=>{
        const row = document.createElement('div');
        row.id = select.id+'-opt-'+i;
        row.setAttribute('role','option');
        row.setAttribute('aria-selected',String(opt.selected));
        row.dataset.value = opt.value;
        row.textContent = opt.textContent;
        row.onclick = () => choose(i);
        row.onpointermove = e => { if (e.pointerType!=='touch' && index!==i) highlight(i); };
        return row;
      }));
      popup.style.maxHeight = '';
      popup.hidden = false;
      button.setAttribute('aria-expanded','true');
      const pos = (select.closest('.picker') || button).getBoundingClientRect();
      const below = innerHeight-pos.bottom-18;
      const above = pos.top-18;
      // Preserve a five-row viewport even as the theme catalogue grows.
      const limit = themeMenu ? popup.children[0].offsetHeight*5 +
        (popup.offsetHeight-popup.clientHeight) : 320;
      const up = below < (themeMenu ? limit : popup.scrollHeight)+6 && above>below;
      popup.style.minWidth = Math.min(innerWidth-24,pos.width)+'px';
      popup.style.maxHeight = Math.min(limit,Math.max(80,up?above:below))+'px';
      popup.style.left = Math.max(12,Math.min(innerWidth-popup.offsetWidth-12,pos.left))+'px';
      popup.style.top = (up ? pos.top-popup.offsetHeight-8 : pos.bottom+8)+'px';
      popup.scrollTop = 0;
      highlight(select.selectedIndex);
    }
    button.onclick = () => popup.hidden ? open() : close();
    button.onkeydown = event => {
      const key = event.key;
      if (key==='Tab' && !popup.hidden) return close();
      if (!['ArrowDown','ArrowUp','Home','End','Escape',' ','Enter'].includes(key)) return;
      if (key==='Escape' && popup.hidden) return;
      event.preventDefault();
      event.stopPropagation();
      if (key==='Escape') return close();
      if (key==='Enter' || key===' ') return popup.hidden ? open() : choose(index);
      if (popup.hidden) open();
      highlight(key==='Home'?0:key==='End'?popup.children.length-1:index+(key==='ArrowDown'?1:-1));
    };
    for (const name of ['pointerdown','focusin']) document.addEventListener(name,event=>{
      if (!popup.hidden && !popup.contains(event.target) && !button.contains(event.target)) close();
    });
    popup.onpointerdown = e=>{if (e.pointerType==='mouse' && e.target!==popup) e.preventDefault();};
  }
  for (const event of ['resize','hashchange']) window.addEventListener(event,()=>closeActive?.());
  document.addEventListener('scroll',e=>{
    if (!e.target.closest?.('.choice-list')) closeActive?.();
  },true);
})();