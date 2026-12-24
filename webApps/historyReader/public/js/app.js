'use strict';

// ── 前端逻辑 ──
// 时间段选择 → 调用 API → 渲染时间线 → 章节（打字机效果）→ 结尾

// ── 当前时间段状态 ──

let currentRange = { days: 7 }; // 默认 7 天

// ── 初始化 ──
// 脚本在 body 底部，DOM 已就绪，直接调用
let requestId=0;
let chapterObserver;
setupRangePicker();
loadNarrative();
setupUpload();

// ── 时间段选择器 ──

function setupRangePicker() {
  // 预设按钮
  var presets = document.querySelectorAll('.preset');
  for (var i = 0; i < presets.length; i++) {
    presets[i].addEventListener('click', function() {
      // 移除所有 active
      for (var j = 0; j < presets.length; j++) {
        presets[j].classList.remove('active');
      }
      this.classList.add('active');

      var days = parseInt(this.getAttribute('data-days'), 10);
      currentRange = { days: days };

      // 清除自定义日期
      document.getElementById('customStart').value = '';
      document.getElementById('customEnd').value = '';

      loadNarrative();
    });
  }

  // 自定义日期范围
  var btnRange = document.getElementById('btnRange');
  btnRange.addEventListener('click', function() {
    var start = document.getElementById('customStart').value;
    var end = document.getElementById('customEnd').value;

    if (!start || !end) {
      alert('请选择起止日期');
      return;
    }

    if (new Date(start) > new Date(end)) {
      alert('开始日期不能晚于结束日期');
      return;
    }

    // 移除预设 active
    for (var j = 0; j < presets.length; j++) {
      presets[j].classList.remove('active');
    }

    currentRange = { startDate: start, endDate: end };
    loadNarrative();
  });
}

// ── 加载叙事 ──

async function loadNarrative() {
  const id=++requestId;
  chapterObserver?.disconnect();
  document.getElementById('timeline').replaceChildren();
  var container = document.getElementById('chapters');
  container.innerHTML = '<div class="loading">正在翻阅你的历史……</div>';
  document.getElementById('ending').style.display = 'none';

  try {
    var url = '/api/history';
    if (currentRange.days) {
      url += '?days=' + currentRange.days;
    } else if (currentRange.startDate) {
      url += '?start=' + encodeURIComponent(currentRange.startDate) +
             '&end=' + encodeURIComponent(currentRange.endDate);
    }

    var res = await fetch(url);
    // 先取 JSON：错误响应里也带着可读的 error 文案，别只甩一个状态码
    var data = null;
    try { data = await res.json(); } catch (e) { data = null; }
    if (id!==requestId) return;
    if (!res.ok) throw new Error((data && data.error) || ('服务器返回错误: ' + res.status));
    if (!data || !Array.isArray(data.chapters)) throw new Error(data?.error || '章节数据无效');

    renderHeader(data);
    renderTimeline(data.chapters);
    renderChapters(data.chapters);
    renderEnding(data.ending);
  } catch (error) {
    if (id!==requestId) return;
    container.innerHTML =
      '<div class="error">无法读取历史记录：<br>' + escapeHtml(error.message) + '</div>' +
      '<div class="upload-hint"><p>试试 <a href="#" id="uploadLink">上传 JSON 文件</a></p></div>';
    setupUpload();
  }
}

// ── 渲染头部（日期 / 摘要 / 概览 / 数据来源） ──

function renderHeader(data) {
  document.getElementById('date').textContent = data.date || '历史朗读者';
  document.getElementById('summary').textContent = data.summary || '';

  var overview = document.getElementById('overview');
  if (overview) {
    overview.textContent = data.overview || '';
    overview.style.display = data.overview ? 'block' : 'none';
  }

  var source = document.getElementById('source');
  if (source) {
    source.textContent = data.source ? '数据来源：' + data.source : '';
  }
}

// ── 渲染时间线 ──

function renderTimeline(chapters) {
  var timeline = document.getElementById('timeline');
  timeline.innerHTML = '';

  if (chapters.length === 0) {
    timeline.style.display = 'none';
    return;
  }

  timeline.style.display = '';
  chapters.forEach(function(chapter) {
    var marker = document.createElement('div');
    marker.className = 'time-marker';
    var timeStart = chapter.time.split('—')[0].trim();
    marker.innerHTML =
      '<div class="dot"></div>' +
      '<div class="label">' + escapeHtml(timeStart) + '</div>';
    timeline.appendChild(marker);
  });
}

// ── 渲染章节 ──

function renderChapters(chapters) {
  var container = document.getElementById('chapters');
  container.innerHTML = '';

  if (chapters.length === 0) {
    container.innerHTML = '<div class="loading">这个时间段没有记录到任何访问。</div>';
    return;
  }

  var search = document.createElement('input');
  search.type = 'search';
  search.placeholder = '搜索正文或时间';
  search.setAttribute('aria-label', search.placeholder);
  search.style.cssText = 'padding:10px;border:1px solid #8886;border-radius:6px;background:transparent;color:inherit;font:inherit;max-width:65%';
  var count = document.createElement('output');
  count.style.marginLeft = '12px';
  var next = document.createElement('button'), index = -1, matches = [];
  next.type = 'button';
  next.textContent = '下一章 ↵';
  next.style.cssText='margin-left:12px;padding:8px;color:inherit;background:transparent;border:1px solid #8886;border-radius:6px';
  next.onclick = function(e) {
    if (!matches.length) return;
    if (index < 0 && e.shiftKey) index = 0;
    index = (index + (e.shiftKey ? -1 : 1) + matches.length) % matches.length;
    matches[index].scrollIntoView({block:'center'});
    count.textContent = (index+1) + ' / ' + matches.length + ' 个匹配章节';
  };
  search.onkeydown = function(e) {
    if (e.key==='Enter') { e.preventDefault(); next.onclick(e); }
  };
  const before=document.createElement('button');
  before.type='button';
  before.textContent='上一章';
  before.onclick=()=>next.onclick({shiftKey:true});
  const toolbar=document.createElement('nav');
  toolbar.className='reader-search';
  count.setAttribute('aria-live','polite');
  toolbar.append(search,count,before,next);
  container.append(toolbar);
  search.oninput = function() {
    var query = search.value.toLowerCase().trim();
    index=-1; matches=[];
    var hits = 0;
    var markers = document.querySelectorAll('#timeline .time-marker');
    container.querySelectorAll('.chapter').forEach(function(article, index) {
      var content = article.querySelector('.chapter-narrative');
      var match = (article.querySelector('.chapter-time').textContent + ' ' + content.dataset.text).toLowerCase().includes(query);
      article.hidden = !match;
      if (markers[index]) markers[index].style.display = match ? '' : 'none';
      if (!match) return;
      hits++;
      matches.push(article);
      if (query || content.dataset.instant) {
        article.classList.add('visible');
        content.dataset.instant = '1';
        var body=content.dataset.text;
        content.textContent = '';
        var pattern=query && new RegExp(query.replace(/[.*+?^${}()|[\]\\]/g,'\\$&'),'gi');
        var cursor=0, hit;
        while(pattern && (hit=pattern.exec(body))){
          var mark=document.createElement('mark');
          mark.textContent=hit[0];
          content.append(body.slice(cursor,hit.index),mark);
          cursor=pattern.lastIndex;
        }
        content.append(body.slice(cursor));
      }
    });
    before.disabled=next.disabled=!hits;
    count.textContent = hits + ' / ' + chapters.length + ' 章';
  };
  const pair=new Map();
  const compare=document.createElement('section');
  compare.style.cssText='display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,280px),1fr));gap:16px;margin-top:1rem';
  container.appendChild(compare);
  function compareChapters(){
    compare.replaceChildren();
    let previous;
    for(const [chapter,{button,article}] of pair){
      const pane=document.createElement('article');
      pane.style.cssText='padding:18px;border:1px solid #8885;border-radius:10px;line-height:1.8';
      const header=document.createElement('strong');
      const body=document.createElement('p');
      const jump=document.createElement('button'),remove=document.createElement('button');
      header.textContent=chapter.time+' · '+chapter.visits+' 次 / '+chapter.domains+' 站';
      if(previous){
        const delta=chapter.visits-previous.visits;
        header.textContent+=' · 访问差 '+(delta>0?'+':'')+delta;
      }
      previous=chapter;
      body.textContent=chapter.narrative;
      jump.textContent='回到原章';
      jump.onclick=()=>{search.value='';search.oninput();article.scrollIntoView({block:'center'});};
      remove.textContent='移出对读';
      remove.onclick=()=>button.click();
      pane.append(header,body,jump,remove);
      compare.appendChild(pane);
    }
  }
  chapters.forEach(function(chapter) {
    var el = document.createElement('article');
    el.className = 'chapter';
    el.innerHTML =
      '<div class="chapter-header">' +
        '<span class="chapter-time">' + escapeHtml(chapter.time) + '</span>' +
        '<span class="chapter-stats">' + chapter.visits + ' 次访问 · ' + chapter.domains + ' 个网站</span>' +
      '</div>' +
      '<div class="chapter-narrative"></div>';
    // 用 dataset 赋值而不是拼进 HTML 属性：narrative 里出现引号也不会破坏属性边界
    el.querySelector('.chapter-narrative').dataset.text = chapter.narrative || '';
    const button=document.createElement('button');
    button.textContent='加入对读';
    button.onclick=()=>{
      if(pair.has(chapter)){pair.delete(chapter);button.textContent='加入对读';}
      else {
        if(pair.size>=2){
          const first=pair.keys().next().value;
          pair.get(first).button.textContent='加入对读';
          pair.delete(first);
        }
        pair.set(chapter,{article:el,button});
        button.textContent='移出对读';
      }
      compareChapters();
      if(pair.size===2)compare.scrollIntoView({block:'start'});
    };
    el.querySelector('.chapter-header').appendChild(button);
    container.appendChild(el);
  });

  search.oninput();
  // 滚动渐显 + 打字机效果
  chapterObserver?.disconnect();
  var observer = chapterObserver = new IntersectionObserver(function(entries) {
    entries.forEach(function(entry) {
      if (entry.isIntersecting) {
        entry.target.classList.add('visible');
        var narrative = entry.target.querySelector('.chapter-narrative');
        if (narrative) typewriterEffect(narrative);
        observer.unobserve(entry.target);
      }
    });
  }, { threshold: 0.15 });

  document.querySelectorAll('.chapter').forEach(function(el) {
    observer.observe(el);
  });
}

// ── 打字机效果 ──

function typewriterEffect(el) {
  var text = el.dataset.text || '';
  var i = 0;
  var speed = 25;
  if (el.dataset.instant) return;
  if (window.matchMedia('(prefers-reduced-motion:reduce)').matches) {
    el.textContent=text;
    return;
  }

  function type() {
    if (!el.isConnected || el.dataset.instant || i >= text.length) return;

    const unit=text.slice(i).match(/^[a-z0-9]+\s?|^./isu);
    var nextChunk=i+(unit?unit[0].length:1);
    el.textContent += text.slice(i, nextChunk);
    i = nextChunk;

    var chunk = text.slice(i - 1, i);
    var delay = speed;
    if (chunk === '。' || chunk === '！' || chunk === '？') delay = 250;
    if (chunk === '\n') delay = 400;

    setTimeout(type, delay);
  }

  type();
}

// ── 渲染结尾 ──

function renderEnding(text) {
  var ending = document.getElementById('ending');
  ending.style.display = 'block';
  ending.innerHTML = '<p>' + escapeHtml(text) + '</p>';
}

// ── 上传功能 ──

function setupUpload() {
  var link = document.getElementById('uploadLink');
  var input = document.getElementById('uploadInput');

  if (!link) return;

  link.onclick = function(e) {
    e.preventDefault();
    if (input) input.click();
  };

  if (input) {
    input.onchange = async function(e) {
      var file = e.target.files[0];
      if (!file) return;
      input.value='';
      const id=++requestId;

      try {
        if(file.size>1024*1024) throw new Error('文件超过 1 MB，请缩小导出范围');
        var text = await file.text();
        if(id!==requestId)return;
        var data = JSON.parse(text);
        var body = JSON.stringify(data);
        var res = await fetch('/api/upload', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: body
        });
        var result = await res.json();

        if(id!==requestId)return;
        if (!res.ok) throw new Error(result.error || ('服务器返回错误: ' + res.status));
        if (result.error) throw new Error(result.error);

        document.getElementById('chapters').innerHTML = '';
        document.getElementById('ending').style.display = 'none';

        renderHeader(result);
        renderTimeline(result.chapters);
        renderChapters(result.chapters);
        renderEnding(result.ending);
      } catch (err) {
        if(id===requestId)alert('上传失败：' + err.message);
      }
    };
  }
}

// ── 工具 ──

function escapeHtml(text) {
  var div = document.createElement('div');
  div.textContent = text;
  return div.innerHTML;
}