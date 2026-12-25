'use strict';
const Porcelain=(()=>{
  function makeSurface(a,small=false){
    const canvas=document.createElement('canvas'),w=2400,h=1200;
    const scale=small?.2:1;
    canvas.width=w*scale;canvas.height=h*scale;
    const c=canvas.getContext('2d',{willReadFrequently:true});
    c.scale(scale,scale);
    const [label,base,mid,ink,gold]=Clay.glazes[a.glaze];
    const light=a.glaze<2;
    let seed=a.seed;
    const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
    const TAU=2*Math.PI;
    function line(x,y,u,v,color,width=1){
      c.strokeStyle=color;c.lineWidth=width;
      c.beginPath();c.moveTo(x,y);c.lineTo(u,v);c.stroke();
    }
    function circle(x,y,r,color){
      c.fillStyle=color;c.beginPath();c.arc(x,y,r,0,TAU);c.fill();
    }
    function band(y,width,color){c.fillStyle=color;c.fillRect(0,y,w,width);}
    function pine(x,y,size,color){
      c.save();c.translate(x,y);c.scale(size,size);c.fillStyle=color;
      c.fillRect(-.028,-1,.055,1);
      for(let i=0;i<9;i++){
        const tw=.043+i*.033;
        for(const dir of [1,-1]){
          const Y=-1+i*.091,edge=dir*tw*(.5+rand()*.56);
          c.beginPath();c.moveTo(0,Y-.05);c.lineTo(edge,Y+.17);c.lineTo(edge*.38,Y+.13);
          c.lineTo(edge*.67,Y+.186);c.lineTo(0,Y+.1);c.fill();
        }
      }
      c.restore();
    }
    function sun(x,y,r){
      const g=c.createLinearGradient(x,y-r,x+r,y+r);
      g.addColorStop(0,'#d39335');g.addColorStop(.45,'#f4d086');g.addColorStop(1,'#c58938');
      circle(x,y,r,g);
    }
    function birds(x,y,k){
      for(let j=0;j<5;j++){
        c.save();c.translate(x+j*43*k,y+k*(Math.sin(j*1.6)*21-j*13));c.rotate((rand()-.5)*.74);
        const s=(.55+rand()*.7)*k;c.scale(s,s);c.fillStyle=light?'#283f38':ink;
        c.beginPath();c.moveTo(-19,-7);c.quadraticCurveTo(-4,-8,0,2);c.quadraticCurveTo(7,-5,21,-3);
        c.quadraticCurveTo(6,-2,-1,7);c.quadraticCurveTo(-6,-4,-19,-7);c.fill();c.restore();
      }
    }
    function mountains(){
      sun(1261,509,67);sun(311,527,45);
      for(let layer=0;layer<7;layer++){
        const harmonics=[2,3,6,9,17,31,57,103,173,311,548].map((n,j)=>[TAU*n/w,rand()*TAU,85*Math.pow(.68,j)]);
        const ridge=x=>{
          let y=627+67*layer;
          for(const [freq,phase,amp] of harmonics)y+=Math.sin(x*freq+phase)*amp;
          return y+Math.cos((x-1194)*TAU/600)*68-32*Math.sin(x*TAU/480);
        };
        const dark=['#97b3a8','#729a8d','#4b837b','#326961','#205951','#10433f','#102e31'];
        const tone=light?dark[layer]:ink;
        c.save();c.beginPath();c.moveTo(0,h);
        for(let x=0;x<=w;x+=2)c.lineTo(x,ridge(x));
        c.lineTo(w,h);c.closePath();c.clip();
        const g=c.createLinearGradient(0,510+layer*67,0,897+layer*62);
        g.addColorStop(0,tone);g.addColorStop(1,layer<5?base:tone);
        c.globalAlpha=light?.63+layer*.055:.13+layer*.055;c.fillStyle=g;c.fillRect(0,0,w,h);
        c.globalAlpha=.09;
        for(let i=0;i<820;i++){
          const x=rand()*w,y=ridge(x)+rand()*183;
          line(x,y,x-rand()*21,y+7+rand()*40,rand()<.5?ink:base,1+rand()*3);
        }
        if(layer===2||layer===5){
          c.globalAlpha=.69;c.strokeStyle=gold;c.lineWidth=2.7;c.beginPath();
          for(let x=0;x<=w;x+=2)c.lineTo(x,ridge(x)+2);c.stroke();
        }
        c.restore();
        if(layer>=3){
          c.globalAlpha=light?.8:.5;
          for(let j=0;j<380;j++){
            const x=rand()*w;
            if(Math.sin(x*.021+layer*4)+Math.cos(x*.063)<.19)continue;
            pine(x,ridge(x)+11,(12+rand()**3*55)*(layer-2)*.43,tone);
          }
          c.globalAlpha=1;
        }
      }
      birds(1055,519,.86);birds(643,473,.67);birds(1887,427,.86);
      for(let j=0;j<960;j++)circle(rand()*w,700+rand()*460,rand()**3*2.65,gold);
    }
    function bamboo(){
      const leaf=(x,y,ang,len)=>{
        c.save();c.translate(x,y);c.rotate(ang);
        c.fillStyle=ink;c.beginPath();c.moveTo(0,0);
        c.bezierCurveTo(.22*len,-.18*len,.66*len,-.08*len,len,.17*len);
        c.quadraticCurveTo(.42*len,.006*len,0,0);c.fill();c.restore();
      };
      sun(1300,537,91);
      for(let j=0;j<16;j++){
        const x=42+j*151+rand()*78,lean=rand()*.66-.33;
        c.globalAlpha=.29+rand()*.66;
        for(let i=0;i<4+Math.floor(rand()*3);i++){
          const u=x+lean*i*152,v=h-i*152;
          line(u,v,u+lean*145,v-146,ink,18-1.7*i);
          line(u-12,v,u+11,v+1,ink,5);
          if(rand()<.36||i===0)continue;
          const dir=rand()<.5?-1:1;
          line(u,v,u+105*dir,v-50,ink,4);
          for(let k=0;k<6;k++)leaf(u+dir*(42+k*13),v-26-k*4,(dir<0?Math.PI:0)+rand()*2-1,70+rand()*99);
        }
      }
      c.globalAlpha=1;
    }
    function crane(x,y,s,angle,dir){
      c.save();c.translate(x,y);c.rotate(angle);c.scale(s*dir,s);
      const feather=light?'#fcf8ed':'#f8f1dc',black='#182f37';
      function path(points,col){
        c.fillStyle=col;c.beginPath();
        for(const [x,y] of points)c.lineTo(x,y);
        c.closePath();c.fill();
      }
      line(-31,1,-139,16,black,2.5);line(-31,3,-121,23,black,2.6);
      for(const sign of [-1,1]){
        c.save();c.scale(1,sign);
        for(let n=0;n<11;n++){
          const dx=-84+n*8;
          path([[9,3],[-48,20],[dx,68+n*3],[dx-17,63+n*3],[-68,20]],black);
        }
        path([[-52,6],[-60,45],[-74,56],[-49,54],[-30,82],[-9,100],[10,67],[26,49],[19,22],[41,1]],feather);
        for(let j=0;j<6;j++)line(6,22,-55+j*10,48+5*j,gold,1.2);
        c.restore();
      }
      path([[-77,8],[-36,-13],[6,-15],[61,-4],[100,-12],[102,-5],[55,7],[1,16]],feather);
      line(28,0,103,-9,black,7);
      circle(104,-11,9,feather);circle(103,-15,6,'#cd4129');circle(109,-11,2.5,black);
      path([[112,-13],[153,-8],[112,-7]],black);c.restore();
    }
    function flock(){
      sun(1211,586,138);
      for(let j=0;j<17;j++){
        const x=rand()*w,y=360+rand()*651;
        for(let i=0;i<3;i++)line(x-i*30,y+i*11,x+153+i*12,y+i*11,gold,2);
      }
      for(let i=0;i<4;i++){
        crane(i*600+85,610,1.24,-.42,1);crane(i*600+334,833,.81,.31,-1);
      }
    }
    function waves(){
      for(let i=0;i<10;i++){
        const y=552+74*i;
        for(let j=-1;j<=15;j++){
          const x=j*160+i%2*80;
          for(let n=0;n<7;n++){
            c.beginPath();c.arc(x,y,82-n*11,Math.PI,TAU);
            c.fillStyle=n===0?ink:base;c.fill();
            c.strokeStyle=n===3?gold:ink;c.lineWidth=3.3;c.stroke();
          }
        }
      }
    }
    c.fillStyle=base;c.fillRect(0,0,w,h);
    [mountains,bamboo,flock,waves,()=>{}][a.motif]();
    if(a.motif!==4){
      band(0,12,gold);band(26,3,gold);band(42,2,gold);
      band(1144,3,gold);band(1156,9,gold);band(1169,31,base);
    }
    if(a.mark.trim()){
      const letters=Array.from(a.mark.trim()).slice(0,4);
      const x=1397,y=655;
      const n=letters.length>2?2:1;
      c.fillStyle='#ac3924';c.fillRect(x,y,n*34+8,Math.ceil(letters.length/n)*40+8);
      c.strokeStyle='#ffcc97';c.lineWidth=1.4;c.strokeRect(x+3,y+3,n*34+2,Math.ceil(letters.length/n)*40+2);
      c.font='bold 32px STKaiti,KaiTi,serif';c.textBaseline='middle';c.textAlign='center';c.fillStyle='#ffdfae';
      letters.forEach((letter,i)=>c.fillText(letter,x+21+34*(n-1-Math.floor(i/2)),y+24+i%2*40,32));
    }
    if(!small){
      const speckle=c.getImageData(0,0,w,h),data=speckle.data;
      for(let i=0;i<data.length;i+=4){
        const v=(rand()-.5)*8-(rand()<.0014?rand()*84:0);
        data[i]+=v;data[i+1]+=v;data[i+2]+=v;
      }
      c.putImageData(speckle,0,0);
    }
    return canvas;
  }
  return {makeSurface};
})();
