function challenge({id,intro,pick,shuffle,range,draw,btn,grid,report,finish}) {
  const shell=id==='shellQuest';
  const tree=shell?{home:['echo','visitor'],var:['log','mail'],opt:['maps','post']}:
    {客厅:['沙发','茶几'],卧室:['床头','衣柜'],书房:['抽屉','窗台']};
  const items=shuffle(shell?['letter.txt','map.json','memo.md','ticket.csv']:['纸船','钥匙','旧信','糖果']);
  const rooms=Object.keys(tree).flatMap(r=>tree[r].map(n=>r+'/'+n));
  const addresses=shuffle(rooms);
  const tasks=items.map((name,i)=>({name,from:addresses[i],to:addresses[(i+2)%6]}));
  let path=[], moves=0, done=0,holding=false;
  intro.textContent=shell?'在模拟目录间送件。进入子目录或回到上级，取件后再送到指定位置。':'收好房客的四件小物。点房间进入，找到物品后带去新位置。';
  const mission=draw('output','');
  const current=draw('p','');
  const controls=grid(2);
  function update(){
    const task=tasks[done];
    const place=path.join('/');
    mission.textContent=task.name+'　'+(holding?'已取件':'待取件')+'\n'+task.from+' → '+task.to;
    current.textContent=(shell?'当前目录 /':'所在位置　')+(place||(!shell?'家':''));
    report('送达 '+done+'/4　移动 '+moves+' 步');
    controls.replaceChildren();
    const folders=path.length===0?Object.keys(tree):path.length===1?tree[path[0]]:[];
    for(const folder of folders)btn((shell?'cd ':'')+folder,()=>{path.push(folder);moves++;update();},controls);
    if(path.length)btn(shell?'cd ..':'返回',()=>{path.pop();moves++;update();},controls);
    if(place===(holding?task.to:task.from)){
      btn(holding?'放下':'取件',()=>{
        holding=!holding;
        if(!holding && ++done===4)return finish(true,'共移动 '+moves+' 步');
        update();
      },controls);
    }
  }
  update();
}
