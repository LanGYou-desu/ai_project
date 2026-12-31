'use strict';
const $ = selector => document.querySelector(selector);
const esc = value => String(value ?? '').replace(/[&<>"']/g, ch => ({
  '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;'
})[ch]);
const paths = {
  mark:'M5 4Q5 3 6 3H18Q19 3 19 4V21L12 16L5 21Z',
  play:'M6 4V20L20 12Z', up:'M5 19L19 5M6 5H19V18',
  left:'M20 12H4M11 5L4 12L11 19', right:'M4 12H20M13 5L20 12L13 19',
  search:'M17 10A7 7 0 1 1 3 10A7 7 0 1 1 17 10M15 15L21 21',
  grid:'M3 3H10V10H3ZM14 3H21V10H14ZM3 14H10V21H3ZM14 14H21V21H14Z',
  list:'M3 5H21M3 12H21M3 19H21', close:'M5 5L19 19M5 19L19 5',
  dice:'M6 3H18Q21 3 21 6V18Q21 21 18 21H6Q3 21 3 18V6Q3 3 6 3M8 8H8.4M12 12H12.4M16 16H16.4'
};
const icon = key => `<svg aria-hidden="true" viewBox="0 0 24 24"><path d="${paths[key]}"/></svg>`;
document.querySelectorAll('[data-icon]').forEach(el => el.innerHTML = icon(el.dataset.icon));

function url(value) {
  if (!value) return '';
  try {
    const link = new URL(value, location.origin);
    if (['localhost','127.0.0.1'].includes(location.hostname) && link.hostname === location.hostname && link.protocol === location.protocol) return esc(link.href);
    if ([location.origin, 'https://play.langyousaikyo.top'].includes(link.origin)) return esc(link.href);
  } catch {}
  return '';
}
const editionArt = new Set(['rainMart', 'aetherGarden', 'stillwater', 'lumenBay', 'hoshifuruHakoniwa']);
function todayKey() {
  try {
    return new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Shanghai', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date());
  } catch {
    return new Date().toISOString().slice(0, 10);
  }
}
function hashSeed(text) {
  let h = 2166136261;
  for (let i = 0; i < text.length; i++) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}
function dailyShuffle(list, salt) {
  const day = todayKey();
  return list.slice().sort((a, b) => hashSeed(day + '|' + salt + '|' + a.id) - hashSeed(day + '|' + salt + '|' + b.id));
}
function eligibleForFeature(work) {
  return Boolean(work && url(work.cover) && url(work.demoUrl));
}
function byNewestFeatured(a, b) {
  const timeDiff = String(b.updatedAt || b.createdAt || '').localeCompare(String(a.updatedAt || a.createdAt || ''));
  if (timeDiff) return timeDiff;
  return (Number(b.order) || 0) - (Number(a.order) || 0);
}
function pickDailyWorks(list, count, salt) {
  const pool = list.filter(eligibleForFeature);
  const picked = [];
  const seen = new Set();
  const take = (items) => {
    for (const item of items) {
      if (picked.length >= count) break;
      if (seen.has(item.id)) continue;
      seen.add(item.id);
      picked.push(item);
    }
  };
  // Selected featured works first, sorted newest-first; remaining slots rotate daily from all eligible works.
  take(pool.filter(w => w.featured).sort(byNewestFeatured));
  if (picked.length < count) take(dailyShuffle(pool, salt));
  return picked;
}
function workLabels(work) {
  const useSubtitle = work.subtitle && !/[\u4e00-\u9fff]/.test(work.title);
  const primary = useSubtitle ? work.subtitle : work.title;
  const secondary = useSubtitle ? work.title : (work.subtitle || work.tagline || '');
  return [primary, secondary];
}
function illustration(work, width) {
  if (!editionArt.has(work.id)) return width && url(work.coverSmall) ? work.coverSmall : work.cover;
  return '/assets/editions/' + work.id + (width ? '-' + width : '') + '.webp';
}
const motion = matchMedia('(prefers-reduced-motion: reduce)');
let featured = [], current = 0;
let frame = 0;

async function displayImage(work, label) {
  const request = ++frame;
  const old = $('#scene');
  const src = illustration(work);
  if (old.getAttribute('src') === src && (!old.complete || old.naturalWidth)) return;
  const image = new Image();
  image.alt = label + (src === work.cover ? '' : ' · 封面插画');
  image.fetchPriority = 'high';
  if (editionArt.has(work.id)) {
    image.sizes = '100vw';
    image.srcset = illustration(work,800) + ' 800w, ' + src + (work.id === 'rainMart' ? ' 1922w' : ' 1921w');
  }
  image.src = src;
  try { await image.decode(); }
  catch {
    if (request !== frame) return;
    image.removeAttribute('srcset');
    image.src = work.cover;
    image.alt = label;
    try { await image.decode(); } catch { return; }
  }
  if (request !== frame) return;
  old.removeAttribute('id');
  image.id = 'scene';
  $('#backdrop').append(image);
  if (!motion.matches) {
    await image.animate([{opacity:0},{opacity:1}],{duration:650,easing:'ease-out'}).finished;
  }
  old.remove();
}

function show(index) {
  if (!featured.length) return;
  const previous = current;
  current = (index + featured.length) % featured.length;
  const w = featured[current];
  const [primary, secondary] = workLabels(w);
  $('#subtitle').textContent = primary;
  $('#english').textContent = w.subtitle ? (w.title === primary ? '' : w.title) : '';
  $('h1').classList.toggle('long', primary.length > 6);
  $('#type').textContent = w.categoryCn;
  $('#intro').textContent = w.tagline || secondary || '';
  $('#play').href = w.demoUrl;
  $('#detail').href = '#work/' + encodeURIComponent(w.id);
  if (!$('#featured').hidden) displayImage(w, primary);
  if (previous !== current && !motion.matches) {
    $('.feature').animate([{opacity:0,transform:'translateY(10px)'},{opacity:1,transform:'none'}],{duration:480,easing:'ease-out'});
  }
  $('#number').textContent = String(current+1).padStart(2,'0');
  $('#total').textContent = String(featured.length).padStart(2,'0');
  $('progress').max = featured.length;
  $('progress').value = current+1;
  Array.from($('#strip').children).forEach((el,i) => el.setAttribute('aria-pressed', i===current));
}
function setupStage() {
  featured = pickDailyWorks(works, 6, 'stage');
  $('#strip').innerHTML = featured.map(w =>
    `<button aria-label="${esc(w.title)}"><img loading="lazy" fetchpriority="low" src="${url(illustration(w,216))}" alt=""></button>`).join('');
  Array.from($('#strip').children).forEach((el,i) => el.onclick = () => show(i));
  $('#prev').onclick = () => show(current-1);
  $('#next').onclick = () => show(current+1);
  let start, startY;
  $('.stage').ontouchstart = e => { start = e.touches[0].clientX; startY = e.touches[0].clientY; };
  $('.stage').ontouchend = e => {
    const delta = start - e.changedTouches[0].clientX;
    if (Math.abs(delta)>55 && Math.abs(delta)>Math.abs(startY - e.changedTouches[0].clientY)) show(current + Math.sign(delta));
  };
  $('.stage').addEventListener('keydown', event => {
    if (event.key === 'ArrowLeft') show(current-1);
    if (event.key === 'ArrowRight') show(current+1);
  });
  show(0);
}

let works, posts, results = [], limit = 6, stageReady=false;
const query = new URLSearchParams(location.search);
const saved = new Set();
try {
  for (const id of JSON.parse(localStorage.getItem('archive.saved') || '[]')) saved.add(id);
} catch {}
let category = query.get('category') || '';
let section = query.get('section') || '';
let onlySaved = query.get('saved') === '1';
let compact = query.get('view') === 'list';
$('#search').value = query.get('q') || '';
$('#sort').value = ['name','new'].includes(query.get('sort')) ? query.get('sort') : 'default';

function syncQuery() {
  const link = new URL(location.href);
  const params = { category, section, saved:onlySaved ? '1' : '', q:$('#search').value.trim(),
    view:compact ? 'list' : '', sort:$('#sort').value === 'default' ? '' : $('#sort').value };
  for (const [key,value] of Object.entries(params)) {
    if (value) link.searchParams.set(key,value);
    else link.searchParams.delete(key);
  }
  history.replaceState(history.state,'',link);
}
function art(w, original = false, large = false) {
  const src = original ? w.preview : w.cover;
  if (!url(src)) return '<div class="type-art">'+esc(w.title)+'</div>';
  const responsive = !large && url(w.coverSmall)
    ? ' srcset="'+url(w.coverSmall)+' 416w, '+url(src)+' 832w" sizes="auto, (max-width: 380px) 90vw, (max-width: 950px) 45vw, 320px"' : '';
  return '<img loading="'+(large?'eager':'lazy')+'" decoding="async" src="'+url(src)+'"'+responsive+' alt="">';
}
function bookmark(w) {
  return `<button class="save" aria-label="收藏 ${esc(w.title)}" title="本机收藏" data-save="${esc(w.id)}" aria-pressed="${saved.has(w.id)}">${icon('mark')}</button>`;
}
function card(w) {
  const [name, secondary] = workLabels(w);
  return `<div class="card">
    <a href="#work/${encodeURIComponent(w.id)}">
      <div class="art${w.coverSmall ? ' illustrated' : ''}">${art(w)}<i aria-hidden="true">${icon('up')}</i></div>
      <div class="caption"><small>${esc(w.categoryCn)} · ${w.demoUrl ? '在线体验' : w.downloadUrl ? '下载' : '欣赏'}</small>
      <h3>${esc(name)}</h3><p>${esc(secondary)}</p></div>
    </a>${bookmark(w)}</div>`;
}
const cards = new Map();
const reveal = new IntersectionObserver(entries => {
  let delay = 0;
  for (const {target,isIntersecting} of entries) {
    if (!isIntersecting) continue;
    reveal.unobserve(target);
    if (!motion.matches) {
      target.firstElementChild.animate([{opacity:0,transform:'translateY(18px)'},{opacity:1,transform:'none'}],
        {duration:530,delay,fill:'backwards',easing:'cubic-bezier(.2,.72,.22,1)'});
      delay = Math.min(150,delay+42);
    }
  }
},{rootMargin:'60px'});

function arrange() {
  const gallery = $('#gallery');
  const before = new Map();
  if (!motion.matches) {
    for (const node of gallery.children) before.set(node,node.getBoundingClientRect());
  }
  gallery.classList.toggle('compact',compact);
  if (!results.length) {
    gallery.innerHTML = `<p class="empty">${onlySaved ? '这里没有匹配的收藏。点击作品上的书签，即可收藏到本机。' : '没有找到匹配的作品。'} <button id="clear">清除筛选</button></p>`;
    return;
  }
  const nodes = results.map(w => {
    if (!cards.has(w.id)) {
      const template = document.createElement('template');
      template.innerHTML = card(w);
      const node = template.content.firstElementChild;
      cards.set(w.id,node);
      reveal.observe(node);
    }
    const node = cards.get(w.id);
    node.querySelector('.save').setAttribute('aria-pressed',saved.has(w.id));
    return node;
  });
  if (gallery.children.length !== nodes.length || nodes.some((el,i)=>gallery.children[i]!==el)) {
    gallery.replaceChildren(...nodes);
  }
  if (motion.matches) return;
  for (const node of nodes) {
    const rect = node.getBoundingClientRect();
    const old = before.get(node);
    if (rect.bottom < 0 || rect.top > innerHeight) continue;
    node.getAnimations().forEach(a=>a.cancel());
    if (!old || (rect.x === old.x && rect.y === old.y && rect.width === old.width)) continue;
    const start = old.width === rect.width && Math.abs(old.y-rect.y)<innerHeight ?
      {transform:`translate(${old.x-rect.x}px,${old.y-rect.y}px)`,opacity:.6} : {transform:'translateY(12px)',opacity:.3};
    node.animate([start,{transform:'none',opacity:1}],{duration:390,easing:'cubic-bezier(.24,.75,.25,1)'});
  }
}
// The search corpus and topic counts only change when the catalog changes.
const searchText = new Map();
const topicCounts = new Map();
function indexWorks() {
  searchText.clear();
  topicCounts.clear();
  for (const w of works) {
    searchText.set(w, [w.id,w.title,w.subtitle,w.tagline,w.description,w.categoryCn,w.section,w.authorName,w.tags,w.tech,w.edition].join(' ').toLowerCase());
    if (!w.section) continue;
    if (!topicCounts.has(w.category)) topicCounts.set(w.category, new Map());
    const counts = topicCounts.get(w.category);
    counts.set(w.section, (counts.get(w.section) || 0) + 1);
  }
}

function renderTopics() {
  const panel = $('#topics');
  const counts = topicCounts.get(category) || new Map();
  panel.hidden = !counts.size;
  if (!counts.has(section)) section = '';
  if (panel.dataset.category !== category) {
    panel.dataset.category = category;
    panel.innerHTML = [['',0], ...counts].map(([key,n]) =>
      `<button data-section="${esc(key)}">${esc(key || '全部主题')}${n ? '<small>'+n+'</small>' : ''}</button>`
    ).join('');
  }
  for (const btn of panel.children) btn.setAttribute('aria-pressed',btn.dataset.section === section);
}
$('#topics').onclick = e => {
  const btn = e.target.closest('button');
  if (!btn) return;
  section = section === btn.dataset.section ? '' : btn.dataset.section;
  render();
};
function render() {
  if (!works || document.body.dataset.page!=='works') return;
  if (!stageReady) { stageReady=true; setupStage(); }
  renderTopics();
  const hideStage = !featured.length || !!category || !!section || onlySaved || !!$('#search').value.trim();
  const stageWasHidden = $('#featured').hidden;
  $('#featured').hidden = hideStage;
  if (!hideStage && stageWasHidden && featured[current]) {
    const w = featured[current];
    const [primary] = workLabels(w);
    displayImage(w, primary);
  }
  const terms = $('#search').value.toLowerCase().trim().split(/\s+/);
  results = works.filter(w => {
    if (section && section !== w.section) return false;
    if (onlySaved && !saved.has(w.id) || category && category !== w.category) return false;
    const text = searchText.get(w);
    return terms.every(term => text.includes(term));
  });
  if ($('#sort').value === 'new') results.sort((a,b) =>
    String(b.createdAt || '').localeCompare(String(a.createdAt || '')) || b.order-a.order);
  if ($('#sort').value === 'name') results.sort((a,b) => a.title.localeCompare(b.title,'zh-CN'));
  $('#count').textContent = results.length === works.length ? works.length : results.length + ' / ' + works.length;
  $('#shelf b').textContent = works.filter(w => saved.has(w.id)).length || '';
  $('#shelf').classList.toggle('selected',onlySaved);
  $('#filters').querySelectorAll('[data-cat]').forEach(el =>
    el.setAttribute('aria-pressed',el.dataset.cat === category && (!!category || !onlySaved)));
  $('#saved').setAttribute('aria-pressed',onlySaved);
  $('#grid').setAttribute('aria-pressed',!compact);
  $('#list').setAttribute('aria-pressed',compact);
  $('#roam').disabled = !works.length;
  $('#random').disabled = !results.length;
  arrange();
  syncQuery();
}
function reset() {
  category = '';
  section = '';
  onlySaved = false;
  $('#search').value = '';
}
$('#filters').onclick = e => {
  const btn = e.target.closest('button');
  if (!btn) return;
  if (btn.id === 'saved') onlySaved = !onlySaved;
  else if (!btn.dataset.cat) reset();
  else { section = ''; category = category === btn.dataset.cat ? '' : btn.dataset.cat; }
  render();
};
$('#shelf').onclick = () => { reset(); onlySaved = true; render(); };
$('#search').addEventListener('input', e => { if (!e.isComposing) render(); });
$('#search').addEventListener('compositionend', render);
$('#sort').onchange = render;
$('#grid').onclick = () => { compact = false; render(); };
$('#list').onclick = () => { compact = true; render(); };
$('#random').onclick = $('#roam').onclick = e => {
  const pool = e.currentTarget.id === 'roam' ? works : results;
  if (pool?.length) location.hash = 'work/' + encodeURIComponent(pool[Math.floor(Math.random()*pool.length)].id);
};

document.addEventListener('keydown', e => {
  if (e.key === '/' && !e.ctrlKey && !e.metaKey && !dialog.open && !e.target.closest('input,textarea,select,[contenteditable]')) {
    e.preventDefault();
    const journal = document.body.dataset.page==='journal';
    location.hash = journal ? 'journal' : 'works';
    requestAnimationFrame(()=>$(journal?'#postSearch':'#search').focus());
  }
});
let timer;
function notify(msg) {
  const target = $(dialog.open ? '#feedback' : '#toast');
  clearTimeout(timer);
  $('#feedback').textContent = $('#toast').textContent = '';
  target.textContent = msg;
  timer = setTimeout(() => target.textContent = '',2500);
}
document.addEventListener('click', e => {
  if (e.target.id === 'clear') { reset(); render(); }
  const btn = e.target.closest('[data-save]');
  if (!btn) return;
  const id = btn.dataset.save;
  if (saved.has(id)) saved.delete(id); else saved.add(id);
  try {
    localStorage.setItem('archive.saved', JSON.stringify([...saved]));
    notify(saved.has(id) ? '已收藏到本机' : '已取消收藏');
  } catch { notify('浏览器限制存储，收藏仅在本页有效'); }
  btn.setAttribute('aria-pressed', saved.has(id));
  if (!motion.matches && saved.has(id)) btn.querySelector('svg').animate(
    [{transform:'scale(.8)'},{transform:'scale(1.35) rotate(-9deg)'},{transform:'none'}],{duration:340});
  const focused = document.activeElement === btn && !dialog.open;
  render();
  if (focused) (Array.from($('#gallery').querySelectorAll('.save')).find(b => b.dataset.save === id) || $('#saved')).focus({preventScroll:true});
});

const byline = post => esc(post.authorName || 'LanGYou') + ' · ' + esc((post.createdAt || '').slice(0,10));
let postMatches = [];
const postQuery = $('#postSearch');
postQuery.value = query.get('post') || '';
function onPostQuery() {
  const link = new URL(location.href);
  if (postQuery.value.trim()) link.searchParams.set('post',postQuery.value.trim());
  else link.searchParams.delete('post');
  history.replaceState(history.state,'',link);
  limit = 6;
  clearTimeout(postDebounce);
  postRequest++;
  postDebounce=setTimeout(()=>fetchFeed(),160);
}
postQuery.addEventListener('input', e => { if (!e.isComposing) onPostQuery(); });
postQuery.addEventListener('compositionend', onPostQuery);
const postSequence = () => document.body.dataset.page==='journal' ? postMatches : posts;
function renderPosts() {
  const words=postQuery.value.trim();
  $('#entries').textContent=words ? matchCount+' / '+postTotal : postTotal;
  $('#posts').innerHTML = postMatches.map(p =>
    `<a href="#journal/${encodeURIComponent(p.id)}"><small>${p.pinned ? '置顶 · ' : ''}${byline(p)}</small><span class="post-line">${p.images?.length ? '<img loading="lazy" alt="" src="'+esc(PostContent.source(p.images[0],true))+'">' : ''}<span><h3>${esc(p.title)}</h3><small>${esc([p.images?.length ? p.images.length+' 张图片':'',...(p.tags||[]).map(t=>'#'+t)].filter(Boolean).join('  '))}</small></span></span>${icon('up')}</a>`
  ).join('') || (words.length ? '<div class="empty">没有找到匹配的帖子。<button id="clearPostSearch">清空搜索</button></div>' : '还没有公开帖子。');
  if ($('#clearPostSearch')) $('#clearPostSearch').onclick = () => { postQuery.value=''; onPostQuery(); postQuery.focus(); };
  $('#more').hidden=postMatches.length>=matchCount;
}
$('#more').onclick = () => fetchFeed(true);

const dialog = $('dialog');
function step(direction) {
  const match = location.hash.match(/^#(work|journal)\/(.+)$/);
  if (!match || !dialog.open) return;
  const items = match[1] === 'work' ? (stageReady ? results : works) : postSequence();
  if (!items?.length) return;
  const index = items.findIndex(w=>encodeURIComponent(w.id)===match[2]);
  const target = items[index<0 ? 0 : (index+direction+items.length)%items.length];
  if (encodeURIComponent(target.id) === match[2]) return;
  history.replaceState(null,'','#'+match[1]+'/'+encodeURIComponent(target.id));
  openDetail();
  if (!motion.matches) $('article').animate(
    [{opacity:.3,transform:`translateX(${direction*18}px)`},{opacity:1,transform:'none'}],{duration:320,easing:'ease-out'});
}
dialog.addEventListener('keydown',e=>{
  if (e.altKey || e.ctrlKey || e.metaKey || e.shiftKey || e.target.matches('input,textarea,select')) return;
  if (['ArrowLeft','ArrowRight'].includes(e.key)) {
    e.preventDefault();
    step(e.key==='ArrowLeft' ? -1 : 1);
  }
});
$('#earlier').onclick = ()=>step(-1);
$('#later').onclick = ()=>step(1);
let detailSeq=0;
async function openDetail() {
  const ticket=++detailSeq;
  const match = location.hash.match(/^#(work|journal)\/(.+)$/);
  if (!match) { document.querySelector('.photo-viewer')?.close(); return dialog.close(); }
  const isWork = match[1] === 'work';
  const data = isWork ? works : posts;
  if (!data && isWork) return;
  let item = data?.find(entry => encodeURIComponent(entry.id) === match[2]);
  if(!isWork) {
    if(!/^[a-zA-Z0-9_-]+$/.test(match[2])) item=null;
    else try {item=(await get('posts/'+match[2])).post;}
    catch {item=null;}
    if(ticket!==detailSeq || location.hash!==match[0]) return;
  }
  const w = isWork && item;
  const sequence = isWork ? (stageReady ? results : works) : postSequence()||[];
  const position = sequence.findIndex(entry=>entry.id===item?.id);
  $('#pager').hidden = !item || !sequence.length || (sequence.length===1 && position===0);
  $('#position').textContent = position<0 ? '索引' : (position+1)+' / '+sequence.length;
  $('article').innerHTML = !item ? '<h2 id="modalTitle">内容不存在或已取消公开</h2>' : `
    ${w ? '<div class="cover">' + art(w,false,true) + '</div>' : ''}
    ${w && w.builtin && url(w.preview) ? '<button id="compare" aria-pressed="false">查看实机图</button>' : ''}
    <div class="reading"><small>${w ? esc([w.categoryCn,w.section,w.authorName,w.duration].filter(Boolean).join(' · ')) : byline(item)}</small>
    <h2 id="modalTitle">${esc(item.title)}</h2>
    ${w ? '<h3>'+esc(w.subtitle)+'</h3>' : ''}
    ${w && w.edition ? '<div class="edition">'+esc(w.edition)+'</div>' : ''}
    <div class="tags">${[...(item.tags || []),...(item.tech || [])].map(t => '<span>'+esc(t)+'</span>').join('')}</div>
    <p>${esc(w ? w.description || w.tagline : item.body)}</p>
    ${w?.packageFiles ? '<small class="package-info">ZIP 内含运行版（'+Number(w.packageFiles.run)+' 个文件）、源码与素材（'+Number(w.packageFiles.source)+' 个文件）、封面及校验清单。解压后请先阅读 START-HERE.txt。</small>' : ''}
    <div class="actions">
      ${w && url(w.demoUrl) ? `<a class="pill hot" href="${url(w.demoUrl)}" target="_blank" rel="noopener">进入作品 ${icon('up')}</a>` : ''}
      ${w ? (w.downloads || []).filter(d => url(d.url)).map(d => `<a class="pill" href="${url(d.url)}" download>${w.packageFiles ? '下载完整包' : esc(d.label)} ${esc(d.size)}</a>`).join('') + bookmark(w) : ''}
      <button id="copy">复制链接</button>
    </div></div>`;
  if (!isWork && item) PostContent.render($('article .reading'),item.body,item.images);
  if ($('#copy')) $('#copy').onclick = async () => {
    const shareUrl = item
      ? location.origin + '/' + (isWork ? 'work/' : 'post/') + encodeURIComponent(item.id)
      : location.origin + '/' + location.hash;
    try { await navigator.clipboard.writeText(shareUrl); notify('链接已复制'); }
    catch { notify('请复制浏览器地址栏中的链接'); }
  };
  if ($('#compare')) $('#compare').onclick = e=>{
    const original = e.target.getAttribute('aria-pressed')==='false';
    e.target.setAttribute('aria-pressed',original);
    e.target.textContent = original ? '查看插画' : '查看实机图';
    $('.cover').innerHTML = art(w,original,true);
  };
  if (!dialog.open) dialog.showModal();
  dialog.scrollTop = 0;
}
function dismiss() {
  dialog.close();
  history.replaceState(null,'',location.pathname + location.search + '#' + document.body.dataset.page);
}
dialog.oncancel = e => { e.preventDefault(); dismiss(); };
dialog.onclick = e => { if (e.target === dialog) dismiss(); };
$('#close').onclick = dismiss;
window.addEventListener('hashchange', openDetail);

const narrowSearch = matchMedia('(max-width: 390px)');
for (const [input, compact] of [[$('#search'),'搜索作品'],[$('#postSearch'),'搜索帖子']]) {
  const full = input.placeholder;
  const fit = () => { input.placeholder = narrowSearch.matches ? compact : full; };
  narrowSearch.addEventListener('change',fit);
  fit();
}

const cleanShare = location.pathname.match(/^\/(work|post)\/([^/]+)\/?$/);
if (cleanShare) {
  const hashTarget = '#' + (cleanShare[1] === 'work' ? 'work' : 'journal') + '/' + cleanShare[2];
  history.replaceState(history.state, '', '/' + location.search + hashTarget);
}

function routePage() {
  const hash = location.hash.slice(1);
  if (/^(work|journal)\//.test(hash) && document.body.dataset.page!=='boot') {
    if (hash.startsWith('work/')) loadCatalog();
    return;
  }
  const view = ['works','journal','lobby','about'].includes(hash) ? hash :
    (!hash && ['q','category','saved','view','sort'].some(key=>query.has(key)) ? 'works' : 'top');
  document.body.dataset.page = view;
  for (const link of document.querySelectorAll('#top nav a')) {
    if (link.hash === '#'+view) link.setAttribute('aria-current','page');
    else link.removeAttribute('aria-current');
  }
  window.scrollTo({top:0,behavior:'instant'});
  window.dispatchEvent(new Event('archive-page'));
}
window.addEventListener('hashchange',routePage);

async function get(path,signal) {
  const timeout=AbortSignal.timeout(14000);
  const response = await fetch('/api/' + path, {signal:signal ? AbortSignal.any([signal,timeout]) : timeout});
  if (!response.ok) throw new Error(path);
  return response.json();
}
async function loadData(key, container, apply) {
  try { apply(await get(key)); }
  catch (error) {
    console.error(error);
    const home = $(key==='works'?'#pickGrid':'#pickPosts');
    home.innerHTML = '<button>加载失败，点击重试</button>';
    home.querySelector('button').onclick = () => loadData(key,container,apply);
    container.innerHTML = '<p class="empty">暂时无法加载。<button>重新加载</button></p>';
    container.querySelector('button').onclick = () => loadData(key,container,apply);
  }
}

let catalogStarted=false,newsStarted=false;
function loadCatalog(){
  if(catalogStarted) return;
  catalogStarted=true;
  loadData('works',$('#gallery'), applyCatalog);
}
function applyCatalog(data) {
  // Prioritize featured submissions and featured works newest-first, preserving catalog order otherwise.
  const rank = w => w.featured ? 1 : 2;
  works = data.works.slice().sort((a,b) => rank(a)-rank(b) || (rank(a) < 2 ? byNewestFeatured(a, b) : 0));
  indexWorks();
  const categories = [{id:'',cn:'全部'},...data.categories];
  if (!categories.some(c => c.id === category)) category = '';
  $('#filters').innerHTML = categories.map(c => `<button data-cat="${esc(c.id)}">${esc(c.cn)}</button>`).join('') +
    `<button id="saved">${icon('mark')}收藏</button>`;
  $('#scene').onerror = event => {
    const currentWork = featured[current];
    if (url(currentWork?.cover) && event.target.src !== new URL(currentWork.cover, location.href).href) {
      event.target.onerror = null;
      event.target.removeAttribute('srcset');
      event.target.src = currentWork.cover;
    }
  };
  const homePicks = pickDailyWorks(works, 4, 'home');
  $('#pickGrid').innerHTML = homePicks.map(w => {
    const [name] = workLabels(w);
    return '<a href="#work/'+encodeURIComponent(w.id)+'"><div class="art">'+art(w)+'</div><h3>'+
      esc(name)+'</h3><small>'+esc(w.categoryCn)+'</small></a>';
  }).join('');
  $('#roam').disabled = !works.length;
  render();
  if (location.hash.startsWith('#work/')) openDetail();
}
window.addEventListener('archive-page',()=>{
  const view=document.body.dataset.page;
  if(view==='top' && !newsStarted){
    newsStarted=true;
    get('bulletin').then(data=>{ $('#news').textContent=data.text; }).catch(()=>{newsStarted=false;});
  }
  if(view==='works' || view==='top'){
    if(works && !stageReady) render();
    loadCatalog();
  }
});
routePage();
let feedController,postRequest=0,postDebounce,postTotal=0,matchCount=0;
async function fetchFeed(more=false) {
  const request=++postRequest;
  feedController?.abort();
  feedController=new AbortController();
  const q=document.body.dataset.page==='journal'?postQuery.value.trim().slice(0,160):'';
  const offset=more?postMatches.length:0;
  $('#more').disabled=true;
  try {
    const page=await get('posts?limit='+limit+'&offset='+offset+'&q='+encodeURIComponent(q),feedController.signal);
    if(request!==postRequest) return;
    const list=page.posts||[];
    const known=new Set(postMatches.map(p=>p.id));
    postMatches=more?[...postMatches,...list.filter(p=>!known.has(p.id))]:list;
    matchCount=page.matches??postMatches.length;
    postTotal=page.total??matchCount;
    if(!q && !more){
      posts=list;
      $('#pickPosts').innerHTML=posts.slice(0,5).map(p=>
        '<a href="#journal/'+encodeURIComponent(p.id)+'"><strong>'+esc(p.title)+'</strong><small>'+byline(p)+'</small></a>'
      ).join('')||'<p>还没有公开帖子。<a href="/publish/post">发布第一篇 →</a></p>';
    }
    posts??=[];
    renderPosts();
    if(location.hash.startsWith('#journal/')&&!dialog.open) openDetail();
  } catch {
    if(request!==postRequest) return;
    const box=document.body.dataset.page==='journal'?$('#posts'):$('#pickPosts');
    if(!posts || q || more) {
      const retry=document.createElement('button');
      retry.textContent='加载失败，点击重试';
      retry.onclick=()=>{retry.remove();fetchFeed(more);};
      box.append(retry);
    }
  } finally { if(request===postRequest) $('#more').disabled=false; }
}
function refreshPosts() {
  if(['journal','top'].includes(document.body.dataset.page) && !document.hidden) fetchFeed();
}
if(location.hash.startsWith('#journal/')) fetchFeed();
else refreshPosts();
window.addEventListener('hashchange',() => {
  if (!location.hash.includes('/')) refreshPosts();
});
window.addEventListener('pageshow',event => { if (event.persisted) refreshPosts(); });
document.addEventListener('visibilitychange',refreshPosts);
get('session').then(data => {
  if (data.authenticated) document.querySelectorAll('.account,[data-studio]').forEach(a => {
    a.href = a.hasAttribute('data-studio') ? '/dashboard#write' : '/dashboard';
    if (a.classList.contains('account')) a.textContent = '创作中心';
  });
}).catch(() => {});
