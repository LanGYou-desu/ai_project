function challenge({id,intro,rand,shuffle,range,draw,btn,grid,report,finish}) {
  const web=id==='netime';
  const titles=shuffle(web?['个人主页','校园论坛','聊天室','下载站','音乐盒','邮件列表','友情链接','访客留言']:
    ['闸机','电梯','前台','仓库','工位','侧门','茶水间','车库']).slice(0,6);
  intro.textContent=web?'按真实发帖时间恢复页面链。旧站分布在不同时区，先换算到 UTC。所有帖子发于同一天。':
    '按真实时间重排六份记录。每台设备都有时差，快钟需要减去相应分钟数。';
  const time=m=>String(Math.floor(m/60)).padStart(2,'0')+':'+String(m%60).padStart(2,'0');
  const files=titles.map((label,i)=>{
    const offset=rand(11)-5;
    const actual=web?360+i*100+rand(80):1380+i*8+rand(7);
    const hint=web?'UTC'+(offset<0?'':'+')+offset:offset===0?'准时':(offset>0?'快':'慢')+Math.abs(offset)+' 分';
    return {label:label+'　'+time(actual+offset*(web?60:1))+'　'+hint,actual};
  });
  let selected=[];
  const track=draw('output','');
  const cards=grid(1);
  for (const f of shuffle(files)) {
    const b=btn(f.label,()=>{
      selected.push(f);
      b.disabled=true;
      if(selected.length===files.length){
        if(selected.every((s,i)=>s===files[i])){
          update();
          return finish(true,files.map(x=>time(x.actual)).join(' → '));
        }
        const i=selected.findIndex((s,i)=>s!==files[i]);
        track.textContent='第 '+(i+1)+' 项时间不符，请重排';
        return;
      }
      update();
    },cards);
    f.button=b;
  }
  btn('撤回上一步',()=>{const f=selected.pop();if(f)f.button.disabled=false;update();});
  function update(){
    report('归档 '+selected.length+'/6');
    track.textContent=selected.map(f=>f.label.split('　')[0]).join(' → ')||'等待首条记录';
  }
  update();
}
