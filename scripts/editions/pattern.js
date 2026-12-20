function challenge({intro,rand,range,draw,grid,btn,report,finish}) {
  intro.textContent='让下方织物与样稿相同。按上方数字翻转一整列，按左边字母翻转一整行。';
  const bits=range(10).map(()=>rand(2));
  if(bits.every(x=>x===bits[0]))bits[0]^=1;
  const target=range(25).map(i=>bits[i%5]^bits[5+Math.floor(i/5)]);
  const values=Array(25).fill(0);
  const sample=draw('output',range(5).map(y=>target.slice(y*5,y*5+5).map(v=>v?'■':'□').join('')).join('\n'));
  sample.className='silk';
  const loom=grid(6);
  loom.style.gap='3px';
  const tiles=[];
  let moves=0;
  draw('span','',loom);
  for(let i=0;i<5;i++)btn(String(i+1),()=>flip(i,false),loom);
  for(let i=0;i<5;i++) {
    btn('ABCDE'[i],()=>flip(i,true),loom);
    for(let j=0;j<5;j++)tiles.push(draw('output','□',loom));
  }
  function flip(n,row){
    for(const i of range(5)){
      const k=row?n*5+i:i*5+n;
      values[k]^=1;
      tiles[k].textContent=values[k]?'■':'□';
    }
    moves++;
    update();
  }
  function update(){
    const count=target.filter((v,i)=>v===values[i]).length;
    report('合拍 '+count+'/25　'+moves+' 梭');
    const optimum=bits.filter(Boolean).length;
    if(count===25)finish(true,moves+' 梭，最少 '+Math.min(optimum,10-optimum)+' 梭');
  }
  update();
}
