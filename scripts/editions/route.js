function challenge({id,intro,draw,btn,grid,rand,shuffle,range,report,finish}) {
  const dive=id==='HollowSignal';
  const resource=dive?'氧气':'燃油';
  const cargo=dive?'信标':'货箱';
  intro.textContent='点相邻格移动，收齐两个'+cargo+' ◆ 后抵达 ◎。普通格耗 1，'+(dive?'暗流':'堵车')+' ≋ 耗 3，斜线格不可通行。';
  const neighbors=i=>[i-5,i+5,...(i%5?[i-1]:[]),...(i%5!==4?[i+1]:[])].filter(j=>j>=0&&j<25);
  let tiles,par;
  // Shortest path on a grid with two independent pickup flags.
  function solve() {
    const dist=Array(100).fill(Infinity);
    dist[0]=0;
    const open=new Set([0]);
    while(open.size){
      const state=[...open].reduce((a,b)=>dist[a]<dist[b]?a:b);
      open.delete(state);
      for(const n of neighbors(state%25)){
        const tile=tiles[n];
        if(tile===-1)continue;
        const key=n+25*(Math.floor(state/25)|(tile>0?tile:0));
        const cost=dist[state]+(tile===-2?3:1);
        if(cost<dist[key]){dist[key]=cost;open.add(key);}
      }
    }
    return dist[99];
  }
  do {
    tiles=[0,...shuffle([1,2,-1,-1,-1,-1,-2,-2,-2,...Array(14).fill(0)]),0];
    par=solve();
  } while(!Number.isFinite(par));
  let pos=0,flags=0,budget=par+3;
  const board=grid(5);
  const cells=range(25).map(i=>btn('',()=>{
    flags|=Math.max(0,tiles[i]);
    pos=i;
    budget-=tiles[i]===-2?3:1;
    update();
    if(pos===24 && flags===3 && budget>=0)finish(true,'消耗 '+(par+3-budget)+'，最优 '+par);
    else if(budget<=0)finish(false,resource+'耗尽');
  },board));
  function update() {
    report(resource+' '+Math.max(budget,0)+'　'+cargo+' '+(flags===3?2:flags?1:0)+'/2');
    cells.forEach((c,i)=>{
      const t=tiles[i];
      c.className=t===-1?'wall':'tile';
      c.disabled=t===-1 || !neighbors(pos).includes(i);
      c.textContent=pos===i?'●':i===24?'◎':t===-2?'≋':t>0&&!(flags&t)?'◆':t===-1?'':'·';
      c.setAttribute('aria-label',(1+Math.floor(i/5))+' 行 '+(i%5+1)+' 列 '+c.textContent);
      c.setAttribute('aria-pressed',pos===i);
    });
  }
  update();
}
