// 底部面板、主题、通知、模态确认与流式请求公共逻辑
const $ = (id) => document.getElementById(id);

// —— 轻量 Toast 通知 ——
function showToast(message, type = 'info', duration = 2200) {
  let container = $('toast-container');
  if (!container) {
    container = document.createElement('div');
    container.id = 'toast-container';
    container.className = 'toast-container';
    document.body.appendChild(container);
  }
  while (container.children.length >= 3) {
    container.firstElementChild.remove();
  }
  const toast = document.createElement('div');
  toast.className = `toast toast-${type}`;
  const iconName = type === 'ok' ? 'codicon-pass' : type === 'err' ? 'codicon-error' : 'codicon-info';
  const icon = document.createElement('span');
  icon.className = `codicon ${iconName}`;
  const text = document.createElement('span');
  text.textContent = message;
  toast.append(icon, text);
  container.appendChild(toast);
  setTimeout(() => {
    toast.classList.add('toast-leave');
    setTimeout(() => toast.remove(), 180);
  }, duration);
}

// —— 统一风格确认弹窗（替代浏览器原生阻塞 confirm）——
function confirmDialog(title, message, options = {}) {
  const { confirmText = '确定', cancelText = '取消', danger = false } = options;
  return new Promise((resolve) => {
    const dlg = document.createElement('dialog');
    dlg.className = 'app-dialog confirm-dialog';
    const header = document.createElement('div');
    header.className = 'dialog-header';
    const titleEl = document.createElement('h4');
    titleEl.textContent = title;
    header.appendChild(titleEl);

    const body = document.createElement('p');
    body.className = 'dialog-body-text';
    body.textContent = message;

    const footer = document.createElement('div');
    footer.className = 'dialog-footer';
    const cancelBtn = document.createElement('button');
    cancelBtn.type = 'button';
    cancelBtn.className = 'btn';
    cancelBtn.textContent = cancelText;
    const okBtn = document.createElement('button');
    okBtn.type = 'button';
    okBtn.className = 'btn ' + (danger ? 'btn-danger' : 'btn-primary');
    okBtn.textContent = confirmText;

    footer.append(cancelBtn, okBtn);
    dlg.append(header, body, footer);
    dlg.addEventListener('keydown', (e) => { e.stopPropagation(); });
    cancelBtn.addEventListener('click', () => dlg.close('cancel'));
    okBtn.addEventListener('click', () => dlg.close('ok'));
    dlg.addEventListener('click', (e) => { if (e.target === dlg) dlg.close('cancel'); });
    dlg.addEventListener('close', () => {
      const ok = dlg.returnValue === 'ok';
      dlg.remove();
      resolve(ok);
    });
    document.body.appendChild(dlg);
    dlg.showModal();
    okBtn.focus();
  });
}

// —— 主题切换（深色 / 浅色，持久化并同步 Monaco）——
const THEME_KEY = 'ai-compiler-theme';
function getCurrentTheme() {
  return document.documentElement.dataset.theme === 'light' ? 'light' : 'dark';
}
function applyTheme(theme, silent) {
  const next = theme === 'light' ? 'light' : 'dark';
  document.documentElement.dataset.theme = next;
  try { localStorage.setItem(THEME_KEY, next); } catch { /* 忽略 */ }
  const btn = $('btn-theme-toggle');
  if (btn) {
    const icon = btn.querySelector('.codicon');
    if (icon) icon.className = 'codicon ' + (next === 'light' ? 'codicon-color-mode' : 'codicon-color-mode');
    btn.title = next === 'light' ? '切换到深色主题' : '切换到浅色主题';
    const label = btn.querySelector('.theme-label');
    if (label) label.textContent = next === 'light' ? '浅色' : '深色';
  }
  if (typeof syncEditorTheme === 'function') syncEditorTheme(next);
  if (!silent) showToast(next === 'light' ? '已切换到浅色主题' : '已切换到深色主题', 'info', 1400);
}
function toggleTheme() {
  applyTheme(getCurrentTheme() === 'light' ? 'dark' : 'light');
}
// 初始化主题
applyTheme(localStorage.getItem(THEME_KEY) || 'dark', true);

// —— 底部面板标签页与状态徽标 ——
function setOutputTab(tab) {
  document.querySelectorAll('.panel-tab').forEach((t) => {
    t.classList.toggle('active', t.dataset.tab === tab);
  });
  ['terminal', 'explain', 'fix'].forEach((t) => {
    $(`output-${t}`).hidden = t !== tab;
  });
  $('fix-actions').hidden = tab !== 'fix';
  if (tab !== 'terminal') $('terminal-input-row').hidden = true;
  // 若底部面板被折叠，切标签时自动展开
  if ($('bottom-panel').hidden) toggleTerminal();
}

function setPanelTabBadge(tab, state) {
  const btn = document.querySelector(`.panel-tab[data-tab="${tab}"]`);
  if (!btn) return;
  let dot = btn.querySelector('.tab-badge');
  if (!state) {
    if (dot) dot.remove();
    return;
  }
  if (!dot) {
    dot = document.createElement('span');
    dot.className = 'tab-badge';
    btn.appendChild(dot);
  }
  dot.className = `tab-badge badge-${state}`;
}

function appendOutput(tab, text, cls) {
  const el = $(`output-${tab}`);
  el.classList.remove('output-empty');
  // 相邻的普通文本 span 合并，减少 DOM 节点（长输出性能）
  if (!cls) {
    const last = el.lastElementChild;
    if (last && last.tagName === 'SPAN' && !last.className) {
      last.textContent += text;
      scrollOutput(el);
      return;
    }
  }
  const span = document.createElement('span');
  if (cls) span.className = cls;
  span.textContent = text;
  el.appendChild(span);
  scrollOutput(el);
}

// 输出自动滚动（可被工具栏开关关闭）
let autoScroll = true;
function scrollOutput(el) {
  if (autoScroll) el.scrollTop = el.scrollHeight;
}
function currentOutputTab() {
  const t = document.querySelector('.panel-tab.active');
  return t ? t.dataset.tab : 'terminal';
}

function clearOutput(tab) {
  const el = $(`output-${tab}`);
  el.textContent = '';
  if (tab === 'terminal') setPanelTabBadge('terminal', '');
  if (tab === 'explain') setPanelTabBadge('explain', '');
}

// —— Markdown 流式渲染（解释 / 修复面板）——
// 系统行（[错误]、[完成] 等）继续走 appendOutput，AI 正文渲染进独立的 .md-stream 容器
function setStreamMarkdown(tab, acc) {
  const out = $(`output-${tab}`);
  let el = out.querySelector('.md-stream');
  if (!el) {
    el = document.createElement('div');
    el.className = 'md-stream';
    out.appendChild(el);
  }
  el.innerHTML = renderMarkdown(acc);
  scrollOutput(out);
}

// rAF 节流的流式渲染器：每帧最多重渲染一次，并支持 flush() 同步收尾，避免尾部状态行乱序
function createThrottledRenderer(render) {
  let scheduled = false;
  let frameId = null;
  let latest = null;
  const run = () => {
    scheduled = false;
    frameId = null;
    if (latest !== null) {
      const v = latest;
      latest = null;
      render(v);
    }
  };
  const fn = (value) => {
    latest = value;
    if (!scheduled) {
      scheduled = true;
      if (typeof requestAnimationFrame === 'function') frameId = requestAnimationFrame(run);
      else frameId = setTimeout(run, 16);
    }
  };
  fn.flush = (value) => {
    if (scheduled) {
      if (typeof cancelAnimationFrame === 'function' && frameId !== null) cancelAnimationFrame(frameId);
      else if (frameId !== null) clearTimeout(frameId);
      scheduled = false;
      frameId = null;
    }
    const target = value !== undefined ? value : latest;
    latest = null;
    if (target !== null && target !== undefined) render(target);
  };
  fn.cancel = () => {
    if (scheduled) {
      if (typeof cancelAnimationFrame === 'function' && frameId !== null) cancelAnimationFrame(frameId);
      else if (frameId !== null) clearTimeout(frameId);
      scheduled = false;
      frameId = null;
    }
    latest = null;
  };
  return fn;
}

// SSE 解析在 sse.js（纯函数，可单测）：CRLF 归一化 / 多行 data / 错误事件 / 非流式 JSON 兜底
const parseSse = (buffer, options) => (
  typeof SseCore !== 'undefined'
    ? SseCore.parseSse(buffer, options)
    : { content: '', buffer, errored: true, done: false }
);

// 通用流式请求：POST + SSE 解析 + 回调
async function streamRequest(url, body, { onDelta, onError, signal }) {
  let res;
  try {
    res = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
      signal,
    });
  } catch (err) {
    if (err.name === 'AbortError') return true; // 用户停止：静默返回
    if (onError) onError(new Error(`请求失败：${err.message}`));
    return true;
  }
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    if (onError) onError(new Error(err.error || `HTTP ${res.status}`));
    return true;
  }
  if (!res.body) {
    if (onError) onError(new Error('响应没有内容'));
    return true;
  }
  const reader = res.body.getReader();
  const decoder = new TextDecoder();
  let buffer = '';
  let sawError = false;
  try {
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      buffer += decoder.decode(value, { stream: true });
      const r = parseSse(buffer);
      buffer = r.buffer;
      if (r.errored) sawError = true;
      if (r.content) onDelta(r.content);
    }
    buffer += decoder.decode();
    // flush：流结束时兜底解析「上游返回普通 JSON」的尾部内容
    const tail = parseSse(buffer, { flush: true });
    if (tail.content) onDelta(tail.content);
    if (tail.errored) sawError = true;
  } catch (err) {
    if (err.name !== 'AbortError' && onError) onError(err);
    return true;
  }
  return sawError;
}

// 活动栏与侧栏
// 统一根据面板可见性同步活动栏高亮（单一事实来源，避免各面板各管各的导致高亮丢失）
function syncActivity() {
  $('act-explorer').classList.toggle('active', !$('explorer').hidden);
  const rightOpen = !$('sidebar-right').hidden;
  const curTab = document.querySelector('.side-tab.active')?.dataset.side || 'assistant';
  $('act-assistant').classList.toggle('active', rightOpen && curTab === 'assistant');
  $('act-preview').classList.toggle('active', rightOpen && curTab === 'preview');
  $('act-terminal').classList.toggle('active', !$('bottom-panel').hidden);
}
function switchPanel(name) {
  const narrow = window.innerWidth < 1024;
  if (name === 'explorer') {
    const show = $('explorer').hidden;
    $('explorer').hidden = !show;
    $('split-left').hidden = !show;
    if (show && narrow && !$('sidebar-right').hidden) {
      $('sidebar-right').hidden = true;
      $('split-right').hidden = true;
    }
  } else if (name === 'assistant' || name === 'preview') {
    const sb = $('sidebar-right');
    const curTab = document.querySelector('.side-tab.active')?.dataset.side || 'assistant';
    if (sb.hidden || curTab !== name) {
      sb.hidden = false;
      $('split-right').hidden = false;
      if (narrow && !$('explorer').hidden) {
        $('explorer').hidden = true;
        $('split-left').hidden = true;
      }
      sidePanelTab(name); // 定义于 preview.js：切 tab 并同步活动栏高亮
    } else {
      sb.hidden = true;
      $('split-right').hidden = true;
    }
  }
  syncActivity();
}
function toggleTerminal() {
  $('bottom-panel').hidden = !$('bottom-panel').hidden;
  $('resize-bottom').hidden = $('bottom-panel').hidden;
  syncActivity();
}

// 底部面板最大化 / 还原
let bottomMaximized = false;
let prevBottomH = 220;
function toggleBottomMaximize() {
  const btn = $('btn-max-panel');
  if (!bottomMaximized) {
    prevBottomH = Math.round($('bottom-panel').getBoundingClientRect().height) || 220;
    const max = Math.round(window.innerHeight * 0.68);
    document.documentElement.style.setProperty('--bottom-panel-h', max + 'px');
    bottomMaximized = true;
    if (btn) {
      btn.querySelector('.codicon').className = 'codicon codicon-chevron-down';
      btn.title = '还原面板高度';
    }
  } else {
    document.documentElement.style.setProperty('--bottom-panel-h', prevBottomH + 'px');
    bottomMaximized = false;
    if (btn) {
      btn.querySelector('.codicon').className = 'codicon codicon-chevron-up';
      btn.title = '最大化面板高度';
    }
  }
}

// 底部面板高度拖拽（持久化到 localStorage，双击还原默认高度）
function initBottomResize() {
  const saved = Number(localStorage.getItem('--bottom-panel-h'));
  if (saved >= 80) document.documentElement.style.setProperty('--bottom-panel-h', saved + 'px');
  const el = $('resize-bottom');
  let dragging = false;
  el.addEventListener('dblclick', () => {
    bottomMaximized = false;
    document.documentElement.style.setProperty('--bottom-panel-h', '220px');
    localStorage.setItem('--bottom-panel-h', '220');
  });
  el.addEventListener('mousedown', (e) => {
    dragging = true;
    bottomMaximized = false;
    e.preventDefault();
    document.body.classList.add('is-resizing-row');
    const start = e.clientY;
    const h0 = $('bottom-panel').getBoundingClientRect().height;
    const onMove = (ev) => {
      if (!dragging) return;
      const max = Math.round(window.innerHeight * 0.72);
      const h = Math.max(96, Math.min(max, h0 + start - ev.clientY));
      document.documentElement.style.setProperty('--bottom-panel-h', h + 'px');
    };
    const onUp = () => {
      dragging = false;
      document.body.classList.remove('is-resizing-row');
      document.removeEventListener('mousemove', onMove);
      document.removeEventListener('mouseup', onUp);
      localStorage.setItem('--bottom-panel-h', String(Math.round($('bottom-panel').getBoundingClientRect().height)));
    };
    document.addEventListener('mousemove', onMove);
    document.addEventListener('mouseup', onUp);
  });
}

// 面板工具栏：自动滚动 / 复制 / 清空 / 最大化 / 关闭
$('btn-autoscroll').addEventListener('click', () => {
  autoScroll = !autoScroll;
  const btn = $('btn-autoscroll');
  btn.classList.toggle('active', autoScroll);
  btn.querySelector('.codicon').className = 'codicon ' + (autoScroll ? 'codicon-lock' : 'codicon-unlock');
  btn.title = '自动滚动：' + (autoScroll ? '开' : '关');
  showToast(autoScroll ? '自动滚动已开启' : '自动滚动已暂停', 'info', 1300);
});
$('btn-copy-output').addEventListener('click', () => {
  copyText($(`output-${currentOutputTab()}`).textContent, $('btn-copy-output'), '已复制面板输出');
});
$('btn-clear-output').addEventListener('click', () => {
  clearOutput(currentOutputTab());
  if (currentOutputTab() !== 'terminal') $('terminal-input-row').hidden = true;
});
if ($('btn-max-panel')) {
  $('btn-max-panel').addEventListener('click', toggleBottomMaximize);
}
if ($('btn-close-panel')) {
  $('btn-close-panel').addEventListener('click', toggleTerminal);
}

// 侧栏宽度管理（拖拽调宽，双击还原默认，宽度持久化到 localStorage）
function setSidebarWidth(key, v) {
  document.documentElement.style.setProperty(key, v + 'px');
  localStorage.setItem(key, String(Math.round(v)));
}
function initSplitter(id, key, min, max, side, defaultW) {
  const el = $(id);
  let dragging = false;
  el.addEventListener('dblclick', () => setSidebarWidth(key, defaultW));
  el.addEventListener('mousedown', (e) => {
    dragging = true;
    e.preventDefault();
    document.body.classList.add('is-resizing-col');
    const start = e.clientX;
    const w0 = $(side).getBoundingClientRect().width;
    const onMove = (ev) => {
      if (!dragging) return;
      const delta = side === 'explorer' ? ev.clientX - start : start - ev.clientX;
      const w = Math.max(min, Math.min(max, w0 + delta));
      setSidebarWidth(key, w);
    };
    const onUp = () => {
      dragging = false;
      document.body.classList.remove('is-resizing-col');
      document.removeEventListener('mousemove', onMove);
      document.removeEventListener('mouseup', onUp);
    };
    document.addEventListener('mousemove', onMove);
    document.addEventListener('mouseup', onUp);
  });
}

// 快捷键速查弹窗
function openShortcutsModal() {
  const dlg = document.createElement('dialog');
  dlg.className = 'app-dialog shortcuts-dialog';
  const rows = [
    ['Ctrl + Enter', '模拟运行当前代码'],
    ['Ctrl + S', '保存当前文件 / 另存为'],
    ['Ctrl + W', '关闭当前编辑器标签页'],
    ['Ctrl + `', '显示 / 隐藏底部终端面板'],
    ['Ctrl + B', '显示 / 隐藏左侧资源管理器'],
    ['Ctrl + Shift + F', '在已打开的标签页中查找与替换'],
    ['Alt + F3', '跨标签页查找下一处选中文本'],
    ['Esc', '关闭设置 / 菜单 / 对话框'],
  ];
  dlg.innerHTML =
    '<div class="dialog-header"><h4><span class="codicon codicon-keyboard"></span> 快捷键速查</h4>' +
    '<button type="button" class="head-icon-btn dialog-close-btn" title="关闭"><span class="codicon codicon-close"></span></button></div>' +
    '<div class="shortcuts-list">' +
    rows.map(([k, desc]) => `<div class="shortcut-row"><span class="shortcut-desc">${desc}</span><kbd>${k}</kbd></div>`).join('') +
    '</div>';
  dlg.querySelector('.dialog-close-btn').addEventListener('click', () => dlg.close());
  dlg.addEventListener('click', (e) => { if (e.target === dlg) dlg.close(); });
  dlg.addEventListener('close', () => dlg.remove());
  document.body.appendChild(dlg);
  dlg.showModal();
}

// 状态栏
function setStatusModel(text, configured) {
  const el = $('status-model');
  el.textContent = text;
  if (configured !== undefined) {
    el.classList.toggle('status-unconfigured', !configured);
    el.classList.toggle('status-configured', Boolean(configured));
  }
}
function setStatusLang(text) { $('status-lang').textContent = text; }
function setStatusCursor(text) { $('status-cursor').textContent = text; }
function setStatusRunState(text, state) {
  const el = $('status-run-state');
  if (!el) return;
  el.textContent = text || '';
  el.hidden = !text;
  el.className = 'status-run-state' + (state ? ' state-' + state : '');
}

// 最近错误（供修复）
let lastError = '';
function setLastError(text) {
  lastError = text;
  const hasErr = Boolean(text && text !== '用户手动停止');
  if (hasErr && /error|exception|traceback|syntax|undefined|panic|failed|失败|错误/i.test(text)) {
    setPanelTabBadge('fix', 'error');
  }
}
function getLastError() { return lastError; }

// 活动栏与状态栏事件
$('act-explorer').addEventListener('click', () => switchPanel('explorer'));
$('act-assistant').addEventListener('click', () => switchPanel('assistant'));
$('act-terminal').addEventListener('click', toggleTerminal);
if ($('btn-theme-toggle')) $('btn-theme-toggle').addEventListener('click', toggleTheme);
if ($('btn-shortcuts')) $('btn-shortcuts').addEventListener('click', openShortcutsModal);
document.querySelectorAll('.panel-tab').forEach((t) => {
  t.addEventListener('click', () => setOutputTab(t.dataset.tab));
});

// 初始状态：底部面板默认可见，同步活动栏
syncActivity();

// 初始化：恢复侧栏宽度并绑定分隔条拖拽
const leftW = Number(localStorage.getItem('--sidebar-left-w')) || 256;
const rightW = Number(localStorage.getItem('--sidebar-right-w')) || 340;
document.documentElement.style.setProperty('--sidebar-left-w', leftW + 'px');
document.documentElement.style.setProperty('--sidebar-right-w', rightW + 'px');
initSplitter('split-left', '--sidebar-left-w', 170, 480, 'explorer', 256);
initSplitter('split-right', '--sidebar-right-w', 260, 560, 'sidebar-right', 340);
initBottomResize();
