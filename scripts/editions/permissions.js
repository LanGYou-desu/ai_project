function challenge({intro,shuffle,draw,grid,btn,report,finish}) {
  intro.textContent='挑出刚好够用的权限，逐份签发。权限不足会阻止功能，多选会让更多个人信息可见。';
  const entries=[
    ['给一张指定照片录音配文',['所选照片','麦克风']],
    ['向当前文档插入一张现场拍摄的照片',['相机','当前文档写入']],
    ['扫描纸质笔记并添加语音备忘',['相机','麦克风']],
    ['只在本地显示早已缓存的天气',['无额外权限']],
    ['为一张指定照片写入当前位置，并保存到当前文档',['所选照片','本次位置','当前文档写入']],
    ['在地图显示当前所在位置',['本次位置']]
  ];
  const tickets=shuffle(entries);
  let step=0,errors=0;
  const task=draw('output','');
  const board=grid(2);
  const note=draw('p','');
  const permissions=shuffle([...new Set(entries.flatMap(e=>e[1])),'全部照片','通讯录']);
  const granted=new Set();
  permissions.forEach(name=>{
    const b=btn(name,()=>{
      if(granted.has(name))granted.delete(name);
      else granted.add(name);
      b.setAttribute('aria-pressed',granted.has(name));
    },board);
  });
  btn('签发授权',()=>{
    const needed=tickets[step][1];
    const extra=[...granted].filter(n=>!needed.includes(n));
    const missing=needed.filter(n=>!granted.has(n));
    if(extra.length||missing.length) {
      errors++;
      note.textContent='多选 '+extra.length+' 项，缺少 '+missing.length+' 项。';
      return;
    }
    if(++step===tickets.length)return finish(true,'退回 '+errors+' 次');
    update();
  });
  function update(){
    report('申请 '+(step+1)+' / '+tickets.length);
    task.textContent=tickets[step][0];
    note.textContent='';
    granted.clear();
    for(const b of board.children)b.setAttribute('aria-pressed',false);
  }
  update();
}
