'use strict';
// 档案馆-7 前端：终端 + 任务面板
(function () {
  const termOut = document.getElementById('termOut');
  const termInput = document.getElementById('termInput');
  const promptEl = document.getElementById('prompt');
  const taskList = document.getElementById('taskList');
  const storyLog = document.getElementById('storyLog');
  const actBadge = document.getElementById('actBadge');
  const doneBadge = document.getElementById('doneBadge');
  const flagCount = document.getElementById('flagCount');
  const hintBtn = document.getElementById('hintBtn');
  const resetBtn = document.getElementById('resetBtn');
  const doneOverlay = document.getElementById('doneOverlay');
  const doneStats = document.getElementById('doneStats');
  const doneClose = document.getElementById('doneClose');

  let state = null;
  let history = [];
  let histIdx = -1, draft = '', completed = false;
  let queue = Promise.resolve();
  function enqueue(task) {
    queue = queue.then(task).catch(err=>addLine('操作失败，进度已保留。'+err.message,'err'));
  }

  const ACT_NAMES = { 1: '第 1 幕 · 门房大厅', 2: '第 2 幕 · 数据迷宫', 3: '第 3 幕 · 核心室', 4: '已完成' };

  function esc(s) {
    return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  }

  function addLine(text, cls) {
    const div = document.createElement('div');
    div.className = 'line' + (cls ? ' ' + cls : '');
    div.textContent = text;
    termOut.appendChild(div);
    termOut.scrollTop = termOut.scrollHeight;
    return div;
  }

  function addPrompt(line) {
    const div = document.createElement('div');
    div.className = 'line prompt-line';
    div.textContent = promptEl.textContent + ' ' + line;
    termOut.appendChild(div);
  }

  function renderState() {
    if (!state) return;
    actBadge.textContent = ACT_NAMES[state.act] || '第 ' + state.act + ' 幕';
    doneBadge.classList.toggle('hidden', !state.done);
    flagCount.textContent = state.solved.length + ' / ' + state.stats.totalFlags;
    hintBtn.textContent = '获取提示（已用 ' + state.hintsUsed + ' 次）';
    // 任务
    taskList.innerHTML = '';
    const acts = [1, 2, 3];
    for (const a of acts) {
      const h = document.createElement('div');
      h.style.cssText = 'font-size:11px;color:#d8a657;margin:8px 0 4px;';
      h.textContent = ACT_NAMES[a];
      taskList.appendChild(h);
      for (const t of (state.tasks[a] || [])) {
        const d = document.createElement('div');
        d.className = 'task' + (t.solved ? ' solved' : '');
        d.textContent = t.text;
        taskList.appendChild(d);
      }
    }
    // 故事
    storyLog.innerHTML = '';
    for (const s of state.story) {
      const d = document.createElement('div');
      d.className = 'story-item';
      d.textContent = s;
      storyLog.appendChild(d);
    }
    storyLog.scrollTop = storyLog.scrollHeight;
    if (state.done && !completed) {
      completed=true;
      doneOverlay.classList.remove('hidden');
      const mins = state.stats.finishAt ? Math.max(1, Math.round((state.stats.finishAt - state.stats.startedAt) / 60000)) : '?';
      doneStats.textContent = '耗时约 ' + mins + ' 分钟 · 执行 ' + state.stats.commandsRun + ' 条命令 · 收集 ' + state.solved.length + ' 个口令';
    }
  }

  async function fetchState() {
    try {
      const r = await fetch('/api/state');
      if (!r.ok) throw new Error('HTTP ' + r.status);
      state = await r.json();
      promptEl.textContent='guest@archive-7:'+(state.cwd||'/')+'>';
      renderState();
    } catch (e) {
      addLine('无法连接服务器：' + e.message, 'err');
    }
  }

  async function runCommand(line) {
    if(line==='clear'){termOut.replaceChildren();return;}
    addPrompt(line);
    let data = null;
    try {
      const r = await fetch('/api/exec', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ line: line })
      });
      data = await r.json();
      if (!r.ok) {
        addLine(String(data.error || ('请求失败：HTTP ' + r.status)), 'err');
        return;
      }
    } catch (e) {
      addLine('无法连接服务器：' + e.message, 'err');
      return;
    }
    state = data.state;
    const out = String(data.output || '');
    if (out) {
      const lines = out.replace(/\n$/, '').split('\n');
      let isErr = data.code !== 0;
      let isFlag = /^✓ 口令正确/.test(out.trim());
      for (const l of lines) {
        addLine(l, isErr ? 'err' : (isFlag ? 'flag' : ''));
      }
    }
    promptEl.textContent = 'guest@archive-7:' + data.cwd + '>';
    renderState();
  }

  termInput.addEventListener('keydown', function (e) {
    if (e.isComposing) return;
    if (e.key === 'Enter') {
      const line = termInput.value.trim();
      if (!line) return;
      history.push(line);
      histIdx = -1;
      termInput.value = '';
      draft='';
      enqueue(()=>runCommand(line));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      if (history.length) {
        if(histIdx<0) draft=termInput.value;
        histIdx = histIdx < 0 ? history.length - 1 : Math.max(0, histIdx - 1);
        termInput.value = history[histIdx];
      }
    } else if (e.key === 'ArrowDown') {
      e.preventDefault();
      if (histIdx >= 0) {
        histIdx++;
        termInput.value = histIdx < history.length ? history[histIdx] : draft;
        if (histIdx >= history.length) histIdx = -1;
      }
    }
  });

  termOut.addEventListener('click', function () { termInput.focus(); });

  hintBtn.addEventListener('click', function () {
    enqueue(()=>runCommand('hint'));
  });

  resetBtn.addEventListener('click', function () {
    if (confirm('确定重置进度？世界文件会保留。')) {
      enqueue(async ()=>{
        const response=await fetch('/api/reset',{method:'POST',headers:{'Content-Type':'application/json'},body:'{}'});
        if(!response.ok) throw new Error('重置未完成');
        const d=await response.json();
        history=[]; histIdx=-1; draft=''; completed=false;
        promptEl.textContent='guest@archive-7:'+(d.cwd||'/')+'>';
        state = d.state;
        termOut.innerHTML = '';
        renderState();
        addLine('—— 进度已重置 ——', 'ok');
      });
    }
  });

  doneClose.addEventListener('click', function () {
    doneOverlay.classList.add('hidden');
  });

  // 启动
  addLine('档案馆-7 终端已连接。输入 help 查看可用命令。', 'ok');
  addLine('提示：先看看 欢迎.txt 和 诗.txt。', '');
  enqueue(fetchState);
  const strip=document.createElement('nav');
  strip.className='command-strip';
  strip.setAttribute('aria-label','补全命令');
  for(const [label,command] of [['列目录','ls'],['回上级','cd ..'],['看文件','cat '],['对照','compare '],['笔记','note '],['查标记','mark'],['帮助','help']]){
    const button=document.createElement('button');
    button.textContent=label;
    button.title=command;
    button.onclick=()=>{
      termInput.focus();
      const start=termInput.selectionStart, end=termInput.selectionEnd;
      termInput.setRangeText(command,start,end,'end');
      histIdx=-1;
    };
    strip.append(button);
  }
  termOut.after(strip);
  termInput.focus();
})();
