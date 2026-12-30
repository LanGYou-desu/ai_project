// Bake the game's world coordinates into a single optional high-resolution chart.
// Run node test/build-atlas.js from the game root.
'use strict';
const {chromium}=require(require.resolve('playwright-core',{paths:[__dirname+'/../../../website']}));
const path=require('node:path'),fs=require('node:fs');
async function drawAtlas(){
  await Promise.all([...Paint.images,Paint.market].map(img=>img.decode()));
  const el=document.createElement('canvas'),w=8192,h=6480;
  el.width=w;el.height=h;
  const c=el.getContext('2d',{alpha:false}),tau=Math.PI*2;
  document.body.replaceChildren(el);
  document.body.style.cssText='margin:0;padding:0;background:#0a3452;display:block';
  c.scale(w/6700,h/5300);c.translate(3350,2700);
  const ink='#102d46',ivory='#fff7ce',gold='#ffda87';
  let state=248;
  const rng=()=>((state=Math.imul(1664525,state)+1013904223>>>0)/4294967296);
  function ellipse(x,y,rx,ry,stroke,weight=1){
    c.beginPath();c.ellipse(x,y,rx,ry,0,0,tau);
    c.strokeStyle=stroke;c.lineWidth=weight;c.stroke();
  }
  function glow(x,y,rx,ry,stops){
    c.save();c.translate(x,y);c.scale(rx,ry);
    const g=c.createRadialGradient(0,0,0,0,0,1);
    stops.forEach((color,i)=>g.addColorStop(i/(stops.length-1),color));
    c.fillStyle=g;c.fillRect(-1,-1,2,2);c.restore();
  }
  function text(s,x,y,size,color=ivory){
    c.font='bold '+size+'px "STKaiti","KaiTi",serif';c.textAlign='center';c.textBaseline='middle';
    c.fillStyle=color;c.lineJoin='round';c.lineWidth=size*.15;c.strokeStyle=ink;c.strokeText(s,x,y);c.fillText(s,x,y);
  }
  function star(x,y,r,col){
    c.beginPath();for(let i=0;i<8;i++){
      const t=i*tau/8,d=i%2?r*.25:r;
      c.lineTo(x+d*Math.cos(t),y+d*Math.sin(t));
    }
    c.closePath();c.fillStyle=col;c.fill();
  }
  function compass(x,y,r){
    c.save();c.translate(x,y);
    for(const q of [.49,.64,.7,.94])ellipse(0,0,r*q,r*q,'#e4c482a3',3);
    for(let i=0;i<64;i++){
      c.rotate(tau/64);c.fillStyle=gold;
      c.fillRect(-1,-r*.94,2,i%4?8:24);
    }
    for(let i=0;i<8;i++){
      c.rotate(tau/8);
      for(const s of [1,-1]){
        c.beginPath();c.moveTo(0,0);c.lineTo(s*r*.15,-r*.14);c.lineTo(0,-r*(i%2?1:.6));
        c.closePath();c.fillStyle=s>0?'#ffebac':'#b47942';c.fill();
      }
    }
    star(0,0,r*.36,ink);star(0,0,r*.23,ivory);c.restore();
  }
  // Shallow banks around the 21 centres, then the currents and rhumb lines.
  c.fillStyle='#0c3353';c.fillRect(-3350,-2700,6700,5300);
  glow(0,-50,4360,3270,['#0b7995','#095c82','#093450']);
  for(const a of Sea.lands){
    const k=a.small?.47:1;
    glow(a.x,a.y,k*1060,k*805,['#009db6','#0086ad','#067fa2aa','#16769e00']);
  }
  c.beginPath();
  for(let i=-3000;i<=3000;i+=500){c.moveTo(i,-2700);c.lineTo(i,2600)}
  for(let i=-2500;i<=2500;i+=500){c.moveTo(-3350,i);c.lineTo(3350,i)}
  for(let i=0;i<32;i++){c.moveTo(2720,-2040);c.lineTo(2720+8500*Math.cos(i*tau/32),-2040+8500*Math.sin(i*tau/32))}
  c.strokeStyle='#91cccf32';c.lineWidth=1.6;c.stroke();
  for(let i=0;i<26000;i++){
    const x=rng()*6700-3350,y=rng()*5300-2700,d=3+rng()*17;
    c.fillStyle=i%3?'#7fcfd431':'#06285147';
    c.fillRect(x,y,d,1.7);if(i%3===1)c.fillRect(x-5,y+3,d*.53,1.6);
    if(i%31===0)star(x,y,3+rng()*6,'#adf5e9b8');
  }
  for(const pts of [[-3130,-1040,-1758,-319,1047,-1415,3300,-1188],[-3120,1352,-1752,360,742,1526,3302,543],[-1062,2524,1702,2032,2236,2337,3149,1568],[-2320,-1800,-1173,-2080,955,-1459,2188,-2492]]){
    c.beginPath();c.moveTo(...pts.slice(0,2));c.bezierCurveTo(...pts.slice(2));
    c.strokeStyle='#a1e1df76';c.lineWidth=3;c.setLineDash([9,18]);c.stroke();
  }
  c.setLineDash([]);
  // Flood only the surrounding key colour. Preserve inland pools and glass roofs.
  function openWater(art){
    const g=art.getContext('2d'),w=art.width,h=art.height;
    const frame=g.getImageData(0,0,w,h),pixels=frame.data;
    const queue=new Uint32Array(w*h),seen=new Uint8Array(w*h);
    let head=0,tail=0;
    function visit(k){
      if(seen[k])return;
      seen[k]=1;
      const i=k*4;
      if(pixels[i+3]&&!(pixels[i]<45&&Math.abs(pixels[i+1]-134)<29&&Math.abs(pixels[i+2]-174)<30))return;
      pixels[i+3]=0;queue[tail++]=k;
    }
    for(let x=0;x<w;x++){visit(x);visit(w*(h-1)+x)}
    for(let y=0;y<h;y++){visit(y*w);visit(y*w+w-1)}
    while(head<tail){
      const k=queue[head++];
      if(k%w)visit(k-1);
      if(k%w<w-1)visit(k+1);
      if(k>=w)visit(k-w);
      if(k<w*(h-1))visit(k+w);
    }
    g.putImageData(frame,0,0);
  }
  for(const a of Sea.lands){
    const m=Paint.coast(a.level),s=m.scale;
    c.save();c.translate(m.origin.x,m.origin.y);c.scale(s,s);
    c.imageSmoothingEnabled=true;c.imageSmoothingQuality='high';
    openWater(m.art);c.drawImage(m.art,0,0);
    if(m.detail)c.drawImage(m.detail,256-m.x0,160-m.y0,1024,720);
    c.restore();
  }
  for(const a of Sea.lands){
    const y=Math.max(...a.level.outline.map(p=>p.y))+(a.small?54:76),r=a.small?102:151;
    c.save();c.translate(a.x,y);c.fillStyle='#0c2d48e8';c.strokeStyle='#ffda87b3';c.lineWidth=2;
    c.beginPath();c.moveTo(-r,0);c.lineTo(-r+22,-r*.27);c.lineTo(r-22,-r*.27);c.lineTo(r,0);
    c.lineTo(r-22,r*.27);c.lineTo(-r+22,r*.27);c.closePath();c.fill();c.stroke();
    for(const d of [-1,1])star(d*(r-14),0,7,gold);
    text(a.name,0,1,a.small?39:59,a.small?ivory:gold);c.restore();
  }
  compass(2720,-2040,290);
  text('北',2720,-2392,55,gold);
  text('余 日 海 图',-2380,-2240,175,gold);
  text('风 迹 绘 卷　 ·　 借 风 历  二 四 八 年',-2380,-2072,43);
  for(const y of [-2410,-1970]){
    c.fillStyle=gold;c.fillRect(-2980,y,1200,3);
    for(const x of [-2980,-2380,-1780])star(x,y,16,gold);
  }
  for(const d of [31,43,62]){
    c.strokeStyle=d===43?gold:'#e7ca8de0';c.lineWidth=d===43?6:2;
    c.strokeRect(-3350+d,-2700+d,6700-2*d,5300-2*d);
  }
  for(const x of [-3288,3288])for(const y of [-2638,2538])star(x,y,42,gold);
}
(async()=>{
  const browser=await chromium.launch(process.env.BROWSER_PATH?{executablePath:process.env.BROWSER_PATH}:{channel:process.platform==='win32'?'msedge':'chrome'});
  try{
    const page=await browser.newPage({viewport:{width:8192,height:6480}});
    const root=path.resolve(__dirname,'..');
    // Give local textures one origin for the water mask. No web server is needed.
    await page.route('**/*',route=>{
      const name=new URL(route.request().url()).pathname.slice(1);
      if(!/^(index\.html|(?:assets|css|js)\/[\w.-]+\.(?:webp|css|js))$/.test(name))return route.abort();
      return route.fulfill({path:path.join(root,name)});
    });
    await page.goto('http://windfolio.test/index.html');
    await page.evaluate(drawAtlas);
    const jpeg=await page.screenshot({type:'jpeg',quality:97,timeout:60000});
    // file:// pages cannot fetch sibling files into a Blob. Keep a single
    // lazy-loaded, downloadable copy of the JPEG in the offline package.
    fs.writeFileSync(path.join(root,'assets/sea-8k.js'),'document.currentScript.dataset.jpeg="'+jpeg.toString('base64')+'";\n');
    if(process.env.SHOTS)fs.writeFileSync(path.join(process.env.SHOTS,'sea-8k.jpg'),jpeg);
    console.log('Rendered 8192 × 6480',jpeg.length);
  }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
