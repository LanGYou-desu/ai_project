/* 连续海面纹理在启动时绘制一次。浪线、水鸟、船尾迹和昼色在运行时叠加。 */
const View=(()=>{
  const {rng,vector,dist,sites,ports,rocks,wrap,W,H,complete,label}=Sea
  const tau=2*Math.PI, {sin,cos,abs,PI}=Math
  const cv=document.querySelector('#ocean'),ctx=cv.getContext('2d',{alpha:false})
  const random=rng(123)
  const images=['ports','havens','reefs','sail','faces'].map(name=>{
    const im=new Image();im.src='assets/'+name+'.png';return im
  })
  const ready=Promise.all(images.map(i=>i.decode())).then(()=>Tide.prepare(images))
  function texture(){
    const tile=document.createElement('canvas')
    const w=tile.width=1200,h=tile.height=960
    const g=tile.getContext('2d'),map=g.createImageData(w,h),pixels=map.data
    const mix=(a,b,t)=>a+(b-a)*t
    function noise(nx,ny){
      const grid=Float32Array.from({length:nx*ny},random)
      return (x,y)=>{
        const X=x*nx/w,Y=y*ny/h,i=X|0,j=Y|0,u=X-i,v=Y-j
        const a=j*nx,b=(j+1)%ny*nx,k=(i+1)%nx
        const fx=u*u*(3-2*u)
        return mix(mix(grid[a+i],grid[a+k],fx),mix(grid[b+i],grid[b+k],fx),v*v*(3-2*v))
      }
    }
    const parts=[[4,5],[9,13],[21,34],[46,100],[116,260],[311,604]].map(a=>noise(...a))
    for(let y=0,k=0;y<h;y++)for(let x=0;x<w;x++){
      let v=0,f=.455
      for(const n of parts){v+=f*n(x,y);f*=.56}
      const grain=random()*4
      pixels[k++]=3+v*6+grain
      pixels[k++]=32+v*169+grain
      pixels[k++]=77+v*156+grain
      pixels[k++]=255
    }
    g.putImageData(map,0,0)
    return tile
  }
  const tile=texture()
  const waves=Array.from({length:3360},()=>[random()*1200,random()*960,random()*tau,random()**3])
  let w,h,z,cx,cy,dpr,t,s,clicks=[],wake=[],last=0
  function resize(){
    dpr=Math.min(devicePixelRatio,2);w=innerWidth;h=innerHeight
    cv.width=Math.round(w*dpr);cv.height=Math.round(h*dpr)
    ctx.setTransform(cv.width/w,0,0,cv.height/h,0,0)
    ctx.imageSmoothingQuality='medium'
    cx=w*.5;cy=h*(w<590?.57:.56)
  }
  resize()
  addEventListener('resize',resize)
  function pos(p){const v=vector(s,p);return [cx+v.x*z,cy+v.y*z]}
  function world(x,y){return {x:wrap(s.x+(x-cx)/z,W),y:wrap(s.y+(y-cy)/z,H)}}
  function ellipse(x,y,rx,ry,fill){
    ctx.beginPath();ctx.ellipse(x,y,rx,ry,0,0,tau);ctx.fillStyle=fill;ctx.fill()
  }
  function stroke(color,width=1){
    ctx.strokeStyle=color;ctx.lineWidth=width;ctx.stroke()
  }
  // 日光在风浪上被切成短亮线。亮线跟随海面，光带随一天的时刻变化。
  function sea(light){
    const X=cx/z-s.x,Y=cy/z-s.y
    const ax=X-1200*Math.ceil(X/1200),ay=Y-960*Math.ceil(Y/960)
    const span=w/z,depth=h/z
    ctx.save();ctx.scale(z,z)
    ctx.save();ctx.translate(ax,ay);ctx.fillStyle=waterPattern
    ctx.fillRect(-ax,-ay,span,depth);ctx.restore()
    const path=span*(.22+.36*light.arc)
    const slope=.31
    const grad=ctx.createLinearGradient(path-span*.27,-slope*span*.27,path+span*.27,slope*span*.27)
    grad.addColorStop(0,'#9cefff00')
    grad.addColorStop(.5,light.warm>.35?'#ffd88077':light.night>.4?'#99cfff58':'#abf9ff3b')
    grad.addColorStop(1,'#b6fcff00')
    ctx.fillStyle=grad;ctx.fillRect(0,0,span,depth)
    for(let u=ax-1200;u<span+25;u+=1200)for(let v=ay-960;v<depth+12;v+=960){
      if(u< -1225||v< -972)continue
      for(const [a,b,r,k] of waves){
        if(u+a< -32||u+a>span+32||v+b< -12||v+b>depth+12)continue
        const x=u+a+sin(r+t*.8)*6,y=v+b+cos(r*2+t*.88)*3
        const f=.5+.5*sin(r+t*(.85+k)+sin(b*.04+t))
        const dx=(x+slope*y-path)/span
        const glint=Math.max(0,1-abs(dx)*6)*(1-y/depth*.86)
        const sun=glint*(.3+f)*2
        const len=1.6+(k*16+3)*f
        ctx.globalAlpha=Math.min(.94,(.1+f*.53)*(.45+k*.55)+sun*.58)
        ctx.fillStyle=sun>.42?'#fffbe1':r<1.95?'#01406a':'#a8f6ff'
        ctx.beginPath()
        ctx.moveTo(x-len,y);ctx.lineTo(x-len*.12,y-.45-k*1.4)
        ctx.lineTo(x+len*.45,y-1);ctx.lineTo(x+len,y);ctx.lineTo(x-len*.42,y+.65);ctx.fill()
        if(sun>.58){
          ctx.fillRect(x-len*.5,y+3,2+f*len,.85)
          ctx.fillRect(x+len,y-4,4*f,.9)
        }
        if(k>.915&&f>.87||sun>1.5&&f>.94){
          ctx.globalAlpha=(f-.87)*7.55
          ctx.fillStyle='#fffde9'
          const l=3+6*f*k
          ctx.beginPath()
          ctx.moveTo(x-l,y);ctx.quadraticCurveTo(x,y,x,y-l)
          ctx.quadraticCurveTo(x,y,x+l,y);ctx.quadraticCurveTo(x,y,x,y+l)
          ctx.quadraticCurveTo(x,y,x-l,y);ctx.fill()
        }
      }
    }
    ctx.restore()
  }
  const spriteId=p=>p.type==='port'?p.id:p.type==='find'?15+p.id%2:p.type==='whale'?17:12+p.kind
  function sprite(p,x,y){
    const R=p.w*z
    const island=p.type==='port', whale=p.type==='whale'
    let n=island?p.id%6:p.type==='find'?3+p.id%2:whale?5:p.kind
    const sheet=island?images[Math.floor(p.id/6)]:images[2]
    const height=R*(island?.88:whale?.73:.86)
    const sy=sheet===images[0]?498:sheet===images[1]?501:512
    ctx.save();ctx.translate(x,y)
    if(p.flip)ctx.scale(-1,1)
    if(whale){ctx.globalAlpha=.82;ctx.translate(0,6*sin(t*1.5));ctx.rotate(.035*sin(t))}
    ctx.drawImage(sheet,n%3*512+2,n<3?0:sy,508,n<3?sy:1024-sy,-R/2,-height*(whale?.56:.745),R,height)
    ctx.restore()
    Tide.breakers(ctx,spriteId(p),x,y,R,t,p.flip)
    if(p.type==='find'&&!complete(s,p)||whale){
      for(let i=0;i<14;i++){
        let a=(t*.42+i*.217)%1
        ctx.globalAlpha=sin(a*PI)
        ellipse(x+sin(i*32)*R*.38,y-R*.58*a,1.8,1.8,'#fff8ac')
      }
      ctx.globalAlpha=1
    }
  }
  function marker(x,y,txt,lit,done){
    ctx.save();ctx.translate(x,y)
    const size=w<590?12:15
    ctx.font='bold '+size+'px "Microsoft YaHei",sans-serif'
    ctx.textAlign='center';ctx.textBaseline='middle'
    const a=ctx.measureText(txt).width/2+24,b=size*.5+9
    ctx.beginPath()
    ctx.moveTo(-a+7,-b);ctx.lineTo(a-7,-b);ctx.lineTo(a,0);ctx.lineTo(a-7,b)
    ctx.lineTo(-a+7,b);ctx.lineTo(-a,0);ctx.closePath()
    ctx.shadowColor='#001623aa';ctx.shadowBlur=6;ctx.shadowOffsetY=3
    ctx.fillStyle='#072539e8';ctx.fill();ctx.shadowBlur=ctx.shadowOffsetY=0
    const col=lit?'#ffe28a':done?'#83efcf':'#ffe6ac'
    stroke(col,lit?1.6:1)
    ctx.fillStyle=col;ctx.fillText(done?'✓':lit?'✦':'◇',-a+17,1)
    ctx.fillStyle='#fff5d7';ctx.fillText(txt,8,1)
    ctx.restore()
    clicks.push({x,y,a,b})
  }
  // 记录经过的水域，按航速拉开两道船波。转弯或穿过地图边界时保留原来的弧线。
  function trail(speed,direction){
    if(speed&&t-last>.025){
      wake.push({x:s.x,y:s.y,d:direction,born:t,v:Math.min(speed/350,1.45)})
      last=t
    }
    wake=wake.filter(f=>t-f.born<1.65&&t>=f.born)
    const track=wake.map((f,i)=>{
      const [x,y]=pos(f),age=t-f.born
      return {x,y,age,dx:sin(f.d),dy:-cos(f.d),width:z*(12+age*(26+16*f.v)+sin(f.born*29)*3)}
    })
    ctx.save();ctx.lineCap='round'
    for(let i=1;i<track.length;i++){
      const a=track[i-1],b=track[i],alpha=(1-b.age/1.65)**1.5
      if(Math.hypot(a.x-b.x,a.y-b.y)>56*z)continue
      // 共用顶点的梯形避免半透明圆头线段重叠成珠串。
      ctx.globalAlpha=.27*alpha
      const spanA=a.width*.72,spanB=b.width*.72
      ctx.beginPath();ctx.moveTo(a.x-a.dx*spanA,a.y-a.dy*spanA)
      ctx.lineTo(a.x+a.dx*spanA,a.y+a.dy*spanA)
      ctx.lineTo(b.x+b.dx*spanB,b.y+b.dy*spanB)
      ctx.lineTo(b.x-b.dx*spanB,b.y-b.dy*spanB)
      ctx.fillStyle='#8efef2';ctx.fill()
      for(const side of [-1,1]){
        const x=b.x+side*b.dx*b.width,y=b.y+side*b.dy*b.width
        ctx.beginPath();ctx.moveTo(a.x+side*a.dx*a.width,a.y+side*a.dy*a.width);ctx.lineTo(x,y)
        ctx.globalAlpha=alpha*.33;stroke('#acfff4',8*z)
        ctx.globalAlpha=alpha*.94;stroke('#ebffff',2.3*z)
        for(let m=0;m<4;m++){
          const q=(m+1)*4.24+wake[i].born*21
          ellipse(x+sin(q)*z*14,y+cos(q*4)*z*9,z*(1.6+sin(q*2)),1.2*z,'#eefffd')
          const offset=side*b.width*(.12+.42*cos(q))
          ellipse(b.x+b.dx*offset+3*sin(q),b.y+b.dy*offset+5*cos(q),z*2,z,'#bdfff8a6')
        }
      }
    }
    ctx.restore()
  }
  function sail(speed,direction){
    const r=155*z
    const bob=(sin(t*2)*2.4+sin(t*3.6)*.65)*z
    Tide.reflection(ctx,18,cx,cy+bob,r,t,s.facing<0)
    ctx.save();ctx.translate(cx,cy)
    const shade=ctx.createRadialGradient(0,0,0,0,0,r*.52)
    shade.addColorStop(0,'#011e39ce');shade.addColorStop(1,'#01293f00')
    ctx.save();ctx.scale(1,.27);ellipse(0,0,r*.55,r*.55,shade);ctx.restore()
    ctx.scale(s.facing,1);ctx.translate(0,bob)
    ctx.rotate(.025*sin(t*1.4)+(speed?.128*sin(direction):0))
    ctx.drawImage(images[3],-r*.5,-r*.83,r,r*.92)
    Tide.breakers(ctx,18,0,0,r,t,false)
    if(speed){
      const v=Math.min(1,speed/350)
      for(let i=0;i<36;i++){
        const a=(t*2+i*.618)%1
        const x=r*(.26-a*.58),y=r*(.011+.083*sin(a*PI))
        const h=(12+sin(i*3)*8)*v
        ctx.globalAlpha=1-a
        ellipse(x,y-h*z*sin(a*PI*2),z*(.9+v*2),1.4*z,'#eaffff')
      }
    }
    ctx.restore()
  }
  function shoal(){
    for(let i=0;i<14;i++){
      const x=cx+z*(1440-(2*t*23%2400)+sin(i*42)*88)
      const y=cy+z*(144+cos(t*.5+i*.13)*42+sin(i*9)*54)
      if(x<0||x>w)continue
      ctx.save();ctx.translate(x,y);ctx.scale(z,z)
      ctx.rotate(.34*sin(t*1.4+i))
      ellipse(0,0,9,3,'#002f5866')
      ctx.beginPath();ctx.moveTo(7,0);ctx.lineTo(14,4);ctx.lineTo(14,-4);ctx.fill()
      ctx.restore()
    }
  }
  const climate=[
    null,['#dc72aa','#ffd0e7'],['#ffb448','#ffde75'],['#8adfff','#eafbff'],
    ['#ed5136','#ffa53b'],['#ffe789','#ffe479'],['#76d184','#e9ec8e'],null,
    ['#37ffc7','#efffcc'],['#9637e8','#ef99ff'],['#ed6b1b','#ffbc56'],['#87bdea','#e4fcff']
  ]
  function weather(){
    const port=Sea.nearest(s,ports),c=climate[port.id]
    if(!c)return
    const intensity=Math.max(0,1-dist(s,port)/1950)
    const rise=port.id===4||port.id===9||port.id===5
    ctx.save()
    ctx.globalAlpha=intensity*.15;ctx.fillStyle=c[0];ctx.fillRect(0,0,w,h)
    const petals=port.id===1||port.id===10
    for(let i=0;i<96;i++){
      const x=wrap(i*241.21-s.x*.3+t*26+sin(i+t)*20,w)+w/2
      const y=wrap(i*177.11-s.y*.3+t*(rise?-1:1)*(26+i%16),h)+h/2
      ctx.globalAlpha=intensity*(.65+.35*sin(i+t*2))
      ctx.save();ctx.translate(x,y);ctx.rotate(t+i)
      ellipse(0,0,(petals?5:1.6)*z,2*z,c[1]);ctx.restore()
    }
    ctx.restore()
  }
  function birds(){
    for(let i=0;i<7;i++){
      const x=cx+(-172+sin(t*.27)*186-i*32)*z,y=cy+(-137+cos(t*.23)*35+sin(i*32)*49)*z
      const r=(8+sin(i)*3)*z
      ctx.beginPath();ctx.moveTo(x-r,y-sin(t*4+i)*r*.56)
      ctx.quadraticCurveTo(x-r*.5,y-r*.5,x,y)
      ctx.quadraticCurveTo(x+r*.3,y-r*.7,x+r,y-sin(t*4+i)*r*.47)
      stroke('#0a3d5688',3*z);stroke('#fffbe6',1.8*z)
    }
  }
  function waypoint(target,race){
    if(!target)return
    const [X,Y]=pos(target)
    if(!race&&X>40&&X<w-40&&Y>85&&Y<h-65)return
    const a=Math.atan2(Y-cy,X-cx)
    const r=Math.min((w*.5-49)/(abs(cos(a))||1), (h*.5-105)/(abs(sin(a))||1))
    let x=cx+cos(a)*r,y=cy+sin(a)*r
    if(race&&X>36&&X<w-36&&Y>75&&Y<h-60){
      x=X;y=Y
      ctx.beginPath();ctx.ellipse(x,y,80*z,48*z,0,0,tau);stroke('#ffe27b',4)
    }
    ctx.save();ctx.translate(x,y);ctx.rotate(a);ctx.beginPath();ctx.moveTo(15,0);ctx.lineTo(-8,-10);ctx.lineTo(-3,0);ctx.lineTo(-8,10);ctx.closePath()
    ctx.fillStyle='#ffe18a';ctx.fill();stroke('#62401b',1.6);ctx.restore()
    ctx.textAlign='center';ctx.font='bold 13px Georgia';ctx.fillStyle='#ffe399'
    const text=(dist(s,target)/1000).toFixed(1)+' km'
    ctx.strokeStyle='#062738';ctx.lineWidth=3;ctx.strokeText(text,x,y+29);ctx.fillText(text,x,y+29)
  }
  function dial(target){
    const g=document.querySelector('#radar').getContext('2d')
    g.save();g.clearRect(0,0,320,320);g.translate(160,160)
    function dot(x,y,r,c){g.beginPath();g.arc(x,y,r,0,tau);g.fillStyle=c;g.fill()}
    dot(0,0,154,'#ffdc8c');dot(0,0,151,'#082838');dot(0,0,133,'#cda769')
    dot(0,0,130,'#114764')
    for(let i=0;i<60;i++){
      g.rotate(PI/30);g.fillStyle='#edd194';g.fillRect(-1,-148,2,i%5?6:12)
    }
    g.beginPath();g.arc(0,0,128,0,tau);g.clip()
    g.strokeStyle='#ecf2bf47';g.lineWidth=1.7
    for(let i=-2;i<=2;i++){g.beginPath();g.moveTo(i*52,-130);g.lineTo(i*52,130);g.moveTo(-130,i*52);g.lineTo(130,i*52);g.stroke()}
    g.beginPath();g.arc(0,0,70,0,tau);g.stroke()
    for(const p of rocks.concat(sites)){
      const {x,y}=vector(s,p)
      if(abs(x)>1600||abs(y)>1600)continue
      if(p.type==='rock')dot(x*.09,y*.09,p.w*.033,'#77afaa77')
      else{
        if(p.type==='port')dot(x*.09,y*.09,16,'#609c77')
        dot(x*.09,y*.09,6,p===target?'#ffcf54':complete(s,p)?'#65e3b0':'#ffe6ae')
      }
    }
    if(target){
      const {x,y}=vector(s,target),a=Math.atan2(y,x)
      dot(cos(a)*120,sin(a)*120,8,'#ffcb52')
    }
    g.fillStyle='#fff1c1';g.textAlign='center';g.font='bold 26px Georgia';g.fillText('N',0,-94)
    g.rotate(Sea.wind(s));g.beginPath();g.moveTo(22,0);g.lineTo(-14,-12);g.lineTo(-7,0);g.lineTo(-14,12);g.closePath()
    g.fillStyle='#f9fbeb';g.fill();g.strokeStyle='#063349';g.stroke();g.restore()
  }
  function sunlight(){
    // 每个游戏日 360 秒，和航海钟保持一致。
    const hour=(s.time/15+9)%24
    const sunset=Math.max(0,1-abs(hour-18)/2.25)
    const dawn=Math.max(0,1-abs(hour-6)/2.25)
    const arc=.5+.5*sin((hour-12)*PI/12)
    const night=Math.min(1,Math.max(0,(abs(hour-12)-5.85)/2.7))
    if(s.end===0)return {night:1,warm:0,arc:.32}
    if(s.end===1)return {night:0,warm:0,arc:.6}
    return {night,warm:sunset+dawn,arc}
  }
  // 每个灯点在原画上的相对位置；最后一组是星鲸背上的金纹。
  const lamps=[
    [[.366,.107,4],[.275,.38],[.625,.33],[.75,.44],[.658,.52],[.394,.572],[.54,.494],[.555,.819],[.645,.896],[.312,.63],[.445,.44]],
    [[.425,.32],[.51,.255],[.57,.39],[.68,.365],[.73,.42],[.64,.54],[.36,.49],[.22,.55],[.478,.64],[.56,.85]],
    [[.41,.27],[.324,.14],[.772,.27],[.65,.45],[.277,.498],[.343,.62],[.43,.71],[.52,.59],[.711,.52],[.26,.77]],
    [[.54,.42],[.58,.64],[.394,.59],[.5,.55],[.32,.62],[.66,.74],[.556,.92]],
    [[.456,.17,4],[.61,.346,3],[.387,.4],[.34,.64,4],[.55,.56],[.657,.58],[.72,.67],[.799,.61],[.498,.76,3]],
    [[.441,.406,4],[.43,.22],[.308,.326],[.228,.517],[.696,.448],[.68,.73],[.47,.835]],
    [[.29,.283],[.34,.433],[.7,.432],[.544,.55],[.155,.62],[.627,.717]],
    [[.43,.55],[.36,.68],[.52,.464],[.648,.475],[.73,.68]],
    [[.234,.476],[.36,.36],[.523,.332],[.768,.53],[.705,.723]],
    [[.21,.45,3],[.26,.656],[.35,.512],[.43,.376,3],[.37,.687],[.563,.62],[.704,.682],[.624,.396,3],[.729,.507],[.475,.801]],
    [[.51,.407,4],[.537,.683],[.346,.6],[.225,.55],[.731,.583],[.672,.765]],
    [[.39,.562],[.605,.578],[.394,.759],[.746,.635],[.3,.46]]
  ]
  function glow(x,y,r,color,power){
    ctx.globalAlpha=Math.min(1,power)
    const g=ctx.createRadialGradient(x,y,0,x,y,r)
    g.addColorStop(0,color);g.addColorStop(.18,color+'9b');g.addColorStop(1,color+'00')
    ellipse(x,y,r,r,g)
  }
  function lighting(visible,{night,warm,arc}){
    ctx.save()
    if(warm>0){
      const g=ctx.createLinearGradient(0,0,w*.24,h)
      g.addColorStop(0,'#ff8044ad');g.addColorStop(.42,'#f65a3241');g.addColorStop(1,'#791a662e')
      ctx.globalAlpha=warm;ctx.fillStyle=g;ctx.fillRect(0,0,w,h)
    }
    ctx.globalAlpha=night*.62;ctx.fillStyle='#041343';ctx.fillRect(0,0,w,h)
    ctx.globalCompositeOperation='lighter'
    glow(w*(.22+.36*arc),-h*.13,h*.78,night>.55?'#5478cd':'#ffd793',.25+warm*.45)
    const light=night+.48*warm
    for(const {p,x,y,r} of visible){
      if(p.id===0){
        const X=x-.134*r,Y=y-.562*r
        if(light>.01){
          // 透镜随转动掠过海面，向远处逐渐散开。
          ctx.save();ctx.translate(X,Y);ctx.scale(1,.57);ctx.rotate(t*.59+2.2)
          const beam=ctx.createLinearGradient(0,0,2*r,0)
          beam.addColorStop(0,'#ffdb91bf');beam.addColorStop(.22,'#ffdf984c');beam.addColorStop(1,'#fff8d100')
          ctx.fillStyle=beam;ctx.globalAlpha=light
          ctx.beginPath();ctx.moveTo(0,-4);ctx.lineTo(2*r,-.24*r)
          ctx.lineTo(2*r,.24*r);ctx.lineTo(0,4);ctx.fill();ctx.restore()
        }
        glow(X,Y,r*.076,'#ff9d37',.48+night*.38)
      }
      if(light<.01)continue
      if(p.type==='port'){
        const dye=p.id===3?'#61dcff':p.id===9?'#ff9fc4':p.id===4?'#ff6022':'#ffab3e'
        for(const [u,v,k=1] of lamps[p.id]){
          const a=x+(u-.5)*r,b=y+(v-.745)*r*.88
          const strength=light*(.91+.09*sin(t*3+u*100))
          glow(a,b,r*(.041+k*.016),dye,strength)
          ellipse(a,b,1.6*z,2.45*z,'#fff1a6')
          if(v<.52)continue
          for(let j=0;j<13;j++){
            ctx.globalAlpha=strength*(1-j/13)*.56
            const yy=y+r*(.22+j*.014+sin(u*91+j*2+t)*.006)
            ellipse(a+7*cos(t+4*j+u*99),yy,(1+abs(cos(j+t))*8)*z,z*.9,dye)
          }
        }
      }else if(p.type==='find'||p.type==='whale'){
        glow(x,y-r*(p.type==='whale'?.04:.32),r*.42,'#3ce9ff',light*.43)
      }
    }
    if(light>0){
      glow(cx,cy-26*z,111*z,'#ffab58',light*.27)
      glow(cx-s.facing*53*z,cy-26*z,19*z,'#ffb64e',light)
    }
    ctx.restore()
  }
  // 低空云影与水面以不同的速度移动。以世界长宽的公因数平铺，越界时连续。
  function cloudCover(){
    const canvas=Tide.paper(480,384),g=canvas.getContext('2d')
    const map=g.createImageData(480,384),p=map.data
    const n=Tide.noise(9,10),m=Tide.noise(21,26),f=Tide.noise(42,52)
    for(let j=0,k=0;j<384;j++)for(let i=0;i<480;i++){
      const x=i/480,y=j/384
      const d=.6*n(x*9,y*10)+.29*m(x*21,y*26)+.11*f(x*42,y*52)
      p[k++]=0;p[k++]=19;p[k++]=57;p[k++]=Math.min(62,Math.max(0,(d-.5)*250))
    }
    g.putImageData(map,0,0)
    return canvas
  }
  const cloudPattern=ctx.createPattern(cloudCover(),'repeat')
  const waterPattern=ctx.createPattern(tile,'repeat')
  function shadows(){
    const X=cx/z-s.x*1.2+t*20,Y=cy/z-s.y*1.2+t*6
    const ax=X-2400*Math.ceil(X/2400),ay=Y-1920*Math.ceil(Y/1920)
    ctx.save();ctx.translate(ax*z,ay*z);ctx.scale(5*z,5*z)
    ctx.fillStyle=cloudPattern;ctx.fillRect(-ax/5,-ay/5,w/(5*z),h/(5*z))
    ctx.restore()
  }
  function draw(state,now,speed,angle,dest,target,race,scenic){
    s=state;t=now
    z=Math.min(w/1250,h/780,1.45)*s.zoom
    if(w<680)z=Math.min(.68,Math.max(w/950,h/1900))*s.zoom
    z=Math.max(.39,z)
    const light=sunlight()
    sea(light)
    const visible=[]
    for(const p of [...rocks,...sites]){
      const [x,y]=pos(p),r=p.w*z
      if(x< -r||x>w+r||y< -r||y>h+r)continue
      visible.push({p,x,y,r})
      Tide.bank(ctx,spriteId(p),x,y,r,t)
    }
    visible.sort((a,b)=>a.y-b.y)
    shoal()
    for(const {p,x,y,r} of visible)Tide.reflection(ctx,spriteId(p),x,y,r,t,p.flip)
    trail(speed,angle)
    for(const {p,x,y} of visible)sprite(p,x,y)
    shadows()
    if(dest&&!scenic){
      const [x,y]=pos(dest)
      ctx.save();ctx.setLineDash([3,10]);ctx.beginPath();ctx.moveTo(cx,cy);ctx.lineTo(x,y)
      stroke('#ffffdbab',2);ctx.restore()
      ctx.beginPath();ctx.ellipse(x,y,17,9,0,0,tau);stroke('#ffe087',2)
    }
    sail(speed,angle)
    birds();weather()
    lighting(visible,light)
    const edge=ctx.createRadialGradient(cx,cy,h*.25,cx,cy,Math.hypot(w,h)*.56)
    edge.addColorStop(0,'#00172a00');edge.addColorStop(1,'#00162c65');ctx.fillStyle=edge;ctx.fillRect(0,0,w,h)
    clicks=[]
    if(scenic)return
    for(const {p,x,y,r} of visible)if(p.type!=='rock'){
      const y0=y+r*.25+14
      if(abs(x-cx)<80&&abs(y0-cy)<90)continue
      if(x<0||x>w)continue
      marker(Math.max(54,Math.min(w-54,x)),y0,label(p,s),p===target,complete(s,p))
      clicks.at(-1).p=p
    }
    waypoint(target,race);dial(target)
  }
  function pick(x,y){
    const hit=clicks.find(c=>abs(x-c.x)<c.a&&abs(y-c.y)<c.b)
    if(hit)return hit.p
    return sites.find(p=>{
      const [u,v]=pos(p),r=p.w*z
      return Math.hypot((x-u)/r,(y-v+r*.19)/r)<.45
    })
  }
  function chartSea(g,width,height){
    g.save()
    g.globalAlpha=.34
    g.drawImage(tile,0,0,width,height)
    g.globalAlpha=.5
    const radius=Math.min(width*.062,height*.103)
    g.translate(width*.064,height*.115)
    g.strokeStyle='#f8dda187';g.lineWidth=.8
    for(const r of [.32,.78,.9]){
      g.beginPath();g.arc(0,0,r*radius,0,tau);g.stroke()
    }
    for(let i=0;i<16;i++){
      g.rotate(PI/8)
      const len=radius*(i%4===3?1:i%2?.7:.4)
      g.beginPath();g.moveTo(0,-len);g.lineTo(-radius*.08,-radius*.14)
      g.lineTo(0,0);g.lineTo(radius*.08,-radius*.14);g.closePath();g.stroke()
    }
    g.restore()
  }
  function miniature(g,p,x,y,r){
    const n=p.id%6
    Tide.bank(g,p.id,x,y+r*.33,r*2.24,0)
    g.drawImage(images[p.id<6?0:1],n%3*512+2,n<3?0:501,508,498,x-r,y-r*1.27,r*2,r*2)
  }
  return {draw,world,pick,ready,miniature,chartSea,clear:()=>{wake=[]}}
})()
