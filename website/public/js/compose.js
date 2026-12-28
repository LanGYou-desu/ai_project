// Files stay local until publish. sessionStorage holds only the tab's draft key.
window.composePictures = (form,userId) => {
  const input=form.querySelector('input[type=file]');
  const body=form.elements.body;
  const tray=document.querySelector('#attachments');
  const info=document.querySelector('#pictureInfo');
  const button=document.querySelector('#attach');
  const storageKey='journal.pictures.'+userId;
  let draftId;
  try {
    draftId=sessionStorage.getItem(storageKey) || crypto.randomUUID();
    sessionStorage.setItem(storageKey,draftId);
  } catch {}
  const db=new Promise(resolve=>{
    if (!draftId || !window.indexedDB) return resolve(null);
    const request=indexedDB.open('archive-pictures',1);
    request.onupgradeneeded=()=>request.result.createObjectStore('drafts');
    request.onsuccess=()=>{
      const connection=request.result;
      const cursor=connection.transaction('drafts','readwrite').objectStore('drafts').openCursor();
      cursor.onsuccess=()=>{
        const c=cursor.result;
        if(!c) return;
        if(c.value.time<Date.now()-7*86400000) c.delete();
        c.continue();
      };
      resolve(connection);
    };
    request.onerror=()=>resolve(null);
  }).catch(()=>null);
  let current=[],draft=[],version=0,changed=false;
  const showError=()=>{info.textContent='图片暂存失败，刷新前请发布或保留原图。';};
  async function save() {
    if (form.dataset.editing) return;
    changed=true;
    draft=current;
    try {
      const connection=await db;
      if(!connection) return showError();
      const tx=connection.transaction('drafts','readwrite');
      tx.onabort=showError;
      const store=tx.objectStore('drafts');
      if (!draft.length) store.delete(draftId);
      else store.put({time:Date.now(),items:draft.map(({file,alt})=>({file,alt}))},draftId);
    } catch { showError(); }
  }
  function build(file,alt='') { return {file,alt,url:URL.createObjectURL(file)}; }
  function paint() {
    button.disabled=current.length>=9;
    info.textContent=current.length ? current.length+' / 9 张 · 第一张用作封面':'最多 9 张，单张 8 MB · 可拖入或粘贴图片';
    tray.replaceChildren(...current.map((pic,i)=>{
      const row=document.createElement('div');
      row.className='picture-row';
      const img=new Image();
      img.src=PostContent.source(pic,true);
      img.alt='配图 '+(i+1);
      const alt=document.createElement('input');
      alt.type='text';
      alt.maxLength=120;
      alt.value=pic.alt;
      alt.placeholder=i===0?'封面说明（选填）':'图片说明（选填）';
      alt.setAttribute('aria-label','图片说明 '+(i+1));
      alt.oninput=()=>{pic.alt=alt.value;save();};
      row.append(img,alt);
      for(const [label,icon,delta] of [['上移','↑',-1],['下移','↓',1],['移除','×',0]]) {
        const b=document.createElement('button');
        b.type='button';
        b.textContent=icon;
        b.title=label;
        b.setAttribute('aria-label',label+'图片 '+(i+1));
        b.disabled=i+delta<0 || i+delta>=current.length;
        b.onclick=()=>{
          current.splice(i,1);
          if(delta) current.splice(i+delta,0,pic);
          else if(pic.url) URL.revokeObjectURL(pic.url);
          paint();
          save();
        };
        row.append(b);
      }
      return row;
    }));
  }
  function load(images) {
    if(current!==draft) for(const pic of current) if(pic.url) URL.revokeObjectURL(pic.url);
    current=images?images.map(({id,alt})=>({id,alt})):draft;
    version++;
    paint();
  }
  async function add(files) {
    const active=version;
    const rejected=[];
    for(const file of files) {
      if(active!==version || form.inert) return;
      if(current.length>=9) {rejected.push('最多 9 张');break;}
      if(file.size>8*1024*1024) {rejected.push('单张不能超过 8 MB');continue;}
      if(!/^image\/(jpeg|png|webp)$/.test(file.type)) {rejected.push('请选择 JPG、PNG 或 WebP');continue;}
      const pic=build(file);
      const img=new Image();
      img.src=pic.url;
      try {
        await img.decode();
        if(active!==version || form.inert || current.length>=9) {URL.revokeObjectURL(pic.url);return;}
        if(img.naturalWidth*img.naturalHeight>40000000) throw Error();
        current.push(pic);
        paint();
        save();
      } catch { URL.revokeObjectURL(pic.url);rejected.push('图片无法读取或超过 4000 万像素'); }
    }
    if(rejected.length) info.textContent=[...new Set(rejected)].join(' · ');
  }
  button.onclick=()=>input.click();
  input.onchange=()=>{add(Array.from(input.files));input.value='';};
  form.addEventListener('paste',e=>{
    if(!e.clipboardData.files.length) return;
    e.preventDefault();
    add(Array.from(e.clipboardData.files));
  });
  form.ondragover=e=>{if(e.dataTransfer.types.includes('Files')){e.preventDefault();form.classList.add('dragging');}};
  form.ondragleave=e=>{if(!form.contains(e.relatedTarget)) form.classList.remove('dragging');};
  form.ondrop=e=>{
    form.classList.remove('dragging');
    if(e.dataTransfer.files.length){e.preventDefault();add(Array.from(e.dataTransfer.files));}
  };
  db.then(connection=>{
    if (!connection) return;
    const req=connection.transaction('drafts').objectStore('drafts').get(draftId);
    req.onsuccess=()=>{
      if(changed || !req.result) return;
      draft=req.result.items.map(p=>build(p.file,p.alt));
      if(!form.dataset.editing) load();
    };
  });

  const linkDialog=document.querySelector('#linkEditor');
  const linkForm=linkDialog.querySelector('form');
  const address=linkForm.elements.address, label=linkForm.elements.label;
  function insert(text) {
    const length=body.value.length-(body.selectionEnd-body.selectionStart)+text.length;
    if(length>body.maxLength){info.textContent='正文不能超过 20000 个字符';return;}
    body.setRangeText(text,body.selectionStart,body.selectionEnd,'end');
    body.dispatchEvent(new Event('input',{bubbles:true}));
    body.focus();
  }
  document.querySelector('#attachLink').onclick=()=>{
    const selection=body.value.slice(body.selectionStart,body.selectionEnd).trim();
    address.value=PostContent.link(selection)?selection:'';
    label.value=address.value?'':selection.slice(0,120);
    address.setCustomValidity('');
    linkDialog.showModal();
  };
  address.oninput=()=>address.setCustomValidity('');
  linkForm.onsubmit=e=>{
    e.preventDefault();
    const url=PostContent.link(address.value.trim());
    if(!url){address.setCustomValidity('请填写完整的 http 或 https 网址');address.reportValidity();return;}
    const name=label.value.trim().replace(/\]/g,'］');
    const href=url.href.replace(/\)/g,'%29');
    linkDialog.close();
    insert(name?'['+name+']('+href+')':href);
  };
  linkForm.querySelector('[type=button]').onclick=()=>linkDialog.close();
  for (const b of form.querySelectorAll('[data-wrap]')) b.onclick=()=>{
    const mark=b.dataset.wrap;
    const start=body.selectionStart;
    const text=body.value.slice(start,body.selectionEnd)||b.textContent;
    insert(mark+text+mark);
    body.setSelectionRange(start+mark.length,start+mark.length+text.length);
  };
  return {
    load,
    items:()=>current,
    clear(){
      for (const pic of draft) if(pic.url) URL.revokeObjectURL(pic.url);
      current=draft=[];
      save();
    },
    payload(data){
      data.images=current.map(({id,alt})=>({id,alt}));
      if(!current.some(p=>p.file)) return JSON.stringify(data);
      const multipart=new FormData();
      multipart.append('post',JSON.stringify(data));
      for(const pic of current) if(pic.file) multipart.append('pictures',pic.file);
      return multipart;
    }
  };
};