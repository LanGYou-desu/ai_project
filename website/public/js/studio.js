(function () {
'use strict';
/* LanGYou Archive — dashboard */
const $ = (sel, root = document) => root.querySelector(sel);
const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];
const esc = (v = '') => String(v).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const pad = (n) => String(n).padStart(2, '0');
const fmtBytes = (n) => {
  const value = Number(n || 0);
  if (!value) return '0 B';
  const units = ['B', 'KB', 'MB', 'GB'];
  const i = Math.min(units.length - 1, Math.floor(Math.log(value) / Math.log(1024)));
  return (value / Math.pow(1024, i)).toFixed(i ? 1 : 0) + ' ' + units[i];
};
const artMap = {
  code: { mark: '{ }', cls: 'art-code' },
  terminal: { mark: '$_', cls: 'art-terminal' },
  ghost: { mark: '◐', cls: 'art-ghost' },
  signal: { mark: '~', cls: 'art-signal' },
  grid: { mark: '///', cls: 'art-grid' },
  manuscript: { mark: 'Aa', cls: 'art-manuscript' },
};

const state = {
  csrf: '', user: null, role: 'user', works: [], posts: [], categories: [], stats: null,
  tab: 'all', page: 0, query: '', editing: null,
};
const isAdmin = () => state.role === 'admin';

function decide(message, rejection = false) {
  const modal = $('#decision');
  const field = $('textarea',modal);
  $('#decisionHeading').textContent = rejection ? '拒绝投稿' : '确认操作';
  $('#decisionText').textContent = message;
  $('button[value=confirm]',modal).textContent = rejection ? '拒绝投稿' : '确认';
  field.hidden = !rejection;
  field.value = '';
  modal.returnValue = '';
  modal.showModal();
  if (rejection) field.focus();
  return new Promise(resolve => modal.addEventListener('close', () => {
    resolve(modal.returnValue === 'confirm' ? (rejection ? field.value.trim() : true) : null);
  }, {once:true}));
}

async function api(path, options = {}) {
  const headers = { accept: 'application/json', ...(options.headers || {}) };
  if (options.body && !(options.body instanceof FormData)) headers['content-type'] = 'application/json';
  if (options.method && options.method !== 'GET') headers['x-csrf-token'] = state.csrf;
  const res = await fetch(path, { ...options, headers, credentials: 'same-origin' });
  if (res.status === 401 && path !== '/api/admin/password') { location.replace('/login?t=' + Date.now()); throw new Error('登录状态已失效'); }
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || '请求失败');
  return data;
}

function toast(message, ok = true) {
  const el = $('#studioToast');
  if (!el) return;
  el.textContent = message;
  el.classList.toggle('is-ok', ok);
  el.classList.add('is-show');
  clearTimeout(toast.timer);
  toast.timer = setTimeout(() => el.classList.remove('is-show'), 2600);
}
function setMsg(id, text, ok = false) {
  const el = document.getElementById(id);
  if (!el) return;
  el.textContent = text;
  el.classList.toggle('is-ok', Boolean(ok));
}

function artHTML(work) {
  const catMark = { webgames: '▶', three: '◇', desktop: '▣', apps: '⌘', tools: '⌁', art: '✳' };
  const art = artMap[work.art] || { mark: catMark[work.category] || '✦', cls: 'art-plate' };
  return '<div class="card-art ' + art.cls + '"><div class="art-lines"></div><span class="art-no">' + pad(work.order || 0) + '</span><span class="art-mark">' + esc(art.mark) + '</span><span class="art-label">' + esc(work.categoryName || '') + '</span></div>';
}
function coverHTML(work) {
  if (work.cover) return '<img src="' + esc(work.coverSmall||work.cover) + '" alt="" loading="lazy" />';
  return artHTML(work);
}

function renderStats() {
  const el = $('#studioStats');
  if (!el) return;
  const stats = state.stats || {};
  if (isAdmin()) {
    el.innerHTML =
      '<div><strong>' + (stats.users ?? 0) + '</strong><span>注册用户</span></div>' +
      '<div><strong>' + (stats.works ?? state.works.length) + '</strong><span>作品总数</span></div>' +
      '<div><strong>' + (stats.posts ?? state.posts.length) + '</strong><span>帖子总数</span></div>' +
      '<div><strong>' + (stats.uploadBytesLabel || fmtBytes(stats.uploadBytes)) + '</strong><span>作品包体积</span></div>';
  } else {
    // Pending ZIPs live in staging. Rejected submissions retain metadata only.
    const bytes = state.works.reduce((total, work) => {
      const retained = work.status === 'pending' ? work.stagingDownloadPath : work.status === 'approved' && work.downloadPath;
      return retained ? total + (Number(work.downloadSize) || 0) : total;
    }, 0);
    el.innerHTML =
      '<div><strong>' + state.works.length + '</strong><span>我的作品</span></div>' +
      '<div><strong>' + state.postTotal + '</strong><span>我的帖子</span></div>' +
      '<div><strong>' + fmtBytes(bytes) + '</strong><span>作品包体积</span></div>';
  }
  const bootNote = document.getElementById('studioBootNote');
  if (bootNote) bootNote.remove();
  const dateEl = $('#studioDate');
  if (dateEl) {
    const now = new Date();
    dateEl.textContent = 'CST ' + new Intl.DateTimeFormat('zh-CN', { timeZone: 'Asia/Shanghai', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hour12: false }).format(now).replaceAll('/', '.');
  }
}

function fillCategories() {
  const options = state.categories.map((c) => '<option value="' + esc(c.id) + '">' + esc(c.cn) + '</option>').join('');
  const a = $('#categorySelect'); if (a) a.innerHTML = options;
  const b = $('#editCategory'); if (b) b.innerHTML = options;
  const c = $('#subCategory'); if (c) c.innerHTML = options;
}

function setupJump() {
  // The account link stays last in the menu, but its card sits beside the upload form.
  const sections = $$('.studio-main section[id]').filter(section => !section.hidden);
  const links = sections.map(section => $('.jump a[href="#' + section.id + '"]'));
  const target = links.findIndex(a => a.hash === location.hash);
  if (target >= 0) sections[target].scrollIntoView({ behavior: 'instant' });
  let frame, current;
  function sync() {
    frame = null;
    const atEnd = scrollY + innerHeight >= document.documentElement.scrollHeight - 2;
    const selected = links.findIndex(a => a.hash === location.hash);
    let index = Math.max(0, sections.findLastIndex(section => section.getBoundingClientRect().top <= 110));
    if (atEnd) index = selected >= 0 && sections[selected].getBoundingClientRect().top >= -1 ? selected : links.length - 1;
    if (index === current) return;
    current = index;
    for (const a of links) a.removeAttribute('aria-current');
    links[index].setAttribute('aria-current', 'location');
  }
  const schedule = () => { frame ??= requestAnimationFrame(sync); };
  addEventListener('scroll', schedule, { passive: true });
  addEventListener('resize', schedule);
  addEventListener('hashchange', schedule);
  sync();
}

function archiveActions(w) {
  const view = w.visible === false ? '' : '<a href="/#work/' + encodeURIComponent(w.id) + '" target="_blank" rel="noopener">查看</a>';
  if (!isAdmin()) {
    if (w.status === 'pending' || w.status === 'rejected') {
      return '<button type="button" data-action="withdraw" class="danger">' + (w.status === 'pending' ? '撤回' : '删除') + '</button>';
    }
    return view;
  }
  const remove = w.builtin ? '' : '<button type="button" data-action="delete" class="danger">删除</button>';
  return w.status === 'pending' ? '<a href="#review">前往审核</a>'
    : w.status === 'rejected' ? remove
    : view +
      '<button type="button" data-action="featured" aria-pressed="' + Boolean(w.featured) + '" class="' + (w.featured ? 'is-on' : '') + '">' + (w.featured ? '精选 ✓' : '精选') + '</button>' +
      '<button type="button" data-action="visible">' + (w.visible === false ? '上架' : '隐藏') + '</button>' +
      '<button type="button" data-action="edit">编辑</button>' + remove;
}

function renderList() {
  const list = $('#archiveList');
  if (!list) return;
  const q = state.query.toLowerCase();
  const items = state.works.filter((w) => {
    if (state.tab === 'mine' && w.authorId !== state.user.id) return false;
    if (state.tab === 'featured' && !w.featured) return false;
    if (state.tab === 'hidden' && (w.status !== 'approved' || w.visible !== false)) return false;
    if (!q) return true;
    return [w.title, w.subtitle, w.authorName, w.categoryName, w.categoryCn, ...(w.tags || [])].join(' ').toLowerCase().includes(q);
  });
  const empty = $('#archiveEmpty');
  empty.hidden = items.length > 0;
  empty.textContent = q ? '没有匹配的档案。' : state.tab === 'hidden' ? '没有已隐藏的作品。'
    : state.tab === 'mine' ? '还没有作品。' : '没有匹配的档案。';
  const size = 12;
  const pages = Math.ceil(items.length / size);
  state.page = Math.max(0, Math.min(state.page, pages - 1));
  $('#archivePages').hidden = pages <= 1;
  $('#prevWorks').disabled = state.page === 0;
  $('#nextWorks').disabled = state.page + 1 >= pages;
  $('#workPage').textContent = (state.page + 1) + ' / ' + pages + ' · 共 ' + items.length + ' 部';
  for (const button of $$('#archiveTabs button')) {
    const active = button.dataset.tab === state.tab;
    button.classList.toggle('is-active', active);
    button.setAttribute('aria-pressed', String(active));
  }
  list.innerHTML = items.slice(state.page * size, (state.page + 1) * size).map((w) => {
    const status = w.status === 'pending' ? '待审核' : w.status === 'rejected' ? '已拒绝' : w.visible === false ? '已隐藏' : '已上架';
    const actions = archiveActions(w);
    const note = w.status === 'rejected' && w.reviewNote ? '<div class="mywork-note">审核意见：' + esc(w.reviewNote) + '</div>' : '';
    return '<article class="work-row" data-id="' + esc(w.id) + '">' +
      '<div class="row-cover">' + coverHTML(w) + '</div>' +
      '<div class="row-main"><div class="row-meta"><span class="row-badge">' + status + '</span><span>' + esc(w.categoryCn || '') + '</span><span>' + esc(w.authorName || '') + '</span></div><h3>' + esc(w.title) + '</h3><p>' + esc(w.subtitle || w.tagline || '') + '</p>' + note + '</div>' +
      '<div class="row-actions">' + actions + '</div>' +
    '</article>';
  }).join('');
}

async function loadAdmin() {
  const [worksData, statsData, postsData] = await Promise.all([
    api('/api/admin/works?view=desk'),
    api('/api/admin/stats'),
    api('/api/admin/posts?offset=0'),
  ]);
  state.works = worksData.works || [];
  state.categories = worksData.categories || [];
  state.stats = statsData;
  renderOperations(statsData);
  state.posts = postsData.posts || [];
  state.postTotal=postsData.total??state.posts.length;
  fillCategories();
  renderStats();
  renderList();
  renderPosts();
  renderReview();
}

async function loadUser() {
  const [meta, mine, myWorks] = await Promise.all([
    api('/api/meta'),
    api('/api/my/posts?offset=0'),
    api('/api/my/works?view=desk'),
  ]);
  state.categories = meta.categories || [];
  state.posts = mine.posts || [];
  state.postTotal=mine.total??state.posts.length;
  state.works = (myWorks.works || []).filter(work => work.authorId === state.user.id);
  fillCategories();
  renderStats();
  renderPosts();
  renderList();
}

function setupDropzone(dropId, inputId, maxMB, onFile) {
  const drop = document.getElementById(dropId);
  const input = document.getElementById(inputId);
  if (!drop || !input) return;
  const handle = (file) => {
    if (!file) return;
    if (file.size > maxMB * 1024 * 1024) { toast('文件太大：最大 ' + maxMB + ' MB', false); input.value = ''; return; }
    onFile(file);
  };
  input.addEventListener('change', () => handle(input.files[0]));
  ['dragenter', 'dragover'].forEach((ev) => drop.addEventListener(ev, (e) => { e.preventDefault(); drop.classList.add('is-drag'); }));
  ['dragleave', 'drop'].forEach((ev) => drop.addEventListener(ev, (e) => { e.preventDefault(); drop.classList.remove('is-drag'); }));
  drop.addEventListener('drop', (e) => {
    if (e.dataTransfer.files.length!==1 || e.dataTransfer.items[0]?.webkitGetAsEntry?.()?.isDirectory) {
      toast('请选择单个文件。完整目录请用「选择文件夹」。',false);
      return;
    }
    const file = e.dataTransfer.files[0];
    if (!file) return;
    const dt = new DataTransfer();
    dt.items.add(file);
    input.files = dt.files;
    input.dispatchEvent(new Event('change'));
  });
}

function resetPreviews() {
  const c = $('#coverPreview'); if (c) c.innerHTML = '<span class="dropzone-icon">▧</span>';
  const p = $('#packagePreview'); if (p) p.innerHTML = '<span class="dropzone-icon">ZIP</span>';
}

// Resume by reselecting the same ZIP or folder. Only individual 4 MiB
// slices enter JS memory. The server checks every part again at assembly.
async function sendWork(path,fd,progress) {
  const file=fd.get('package'),block=4*1024**2;
  const headers={'x-csrf-token':state.csrf};
  async function request(url,options,retries=3) {
    for(let i=0;;i++) {
      let res;
      try {res=await fetch(url,{...options,credentials:'same-origin',signal:AbortSignal.timeout(options.method==='PUT'?120000:600000)});}
      catch {
        if(i>=retries)throw Error('网络中断，重新选择相同文件后可继续上传');
      }
      if(res?.ok)return res.status===204?{}:res.json();
      if(res && (i>=retries || ![429,502,503,504].includes(res.status))) {
        const data=await res.json().catch(()=>({}));
        throw Error(data.error||'上传失败（'+res.status+'）');
      }
      await new Promise(resolve=>setTimeout(resolve,1000*2**i));
    }
  }
  if(!file?.size || !crypto.subtle || !crypto.randomUUID) {
    return request(path,{method:'POST',headers,body:fd},0);
  }
  if(file.size>600*1024**2)throw Error('作品包最大 600 MB');
  const digest=async data=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',data)),
    n=>n.toString(16).padStart(2,'0')).join('');
  const chunks=[];
  for(let i=0;i<file.size;i+=block){
    chunks.push(await digest(await file.slice(i,i+block).arrayBuffer()));
    progress(Math.floor(10*Math.min(i+block,file.size)/file.size));
  }
  const plan={bytes:file.size,chunks};
  const key='archive.upload.'+await digest(new TextEncoder().encode(JSON.stringify([state.user.id,path,chunks,
    Array.from(fd,([k,v])=>[k,v instanceof File?v.name:v])])));
  let id=crypto.randomUUID();
  try {id=localStorage.getItem(key)||id;localStorage.setItem(key,id);}catch{}
  const {missing}=await request('/api/transfers',{method:'POST',headers:{...headers,'Content-Type':'application/json'},body:JSON.stringify(plan)});
  let done=chunks.length-missing.length;
  progress(10+Math.floor(85*done/chunks.length));
  for(const i of missing){
    await request('/api/transfers/'+chunks[i],{method:'PUT',headers,body:file.slice(i*block,(i+1)*block,'application/octet-stream')});
    progress(10+Math.floor(85*++done/chunks.length));
  }
  fd.delete('package');
  fd.set('transfer',JSON.stringify({...plan,request:id}));
  const result=await request(path,{method:'POST',headers,body:fd},2);
  try {localStorage.removeItem(key);}catch{}
  progress(100);
  return result;
}

function setupUpload() {
  setupDropzone('coverDrop', 'coverInput', 12, (file) => {
    const url = URL.createObjectURL(file);
    const preview = $('#coverPreview');
    preview.innerHTML = '<img src="' + url + '" alt="封面预览" />';
    preview.dataset.url = url;
  });
  setupDropzone('packageDrop', 'packageInput', 600, (file) => {
    $('#packagePreview').innerHTML = '<span class="dropzone-icon">' + esc(file.name.length > 18 ? file.name.slice(0, 16) + '…' : file.name) + '<br />' + fmtBytes(file.size) + '</span>';
  });
  const form = $('#uploadForm');
  if (!form) return;
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const fd = new FormData(form);
    const title = String(fd.get('title') || '').trim();
    if (title.length < 2) return setMsg('formMsg', '请填写作品标题（至少 2 个字符）。');
    if (!fd.get('cover')?.size && !fd.get('package')?.size && !String(fd.get('description') || '').trim() && !String(fd.get('tagline') || '').trim()) {
      return setMsg('formMsg', '请至少上传封面、作品包，或填写介绍。');
    }
    const btn = $('#publishBtn');
    btn.disabled = true;
    const progress = $('#uploadProgress');
    const bar = $('#uploadBar');
    const pct = $('#uploadPercent');
    progress.hidden = false;
    bar.style.width = '0%';
    pct.textContent = '0%';
    setMsg('formMsg', '');
    try{
      await sendWork('/api/admin/works',fd,p=>{bar.style.width=p+'%';pct.textContent=p+'%';});
      form.reset(); resetPreviews(); setMsg('formMsg','作品已发布。',true);toast('作品已发布');
      await loadAdmin().catch(()=>toast('已发布，请刷新列表',false));
    } catch(err) {
      setMsg('formMsg',err.message);toast(err.message,false);
    } finally {btn.disabled=false;progress.hidden=true;}
  });
}

function renderPosts() {
  const list = $('#postList');
  if (!list) return;
  if (!state.posts.length) {
    list.innerHTML = '<div class="journal-admin-empty">还没有帖子。写一条，发布后会出现在帖子页。</div>';
    return;
  }
  list.innerHTML = state.posts.map((p) => {
    const date = String(p.createdAt || '').slice(0, 10);
    const status = [p.pinned ? '置顶' : '', p.visible === false ? '隐藏' : '公开'].filter(Boolean).join(' · ');
    const tags = (p.tags || []).map((t) => '#' + t).join(' ');
    const adminActions = isAdmin()
      ? '<button type="button" data-post-action="pin" class="' + (p.pinned ? 'is-on' : '') + '">' + (p.pinned ? '已置顶' : '置顶') + '</button>' +
        '<button type="button" data-post-action="visible" class="' + (p.visible === false ? '' : 'is-on') + '">' + (p.visible === false ? '隐藏' : '公开') + '</button>'
      : '';
    return '<article class="journal-admin-item" data-post-id="' + esc(p.id) + '">' +
      '<div class="ja-meta"><span>' + esc(date) + ' · ' + esc(tags || '无标签') + (isAdmin() ? ' · ' + esc(p.authorName || '') : '') + '</span><span>' + esc(status) + '</span></div>' +
      '<h3>' + esc(p.title) + '</h3>' +
      (p.images?.length ? '<img class="post-mini" alt="" loading="lazy" src="'+esc(PostContent.source(p.images[0],true))+'">' : '') +
      '<p>' + esc(String(p.body || '').replace(/\s+/g, ' ').slice(0, 180)) + '</p>' +
      '<div class="ja-actions">' + adminActions +
        '<button type="button" data-post-action="edit">编辑</button>' +
        '<button type="button" data-post-action="delete" class="danger">删除</button>' +
      '</div>' +
    '</article>';
  }).join('');
  if(state.posts.length<state.postTotal) {
    const more=document.createElement('button');
    more.type='button';
    more.textContent='加载更多';
    more.onclick=async()=>{
      const current=state.posts;
      more.disabled=true;
      try {
        const page=await api((isAdmin()?'/api/admin/posts':'/api/my/posts')+'?offset='+current.length);
        if(current!==state.posts)return;
        const ids=new Set(current.map(p=>p.id));
        state.posts=current.concat(page.posts.filter(p=>!ids.has(p.id)));
        state.postTotal=page.total;
        renderPosts();
      } catch {more.disabled=false;toast('加载失败，请重试',false);}
    };
    list.append(more);
  }
}

function resetPostForm() {
  const form = $('#postForm');
  if (!form) return;
  form.reset();
  delete form.dataset.editing;
  const visible = form.elements.visible; if (visible) visible.checked = true;
  const submitLabel = form.querySelector('.studio-submit span');
  if (submitLabel) submitLabel.textContent = '发布帖子';
  setMsg('postMsg', '');
}

async function reloadPosts() {
  const data = await api(isAdmin() ? '/api/admin/posts?offset=0' : '/api/my/posts?offset=0');
  state.posts = data.posts || [];
  state.stats ||= {};
  state.postTotal=data.total??state.posts.length;
  if (isAdmin()) state.stats.posts = state.postTotal;
  renderPosts();
  renderStats();
}

function setupPosts() {
  const form = $('#postForm');
  if (!form) return;
  const key = 'journal.draft.' + state.user.id;
  const submit = form.querySelector('[type=submit]');
  const cancel = $('#cancelPost');
  const pictures = composePictures(form,state.user.id);
  let draft = {};
  try { draft = JSON.parse(sessionStorage.getItem(key)) || {}; } catch {}
  function updateInfo() {
    const editing = Boolean(form.dataset.editing);
    cancel.hidden = !editing;
    $('#length').textContent = form.elements.body.value.length + ' / 20000';
    $('#draftInfo').textContent = editing ? '编辑中，保存后生效' : '新稿仅暂存于此标签页';
  }
  function restore() {
    resetPostForm();
    pictures.load();
    for (const [name,value] of Object.entries(draft)) {
      if (['title','body','tags'].includes(name)) form.elements[name].value = value;
      if (['pinned','visible'].includes(name)) form.elements[name].checked = Boolean(value);
    }
    updateInfo();
  }
  restore();
  form.addEventListener('input', () => {
    updateInfo();
    if (form.dataset.editing) return;
    for (const name of ['title','body','tags']) draft[name] = form.elements[name].value;
    for (const name of ['pinned','visible']) draft[name] = form.elements[name].checked;
    try { sessionStorage.setItem(key, JSON.stringify(draft)); }
    catch { $('#draftInfo').textContent = '浏览器限制存储，刷新会丢失新稿'; }
  });
  cancel.onclick = restore;
  $('#previewPost').onclick = () => {
    $('#previewTitle').textContent = form.elements.title.value.trim() || '未命名帖子';
    PostContent.render($('#preview .post-body'),form.elements.body.value.trim() || (pictures.items().length?'':'尚未填写正文'),pictures.items());
    $('#preview').showModal();
  };
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const fd = new FormData(form);
    const payload = {
      title: String(fd.get('title') || '').trim(),
      body: String(fd.get('body') || '').trim(),
      tags: String(fd.get('tags') || '').split(/[,，、]/).map((s) => s.trim()).filter(Boolean),
    };
    if (isAdmin()) {
      payload.pinned = fd.get('pinned') === 'on';
      payload.visible = fd.get('visible') === 'on';
    }
    if (payload.title.length < 2) return setMsg('postMsg', '标题至少 2 个字符。');
    if (!payload.body && !pictures.items().length) return setMsg('postMsg', '请填写正文或添加图片。');
    if (submit.disabled) return;
    const editing = form.dataset.editing;
    submit.disabled = true;
    form.inert = true;
    try {
      if (editing) {
        await api('/api/posts/' + encodeURIComponent(editing), { method: 'PATCH', body: pictures.payload(payload) });
        toast('帖子已保存');
      } else {
        await api('/api/posts', { method: 'POST', body: pictures.payload(payload) });
        draft = {};
        pictures.clear();
        try { sessionStorage.removeItem(key); } catch {}
        toast(payload.visible === false ? '帖子已保存为隐藏' : '帖子已发布');
      }
      restore();
      await reloadPosts().catch(() => toast('帖子已保存，刷新页面可查看列表', false));
    } catch (err) {
      setMsg('postMsg', err.message || '发布失败');
    } finally {
      form.inert = false;
      submit.disabled = false;
    }
  });
  const list = $('#postList');
  if (!list) return;
  list.addEventListener('click', async (e) => {
    if (submit.disabled) return;
    const btn = e.target.closest('[data-post-action]');
    if (!btn) return;
    const item = btn.closest('.journal-admin-item');
    const post = state.posts.find((p) => p.id === item.dataset.postId);
    if (!post) return;
    const action = btn.dataset.postAction;
    try {
      if (action === 'edit') {
        if (form.dataset.editing && !await decide('放弃正在编辑的修改？')) return;
        form.elements.title.value = post.title || '';
        form.elements.body.value = post.body || '';
        form.elements.tags.value = (post.tags || []).join(', ');
        if (form.elements.pinned) form.elements.pinned.checked = Boolean(post.pinned);
        if (form.elements.visible) form.elements.visible.checked = post.visible !== false;
        form.dataset.editing = post.id;
        pictures.load(post.images || []);
        updateInfo();
        const submitLabel = form.querySelector('.studio-submit span');
        if (submitLabel) submitLabel.textContent = '保存修改';
        form.scrollIntoView({ behavior: 'smooth', block: 'center' });
        form.elements.title.focus({ preventScroll: true });
        return;
      }
      if (action === 'delete') {
        if (!await decide('确定删除帖子《' + post.title + '》？')) return;
        await api('/api/posts/' + encodeURIComponent(post.id), { method: 'DELETE' });
        if (form.dataset.editing === post.id) restore();
        toast('帖子已删除');
      } else if (action === 'pin' && isAdmin()) {
        await api('/api/posts/' + encodeURIComponent(post.id), { method: 'PATCH', body: JSON.stringify({ pinned: !post.pinned }) });
        toast('已更新置顶');
      } else if (action === 'visible' && isAdmin()) {
        await api('/api/posts/' + encodeURIComponent(post.id), { method: 'PATCH', body: JSON.stringify({ visible: post.visible === false }) });
        toast('已更新公开状态');
      }
      await reloadPosts();
    } catch (err) {
      toast(err.message || '操作失败', false);
    }
  });
}

function setupArchive() {
  function turnPage(delta) {
    state.page += delta;
    renderList();
    $('#archive').scrollIntoView({ block: 'start', behavior: 'instant' });
    $('#archiveSearch').focus({ preventScroll: true });
  }
  $('#prevWorks').onclick = () => turnPage(-1);
  $('#nextWorks').onclick = () => turnPage(1);
  const tabs = $('#archiveTabs');
  if (!tabs) return;
  tabs.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-tab]');
    if (!btn) return;
    if (btn.hidden || (!isAdmin() && !['mine','hidden'].includes(btn.dataset.tab))) return;
    state.tab = btn.dataset.tab;
    state.page = 0;
    renderList();
  });
  let t;
  $('#archiveSearch').addEventListener('input', (e) => {
    clearTimeout(t);
    t = setTimeout(() => { state.query = e.target.value.trim(); state.page = 0; renderList(); }, 100);
  });
  $('#archiveList').addEventListener('click', async (e) => {
    const btn = e.target.closest('[data-action]');
    if (!btn) return;
    const row = btn.closest('.work-row');
    const work = state.works.find((w) => w.id === row.dataset.id);
    if (!work) return;
    const action = btn.dataset.action;
    try {
      if (!isAdmin()) {
        if (action !== 'withdraw' || work.authorId !== state.user.id || !['pending','rejected'].includes(work.status)) return;
        if (!await decide('确认移除《' + work.title + '》？投稿文件也会一并删除。')) return;
        await api('/api/my/works/' + encodeURIComponent(work.id), { method: 'DELETE' });
        toast('投稿已移除');
        await loadUser();
        return;
      }
      if (action === 'delete') {
        if (!await decide('确定删除《' + work.title + '》？封面、作品包与在线演示都会一起删除，无法撤销。')) return;
        await api('/api/admin/works/' + encodeURIComponent(work.id), { method: 'DELETE' });
        toast('已删除'); await loadAdmin();
      } else if (action === 'featured') {
        await api('/api/admin/works/' + encodeURIComponent(work.id), { method: 'PATCH', body: JSON.stringify({ featured: !work.featured }) });
        toast('已更新精选状态'); await loadAdmin();
      } else if (action === 'visible') {
        await api('/api/admin/works/' + encodeURIComponent(work.id), { method: 'PATCH', body: JSON.stringify({ visible: work.visible === false }) });
        toast('已更新公开状态'); await loadAdmin();
      } else if (action === 'edit') {
        openEdit((await api('/api/admin/works/'+encodeURIComponent(work.id))).work);
      }
    } catch (err) { toast(err.message || '操作失败', false); }
  });
}

function openEdit(work) {
  state.editing = work.id;
  const form = $('#editForm');
  form.elements.title.value = work.title || '';
  form.elements.subtitle.value = work.subtitle || '';
  form.elements.category.value = work.category || 'art';
  form.elements.category.dispatchEvent(new Event('change'));
  form.elements.accent.value = /^#[0-9a-f]{6}$/i.test(work.accent || '') ? work.accent : '#ff4a1c';
  form.elements.tagline.value = work.tagline || '';
  form.elements.description.value = work.description || '';
  form.elements.tags.value = (work.tags || []).join(', ');
  form.elements.tech.value = (work.tech || []).join(', ');
  form.elements.featured.checked = Boolean(work.featured);
  form.elements.visible.checked = work.visible !== false;
  setMsg('editMsg', '');
  $('#editModal').classList.add('is-open');
  $('#editModal').setAttribute('aria-hidden', 'false');
  form.elements.title.focus({ preventScroll: true });
}
function closeEdit() {
  $('#editModal').classList.remove('is-open');
  $('#editModal').setAttribute('aria-hidden', 'true');
  state.editing = null;
}
function setupEdit() {
  $$('[data-edit-close]').forEach((el) => el.addEventListener('click', closeEdit));
  addEventListener('keydown', (e) => { if (e.key === 'Escape') closeEdit(); });
  const form = $('#editForm');
  if (!form) return;
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (!state.editing) return;
    const split = (v) => String(v || '').split(/[,，、]/).map((s) => s.trim()).filter(Boolean);
    const payload = {
      title: form.elements.title.value.trim(),
      subtitle: form.elements.subtitle.value.trim(),
      category: form.elements.category.value,
      accent: form.elements.accent.value,
      tagline: form.elements.tagline.value.trim(),
      description: form.elements.description.value.trim(),
      tags: split(form.elements.tags.value),
      tech: split(form.elements.tech.value),
      featured: form.elements.featured.checked,
      visible: form.elements.visible.checked,
    };
    try {
      await api('/api/admin/works/' + encodeURIComponent(state.editing), { method: 'PATCH', body: JSON.stringify(payload) });
      closeEdit(); toast('已保存'); await loadAdmin();
    } catch (err) { setMsg('editMsg', err.message || '保存失败'); }
  });
}

function renderOperations(stats) {
  const o=stats.operations;
  if(!o) return;
  const measures=[
    ['页面访问',o.pages],['请求次数',o.requests],['服务错误',o.errors],['接口 P95',o.p95+' ms'],
    ['内存占用',fmtBytes(o.rss)],['磁盘可用',stats.storageFreeLabel||'未知'],['大厅在线',o.online||0],['语音房成员',o.voice||0],
    ['内存峰值',fmtBytes(o.peakRss)],['脚本堆占用',fmtBytes(o.heapUsed)],['作品上传中',o.uploads.active],['配图排队中',o.images.encoding.waiting],
    ['待审核',stats.pending],['待恢复任务',o.unfinished],['临时文件清理',o.cleaned+' 个'],['上传预留',fmtBytes(o.reserved)]
  ];
  $('#measurements').innerHTML=measures.map(([k,v])=>'<div><dt>'+esc(k)+'</dt><dd>'+esc(String(v))+'</dd></div>').join('');
  $('#opsNote').textContent='本次运行 '+Math.floor(o.uptime/60)+' 分钟 · 转发语音 '+(o.relayed||0)+' 人 · P95 取最近 512 次接口请求 · 数据库备份 '+(o.lastBackup?.slice(8,18)||'等待完成')+(o.lastError?' · 维护出现异常，请查看服务日志':'');
  if(o.trend?.length) {
    const first=o.trend[0],last=o.trend.at(-1);
    const blocks='▁▂▃▄▅▆▇█';
    const graph=field=>{
      const vals=o.trend.map(r=>r[field]);
      const min=Math.min(...vals),range=Math.max(...vals)-min||1;
      return vals.filter((_,i)=>i%Math.ceil(vals.length/24)===0)
        .map(v=>blocks[Math.round(7*(v-min)/range)]).join('');
    };
    const denied=o.trend.reduce((n,r)=>n+r.denied,o.blocked);
    const note=$('#opsNote');
    note.append(document.createElement('br'), '近 '+Math.max(1,Math.round((last.at-first.at)/60000))+' 分钟 · CPU '+o.cpu+'% · 拦截 '+denied+' 次');
    note.title=['CPU '+graph('cpu'),'内存 '+graph('rss'),'磁盘可用 '+graph('free'),'接口 P95 '+graph('p95'),
      '服务错误 '+graph('failed'),'异常请求 '+graph('denied')].join('\n');
  }
  const labels={remove:'移出语音房间',approve:'通过投稿',reject:'拒绝投稿',preview:'试玩待审作品',bulletin:'更新公告',submissions:'提交作品',password:'修改密码',logout:'退出登录'};
  $('#auditTrail').innerHTML=o.history.map(h=>{
    const [method,route]=h.action.split(' ');
    const label=labels[route.split('/').pop()]||({POST:'新增',DELETE:'删除',PATCH:'修改',PUT:'更新'}[method]||method)+(route.includes('posts')?'帖子':route.includes('users')?'用户':'作品');
    return '<li><time>'+esc(new Date(h.at).toLocaleString('zh-CN',{hour12:false}))+'</time><b>'+esc(h.actor)+'</b><span>'+esc(label)+'</span><span>'+esc(h.target)+'</span><span>'+(h.status<400?'成功':'失败 '+h.status)+'</span></li>';
  }).join('')||'<li>暂时没有操作记录</li>';
}
function renderReview() {
  const list = $('#reviewList');
  if (!list) return;
  const pending = state.works.filter((w) => w.status === 'pending');
  const count = $('#reviewCount');
  if (count) count.textContent = pending.length + ' 件待处理';
  if (!pending.length) {
    list.innerHTML = '<div class="review-empty">没有待审核的投稿。新投稿会出现在这里。</div>';
    return;
  }
  list.innerHTML = pending.map((w) => {
    const url='/api/admin/works/'+encodeURIComponent(w.id)+'/preview/';
    const cover=w.stagingCover?'<a href="'+url+'cover" target="_blank" rel="noopener"><img src="'+url+'cover" alt="查看投稿封面"></a>':'<span class="dropzone-icon">▧</span>';
    const tools=w.stagingDownloadPath?'<div class="inspect"><a download href="'+url+'package">下载 '+esc(fmtBytes(w.downloadSize))+'</a><button data-review="files">文件清单</button>'+(w.stagingDemoPath?'<button data-review="play">隔离试玩</button>':'')+'</div><div class="manifest" hidden></div>':'';
    return '<article class="review-card" data-work-id="' + esc(w.id) + '">' +
      '<div class="review-cover">' + cover + '</div>' +
      '<div class="review-main"><div class="review-meta"><span>' + esc(w.authorName || '') + '</span><span>' + esc(String(w.submittedAt || w.createdAt || '').slice(0, 10)) + '</span><span>' + esc(w.categoryName || '') + '</span></div>' +
      '<h3>' + esc(w.title) + '</h3>' +
      '<p>'+esc(w.tagline || w.subtitle || '')+'</p><p>'+esc(w.description||'')+'</p>'+tools+'</div>' +
      '<div class="review-actions">' +
        '<button type="button" data-review="approve" class="is-on">通过并公开</button>' +
        '<button type="button" data-review="reject" class="danger">拒绝</button>' +
      '</div>' +
    '</article>';
  }).join('');
}

function setupReview() {
  const list = $('#reviewList');
  if (!list) return;
  list.addEventListener('click', async (e) => {
    const btn = e.target.closest('[data-review]');
    if (!btn) return;
    const card = btn.closest('.review-card');
    const id = card?.dataset.workId;
    if (!id) return;
    const action = btn.dataset.review;
    if (card.getAttribute('aria-busy') === 'true') return;
    const buttons = card.querySelectorAll('button');
    card.setAttribute('aria-busy','true');
    buttons.forEach(b => b.disabled = true);
    try {
      const base='/api/admin/works/'+encodeURIComponent(id)+'/preview';
      if(action==='files'){
        const area=$('.manifest',card);
        if(!area.hidden){area.hidden=true;return;}
        const data=await api(base+'/files');
        area.textContent='共 '+data.count+' 个文件 · 解压后 '+fmtBytes(data.bytes)+(data.count>100?' · 显示前 100 个':'')+'\n'+data.files.map(f=>f.name+' · '+fmtBytes(f.size)).join('\n');
        area.hidden=false;
        return;
      }
      if(action==='play'){
        const frame=$('iframe',card);
        if(frame){frame.remove();btn.textContent='隔离试玩';return;}
        const {url}=await api(base,{method:'POST',body:'{}'});
        const viewer=document.createElement('iframe');
        viewer.sandbox='allow-scripts';
        viewer.referrerPolicy='no-referrer';
        viewer.title='待审核作品 · 预览有效期十分钟';
        viewer.src=url;
        $('.review-main',card).append(viewer);
        btn.textContent='关闭试玩';
        return;
      }
      if (action === 'approve') {
        if (!await decide('通过后作品会出现在作品页，并开放可用的下载和试玩。确定通过？')) return;
        await api('/api/admin/works/' + encodeURIComponent(id) + '/approve', { method: 'POST', body: JSON.stringify({}) });
        toast('已通过并公开');
      } else {
        const note = await decide('投稿者可以看到这条意见。', true);
        if (note === null) return;
        await api('/api/admin/works/' + encodeURIComponent(id) + '/reject', { method: 'POST', body: JSON.stringify({ note }) });
        toast('已拒绝');
      }
      await loadAdmin();
    } catch (err) { toast(err.message || '操作失败', false); }
    finally {
      card.removeAttribute('aria-busy');
      buttons.forEach(b => b.disabled = false);
    }
  });
}

function resetSubPreviews() {
  const c = $('#subCoverPreview'); if (c) c.innerHTML = '<span class="dropzone-icon">▧</span>';
  const p = $('#subPackagePreview'); if (p) p.innerHTML = '<span class="dropzone-icon">ZIP</span>';
}

function setupSubmission() {
  setupDropzone('subCoverDrop', 'subCoverInput', 12, (file) => {
    const url = URL.createObjectURL(file);
    $('#subCoverPreview').innerHTML = '<img src="' + url + '" alt="封面预览" />';
  });
  setupDropzone('subPackageDrop', 'subPackageInput', 600, (file) => {
    $('#subPackagePreview').innerHTML = '<span class="dropzone-icon">' + esc(file.name.length > 18 ? file.name.slice(0, 16) + '…' : file.name) + '<br />' + fmtBytes(file.size) + '</span>';
  });
  const form = $('#submissionForm');
  if (!form) return;
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const fd = new FormData(form);
    const title = String(fd.get('title') || '').trim();
    if (title.length < 2) return setMsg('subMsg', '请填写作品标题（至少 2 个字符）。');
    if (!fd.get('cover')?.size && !fd.get('package')?.size && !String(fd.get('description') || '').trim() && !String(fd.get('tagline') || '').trim()) {
      return setMsg('subMsg', '请至少上传封面、作品包，或填写介绍。');
    }
    const btn = $('#subSubmit');
    btn.disabled = true;
    setMsg('subMsg', '正在上传…');
    try {
      await sendWork('/api/submissions',fd,p=>setMsg('subMsg','正在上传 '+p+'%'));
      form.reset();
      resetSubPreviews();
      setMsg('subMsg', '已提交审核，管理员通过后会公开。', true);
      toast('已提交审核');
      await loadUser();
    } catch (err) {
      setMsg('subMsg', err.message || '提交失败');
      toast(err.message || '提交失败', false);
    } finally {
      btn.disabled = false;
    }
  });
}

function setupPassword() {
  const form = $('#passwordForm');
  if (!form) return;
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const currentPassword = form.elements.currentPassword.value;
    const newPassword = form.elements.newPassword.value;
    if (newPassword.length < 8) return setMsg('passwordMsg', '新密码至少需要 8 位。');
    try {
      const data = await api('/api/account/password', { method: 'POST', body: JSON.stringify({ currentPassword, newPassword }) });
      state.csrf = data.csrf;
      form.reset();
      setMsg('passwordMsg', '密码已更新，其他设备上的会话已失效。', true);
      toast('密码已更新');
    } catch (err) { setMsg('passwordMsg', err.message || '密码更新失败'); }
  });
}

let booted = false;
async function boot() {
  if (booted || window.__dashboardBooting) return;
  booted = true;
  window.__dashboardBooting = true;
  let session = null;
  for (let attempt = 0; attempt < 4 && !session; attempt++) {
    try {
      const res = await fetch('/api/session', { headers: { accept: 'application/json' }, credentials: 'same-origin', cache: 'no-store' });
      if (res.ok) {
        const data = await res.json();
        if (data.authenticated) session = data;
      }
    } catch (err) { console.warn('[dashboard] session fetch failed', err && err.message); }
    if (!session) await new Promise((resolve) => setTimeout(resolve, 500));
  }
  if (!session) { location.replace('/login?t=' + Date.now()); return; }
  state.csrf = session.csrf;
  state.user = session.user;
  state.role = session.user?.role === 'admin' ? 'admin' : 'user';
  document.body.classList.add('role-' + state.role);

  $$('[data-admin-only]').forEach((el) => { el.hidden = !isAdmin(); });
  $$('[data-user-only]').forEach((el) => { el.hidden = isAdmin(); });
  const greetingName = $('#greetingName'); if (greetingName) greetingName.textContent = state.user.username;
  const accountName = $('#accountName'); if (accountName) accountName.textContent = state.user.username;
  const accountRole = $('#accountRole'); if (accountRole) accountRole.textContent = isAdmin() ? '管理员' : '注册用户';
  const avatar = $('#accountAvatar'); if (avatar) avatar.textContent = String(state.user.username || 'U').slice(0, 1).toUpperCase();
  const hint = $('#journalHint'); if (hint) hint.textContent = isAdmin() ? '可置顶或隐藏帖子' : '发布后立即公开';

  setupPosts();
  setupPassword();
  const logout = $('#logoutBtn');
  if (logout) logout.addEventListener('click', async () => {
    try { await api('/api/logout', { method: 'POST' }); } catch {}
    location.replace('/');
  });

  setupArchive();
  if (isAdmin()) {
    setupUpload();
    setupEdit();
    setupReview();
    $('#reloadStats').onclick=async e=>{
      const button=e.currentTarget;
      button.disabled=true;
      try {state.stats=await api('/api/admin/stats');renderStats();renderOperations(state.stats);toast('运行概况已更新');}
      catch(err){toast(err.message,false);}
      finally{button.disabled=false;}
    };
    const form = $('#noticeForm');
    const field = form.elements.notice;
    const save = form.querySelector('button');
    api('/api/bulletin').then(({text}) => {
      field.value = text;
      field.disabled = save.disabled = false;
    }).catch(() => toast('公告加载失败，请刷新重试',false));
    form.onsubmit = async event => {
      event.preventDefault();
      save.disabled = true;
      try {
        await api('/api/admin/bulletin',{method:'PUT',body:JSON.stringify({text:field.value})});
        toast('首页公告已更新');
      } catch (e) { toast(e.message,false); }
      finally { save.disabled = false; }
    };
  } else {
    setupSubmission();
    state.tab = 'mine';
    $('#archive').after($('.work-area'));
    $('#archiveSearch').placeholder = '搜索作品或标签';
  }
  try {
    if (isAdmin()) await loadAdmin();
    else await loadUser();
    if (location.hash === '#mine') history.replaceState(null, '', '#archive');
    if (location.hash === '#submit' && isAdmin()) history.replaceState(null, '', '#upload');
    setupJump();
  } catch (err) {
    console.error('dashboard load failed', err);
    toast(err.message || '加载失败', false);
  }
}

if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
else boot();
addEventListener('load', () => { if (!booted) boot(); });
})();
