// Build user content with DOM nodes. No raw HTML or remote preview requests.
window.PostContent = (() => {
  const source = (pic, thumb=false) => pic.url || '/api/post-images/'+encodeURIComponent(pic.id)+(thumb?'?thumb=1':'');
  function link(value) {
    if (!/^https?:\/\//i.test(value)) return null;
    try {
      const url = new URL(value);
      if (!url.hostname || url.username || url.password) return null;
      return url;
    } catch {return null;}
  }
  function richText(el,text) {
    const tokens = /\[([^\]\n]{1,120})\]\((https?:\/\/[^\s<>]+?)\)(?=$|[^\w])|https?:\/\/[^\s<>"“”。，！；、【】]+|\*\*([^*\n]+)\*\*|\x60([^\x60\n]+)\x60/gi;
    let last=0;
    for (const m of text.matchAll(tokens)) {
      el.append(text.slice(last,m.index));
      last=m.index+m[0].length;
      if (m[3] || m[4]) {
        const node=document.createElement(m[3]?'strong':'code');
        node.textContent=m[3]||m[4];
        el.append(node);
        continue;
      }
      let raw=m[2] || m[0].replace(/[.,!;:？）]+$/,'');
      if (!m[2] && raw.endsWith(')') && !raw.includes('(')) raw=raw.slice(0,-1);
      const url=link(raw);
      if (!url) { el.append(m[0]); continue; }
      const a=document.createElement('a');
      a.href=url.href;
      a.rel='noopener noreferrer nofollow ugc';
      a.target='_blank';
      a.textContent=m[1] || raw;
      a.title=url.href;
      if(m[1]) {
        const domain=document.createElement('small');
        domain.textContent=' ↗ '+url.hostname;
        a.append(domain);
      }
      el.append(a);
      if (!m[2]) el.append(m[0].slice(raw.length));
    }
    el.append(text.slice(last));
  }
  function openViewer(images,start) {
    const viewer=document.createElement('dialog');
    viewer.className='photo-viewer';
    viewer.setAttribute('aria-label','浏览帖子图片');
    viewer.innerHTML='<div><button aria-label="上一张">←</button><span aria-live="polite"></span><button aria-label="下一张">→</button><button aria-label="关闭图片" autofocus>✕</button></div><img alt=""><figcaption></figcaption>';
    document.body.append(viewer);
    const [prev,next,close]=viewer.querySelectorAll('button');
    const img=viewer.querySelector('img');
    let index=start;
    const step=delta=>{
      index=(index+delta+images.length)%images.length;
      const pic=images[index];
      img.src=source(pic);
      img.alt=pic.alt || '配图 '+(index+1);
      viewer.querySelector('span').textContent=(index+1)+' / '+images.length;
      viewer.querySelector('figcaption').textContent=pic.alt;
    };
    prev.disabled=next.disabled=images.length===1;
    prev.onclick=()=>step(-1);
    next.onclick=()=>step(1);
    close.onclick=()=>viewer.close();
    viewer.onclick=e=>{if(e.target===viewer)viewer.close();};
    viewer.onkeydown=e=>{
      if(e.key==='ArrowLeft') step(-1);
      if(e.key==='ArrowRight') step(1);
    };
    let sx;
    img.ontouchstart=e=>{sx=e.touches.length===1?e.touches[0].clientX:null;};
    img.ontouchend=e=>{
      const dist=sx-e.changedTouches[0].clientX;
      if(sx!==null && Math.abs(dist)>60) step(Math.sign(dist));
    };
    viewer.onclose=()=>viewer.remove();
    viewer.showModal();
    step(0);
  }
  function render(container,text,images=[]) {
    const body=container.querySelector('p');
    body.replaceChildren();
    richText(body,text || '');
    body.hidden=!text;
    container.querySelector('.post-photos')?.remove();
    if(!images.length) return;
    const grid=document.createElement('div');
    grid.className='post-photos';
    grid.dataset.columns=images.length===1?'1':[2,4].includes(images.length)?'2':'3';
    images.forEach((pic,i)=>{
      const btn=document.createElement('button');
      btn.type='button';
      const img=new Image();
      img.alt=pic.alt || '帖子配图 '+(i+1);
      img.src=source(pic,images.length>1);
      img.loading='lazy';
      btn.append(img);
      if(pic.alt) {
        const caption=document.createElement('span');
        caption.textContent=pic.alt;
        btn.append(caption);
      }
      btn.onclick=()=>openViewer(images,i);
      grid.append(btn);
    });
    body.after(grid);
  }
  return {source,link,render};
})();