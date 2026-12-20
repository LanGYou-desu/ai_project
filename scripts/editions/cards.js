function challenge({intro,shuffle,range,draw,btn,grid,report,finish}) {
  intro.textContent='每手选三张，使点数恰好等于目标。一枚筹码能让一张牌翻倍。再点同张牌可取消选择。';
  let turn=0,tries=0;
  const target=draw('output','');
  const hand=grid(4);
  const total=draw('output','');
  const boost=btn('翻倍筹码',()=>{
    armed=!armed;
    if(!armed)double=-1;
    update();
  });
  const check=btn('结算',()=>{
    tries++;
    if(sum()!==goal){total.textContent='点数不符，再试一次';return;}
    if(++turn===4)return finish(true,'共结算 '+tries+' 手');
    deal();
  });
  let cards,goal,selected,armed,double;
  const sum=()=>selected.reduce((s,i)=>s+cards[i]*(i===double?2:1),0);
  function update(){
    [...hand.children].forEach((b,i)=>{
      b.textContent=cards[i]+(double===i?'×2':'');
      b.setAttribute('aria-pressed',selected.includes(i));
    });
    check.disabled=selected.length!==3;
    boost.setAttribute('aria-pressed',armed);
    total.textContent='合计 '+sum()+'  /  '+goal+(armed&&double<0?'　点一张牌翻倍':'');
  }
  function deal(){
    selected=[];armed=false;double=-1;
    const deck=shuffle(range(15).map(n=>n+1)).slice(0,8);
    goal=deck[0]*(turn?2:1)+deck[1]+deck[2];
    cards=shuffle(deck);
    report('第 '+(turn+1)+' / 4 手');
    target.textContent='目标 '+goal;
    hand.replaceChildren();
    cards.forEach((n,i)=>btn(n,()=>{
      if(armed&&double<0){
        if(!selected.includes(i)&&selected.length===3)return;
        if(!selected.includes(i))selected.push(i);
        double=i;
      } else if(selected.includes(i)){
        selected=selected.filter(k=>k!==i);
        if(i===double){double=-1;armed=false;}
      } else if(selected.length<3)selected.push(i);
      update();
    },hand));
    update();
  }
  deal();
}
