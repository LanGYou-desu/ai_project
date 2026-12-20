function challenge({labels,range,rand,shuffle,intro,draw,grid,btn,report,finish}) {
  const [left,right,...options]=labels;
  const supply=[5,5];
  const forecast=shuffle([0,0,0,1,1,1]).flatMap(x=>[x,rand(2)]);
  const demand=i=>i===forecast[turn]?4:1;
  const moves=[[5,0],[0,5],[2,2]];
  let turn=0;
  intro.textContent='坚持 12 轮。先补给，库存上限 9。事件一侧消耗 4，另一侧消耗 1，任一归零即失败。';
  const board=grid(2);
  const gauges=[left,right].map((label,i)=>{
    const box=draw('output','',board);
    const text=draw('span',label,box);
    const meter=draw('meter','',box);
    meter.min=0; meter.max=9; meter.low=3; meter.high=6; meter.optimum=8;
    return ()=>{const v=supply[i];text.textContent=label+' '+v;meter.value=v;};
  });
  const next=draw('output','');
  const controls=grid(3);
  moves.forEach((gain,i)=>btn(options[i]+'\n+'+gain.join(' / +'),()=>{
    for(let j=0;j<2;j++) supply[j]=Math.max(0,Math.min(9,supply[j]+gain[j])-demand(j));
    gauges.forEach(f=>f());
    if(supply.includes(0)) return finish(false,labels[supply.indexOf(0)]+'耗尽，守住 '+turn+' 轮');
    if(++turn===12) return finish(true,'剩余 '+supply.join(' / '));
    render();
  },controls).style.whiteSpace='pre-line');
  function render() {
    report('第 '+(turn+1)+' / 12 轮');
    next.textContent='事件预报\n'+forecast.slice(turn,turn+3).map(x=>options[x+3]).join(' → ');
    gauges.forEach(f=>f());
  }
  render();
}
