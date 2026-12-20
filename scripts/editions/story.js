function story(context) {
  const {config,content,add,action,load,save}=context;
  practice(context);
  const { puzzles, ending } = config;
  const shuffled = items => {
    const result = [...items];
    for (let i=result.length-1;i>0;i--) {
      const n = Math.floor(Math.random()*(i+1));
      [result[i],result[n]]=[result[n],result[i]];
    }
    return result;
  };
  let score = 0, index = 0, best = Number(load().best) || 0;
  function turn() {
    content.replaceChildren();
    if (index === puzzles.length) {
      best = Math.max(best,score);
      save({...load(),best});
      add('small','本次 '+score+' / '+puzzles.length+'　个人最佳 '+best);
      add('p',score === puzzles.length ? ending : '还有线索没有接上。全答对可以读到隐藏尾声。');
      action('再玩一轮',()=>{index=score=0; turn();});
      return;
    }
    const [question,answer,b,c,note] = puzzles[index];
    add('small','支线 '+(index+1)+' / '+puzzles.length+'　答对 '+score+'　最佳 '+best);
    add('p',question);
    for (const text of shuffled([answer,b,c])) {
      action(text,()=>{
        for (const btn of content.querySelectorAll('button')) {
          btn.disabled = true;
          if (btn.textContent === answer) btn.setAttribute('aria-pressed','true');
        }
        const correct = text === answer;
        if (correct) score++;
        index++;
        add('p',(correct ? '答对了。' : '再想一步。')+note);
        action(index === puzzles.length ? '查看结局' : '下一步 →',turn).focus();
      });
    }
  }
  turn();
}
