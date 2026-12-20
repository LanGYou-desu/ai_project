function challenge({id,intro,draw,btn,grid,pick,shuffle,report,finish}) {
  const ink=id==='inkSaga';
  const pairs=ink?['日月明','月月朋','木木林','人人从','亻木休','女马妈','言吾語','日青晴','日生星','田力男','鱼羊鲜','小土尘']:
    ['paf','tus','kig','lab','pon','nam','mak','fac','nor','wit','rus','lem'];
  const deck=shuffle(pairs).slice(0,5);
  let turn=0,errors=0;
  intro.textContent=ink?'按左右或上下顺序选两枚偏旁合成目标字。同一个偏旁可点两次。':'按次序演化词根。从四条规则里挑三条，各用一次。可以撤回重排。';
  const target=draw('output','');
  const word=draw('output','');
  const slots=grid(ink?3:2);
  const message=draw('p','');
  const rules=[['加 na',s=>'na'+s],['a → e',s=>s.replaceAll('a','e')],['去尾',s=>s.slice(0,-1)],['倒序',s=>[...s].reverse().join('')]];
  let step,history,goal;
  const undo=btn('撤回',()=>{
    if(history.length){
      const [last,b]=history.pop();
      b.disabled=false;
      word.textContent=last;
      message.textContent='';
    }
  });
  undo.hidden=ink;
  function stage(){
    report('第 '+(turn+1)+' / 5 组');
    const base=deck[turn];
    history=[];
    goal=ink?base[2]:shuffle(rules).slice(0,3).reduce((s,r)=>r[1](s),base);
    target.textContent='目标　'+goal;
    slots.replaceChildren();
    step=0;
    word.textContent=ink?'':base;
    if(ink){
      const tiles=[...new Set([...base.slice(0,2),...shuffle(pairs).map(p=>p[0])])].slice(0,6);
      for(const glyph of shuffle(tiles))btn(glyph,()=>attempt(glyph===base[step],word.textContent+glyph),slots);
    } else for(const rule of shuffle(rules)){
      const b=btn(rule[0],()=>{
        if(history.length>=3)return;
        history.push([word.textContent,b]);
        b.disabled=true;
        word.textContent=rule[1](word.textContent);
        if(history.length===3) {
          if(word.textContent!==goal){
            errors++;
            message.textContent='词形不符，可撤回重排。';
            return;
          }
          message.textContent=base+' → '+goal;
          if(++turn===5)return finish(true,'失误 '+errors+' 次');
          stage();
        }
      },slots);
    }
  }
  function attempt(ok,value) {
    if(!ok){
      errors++;
      message.textContent='再试一次。提示　'+deck[turn][step];
      return;
    }
    message.textContent='';
    word.textContent=value;
    if(++step===2){
      message.textContent=value+' → '+deck[turn][2];
      if(++turn===5)return finish(true,'失误 '+errors+' 次');
      stage();
    }
  }
  stage();
}
