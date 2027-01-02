// 合并 AI 助手：提问代码 / 生成代码
let assistantMode = 'ask';
let askHistory = [];   // 多轮对话历史（发送时由后端截断兜底）
let generatedCode = '';
let asstAbort = null;  // 当前助手流式请求，供停止按钮中止
const MAX_ASK_HISTORY = 24;

const QUICK_PROMPTS = {
  ask: [
    '分析这段代码的时间与空间复杂度',
    '排查当前代码中的潜在 Bug 或边界问题',
    '优化这段代码的可读性与性能',
    '为当前代码补充几个典型测试用例',
  ],
  gen: [
    '写一个快速排序并打印示例输出',
    '实现一个带过期时间的内存缓存类',
    '解析 CSV 文本并按指定列聚合统计',
    '编写一个命令行交互猜数字小游戏',
  ],
};

function renderEmptyAssistantState() {
  const box = $('assistant-thread');
  if (!box || box.querySelector('.chat-msg')) return;
  box.textContent = '';
  const empty = document.createElement('div');
  empty.className = 'chat-empty';
  empty.innerHTML =
    '<div class="chat-empty-icon"><span class="codicon codicon-sparkle"></span></div>' +
    `<div class="chat-empty-title">${assistantMode === 'ask' ? '结合当前代码向 AI 提问' : '用自然语言生成代码'}</div>` +
    `<div class="chat-empty-sub">${assistantMode === 'ask' ? '对话自动携带当前语言与编辑器内容，点击下方快捷指令即可开始' : '描述你的需求，AI 将直接生成对应语言代码并支持一键写入编辑器'}</div>`;

  const chips = document.createElement('div');
  chips.className = 'prompt-chips';
  for (const prompt of QUICK_PROMPTS[assistantMode] || []) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'prompt-chip';
    const icon = document.createElement('span');
    icon.className = 'codicon ' + (assistantMode === 'ask' ? 'codicon-comment' : 'codicon-code');
    const txt = document.createElement('span');
    txt.textContent = prompt;
    btn.append(icon, txt);
    btn.addEventListener('click', () => {
      $('assistant-input').value = prompt;
      autoResizeAssistantInput();
      sendAssistant();
    });
    chips.appendChild(btn);
  }
  empty.appendChild(chips);
  box.appendChild(empty);
}

function setAssistantMode(mode) {
  assistantMode = mode;
  document.querySelectorAll('.mode-btn').forEach((b) => b.classList.toggle('active', b.dataset.mode === mode));
  const hasGenOutput = Boolean(generatedCode || $('assistant-code').textContent.trim());
  $('assistant-codearea').hidden = mode !== 'gen' || !hasGenOutput;
  $('assistant-input').placeholder = mode === 'ask'
    ? '向 AI 提问当前代码，支持多轮追问...'
    : '描述你想要生成的功能或算法...';
  if (!$('assistant-thread').querySelector('.chat-msg')) {
    renderEmptyAssistantState();
  }
}

function isNearBottom(el) {
  return el.scrollHeight - el.scrollTop - el.clientHeight < 64;
}

function addThread(role, text, cls, md) {
  const box = $('assistant-thread');
  const empty = box.querySelector('.chat-empty');
  if (empty) empty.remove();
  const div = document.createElement('div');
  div.className = 'chat-msg ' + (role === 'user' ? 'user' : 'ai') + (cls ? ' ' + cls : '') + (md ? ' md-rendered' : '');
  if (md) div.innerHTML = renderMarkdown(text);
  else div.textContent = text;
  box.appendChild(div);
  box.scrollTop = box.scrollHeight;
  return div;
}

function autoResizeAssistantInput() {
  const ta = $('assistant-input');
  if (!ta) return;
  ta.style.height = 'auto';
  ta.style.height = Math.min(120, Math.max(40, ta.scrollHeight)) + 'px';
}

function clearChat() {
  if (asstAbort) { asstAbort.abort(); asstAbort = null; }
  askHistory = [];
  generatedCode = '';
  $('assistant-thread').textContent = '';
  $('assistant-code').textContent = '';
  $('assistant-code').className = 'gen-output';
  $('assistant-codearea').hidden = true;
  $('btn-apply-code').hidden = true;
  if ($('btn-insert-code')) $('btn-insert-code').hidden = true;
  $('assistant-input').value = '';
  autoResizeAssistantInput();
  renderEmptyAssistantState();
  $('assistant-input').focus();
}

async function sendAssistant() {
  const input = $('assistant-input');
  const msg = input.value.trim();
  if (!msg || window.__asstBusy) return;
  input.value = '';
  autoResizeAssistantInput();
  const setBusy = (busy) => {
    window.__asstBusy = busy;
    $('btn-assistant-send').disabled = busy;
    $('btn-assistant-stop').hidden = !busy;
    input.disabled = busy;
  };
  const ac = new AbortController();
  asstAbort = ac;
  const threadBox = $('assistant-thread');

  if (assistantMode === 'ask') {
    addThread('user', msg);
    setBusy(true);
    const replyEl = addThread('ai', '', 'streaming', true);
    let acc = '';
    const renderReply = createThrottledRenderer((v) => {
      const stick = isNearBottom(threadBox);
      replyEl.innerHTML = renderMarkdown(v);
      if (stick) threadBox.scrollTop = threadBox.scrollHeight;
    });
    const sawError = await streamRequest('/api/chat', {
      language: currentTabLanguage(), code: getCode(), history: askHistory, message: msg,
    }, {
      onDelta: (d) => { acc += d; renderReply(acc); },
      onError: (e) => {
        replyEl.classList.remove('streaming');
        replyEl.remove();
        addThread('ai', `[错误] ${e.message}`, 'err');
      },
      signal: ac.signal,
    });
    renderReply.flush(acc);
    replyEl.classList.remove('streaming');
    if (ac.signal.aborted) {
      addThread('ai', '[已停止]', 'err');
    } else {
      if (sawError) addThread('ai', '[请求中断]', 'err');
      if (acc) {
        askHistory.push({ role: 'user', content: msg }, { role: 'assistant', content: acc });
        if (askHistory.length > MAX_ASK_HISTORY) askHistory = askHistory.slice(-MAX_ASK_HISTORY);
      }
    }
    setBusy(false);
  } else {
    const out = $('assistant-code');
    $('assistant-codearea').hidden = false;
    out.textContent = '';
    out.className = 'gen-output';
    $('btn-apply-code').hidden = true;
    if ($('btn-insert-code')) $('btn-insert-code').hidden = true;
    addThread('user', '[生成] ' + msg);
    setBusy(true);
    let acc = '';
    const sawError = await streamRequest('/api/generate', { language: currentTabLanguage(), prompt: msg }, {
      onDelta: (d) => {
        acc += d;
        out.textContent = acc;
        out.scrollTop = out.scrollHeight;
      },
      onError: (e) => { out.className = 'gen-output err'; out.textContent = `[错误] ${e.message}`; },
      signal: ac.signal,
    });
    if (ac.signal.aborted) {
      out.className = 'gen-output err';
      if (acc) out.textContent = acc + '\n[已停止]';
    } else {
      if (sawError) out.className = 'gen-output err';
      generatedCode = stripCodeFences(acc.trim());
      $('btn-apply-code').hidden = !generatedCode;
      if ($('btn-insert-code')) $('btn-insert-code').hidden = !generatedCode;
    }
    setBusy(false);
  }
  asstAbort = null;
}

function stripCodeFences(text) {
  const m = text.match(/```[a-zA-Z]*\n?([\s\S]*?)```/);
  return m ? m[1].trim() : text.trim();
}

async function applyCode() {
  if (!generatedCode) return;
  const ok = await confirmDialog('覆盖当前编辑器', '把生成的代码覆盖写入当前编辑器内容吗？（可用 Ctrl+Z 撤销）', {
    confirmText: '确认覆盖',
  });
  if (!ok) return;
  setCode(generatedCode);
  addThread('ai', '[已将生成代码覆盖到编辑器]', '');
  showToast('已应用生成代码', 'ok');
}

function insertGeneratedCode() {
  if (!generatedCode) return;
  if (typeof insertCodeAtCursor === 'function') {
    insertCodeAtCursor(generatedCode);
    addThread('ai', '[已将生成代码插入光标处]', '');
    showToast('已插入到光标位置', 'ok');
  }
}

$('btn-assistant-send').addEventListener('click', sendAssistant);
$('btn-assistant-stop').addEventListener('click', () => { if (asstAbort) asstAbort.abort(); });
$('assistant-input').addEventListener('input', autoResizeAssistantInput);
$('assistant-input').addEventListener('keydown', (e) => {
  if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) { e.preventDefault(); sendAssistant(); }
});
document.querySelectorAll('.mode-btn').forEach((b) => b.addEventListener('click', () => setAssistantMode(b.dataset.mode)));
$('btn-apply-code').addEventListener('click', applyCode);
if ($('btn-insert-code')) $('btn-insert-code').addEventListener('click', insertGeneratedCode);
if ($('btn-copy-gen')) {
  $('btn-copy-gen').addEventListener('click', () => {
    copyText(generatedCode || $('assistant-code').textContent, $('btn-copy-gen'), '已复制生成代码');
  });
}
$('btn-clear-chat').addEventListener('click', clearChat);

// 初始化空状态快捷指令
renderEmptyAssistantState();
