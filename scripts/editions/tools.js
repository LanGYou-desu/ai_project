function tools({config,add,action,notify,download,save,load,close}) {
  if (config.id === 'stellarPost' || config.id === 'imaginedWeather') {
    const mail = config.id === 'stellarPost';
    const field = document.querySelector(mail ? '#wish-text' : '#feeling-input');
    const places = mail ? ['凌晨的末班车','考试前夜','第一次远行','盛夏的天台','初雪的下午'] :
      ['雨声停下','旧家拆迁','列车过桥','花店打烊','收到明信片'];
    const feelings = mail ? ['给一年后的自己','给没说再见的人','给远方的朋友','给未来的邻居'] :
      ['安心','失而复得','忐忑','雀跃','若有所失'];
    const sample = list => list[Math.floor(Math.random()*list.length)];
    const draft = add('textarea','');
    draft.maxLength = field.maxLength;
    draft.setAttribute('aria-label','灵感草稿');
    draft.value = field.value;
    add('p','抽取一个场景作为起点。写入前可自由修改，不会自动投递。');
    action('换一个场景',()=>{
      draft.value = mail ? sample(places)+'，'+sample(feelings)+'：' : sample(places)+'时，那种'+sample(feelings)+'的感觉';
    });
    action('填入作品',()=>{
      field.value = draft.value;
      field.dispatchEvent(new Event('input',{bubbles:true}));
      close();
      field.scrollIntoView({block:'center'});
      field.focus({preventScroll:true});
    });
    action('保存为文本',()=>download(draft.value,config.id+'.txt'));
  } else if (config.id === 'personalOs') {
    const note = add('textarea','');
    note.setAttribute('aria-label','便笺内容');
    note.placeholder = '在桌面和应用间暂存文字…';
    note.value = load().text || '';
    note.maxLength = 20000;
    note.oninput = ()=>save({text:note.value});
    add('p','便笺自动保存在本机，与虚拟磁盘分开。');
    action('保存为文本',()=>download(note.value,'便笺.txt'));
    action('清空便笺',()=>{if(confirm('确认清空便笺？')) {note.value=''; note.oninput();}});
  } else if (config.id === 'historyReader') {
    add('p','保存屏幕上已经生成的文字。可先过滤网址和邮箱，下载前请检查预览。');
    const output = add('textarea','');
    output.setAttribute('aria-label','导出预览');
    const read = () => ['date','summary','overview','chapters','ending'].map(id=>document.getElementById(id)?.innerText).filter(Boolean).join('\n\n');
    output.value = read();
    action('重新读取当前章节',()=>{ output.value = read(); });
    action('遮蔽网址与邮箱',()=>{
      output.value=output.value.replace(/https?:\/\/[^\s]+/gi,'[链接]').replace(/[\w.+-]+@[\w.-]+\.[a-z]+/gi,'[邮箱]');
    });
    action('导出当前预览',()=>download(output.value,'阅读札记.txt'));
  } else if (config.id === 'aiCompiler') {
    add('p','在当前文件里找待办标记。点击结果定位到编辑器，全程离线。');
    const list = add('section','');
    action('扫描 TODO / FIXME / HACK',()=>{
      list.replaceChildren();
      const ed = typeof editor !== 'undefined' && editor || window.monaco?.editor?.getEditors?.().find(e=>e.getModel());
      if (!ed) return notify('请先打开文件并等待编辑器就绪。');
      const lines = ed.getModel().getLinesContent();
      let count=0;
      lines.forEach((line,i)=>{
        if (!/\b(TODO|FIXME|HACK)\b/i.test(line)) return;
        count++;
        if (count <= 100) action((i+1)+'　'+line.trim().slice(0,60),()=>{
          close();
          ed.setPosition({lineNumber:i+1,column:1});
          ed.revealLineInCenter(i+1);
          ed.focus();
        },list);
      });
      notify('共 '+count+' 条标记，最多显示 100 条。');
    });
  } else if (config.id === 'shitMover') {
    add('p','选择本地运行记录 JSON，离线汇总处理情况。文件内容不会上传。');
    const file = add('input','');
    file.type = 'file';
    file.accept = '.json';
    const result = add('p','');
    let report = '';
    file.onchange = async () => {
      report = '';
      try {
        if (!file.files[0] || file.files[0].size > 20000000) throw Error();
        const data = JSON.parse(await file.files[0].text());
        if (!data.processed || Array.isArray(data.processed) || typeof data.processed !== 'object') throw Error();
        const rows = Object.values(data.processed);
        const done = rows.filter(r=>r?.status==='done').length;
        const partial = rows.filter(r=>r?.status==='partial').length;
        const sum = key=>rows.reduce((a,r)=>a+(Number.isSafeInteger(r?.[key]) ? r[key] : 0),0);
        const total = sum('sampled');
        report = '总条数 '+rows.length+'，完成 '+done+'，部分完成 '+partial+'，其他 '+(rows.length-done-partial)
          +'。样本 '+total+'，提及比例 '+(total ? (sum('at_comments')*100/total).toFixed(2)+'%' : '暂无')+'。';
        result.textContent = report;
      } catch { result.textContent='请选用包含 processed 的运行记录，大小不超过 20 MB。'; }
    };
    action('导出匿名汇总',()=>report ? download(report,'运行汇总.txt') : notify('请先加载有效记录。'));
  } else if (config.id==='bikeArt') {
    const scene = document.querySelector('svg');
    if (!scene) {
      add('p','进入任一骑行画面，即可打开右侧的放映控制，暂停动画或逐帧查看。');
      for (const card of document.querySelectorAll('.card')) action(card.querySelector('h2').textContent,()=>card.click());
      return;
    }
    action('暂停 / 继续',()=>{
      if (scene.animationsPaused()) scene.unpauseAnimations(); else scene.pauseAnimations();
      close();
    });
    const pos=add('input','');
    pos.type='range'; pos.min='0'; pos.max='60'; pos.step='0.05';
    pos.setAttribute('aria-label','定位到前六十秒');
    pos.value=String(scene.getCurrentTime()%60);
    pos.oninput=()=>{scene.pauseAnimations();scene.setCurrentTime(Number(pos.value));notify(pos.value+' 秒');};
    action('从头播放',()=>{scene.setCurrentTime(0);scene.unpauseAnimations();close();});
  }
}
