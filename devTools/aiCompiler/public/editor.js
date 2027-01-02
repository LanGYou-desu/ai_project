// 语言预设（id 必须与后端白名单一致）
const LANGUAGES = [
  { id: 'python', label: 'Python', ext: 'py', color: '#3b82f6', template: 'print("Hello, World!")\n' },
  { id: 'javascript', label: 'JavaScript', ext: 'js', color: '#eab308', template: 'console.log("Hello, World!");\n' },
  { id: 'typescript', label: 'TypeScript', ext: 'ts', color: '#38bdf8', template: 'const message: string = "Hello, World!";\nconsole.log(message);\n' },
  { id: 'c', label: 'C', ext: 'c', color: '#94a3b8', template: '#include <stdio.h>\n\nint main() {\n    printf("Hello, World!\\n");\n    return 0;\n}\n' },
  { id: 'cpp', label: 'C++', ext: 'cpp', color: '#6366f1', template: '#include <iostream>\n\nint main() {\n    std::cout << "Hello, World!" << std::endl;\n    return 0;\n}\n' },
  { id: 'java', label: 'Java', ext: 'java', color: '#f97316', template: 'public class Main {\n    public static void main(String[] args) {\n        System.out.println("Hello, World!");\n    }\n}\n' },
  { id: 'go', label: 'Go', ext: 'go', color: '#06b6d4', template: 'package main\n\nimport "fmt"\n\nfunc main() {\n    fmt.Println("Hello, World!")\n}\n' },
];

const EXTRA_FILE_COLORS = {
  md: '#a855f7', markdown: '#a855f7', mdown: '#a855f7', mkd: '#a855f7',
  json: '#10b981', html: '#f97316', css: '#38bdf8', sh: '#22c55e',
  yml: '#ec4899', yaml: '#ec4899', txt: '#94a3b8',
};

function getFileColor(nameOrLang) {
  const key = String(nameOrLang || '').toLowerCase();
  const ext = key.includes('.') ? key.split('.').pop() : key;
  const found = LANGUAGES.find((l) => l.id === key || l.ext === ext);
  if (found) return found.color;
  return EXTRA_FILE_COLORS[ext] || '#94a3b8';
}

let editor = null;
let isFallbackEditor = false;
let currentLang = 'python';
let running = false;
let activeAbort = null; // 当前正在进行的流式请求（运行/解释共用），供停止按钮中止
let fixAbort = null;    // 修复面板独立中止控制器

// 打开的文件 tab
const openTabs = [];   // { rel, model, language, dirty, baseline }
let currentTab = null; // 无文件时为 null（untitled 缓冲）
let untitledModel = null;

function getCode() {
  if (!editor) return '';
  return currentTab ? currentTab.model.getValue() : editor.getValue();
}

function setCode(text) {
  if (!editor) return;
  const model = currentTab ? currentTab.model : editor.getModel();
  model.setValue(text);
  markDirty();
}

function insertCodeAtCursor(text) {
  if (!editor || !text) return;
  if (isFallbackEditor) {
    const ta = editor._ta;
    const start = ta.selectionStart ?? ta.value.length;
    const end = ta.selectionEnd ?? ta.value.length;
    ta.value = ta.value.slice(0, start) + text + ta.value.slice(end);
    ta.selectionStart = ta.selectionEnd = start + text.length;
    ta.dispatchEvent(new Event('input'));
    ta.focus();
    return;
  }
  const selection = editor.getSelection();
  if (selection) {
    editor.executeEdits('ai-assistant', [{ range: selection, text, forceMoveMarkers: true }]);
    editor.focus();
    markDirty();
  } else {
    setCode(text);
  }
}

function extLanguage(name) {
  const m = {
    py: 'python', js: 'javascript', ts: 'typescript', c: 'c', cpp: 'cpp',
    h: 'cpp', hpp: 'cpp', java: 'java', go: 'go',
    md: 'markdown', markdown: 'markdown', mdown: 'markdown', mkd: 'markdown',
    json: 'json', html: 'html', css: 'css',
  };
  const ext = name.split('.').pop().toLowerCase();
  return m[ext] || 'plaintext';
}

function isSupportedLang(lang) { return LANGUAGES.some((l) => l.id === lang); }
function tabLabel(t) { return t.rel.split('/').pop(); }

function updateTitlebarContext() {
  const el = $('titlebar-context');
  if (!el) return;
  if (currentTab) {
    el.textContent = currentTab.rel;
    el.title = currentTab.rel;
    el.hidden = false;
  } else {
    const found = LANGUAGES.find((l) => l.id === currentLang);
    el.textContent = found ? `未命名.${found.ext}` : '未命名缓冲';
    el.title = '临时代码缓冲（Ctrl+S 可另存为工作区文件）';
    el.hidden = false;
  }
}

function renderTabs() {
  const bar = $('editor-tabs');
  bar.textContent = '';

  if (!openTabs.length) {
    // 临时草稿态显示一个清晰的未命名标签，避免工具条下方出现突兀空白
    const found = LANGUAGES.find((l) => l.id === currentLang) || LANGUAGES[0];
    const tab = document.createElement('div');
    tab.className = 'editor-tab active untitled-tab';
    const dot = document.createElement('span');
    dot.className = 'tab-lang-dot';
    dot.style.background = found.color;
    const name = document.createElement('span');
    name.textContent = `未命名.${found.ext}`;
    tab.append(dot, name);
    tab.title = '临时缓冲（未保存到磁盘）';
    bar.appendChild(tab);
  } else {
    for (const t of openTabs) {
      const tab = document.createElement('div');
      tab.className = 'editor-tab' + (t === currentTab ? ' active' : '') + (t.dirty ? ' dirty' : '');
      tab.title = t.rel;

      const dot = document.createElement('span');
      dot.className = 'tab-lang-dot';
      dot.style.background = getFileColor(t.rel);

      const label = document.createElement('span');
      label.className = 'tab-name';
      label.textContent = tabLabel(t);

      const dirtyDot = document.createElement('span');
      dirtyDot.className = 'tab-dirty-dot';
      dirtyDot.hidden = !t.dirty;
      dirtyDot.title = '有未保存的更改';

      const close = document.createElement('span');
      close.className = 'tab-close';
      close.textContent = '×';
      close.title = '关闭 (Ctrl+W)';
      close.addEventListener('click', (e) => { e.stopPropagation(); closeTab(t); });

      tab.append(dot, label, dirtyDot, close);
      tab.addEventListener('click', () => switchTab(t));
      tab.addEventListener('auxclick', (e) => {
        if (e.button === 1) { e.preventDefault(); closeTab(t); }
      });
      tab.addEventListener('contextmenu', (e) => {
        e.preventDefault();
        if (t !== currentTab) switchTab(t);
        showContextMenu(e.clientX, e.clientY, tabMenu(t));
      });
      t._el = tab;
      t._dirtyEl = dirtyDot;
      bar.appendChild(tab);
    }
  }

  $('btn-save').disabled = !(currentTab || (untitledModel && window.fs));
  $('btn-save').title = currentTab ? '保存 (Ctrl+S)' : '另存为工作区文件 (Ctrl+S)';
  updateTitlebarContext();
}

function createEditorModel(content, lang, rel) {
  if (isFallbackEditor) {
    return createFallbackModel(content || '', lang);
  }
  return monaco.editor.createModel(content || '', lang, rel ? monaco.Uri.file(rel) : undefined);
}

function openFileInEditor(rel, content) {
  let tab = openTabs.find((t) => t.rel === rel);
  if (!tab) {
    const lang = extLanguage(rel);
    const model = createEditorModel(content || '', lang, rel);
    tab = { rel, model, language: lang, dirty: false, baseline: model.getValue() };
    openTabs.push(tab);
  }
  switchTab(tab);
  renderTabs();
  if (isMarkdownFile(rel)) openPreviewFor(rel);
}

function switchTab(tab) {
  if (currentTab && editor.getModel() === currentTab.model && editor.saveViewState) {
    currentTab.view = editor.saveViewState();
  }
  currentTab = tab;
  editor.setModel(tab.model);
  if (tab.view && editor.restoreViewState) editor.restoreViewState(tab.view);
  currentLang = tab.language;
  const found = LANGUAGES.find((l) => l.id === tab.language);
  setStatusLang(found ? found.label : (tab.language === 'plaintext' ? '纯文本' : tab.language));
  $('status-lang').title = tab.rel;
  renderTabs();
  const sel = $('lang-select');
  sel.value = found ? tab.language : '';
  sel.disabled = true;
  previewOnTabSwitch(tab);
}

async function closeTab(tab, force) {
  if (!force && tab.dirty) {
    const ok = await confirmDialog('未保存的更改', `文件 "${tab.rel}" 尚未保存，确定关闭并丢弃更改吗？`, {
      confirmText: '不保存并关闭',
      danger: true,
    });
    if (!ok) return;
  }
  const i = openTabs.indexOf(tab);
  if (i === -1) return;
  openTabs.splice(i, 1);
  if (currentTab === tab) {
    const next = openTabs[i] || openTabs[i - 1];
    if (next) switchTab(next);
    else {
      currentTab = null;
      editor.setModel(untitledModel);
      currentLang = 'python';
      setStatusLang('Python');
      $('status-lang').title = '';
      $('lang-select').disabled = false;
      $('lang-select').value = 'python';
    }
  }
  tab.model.dispose();
  renderTabs();
  previewOnClose(tab.rel);
}

function currentTabLanguage() { return currentTab ? currentTab.language : currentLang; }

function markDirty() {
  if (!currentTab) return;
  currentTab.dirty = currentTab.model.getValue() !== currentTab.baseline;
  const el = currentTab._el;
  if (el) {
    el.classList.toggle('dirty', currentTab.dirty);
    if (currentTab._dirtyEl) currentTab._dirtyEl.hidden = !currentTab.dirty;
  }
}

// 保存指定 tab 到磁盘
async function saveTab(tab) {
  if (!window.fs) {
    appendOutput('terminal', '[提示] 文件系统仅桌面版可用（启动.bat / npm start）\n', 'err');
    setOutputTab('terminal');
    return;
  }
  const written = tab.model.getValue();
  const pending = (tab.saveQueue || Promise.resolve()).then(() => window.fs.writeFile(tab.rel, written))
    .catch((error) => ({ ok: false, error: error.message }));
  tab.saveQueue = pending;
  const r = await pending;
  if (tab.saveQueue === pending) tab.saveQueue = null;
  if (r.ok) {
    tab.baseline = written;
    if (tab.model.isDisposed?.()) return;
    if (tab.model.getValue() !== written) { tab.dirty = true; renderTabs(); return; }
    tab.dirty = false;
    if (tab._el) {
      tab._el.classList.remove('dirty');
      if (tab._dirtyEl) tab._dirtyEl.hidden = true;
    }
    appendOutput('terminal', `[已保存] ${tab.rel}\n`, 'ok');
    showToast(`已保存 ${tabLabel(tab)}`, 'ok', 1500);
  } else {
    appendOutput('terminal', `[保存失败] ${r.error}\n`, 'err');
    setOutputTab('terminal');
    showToast(`保存失败：${r.error}`, 'err');
  }
}

// 未命名缓冲：另存为工作区文件（Ctrl+S 无 tab 时触发）
async function saveUntitledAs() {
  if (!window.fs) {
    appendOutput('terminal', '[提示] 文件系统仅桌面版可用（启动.bat / npm start）\n', 'err');
    setOutputTab('terminal');
    return;
  }
  const extMap = { python: 'py', javascript: 'js', typescript: 'ts', c: 'c', cpp: 'cpp', java: 'java', go: 'go' };
  const name = await requestWorkspaceName('另存为工作区文件', `untitled.${extMap[currentLang] || 'txt'}`);
  if (!name || !name.trim()) return;
  const rel = name.trim().replace(/\\/g, '/');
  if (typeof isValidNewPath === 'function' && !isValidNewPath(rel)) {
    appendOutput('terminal', `[保存失败] 非法的文件名：${name}\n`, 'err');
    setOutputTab('terminal');
    return;
  }
  if (openTabs.some((t) => t.rel === rel)) {
    appendOutput('terminal', '[保存失败] 目标已在标签中打开，请使用另一个名称。\n', 'err');
    setOutputTab('terminal');
    return;
  }
  const written = untitledModel.getValue();
  const r = await window.fs.createFile(rel, written);
  if (!r.ok) {
    appendOutput('terminal', `[保存失败] ${r.error}\n`, 'err');
    setOutputTab('terminal');
    return;
  }
  const lang = extLanguage(rel);
  if (openTabs.some((t) => t.rel === rel)) return;
  const content = untitledModel.getValue();
  const model = createEditorModel(content, lang, rel);
  const tab = { rel, model, language: lang, dirty: content !== written, baseline: written };
  openTabs.push(tab);
  if (!currentTab) switchTab(tab);
  renderTabs();
  appendOutput('terminal', `[已保存] ${rel}\n`, 'ok');
  showToast(`已保存 ${rel}`, 'ok', 1500);
  if (typeof renderTree === 'function') renderTree();
}

async function saveCurrent() {
  if (!currentTab) {
    if (saveCurrent.busy) return;
    saveCurrent.busy = true;
    try { await saveUntitledAs(); } finally { saveCurrent.busy = false; }
    return;
  }
  await saveTab(currentTab);
}

// 与上次保存内容对比（只读 Diff 弹窗）
function compareSaved(tab) {
  if (isFallbackEditor) {
    showToast('当前处于离线基础编辑模式，Diff 视图需加载 Monaco 编辑器', 'info');
    return;
  }
  const dialog = document.createElement('dialog');
  dialog.className = 'app-dialog diff-dialog';
  const header = document.createElement('div');
  header.className = 'dialog-header';
  const title = document.createElement('h4');
  title.textContent = `对比改动：${tab.rel}（左：上次保存 ↔ 右：当前内容）`;
  const close = document.createElement('button');
  close.type = 'button';
  close.className = 'btn';
  close.textContent = '关闭 (Esc)';
  header.append(title, close);

  const host = document.createElement('div');
  host.className = 'diff-host';
  dialog.append(header, host);
  document.body.appendChild(dialog);
  dialog.showModal();

  const original = monaco.editor.createModel(tab.baseline ?? '', tab.language);
  const modified = monaco.editor.createModel(tab.model.getValue(), tab.language);
  const diff = monaco.editor.createDiffEditor(host, {
    readOnly: true,
    automaticLayout: true,
    renderSideBySide: innerWidth > 850,
  });
  diff.setModel({ original, modified });
  close.onclick = () => dialog.close();
  dialog.addEventListener('click', (e) => { if (e.target === dialog) dialog.close(); });
  dialog.onclose = () => { diff.dispose(); original.dispose(); modified.dispose(); dialog.remove(); };
}

function searchTabs() {
  if (!openTabs.length) {
    showToast('请先打开工作区文件后再使用跨标签搜索', 'info');
    return;
  }
  if (isFallbackEditor) {
    showToast('离线基础模式下暂不支持跨标签搜索', 'info');
    return;
  }
  const dialog = document.createElement('dialog');
  dialog.className = 'app-dialog search-dialog';
  dialog.innerHTML =
    '<div class="dialog-header"><h4><span class="codicon codicon-search"></span> 在已打开的文件中查找与替换</h4>' +
    '<button type="button" class="head-icon-btn dialog-close-btn" title="关闭"><span class="codicon codicon-close"></span></button></div>' +
    '<div class="search-controls">' +
    '<input class="dialog-input" aria-label="查找" placeholder="查找文本...">' +
    '<input class="dialog-input" aria-label="替换为" placeholder="替换为...">' +
    '<button type="button" class="btn btn-primary" disabled>全部替换</button>' +
    '</div>' +
    '<output class="dialog-status"></output>' +
    '<div class="search-results"></div>';

  const [search, replacement] = dialog.querySelectorAll('input');
  const apply = dialog.querySelector('.search-controls button');
  const closeBtn = dialog.querySelector('.dialog-close-btn');
  const status = dialog.querySelector('output');
  const list = dialog.querySelector('.search-results');

  function preview() {
    list.replaceChildren();
    const batches = [];
    let total = 0;
    if (search.value) {
      for (const tab of openTabs) {
        const model = tab.model;
        const matches = model.findMatches(search.value, false, false, true, null, false, 1001);
        if (!matches.length) continue;
        batches.push({ tab, matches, version: model.getVersionId() });
        total += matches.length;
        for (const { range } of matches.slice(0, 15)) {
          const row = document.createElement('button');
          row.type = 'button';
          row.className = 'search-result-row';
          const fSpan = document.createElement('span');
          fSpan.className = 'search-result-file';
          fSpan.textContent = tab.rel;
          const lSpan = document.createElement('span');
          lSpan.className = 'search-result-line';
          lSpan.textContent = `:${range.startLineNumber}`;
          const cSpan = document.createElement('span');
          cSpan.className = 'search-result-code';
          cSpan.textContent = model.getLineContent(range.startLineNumber).trim().slice(0, 180);
          row.append(fSpan, lSpan, cSpan);
          row.onclick = () => {
            dialog.close();
            switchTab(tab);
            editor.setSelection(range);
            editor.revealRangeInCenter(range);
            editor.focus();
          };
          list.appendChild(row);
        }
      }
    }
    apply.disabled = !total || total > 1000 || search.value === replacement.value;
    status.textContent = !search.value
      ? `共 ${openTabs.length} 个已打开的标签页，输入关键词实时预览匹配结果`
      : total > 1000
        ? '超过 1000 处匹配，请缩小范围'
        : `${batches.length} 个文件 · ${total} 处匹配（每个文件最多预览 15 处）。替换后可在各标签页撤销。`;
    apply.onclick = () => {
      if (batches.some(({ tab, version }) => !openTabs.includes(tab) || tab.model.getVersionId() !== version)) {
        preview();
        return;
      }
      for (const { tab, matches } of batches) {
        tab.model.pushStackElement();
        tab.model.pushEditOperations([], matches.map(({ range }) => ({ range, text: replacement.value })), () => null);
        tab.model.pushStackElement();
        tab.dirty = tab.model.getValue() !== tab.baseline;
      }
      renderTabs();
      dialog.close();
      editor.focus();
      showToast(`已替换 ${total} 处`, 'ok');
    };
  }
  search.oninput = replacement.oninput = preview;
  closeBtn.onclick = () => dialog.close();
  dialog.addEventListener('click', (e) => { if (e.target === dialog) dialog.close(); });
  dialog.onclose = () => dialog.remove();
  document.body.appendChild(dialog);
  dialog.showModal();
  search.focus();
  preview();
}

// —— tab 右键菜单 ——
function tabMenu(t) {
  return [
    { label: '跨标签查找和替换', icon: 'codicon-search', action: searchTabs },
    { label: '与上次保存比较', icon: 'codicon-diff', action: () => compareSaved(t) },
    { label: '保存', icon: 'codicon-save', action: () => saveTab(t) },
    { sep: true },
    { label: '关闭', icon: 'codicon-close', action: () => closeTab(t) },
    { label: '关闭其他', icon: 'codicon-close-all', action: () => closeOtherTabs(t) },
    { label: '关闭全部', icon: 'codicon-close-all', action: () => closeAllTabs() },
  ];
}

async function closeOtherTabs(keep) {
  const others = openTabs.filter((t) => t !== keep);
  if (!others.length) return;
  if (others.some((t) => t.dirty)) {
    const ok = await confirmDialog('关闭其他标签页', '有其他未保存的文件，确定关闭并丢弃未保存更改吗？', {
      confirmText: '全部关闭',
      danger: true,
    });
    if (!ok) return;
  }
  const closedRels = others.map((t) => t.rel);
  for (const t of others) {
    const i = openTabs.indexOf(t);
    openTabs.splice(i, 1);
    t.model.dispose();
  }
  if (!openTabs.includes(currentTab)) switchTab(keep);
  renderTabs();
  for (const rel of closedRels) previewOnClose(rel);
}

async function closeAllTabs() {
  if (!openTabs.length) return;
  if (openTabs.some((t) => t.dirty)) {
    const ok = await confirmDialog('关闭全部标签页', '有未保存的文件，确定全部关闭并丢弃更改吗？', {
      confirmText: '全部关闭',
      danger: true,
    });
    if (!ok) return;
  }
  const closedRels = openTabs.map((t) => t.rel);
  for (const t of openTabs) t.model.dispose();
  openTabs.length = 0;
  currentTab = null;
  editor.setModel(untitledModel);
  currentLang = 'python';
  setStatusLang('Python');
  $('status-lang').title = '';
  const sel = $('lang-select');
  sel.disabled = false;
  sel.value = 'python';
  renderTabs();
  for (const rel of closedRels) previewOnClose(rel);
}

// 全局快捷键
document.addEventListener('keydown', (e) => {
  if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 's' && !e.shiftKey) {
    e.preventDefault();
    saveCurrent();
  }
  if ((e.ctrlKey || e.metaKey) && e.shiftKey && e.key.toLowerCase() === 'f') {
    e.preventDefault();
    searchTabs();
  }
  if ((e.ctrlKey || e.metaKey) && e.key === 'Enter' && !e.isComposing) {
    if (!$('settings-panel').classList.contains('open')) {
      e.preventDefault();
      runCode();
    }
  }
  if (e.ctrlKey && (e.key === '`' || e.code === 'Backquote')) { e.preventDefault(); toggleTerminal(); }
  if (e.ctrlKey && (e.key === 'b' || e.key === 'B')) { e.preventDefault(); switchPanel('explorer'); }
  if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'w' && !e.shiftKey && !e.isComposing) {
    if (currentTab) { e.preventDefault(); closeTab(currentTab); }
  }
});

if (window.appEvents && window.appEvents.onCtrlW) {
  window.appEvents.onCtrlW(() => {
    if (currentTab) closeTab(currentTab);
    else if (window.fs) window.close();
  });
}

window.addEventListener('beforeunload', (e) => {
  if (openTabs.some((t) => t.dirty)) {
    e.preventDefault();
    e.returnValue = '';
  }
});

function setRunningUI(isRunning, modeLabel) {
  running = isRunning;
  $('btn-run').disabled = isRunning;
  $('btn-stop').disabled = !isRunning;
  $('btn-explain').disabled = isRunning;
  const icon = $('btn-run').querySelector('.codicon');
  icon.className = 'codicon ' + (isRunning ? 'codicon-loading codicon-animated' : 'codicon-play');
  if (isRunning) {
    setStatusRunState(modeLabel || '运行中…', 'running');
  }
}

function isDefaultTemplateValue(val) {
  const trimmed = String(val || '').trim();
  if (!trimmed) return true;
  return LANGUAGES.some((l) => l.template.trim() === trimmed);
}

function switchLanguage(lang) {
  currentLang = lang.id;
  if (editor) {
    const model = editor.getModel();
    if (isDefaultTemplateValue(model.getValue())) {
      model.setValue(lang.template);
    }
    if (!isFallbackEditor) {
      monaco.editor.setModelLanguage(model, lang.id);
    }
  }
  setStatusLang(lang.label);
  renderTabs();
}

// 等待用户在终端输入一行；返回输入值，被停止时返回 null
function waitForTerminalInput() {
  return new Promise((resolve) => {
    const row = $('terminal-input-row');
    const input = $('terminal-input');
    row.hidden = false;
    input.value = '';
    input.focus();
    setStatusRunState('等待标准输入…', 'running');
    const done = (value) => {
      row.hidden = true;
      input.removeEventListener('keydown', onEnter);
      $('btn-stop').removeEventListener('click', onStop);
      resolve(value);
    };
    const onEnter = (e) => {
      if (e.key === 'Enter' && !e.isComposing) done(input.value);
    };
    const onStop = () => done(null);
    input.addEventListener('keydown', onEnter);
    $('btn-stop').addEventListener('click', onStop);
  });
}

async function runCode() {
  if (running) return;
  const code = getCode();
  if (!code.trim()) {
    appendOutput('terminal', '[提示] 编辑器为空，请先输入代码\n', 'err');
    setOutputTab('terminal');
    return;
  }
  const lang = currentTabLanguage();
  if (!isSupportedLang(lang)) {
    appendOutput('terminal', `[提示] 不支持的文件类型 ${lang}\n`, 'err');
    setOutputTab('terminal');
    return;
  }
  setOutputTab('terminal');
  clearOutput('terminal');
  setPanelTabBadge('fix', '');
  setPanelTabBadge('terminal', 'running');
  const langLabel = LANGUAGES.find((l) => l.id === lang)?.label || lang;
  appendOutput('terminal', `[运行] ${langLabel}\n`, 'info');
  setRunningUI(true, `运行 ${langLabel}…`);
  const runHistory = [];
  const t0 = Date.now();
  const ac = new AbortController();
  activeAbort = ac;
  let active = true;
  while (active) {
    if (ac.signal.aborted) {
      appendOutput('terminal', '\n[已停止]\n', 'err');
      setLastError('用户手动停止');
      setStatusRunState('已停止', 'error');
      break;
    }
    let raw = '';
    let shown = 0;
    let frameScheduled = false;
    const flushFrame = (final) => {
      frameScheduled = false;
      const hold = final ? 0 : pendingMarkerHold(raw);
      const clean = raw.slice(0, raw.length - hold).replace(/\[需要输入\]/g, '');
      if (clean.length > shown) {
        appendOutput('terminal', clean.slice(shown));
        shown = clean.length;
      }
    };
    let transportError = '';
    const sawError = await streamRequest('/api/run', {
      language: lang,
      code,
      history: runHistory.length ? runHistory : undefined,
    }, {
      onDelta: (d) => {
        raw += d;
        if (!frameScheduled) {
          frameScheduled = true;
          if (typeof requestAnimationFrame === 'function') requestAnimationFrame(() => flushFrame(false));
          else setTimeout(() => flushFrame(false), 16);
        }
      },
      onError: (e) => { transportError = e.message; appendOutput('terminal', `[错误] ${e.message}\n`, 'err'); },
      signal: ac.signal,
    });
    flushFrame(true);
    if (ac.signal.aborted) {
      appendOutput('terminal', '\n[已停止]\n', 'err');
      setLastError('用户手动停止');
      setStatusRunState('已停止', 'error');
      break;
    }
    if (transportError) {
      setLastError(transportError);
      setStatusRunState('运行失败', 'error');
      setPanelTabBadge('terminal', 'error');
      break;
    }
    if (raw.includes('[需要输入]')) {
      const input = await waitForTerminalInput();
      if (input === null) {
        appendOutput('terminal', '\n[已停止]\n', 'err');
        setLastError('用户手动停止');
        setStatusRunState('已停止', 'error');
        break;
      }
      setStatusRunState(`运行 ${langLabel}…`, 'running');
      appendOutput('terminal', `$ ${input}\n`, 'stdin-echo');
      runHistory.push({ role: 'assistant', content: raw });
      runHistory.push({ role: 'user', content: input });
    } else {
      setLastError(raw.trim() || (sawError ? '请求中断' : ''));
      const secs = ((Date.now() - t0) / 1000).toFixed(2);
      appendOutput('terminal', sawError ? '\n[请求中断]\n' : `\n[程序已退出 (${secs}s)]\n`, sawError ? 'err' : 'ok');
      setStatusRunState(sawError ? '请求中断' : `已完成 (${secs}s)`, sawError ? 'error' : 'ok');
      setPanelTabBadge('terminal', sawError ? 'error' : '');
      active = false;
    }
  }
  activeAbort = null;
  $('terminal-input-row').hidden = true;
  setRunningUI(false);
}

// raw 末尾如果是 [需要输入] 的真前缀（如 "[需要"），返回其长度，否则 0
function pendingMarkerHold(raw) {
  const marker = '[需要输入]';
  const max = Math.min(marker.length - 1, raw.length);
  for (let k = max; k > 0; k--) {
    if (raw.endsWith(marker.slice(0, k))) return k;
  }
  return 0;
}

function stopCode() {
  if (activeAbort) activeAbort.abort();
}

function applyFontSize(size) {
  const n = Number(size);
  if (editor && Number.isFinite(n) && n >= 9 && n <= 32) {
    editor.updateOptions({ fontSize: n });
  }
}

function syncEditorTheme(theme) {
  if (typeof monaco === 'undefined' || !monaco.editor || isFallbackEditor) return;
  monaco.editor.setTheme(theme === 'light' ? 'ai-light' : 'ai-dark');
}

async function explainCode() {
  if (running) {
    appendOutput('explain', '[提示] 程序正在运行，请先停止\n', 'err');
    setOutputTab('explain');
    return;
  }
  const code = getCode();
  if (!code.trim()) { appendOutput('explain', '[提示] 编辑器为空\n', 'err'); setOutputTab('explain'); return; }
  const lang = currentTabLanguage();
  if (!isSupportedLang(lang)) {
    appendOutput('explain', `[提示] 不支持的文件类型 ${lang}\n`, 'err');
    setOutputTab('explain');
    return;
  }
  setOutputTab('explain');
  clearOutput('explain');
  setPanelTabBadge('explain', 'running');
  setRunningUI(true, '正在解释代码…');
  const ac = new AbortController();
  activeAbort = ac;
  let acc = '';
  const renderExplain = createThrottledRenderer((v) => setStreamMarkdown('explain', v));
  const sawError = await streamRequest('/api/explain', { language: lang, code }, {
    onDelta: (d) => { acc += d; renderExplain(acc); },
    onError: (e) => appendOutput('explain', `[错误] ${e.message}\n`, 'err'),
    signal: ac.signal,
  });
  renderExplain.flush(acc);
  activeAbort = null;
  if (ac.signal.aborted) {
    appendOutput('explain', '\n[已停止]\n', 'err');
    setStatusRunState('解释已停止', 'error');
    setPanelTabBadge('explain', '');
  } else {
    appendOutput('explain', sawError ? '\n[请求中断]\n' : '\n[解释完成]\n', sawError ? 'err' : 'ok');
    setStatusRunState(sawError ? '解释中断' : '解释完成', sawError ? 'error' : 'ok');
    setPanelTabBadge('explain', sawError ? 'error' : '');
  }
  setRunningUI(false);
}

// —— 离线兜底编辑器（当 Monaco CDN 不可用时保证核心编辑与运行仍可用）——
function createFallbackModel(initialValue, lang) {
  let value = initialValue;
  let disposed = false;
  const model = {
    language: lang,
    getValue: () => value,
    setValue: (v) => {
      value = String(v ?? '');
      if (editor && editor._model === model) editor._syncFromModel();
    },
    isDisposed: () => disposed,
    dispose: () => { disposed = true; },
  };
  return model;
}

function initFallbackEditor() {
  if (editor) return;
  isFallbackEditor = true;
  const host = $('editor');
  host.textContent = '';
  const ta = document.createElement('textarea');
  ta.className = 'fallback-editor';
  ta.spellcheck = false;
  host.appendChild(ta);

  untitledModel = createFallbackModel(LANGUAGES[0].template, 'python');
  let curModel = untitledModel;
  ta.value = curModel.getValue();

  const changeListeners = [];
  const cursorListeners = [];
  const emitCursor = () => {
    const pos = ta.selectionStart || 0;
    const before = ta.value.slice(0, pos);
    const lines = before.split('\n');
    const lineNumber = lines.length;
    const column = lines[lines.length - 1].length + 1;
    cursorListeners.forEach((cb) => cb({ position: { lineNumber, column } }));
  };

  ta.addEventListener('input', () => {
    curModel.setValue(ta.value);
    changeListeners.forEach((cb) => cb());
    emitCursor();
  });
  ta.addEventListener('keyup', emitCursor);
  ta.addEventListener('click', emitCursor);
  ta.addEventListener('keydown', (e) => {
    if (e.key === 'Tab') {
      e.preventDefault();
      const s = ta.selectionStart;
      const end = ta.selectionEnd;
      ta.value = ta.value.slice(0, s) + '    ' + ta.value.slice(end);
      ta.selectionStart = ta.selectionEnd = s + 4;
      ta.dispatchEvent(new Event('input'));
    }
  });

  editor = {
    _ta: ta,
    get _model() { return curModel; },
    _syncFromModel: () => { ta.value = curModel.getValue(); },
    getValue: () => curModel.getValue(),
    setValue: (v) => { curModel.setValue(v); ta.value = curModel.getValue(); },
    getModel: () => curModel,
    setModel: (m) => { curModel = m; ta.value = m.getValue(); emitCursor(); },
    updateOptions: (opts) => {
      if (opts.fontSize) ta.style.fontSize = opts.fontSize + 'px';
      if (opts.wordWrap) ta.style.whiteSpace = opts.wordWrap === 'on' ? 'pre-wrap' : 'pre';
    },
    onDidChangeCursorPosition: (cb) => cursorListeners.push(cb),
    onDidChangeModelContent: (cb) => changeListeners.push(cb),
    focus: () => ta.focus(),
  };

  const loadingEl = $('editor-loading');
  if (loadingEl) loadingEl.hidden = true;
  bindEditorWorkbench();
  showToast('编辑器 CDN 不可用，已自动切换至离线基础编辑模式', 'info', 4000);
}

let workbenchBound = false;
function bindEditorWorkbench() {
  if (workbenchBound) return;
  workbenchBound = true;

  const sel = $('lang-select');
  sel.textContent = '';
  for (const lang of LANGUAGES) {
    const opt = document.createElement('option');
    opt.value = lang.id;
    opt.textContent = lang.label;
    sel.appendChild(opt);
  }
  sel.addEventListener('change', () => {
    const lang = LANGUAGES.find((l) => l.id === sel.value);
    if (lang) switchLanguage(lang);
  });

  // 自动换行开关（持久化）
  let wordWrapOn = localStorage.getItem('ai-compiler-wordwrap') === 'on';
  const applyWordWrap = () => {
    if (editor) editor.updateOptions({ wordWrap: wordWrapOn ? 'on' : 'off' });
    const btn = $('btn-wordwrap');
    if (btn) {
      btn.classList.toggle('active', wordWrapOn);
      btn.title = wordWrapOn ? '自动换行：开' : '自动换行：关';
    }
  };
  applyWordWrap();
  if ($('btn-wordwrap')) {
    $('btn-wordwrap').addEventListener('click', () => {
      wordWrapOn = !wordWrapOn;
      localStorage.setItem('ai-compiler-wordwrap', wordWrapOn ? 'on' : 'off');
      applyWordWrap();
      showToast(wordWrapOn ? '已开启自动换行' : '已关闭自动换行', 'info', 1300);
    });
  }

  if ($('btn-copy-code')) {
    $('btn-copy-code').addEventListener('click', () => {
      copyText(getCode(), $('btn-copy-code'), '已复制当前代码');
    });
  }
  if ($('btn-search-tabs')) {
    $('btn-search-tabs').addEventListener('click', searchTabs);
  }

  editor.onDidChangeCursorPosition((e) => {
    let text = `Ln ${e.position.lineNumber}, Col ${e.position.column}`;
    if (!isFallbackEditor && editor.getSelection) {
      const selRange = editor.getSelection();
      if (selRange && !selRange.isEmpty()) {
        const selected = editor.getModel().getValueInRange(selRange);
        if (selected.length) text += ` (${selected.length} 已选)`;
      }
    }
    setStatusCursor(text);
  });
  editor.onDidChangeModelContent(() => { markDirty(); previewOnEdit(); });

  $('btn-run').addEventListener('click', runCode);
  $('btn-stop').addEventListener('click', stopCode);
  $('btn-explain').addEventListener('click', explainCode);
  $('btn-save').addEventListener('click', saveCurrent);

  renderTabs();
  setStatusLang('Python');

  // 读取配置显示模型名、配置提醒徽标并应用编辑器字号
  fetch('/api/config').then((r) => r.json()).then((c) => {
    const configured = Boolean(c.hasApiKey && c.model && c.baseUrl);
    setStatusModel(c.model ? `模型：${c.model}` : (c.hasApiKey ? '模型：未设置' : '模型：未配置'), configured);
    if ($('btn-setup-pill')) $('btn-setup-pill').hidden = configured;
    applyFontSize(c.fontSize || 14);
  }).catch(() => {
    setStatusModel('模型：未配置', false);
    if ($('btn-setup-pill')) $('btn-setup-pill').hidden = false;
  });

  // 修复面板：支持独立停止按钮
  $('btn-fix').addEventListener('click', async () => {
    if ($('btn-fix').disabled) return;
    $('btn-apply-fix').hidden = true;
    $('btn-apply-fix').dataset.fixed = '';
    const error = getLastError();
    const code = getCode();
    if (!error || !code.trim()) {
      appendOutput('fix', '[提示] 没有可修复的错误，请先运行代码\n', 'err');
      setOutputTab('fix');
      return;
    }
    const lang = currentTabLanguage();
    if (!isSupportedLang(lang)) {
      appendOutput('fix', `[提示] 不支持的文件类型 ${lang}\n`, 'err');
      setOutputTab('fix');
      return;
    }
    const ac = new AbortController();
    fixAbort = ac;
    $('btn-fix').disabled = true;
    if ($('btn-fix-stop')) $('btn-fix-stop').hidden = false;
    setPanelTabBadge('fix', 'running');
    setOutputTab('fix');
    clearOutput('fix');
    appendOutput('fix', `[修复中] 针对错误：${error}\n`, 'info');
    let fixAcc = '';
    const renderFix = createThrottledRenderer((v) => setStreamMarkdown('fix', v));
    const sawError = await streamRequest('/api/fix', { language: lang, code, error }, {
      onDelta: (d) => { fixAcc += d; renderFix(fixAcc); },
      onError: (e) => appendOutput('fix', `[错误] ${e.message}\n`, 'err'),
      signal: ac.signal,
    });
    renderFix.flush(fixAcc);
    fixAbort = null;
    if ($('btn-fix-stop')) $('btn-fix-stop').hidden = true;
    if (ac.signal.aborted) {
      appendOutput('fix', '\n[已停止修复]\n', 'err');
      setPanelTabBadge('fix', '');
    } else {
      const m = fixAcc.match(/```[a-zA-Z]*\n?([\s\S]*?)```/);
      $('btn-apply-fix').hidden = !m;
      $('btn-apply-fix').dataset.fixed = m ? m[1] : '';
      appendOutput('fix', sawError ? '\n[请求中断]\n' : '\n[修复建议已生成]\n', sawError ? 'err' : 'ok');
      setPanelTabBadge('fix', m ? 'ready' : (sawError ? 'error' : ''));
    }
    $('btn-fix').disabled = false;
  });

  if ($('btn-fix-stop')) {
    $('btn-fix-stop').addEventListener('click', () => {
      if (fixAbort) fixAbort.abort();
    });
  }

  $('btn-apply-fix').addEventListener('click', () => {
    const fixed = $('btn-apply-fix').dataset.fixed;
    if (fixed) {
      setCode(fixed);
      appendOutput('fix', '\n[已应用修复]\n', 'ok');
      setPanelTabBadge('fix', '');
      showToast('已将修复代码应用到编辑器', 'ok');
    }
  });
}

// 启动 Monaco（带超时离线兜底）
const monacoFallbackTimer = setTimeout(() => {
  if (!editor) initFallbackEditor();
}, 9000);

if (typeof require === 'function' && typeof require.config === 'function') {
  require.config({ paths: { vs: 'https://cdn.jsdelivr.net/npm/monaco-editor@0.52.2/min/vs' } });
  require(['vs/editor/editor.main'], function () {
    clearTimeout(monacoFallbackTimer);
    if (editor) return; // 已进入兜底模式

    // 自定义与工作台完全融合的深色/浅色 Monaco 主题
    monaco.editor.defineTheme('ai-dark', {
      base: 'vs-dark',
      inherit: true,
      rules: [],
      colors: {
        'editor.background': '#0f1117',
        'editor.lineHighlightBackground': '#171c28',
        'editorGutter.background': '#0f1117',
        'editorLineNumber.foreground': '#4f5a6e',
        'editorLineNumber.activeForeground': '#c8d3e6',
        'editor.selectionBackground': '#264f78aa',
      },
    });
    monaco.editor.defineTheme('ai-light', {
      base: 'vs',
      inherit: true,
      rules: [],
      colors: {
        'editor.background': '#ffffff',
        'editor.lineHighlightBackground': '#f4f7fb',
        'editorGutter.background': '#ffffff',
        'editorLineNumber.foreground': '#94a3b8',
        'editorLineNumber.activeForeground': '#1e293b',
      },
    });

    untitledModel = monaco.editor.createModel(LANGUAGES[0].template, 'python');
    editor = monaco.editor.create($('editor'), {
      model: untitledModel,
      theme: getCurrentTheme() === 'light' ? 'ai-light' : 'ai-dark',
      automaticLayout: true,
      minimap: { enabled: false },
      fontFamily: '"Cascadia Code", "JetBrains Mono", Consolas, "Courier New", monospace',
      fontLigatures: true,
      padding: { top: 10, bottom: 10 },
      smoothScrolling: true,
      cursorBlinking: 'smooth',
      cursorSmoothCaretAnimation: 'on',
      renderLineHighlight: 'line',
      bracketPairColorization: { enabled: true },
    });

    const loadingEl = $('editor-loading');
    if (loadingEl) loadingEl.hidden = true;

    editor.addAction({
      id: 'archive.nextAcrossTabs',
      label: '在打开的文件中查找下一处选中文本',
      keybindings: [monaco.KeyMod.Alt | monaco.KeyCode.F3],
      contextMenuGroupId: 'navigation',
      run(ed) {
        if (!currentTab) return;
        const selection = ed.getSelection();
        const text = currentTab.model.getValueInRange(selection);
        if (!text) return ed.trigger('keyboard', 'actions.find');
        const index = openTabs.indexOf(currentTab);
        for (let i = 0; i <= openTabs.length; i++) {
          const tab = openTabs[(index + i) % openTabs.length];
          const start = i ? { lineNumber: 1, column: 1 } : selection.getEndPosition();
          const hit = tab.model.findNextMatch(text, start, false, true, null, false);
          if (!hit || (!i && hit.range.getStartPosition().isBefore(start))) continue;
          switchTab(tab);
          ed.setSelection(hit.range);
          ed.revealRangeInCenter(hit.range);
          ed.focus();
          break;
        }
      },
    });

    bindEditorWorkbench();
  }, function () {
    clearTimeout(monacoFallbackTimer);
    initFallbackEditor();
  });
} else {
  clearTimeout(monacoFallbackTimer);
  initFallbackEditor();
}
