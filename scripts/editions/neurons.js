function challenge({intro,rand,range,draw,grid,btn,report,finish}) {
  intro.textContent='用三个旋钮让预测与目标完全相同。横纵轴均为 −2 到 2，左下角为起点。a×横 + b×纵 + c 大于零时亮灯。';
  const predict=([a,b,c])=>range(25).map(i=>a*(i%5-2)+b*(2-Math.floor(i/5))+c>0);
  const params=[0,0,0];
  let target,moves=0;
  do {target=predict(params.map(()=>rand(7)-3));} while(target.every(v=>v===target[0]));
  const charts=grid(2);
  function image(el,title,bits) {
    el.className='dots';
    el.textContent=title;
    for(const [i,v] of bits.entries()){
      if(i%5===0)draw('br','',el);
      draw('span',v?'●':'·',el);
    }
  }
  image(draw('output','',charts),'目标',target);
  const result=draw('output','',charts);
  const dials=params.map((v,i)=>{
    const row=grid(3);
    const adjust=d=>{
      params[i]=Math.max(-3,Math.min(3,params[i]+d));
      moves++;
      update();
    };
    const less=btn('−',()=>adjust(-1),row);
    const out=draw('output','',row);
    const more=btn('+',()=>adjust(1),row);
    return ()=>{
      less.disabled=params[i]===-3;
      more.disabled=params[i]===3;
      out.textContent='abc'[i]+' = '+params[i];
    };
  });
  function update() {
    dials.forEach(f=>f());
    const current=predict(params);
    const n=current.filter((v,i)=>v===target[i]).length;
    image(result,'预测',current);
    report('准确率 '+n*4+'%　调整 '+moves+' 次');
    if(n===25)finish(true,'参数 '+params.join('，'));
  }
  update();
}
