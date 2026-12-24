'use strict';
// THE VANISHED 前端：聊天 / 通知 / 证据 / 案件板 / 检查点 / 结局
(function () {
  const chatBox = document.getElementById('chatBox');
  const noticeBox = document.getElementById('noticeBox');
  const fileList = document.getElementById('fileList');
  const fileViewer = document.getElementById('fileViewer');
  const board = document.getElementById('board');
  const progressList = document.getElementById('progressList');
  const clock = document.getElementById('clock');
  const attentionEl = document.getElementById('attention');
  const speedSel = document.getElementById('speedSel');
  const restartBtn = document.getElementById('restartBtn');
  const cpModal = document.getElementById('checkpointModal');
  const cpQuestion = document.getElementById('cpQuestion');
  const cpOptions = document.getElementById('cpOptions');
  const cpExplain = document.getElementById('cpExplain');
  const cpClose = document.getElementById('cpClose');
  const endModal = document.getElementById('endingModal');
  const endTitle = document.getElementById('endTitle');
  const endScore = document.getElementById('endScore');
  const endText = document.getElementById('endText');
  const endClose = document.getElementById('endClose');

  const SENDERS = {
    linwei: '林薇',
    laozhou: '老周',
    zhaoshifu: '赵师傅'
  };
  const SUSPECTS = [
    { name: '老周（运维主管）', before:'负责机房运维。', file:'请假审批.txt', desc:'核对审批人、代班安排和机房进出时间。' },
    { name: '赵师傅（门卫）', before:'负责夜班巡逻。', file:'值班表.txt', desc:'对照巡查时间，查找独立目击记录。' },
    { name: '陈姐（保洁）', before:'负责楼层清洁。', file:'值班表.txt', desc:'核对当班区域与最后一次巡查时间。' },
    { name: '林薇', before:'失踪的同事，巡查单未归档。', file:'门禁记录.txt', desc:'核对最后一次进门记录与离线消息的时间。' }
  ];
  const PROGRESS = [
    { key: 'sys-0', text: '00:00 接班，发现林薇不在工位' },
    { key: 'chat-1', text: '收到林薇延迟送达的消息' },
    { key: 'ev-1', text: '查看门禁记录' },
    { key: 'ev-2', text: '查看摄像头日志' },
    { key: 'ev-3', text: '查看值班表' },
    { key: 'ev-4', text: '查看请假审批' },
    { key: 'ev-5', text: '查看配电间访问日志' },
    { key: 'chat-5', text: '解码林薇的 base64 消息' },
    { key: 'ev-6', text: '查看定时邮件（关键）' },
    { key: 'ev-7', text: '查看系统广播' },
    { key: 'ending-1', text: '做出最终选择' }
  ];

  let state = null;
  let lastChatCount = 0;
  let lastNoticeCount = 0;
  let lastFileCount = 0;
  let pendingCid = null;
  let awaitingClose = false;   // 正在展示检查点解析，别被下一次轮询关掉
  let endingShown = false;     // 结局弹窗只自动弹一次

  function pad2(n) { return n < 10 ? '0' + n : String(n); }

  function fmtClock(sec) {
    const s = Number(sec) > 0 ? Number(sec) : 0;
    const h = Math.floor(s / 3600);
    const m = Math.floor((s % 3600) / 60);
    return pad2(h) + ':' + pad2(m);
  }

  function renderChat() {
    const msgs = state.delivered.filter(e => e.kind === 'chat' || e.kind === 'system');
    if (msgs.length === lastChatCount) return;
    lastChatCount = msgs.length;
    chatBox.innerHTML = '';
    for (const e of msgs) {
      const div = document.createElement('div');
      if (e.kind === 'system') {
        div.className = 'msg system';
        div.textContent = e.text;
      } else {
        div.className = 'msg ' + (SENDERS[e.from] ? e.from : 'system');
        const head = document.createElement('span');
        head.className = 'mhead';
        head.textContent = (SENDERS[e.from] || e.from) + ' · ' + e.time;
        div.appendChild(head);
        div.appendChild(document.createTextNode(e.text));
      }
      chatBox.appendChild(div);
    }
    chatBox.scrollTop = chatBox.scrollHeight;
  }

  function renderNotices() {
    const notices = state.delivered.filter(e => e.kind === 'toast');
    if (notices.length === lastNoticeCount) return;
    lastNoticeCount = notices.length;
    noticeBox.innerHTML = '';
    for (const e of notices) {
      const div = document.createElement('div');
      div.className = 'notice';
      const t = document.createElement('span');
      t.className = 'ntitle';
      t.textContent = '通知：' + e.title + '  ';
      div.appendChild(t);
      div.appendChild(document.createTextNode(e.text));
      noticeBox.appendChild(div);
    }
    noticeBox.scrollTop = noticeBox.scrollHeight;
  }

  const clues=new Map();
  const connections=new Map();
  let caseId, fileVersion=0, requestVersion=0, answering=false;
  const journalKey = 'vanished.case.v1';
  function saveBoard() {
    try {
      localStorage.setItem(journalKey,JSON.stringify({caseId,clues:[...clues],connections:[...connections]}));
    } catch { attentionEl.title='设备存储不可用，摘录仅保留在此页面。'; }
  }
  function restoreBoard(id) {
    if (caseId===id) return;
    caseId=id;
    clues.clear(); connections.clear(); fileVersion++;
    try {
      const log=JSON.parse(localStorage.getItem(journalKey));
      if (log?.caseId!==id) return;
      const viewed=new Set(state.evidenceViewed);
      for(const [file,text] of log.clues) {
        if(viewed.has(file) && typeof text==='string') clues.set(file,text.slice(0,200));
      }
      for(const [file,marks] of log.connections) {
        if(!clues.has(file)) continue;
        const valid={};
        for(const {name} of SUSPECTS) if([1,2].includes(marks?.[name])) valid[name]=marks[name];
        connections.set(file,valid);
      }
    } catch { /* An incomplete note must not block the case. */ }
  }
  async function openFile(file) {
    const version=++fileVersion;
    const r = await fetch('/api/view', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ file: file })
    });
    const d = await r.json();
    if(version!==fileVersion)return;
    fileViewer.innerHTML = '';
    const pre = document.createElement('pre');
    pre.textContent = d.content || (d.message || '（文件读取失败）');
    fileViewer.appendChild(pre);
    if(d.content){
      const pin=document.createElement('button');
      const label=()=>pin.textContent=clues.has(file)?'移除证据摘录':'摘录选中文字到推理板';
      label();
      pin.onclick=()=>{
        if(clues.has(file)){
          clues.delete(file);
          connections.delete(file);
        }
        else {
          const selection=window.getSelection();
          const inside=selection.rangeCount && pre.contains(selection.getRangeAt(0).commonAncestorContainer);
          const excerpt=(inside?selection.toString():'').trim()||pre.textContent;
          clues.set(file,excerpt.slice(0,200));
        }
        saveBoard();label();renderBoard();
      };
      pin.onmousedown=e=>e.preventDefault();
      fileViewer.prepend(pin);
    }
    refresh();
  }

  function renderFiles() {
    const files = state.delivered.filter(e => e.kind === 'evidence');
    if (files.length !== lastFileCount) {
      lastFileCount = files.length;
      fileList.innerHTML = '';
      for (const e of files) {
        const div = document.createElement('button');
        div.className = 'fitem' + (state.evidenceViewed.indexOf(e.file) >= 0 ? ' viewed' : '');
        div.textContent = String(fileList.children.length+1).padStart(2,'0')+'　'+e.name;
        div.addEventListener('click', function () { openFile(e.file); });
        fileList.appendChild(div);
      }
    } else {
      // 更新已读状态
      const items = fileList.querySelectorAll('.fitem');
      files.forEach(function (e, i) {
        if (items[i]) items[i].classList.toggle('viewed', state.evidenceViewed.indexOf(e.file) >= 0);
      });
    }
  }

  function renderBoard() {
    const key=JSON.stringify([[...connections],[...clues],state.evidenceViewed,state.delivered.map(e=>e.id)]);
    if(board.dataset?.key===key)return;
    if(board.dataset)board.dataset.key=key;
    board.innerHTML = '';
    const head = document.createElement('div');
    head.style.cssText = 'font-size:11px;color:var(--dim);margin-bottom:8px;';
    head.textContent = '关系人 · 点击证据标记支持或矛盾，再点摘录核对';
    board.appendChild(head);
    const pinned=clueText();
    if(pinned){
      const review=document.createElement('p');
      review.style.whiteSpace='pre-wrap';
      review.textContent=pinned;
      board.prepend(review);
      const events=[];
      for(const [file,text] of clues){
        if(!state.delivered.some(e=>e.kind==='evidence' && e.file===file))continue;
        for(const hit of text.matchAll(/(?:[01]?\d|2[0-3])[:：][0-5]\d/g)){
          const time=hit[0].replace('：',':').padStart(5,'0');
          events.push({time,file,detail:text.slice(Math.max(0,hit.index-6),hit.index+24)});
        }
      }
      if(events.length){
        const timeline=document.createElement('details');
        const title=document.createElement('summary');
        title.textContent='按钟点核对摘录 · '+events.length;
        timeline.appendChild(title);
        // This shift straddles midnight. Keep evening entries before the new day.
        const night = entry => (Number(entry.time.slice(0,2))+12)%24*60+Number(entry.time.slice(3));
        events.sort((a,b)=>night(a)-night(b));
        for(const e of events){
          const row=document.createElement('button');
          row.textContent=e.time+'  '+e.file+'  '+e.detail;
          row.style.cssText='width:100%;text-align:left;white-space:normal;margin-top:5px';
          row.onclick=()=>openFile(e.file);
          timeline.appendChild(row);
        }
        board.insertBefore(timeline,review);
      }
    }
    const viewed = new Set(state.evidenceViewed);
    for (const s of SUSPECTS) {
      const div = document.createElement('div');
      div.className = 'suspect';
      const disputed = [...connections.values()].some(m=>m[s.name]===2);
      div.classList.toggle('hot',disputed);
      const n = document.createElement('div');
      n.className = 'sname';
      n.textContent = s.name;
      const d = document.createElement('div');
      d.className = 'sdesc';
      d.textContent = viewed.has(s.file) ? s.desc : s.before;
      div.appendChild(n);
      div.appendChild(d);
      for(const [file,excerpt] of clues){
        if(!state.delivered.some(e=>e.kind==='evidence'&&e.file===file))continue;
        const mark=connections.get(file)?.[s.name]||0;
        const row=document.createElement('button');
        row.style.cssText='display:block;width:100%;text-align:left;white-space:normal;margin-top:5px';
        row.textContent=['待判断','支持','矛盾'][mark]+' · '+file;
        row.title=excerpt;
        row.onclick=()=>{
          const entry=connections.get(file)||{};
          entry[s.name]=(mark+1)%3;
          connections.set(file,entry);
          saveBoard();renderBoard();
        };
        div.appendChild(row);
        if(mark){
          const quote=document.createElement('button');
          quote.style.cssText='white-space:normal;text-align:left;color:'+(mark===1?'#71d7b4':'#eda57f');
          quote.textContent=excerpt.slice(0,78)+' ↗';
          quote.onclick=()=>openFile(file);
          div.appendChild(quote);
        }
      }
      board.appendChild(div);
    }
    const hint = document.createElement('div');
    hint.style.cssText = 'font-size:11px;color:var(--dim);margin-top:10px;line-height:1.6;';
    hint.textContent = '提示：真正的 Windows 通知会直接弹到你的屏幕上——错过通知就可能错过线索。证据文件真实存在于 evidence/ 目录，可以随时用资源管理器打开。';
    board.appendChild(hint);
  }

  function renderProgress() {
    progressList.innerHTML = '';
    for (const p of PROGRESS) {
      const div = document.createElement('div');
      const event = state.delivered.find(e=>e.id===p.key);
      const done = event && (event.kind!=='evidence' || state.evidenceViewed.includes(event.file));
      div.className = 'pitem' + (done ? ' done' : '');
      div.textContent = event ? p.text : '等待新线索';
      progressList.appendChild(div);
    }
  }

  function clueText(){
    const files=new Set(state.delivered.filter(e=>e.kind==='evidence').map(e=>e.file));
    return [...clues].filter(([file])=>files.has(file)).map(([file,text])=>'◆ '+file+'\n'+text).join('\n\n');
  }
  function renderCheckpoint() {
    if (awaitingClose || answering) return;   // 玩家还没点“继续”，保持解析可见
    if (!state.checkpoint) {
      cpModal.classList.add('hidden');
      pendingCid = null;
      return;
    }
    if (pendingCid === state.checkpoint) return;
    pendingCid = state.checkpoint;
    const cp = state.delivered.find(e => e.kind === 'checkpoint' && e.cid === state.checkpoint);
    if (!cp) return;
    cpQuestion.textContent = cp.question;
    if(clueText()){
      const review=document.createElement('details');
      const heading=document.createElement('summary');
      heading.textContent='对照已摘录的证据';
      review.style.cssText='max-height:25vh;overflow:auto;white-space:pre-wrap;font-size:14px';
      review.append(heading,document.createTextNode(clueText()));cpQuestion.append(review);
    }
    cpOptions.innerHTML = '';
    cpExplain.classList.add('hidden');
    cpClose.classList.add('hidden');
    for (const opt of cp.options) {
      const b = document.createElement('button');
      b.className = 'cpOption';
      b.textContent = opt.label;
      b.dataset.oid = opt.id;
      b.addEventListener('click', async function () {
        if (answering || awaitingClose) return;
        answering=true;
        const btns = cpOptions.querySelectorAll('.cpOption');
        btns.forEach(btn=>btn.disabled=true);
        let d;
        try {
          const r = await fetch('/api/answer', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ cid: cp.cid, option: opt.id })
        });
          d = await r.json();
          if (!r.ok || !d.ok) throw new Error(d.message || '未收到答复');
        } catch (error) {
          btns.forEach(btn=>btn.disabled=false);
          cpExplain.textContent='提交未确认，请核对后重试。';
          cpExplain.classList.remove('hidden');
          refresh();
          return;
        } finally { answering=false; }
        // 标色：正确选项由服务器在作答后返回（correctOption），作答前不下发
        btns.forEach(function (btn) {
          const id = btn.dataset.oid;
          if (id === d.correctOption) btn.classList.add('correct');
          else if (id === opt.id) btn.classList.add('wrong');
          btn.disabled = true;
        });
        if (d.ok === false) {
          cpExplain.textContent = d.message || '作答失败。';
        } else {
          cpExplain.textContent = (d.correct ? '✓ 正确。' : '✗ 错误。') + d.explain;
        }
        cpExplain.classList.remove('hidden');
        cpClose.classList.remove('hidden');
        awaitingClose = true;   // 阻止下一次轮询把弹窗和解析一起关掉
        refresh();
      });
      cpOptions.appendChild(b);
    }
    cpModal.classList.remove('hidden');
  }

  function correctCount() {
    let n = 0;
    for (const e of state.delivered) {
      if (e.kind === 'checkpoint' && e.answeredCorrectly === true) n++;
    }
    return n;
  }

  function renderEnding() {
    if (!state.ended) {
      endModal.classList.add('hidden');
      endingShown = false;
      return;
    }
    if (endingShown) return;   // 玩家关掉之后不再自动弹出
    endingShown = true;
    endTitle.textContent = '结局：' + (state.endingTitle || state.ending || '');
    endScore.textContent = '注意力 ' + state.finalScore + ' 分 · 查看了 ' +
      state.evidenceViewed.length + ' 份证据 · 答对 ' + correctCount() + ' 个检查点';
    // 结局正文由服务器从 lib/story.js 的 ENDINGS 下发，前端不再重复维护一份
    endText.textContent = state.endingText || '';
    endModal.classList.remove('hidden');
  }

  async function refresh() {
    const ticket=++requestVersion;
    let next;
    try {
      const r=await fetch('/api/state',{cache:'no-store'});
      if (!r.ok) throw new Error('offline');
      next=await r.json();
    } catch {
      if(ticket===requestVersion) clock.textContent='连接中断 · 正在重试';
      return;
    }
    if(ticket!==requestVersion) return;
    if(state && state.stats.startedAt!==next.stats.startedAt){location.reload();return;}
    state=next;
    restoreBoard(state.stats.startedAt);
    if (document.activeElement!==speedSel) speedSel.value=String(state.speed);
    clock.textContent = '已过 ' + fmtClock(state.elapsed);
    attentionEl.textContent = '注意力 ' + state.attention;
    renderChat();
    renderNotices();
    renderFiles();
    renderBoard();
    renderProgress();
    renderCheckpoint();
    if (!answering && !awaitingClose) renderEnding();
  }

  speedSel.addEventListener('change', async function () {
    await fetch('/api/speed', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ speed: Number(speedSel.value) })
    });
    refresh();
  });

  restartBtn.addEventListener('click', function () {
    if (confirm('确定重新开始？所有进度和证据文件将被重置。')) {
      fetch('/api/restart?fresh=1', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: '{}'
      }).then(function (r) { return r.json(); }).then(function () {
        try { localStorage.removeItem(journalKey); } catch {}
        location.reload();
      });
    }
  });

  cpClose.addEventListener('click', function () {
    awaitingClose = false;
    cpModal.classList.add('hidden');
    pendingCid = null;
    refresh();
  });

  endClose.addEventListener('click', function () {
    endModal.classList.add('hidden');
  });

  refresh();
  setInterval(refresh, 1500);
})();
