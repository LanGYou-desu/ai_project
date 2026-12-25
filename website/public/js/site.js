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
const messages = {
  rainMart: ['Rain Mart', '雨夜便利店', '转动雨中的街角，看霓虹在积水里晕开。'],
  aetherGarden: ['Aether Garden'], stillwater: ['Stillwater'],
  lumenBay: ['Lumen Bay'], hoshifuruHakoniwa: ['Hoshifuru Hakoniwa']
};
function illustration(work, width) {
  if (!Object.hasOwn(messages, work.id)) return work.cover;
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
  if (Object.hasOwn(messages, work.id)) {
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
  const [title, subtitle = w.subtitle, desc = w.tagline] = messages[w.id] || [w.title];
  $('#subtitle').textContent = subtitle || title;
  $('#english').textContent = subtitle ? title : '';
  $('h1').classList.toggle('long', (subtitle || title).length > 6);
  $('#type').textContent = w.categoryCn;
  $('#intro').textContent = desc || '';
  $('#play').href = w.demoUrl;
  $('#detail').href = '#work/' + encodeURIComponent(w.id);
  displayImage(w, subtitle || title);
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
  const picks = Object.keys(messages).map(id => works.find(w => w.id === id));
  featured = [...picks, ...works.filter(w => !w.builtin && w.featured)]
    .filter(w => w && url(w.cover) && url(w.demoUrl)).slice(0,6);
  $('.stage').hidden = !featured.length;
  $('#strip').innerHTML = featured.map(w =>
    `<button aria-label="${esc(w.title)}"><img fetchpriority="low" src="${url(illustration(w,216))}" alt=""></button>`).join('');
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

let works, posts, results = [], limit = 6;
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
function art(w,original = false) {
  if (w.builtin && w.plate && (!original || !url(w.cover))) {
    const [sheet,position] = w.plate;
    if (/^[a-z]+$/.test(sheet) && [0,1,2,3].includes(position)) {
      return `<span class="plate p${position}"><img loading="lazy" decoding="async" alt="" src="/assets/plates/${sheet}.webp"></span>`;
    }
  }
  const src = original ? w.cover : illustration(w,800);
  return url(src) ? `<img loading="lazy" decoding="async" src="${url(src)}" alt="">` :
    `<div class="type-art">${esc(w.title)}</div>`;
}
function bookmark(w) {
  return `<button class="save" aria-label="收藏 ${esc(w.title)}" title="本机收藏" data-save="${esc(w.id)}" aria-pressed="${saved.has(w.id)}">${icon('mark')}</button>`;
}
function card(w) {
  const useSubtitle = w.subtitle && !/[\u4e00-\u9fff]/.test(w.title);
  const name = messages[w.id]?.[1] || (useSubtitle ? w.subtitle : w.title);
  const secondary = useSubtitle ? messages[w.id]?.[0] || w.title : w.subtitle || w.tagline;
  return `<div class="card">
    <a href="#work/${encodeURIComponent(w.id)}">
      <div class="art${messages[w.id] ? ' illustrated' : ''}">${art(w)}<i aria-hidden="true">${icon('up')}</i></div>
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
// Keep untagged submissions in the full category.
function renderTopics() {
  const panel = $('#topics');
  const counts = new Map();
  if (category) {
    for (const w of works) {
      if (w.category !== category || !w.section) continue;
      counts.set(w.section, (counts.get(w.section) || 0) + 1);
    }
  }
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
  if (!works) return;
  renderTopics();
  const terms = $('#search').value.toLowerCase().trim().split(/\s+/);
  results = works.filter(w => {
    if (section && section !== w.section) return false;
    if (onlySaved && !saved.has(w.id) || category && category !== w.category) return false;
    const text = [w.id,w.title,w.subtitle,w.tagline,w.categoryCn,w.section,w.authorName,w.tags,w.tech,w.edition,messages[w.id]].join(' ').toLowerCase();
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
$('#search').oninput = $('#sort').onchange = render;
$('#grid').onclick = () => { compact = false; render(); };
$('#list').onclick = () => { compact = true; render(); };
$('#random').onclick = () => {
  if (results.length) location.hash = 'work/' + encodeURIComponent(results[Math.floor(Math.random()*results.length)].id);
};

document.addEventListener('keydown', e => {
  if (e.key === '/' && !e.ctrlKey && !e.metaKey && !dialog.open && e.target !== $('#search')) {
    e.preventDefault();
    location.hash = 'works';
    $('#search').focus({preventScroll:true});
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
function renderPosts() {
  $('#entries').textContent = posts.length;
  $('#posts').innerHTML = posts.slice(0,limit).map(p =>
    `<a href="#journal/${encodeURIComponent(p.id)}"><small>${p.pinned ? '置顶 · ' : ''}${byline(p)}</small><h3>${esc(p.title)}</h3>${icon('up')}</a>`
  ).join('') || '还没有公开手记。';
  $('#more').hidden = posts.length <= limit;
}
$('#more').onclick = () => { limit += 6; renderPosts(); };

const dialog = $('dialog');
function step(direction) {
  const match = location.hash.match(/^#(work|journal)\/(.+)$/);
  if (!match || !dialog.open) return;
  const items = match[1] === 'work' ? results : posts;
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
function openDetail() {
  const match = location.hash.match(/^#(work|journal)\/(.+)$/);
  if (!match) return dialog.close();
  const isWork = match[1] === 'work';
  const data = isWork ? works : posts;
  if (!data) return;
  const item = data.find(entry => encodeURIComponent(entry.id) === match[2]);
  const w = isWork && item;
  const sequence = isWork ? results : posts;
  const position = sequence.indexOf(item);
  $('#pager').hidden = !item || !sequence.length || (sequence.length===1 && position===0);
  $('#position').textContent = position<0 ? '索引' : (position+1)+' / '+sequence.length;
  $('article').innerHTML = !item ? '<h2 id="modalTitle">内容不存在或已取消公开</h2>' : `
    ${w ? '<div class="cover">' + art(w) + '</div>' : ''}
    ${w && w.builtin && url(w.cover) && (w.plate || messages[w.id]) ? '<button id="compare" aria-pressed="false">查看原图</button>' : ''}
    <div class="reading"><small>${w ? esc([w.categoryCn,w.section,w.authorName,w.duration].filter(Boolean).join(' · ')) : byline(item)}</small>
    <h2 id="modalTitle">${esc(item.title)}</h2>
    ${w ? '<h3>'+esc(w.subtitle)+'</h3>' : ''}
    ${w && w.edition ? '<div class="edition">'+esc(w.edition)+'</div>' : ''}
    <div class="tags">${[...(item.tags || []),...(item.tech || [])].map(t => '<span>'+esc(t)+'</span>').join('')}</div>
    <p>${esc(w ? w.description || w.tagline : item.body)}</p>
    <div class="actions">
      ${w && url(w.demoUrl) ? `<a class="pill hot" href="${url(w.demoUrl)}" target="_blank" rel="noopener">进入作品 ${icon('up')}</a>` : ''}
      ${w ? (w.downloads || []).filter(d => url(d.url)).map(d => `<a class="pill" href="${url(d.url)}" download>${esc(d.label)} ${esc(d.size)}</a>`).join('') + bookmark(w) : ''}
      <button id="copy">复制链接</button>
    </div></div>`;
  if ($('#copy')) $('#copy').onclick = async () => {
    try { await navigator.clipboard.writeText(location.origin + '/' + location.hash); notify('链接已复制'); }
    catch { notify('请复制浏览器地址栏中的链接'); }
  };
  if ($('#compare')) $('#compare').onclick = e=>{
    const original = e.target.getAttribute('aria-pressed')==='false';
    e.target.setAttribute('aria-pressed',original);
    e.target.textContent = original ? '查看插画' : '查看原图';
    $('.cover').innerHTML = art(w,original);
  };
  if (!dialog.open) dialog.showModal();
  dialog.scrollTop = 0;
}
function dismiss() {
  dialog.close();
  history.replaceState(null,'',location.pathname + location.search);
}
dialog.oncancel = e => { e.preventDefault(); dismiss(); };
dialog.onclick = e => { if (e.target === dialog) dismiss(); };
$('#close').onclick = dismiss;
window.addEventListener('hashchange', openDetail);

function alignSection() {
  if (['#works','#journal','#about'].includes(location.hash)) {
    $(location.hash).scrollIntoView({behavior:'instant'});
  }
}

async function get(path) {
  const response = await fetch('/api/' + path, {signal:AbortSignal.timeout(14000)});
  if (!response.ok) throw new Error(path);
  return response.json();
}
async function loadData(key, container, apply) {
  try { apply(await get(key)); }
  catch (error) {
    console.error(error);
    container.innerHTML = '<p class="empty">暂时无法加载。<button>重新加载</button></p>';
    container.querySelector('button').onclick = () => loadData(key,container,apply);
  }
}
if (location.hash) window.addEventListener('load', alignSection, {once:true});
loadData('works',$('#gallery'), data => {
  // Give recent featured submissions and a mix of media the first row.
  const selection = ['aetherGarden','tideHaven','taoRan','viceBayHorizon','fieldArchive','shanWai','midnightBreak','naiwaModel','pukeyPilot'];
  const rank = w => !w.builtin && w.featured ? -1 :
    selection.includes(w.id) ? selection.indexOf(w.id) : selection.length;
  works = data.works.slice().sort((a,b) => rank(a)-rank(b));
  const categories = [{id:'',cn:'全部'},...data.categories];
  if (!categories.some(c => c.id === category)) category = '';
  $('#filters').innerHTML = categories.map(c => `<button data-cat="${esc(c.id)}">${esc(c.cn)}</button>`).join('') +
    `<button id="saved">${icon('mark')}收藏</button>`;
  $('#scene').onerror = event => {
    const original = works.find(w => w.id === 'rainMart');
    if (url(original?.cover)) {
      event.target.onerror = null;
      event.target.removeAttribute('srcset');
      event.target.src = original.cover;
    }
  };
  setupStage();
  render();
  if (location.hash.startsWith('#work/')) openDetail();
  alignSection();
});
loadData('posts',$('#posts'), data => {
  posts = data.posts;
  renderPosts();
  if (location.hash.startsWith('#journal/')) openDetail();
  if (works && location.hash === '#about') alignSection();
});
get('session').then(data => {
  if (data.authenticated) document.querySelectorAll('.account,[data-studio]').forEach(a => {
    a.href = a.hasAttribute('data-studio') ? '/dashboard#write' : '/dashboard';
    if (a.classList.contains('account')) a.textContent = '创作中心';
  });
}).catch(() => {});
