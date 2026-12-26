'use strict';
function buildCitadel(field,seed=97213){
 const f=field.fill,rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
 const num=n=>Math.floor(rand()*n),pick=a=>a[num(a.length)];
 const count={halls:0,towers:0,trees:0,bridges:0,houses:0,falls:0};
 const cream=0xffebc7,ash=0xbdb39d,stone=0x938f85,white=0xfff3d9,wood=0x66312b,red=0xb33921,
 verm=0xe44119,dark=0x372634,gold=0xf6b836,light=0xffce71,lantern=0xff4822,water=0x64c7cb;
 const slate=[0x1c4652,0x225060,0x23394a,0x2b5660,0x3c4853,0x1b5055];
 const rocks=[0x456068,0x3e575e,0x657378,0x586768,0x636860,0x394b55,0x717976];
 const greens=[0x627737,0x526734,0x396047,0x597534,0x6e813d];
 function box(x,y,z,w,h,d,c){f(x-(w>>1),y,z-(d>>1),w,h,d,c)}
 function ring(x,y,z,w,h,d,c){
  const a=w>>1,b=d>>1;
  f(x-a,y,z-b,w,h,1,c);f(x-a,y,z+b,w,h,1,c);
  f(x-a,y,z-b,1,h,d,c);f(x+a,y,z-b,1,h,d,c)
 }
 function tree(x,y,z,s=1,pink=false){
  count.trees++;
  const h=(7+num(7))*s;
  box(x,y,z,s,h,s,wood);
  const leaves=pink?[0xbc5161,0xef7c80,0xff9991,0xffb4a7]:[0x173f39,0x23533e,0x277052,0x68893d];
  for(let i=0;i<4;i++){
   const r=(pink?5:4)-Math.floor(i*.7),yy=y+Math.floor(h*(.31+i*.2));
   const a=x+num(3)-1,b=z+num(3)-1;
   box(a,yy,b,(2*r+1)*s,2*s,(r+1)*s,leaves[i]);
   box(a,yy,b,(r+1)*s,2*s+1,(2*r+1)*s,leaves[i]);
   if(pink)box(a+num(6)-3,yy+2,b-2,4*s,2*s,5*s,leaves[i])
  }
 }
 function mesa(x,z,w,d,y,meadow=false){
  const a=w>>1,b=d>>1;
  // Fluted columns at the cliffs, with fractured strata and small pine shelves.
  for(let side=0;side<4;side++){
   const axis=side%2,s=side<2?-1:1,L=axis?b:a;
   for(let i=-L;i<L;){
    const r=4+num(9),h=y-4-num(19),j=Math.min(i+(r>>1),L-3);
    const X=x+(axis?s*(a+num(7)):j),Z=z+(axis?j:s*(b+num(7)));
    box(X,0,Z,r+2,h,r+3,pick(rocks));box(X,h,Z,r+2,2,r+3,pick(greens));
    for(let k=0;k<3;k++){
     const t=3+num(5),u=Math.floor(h*(.3+.64*rand()));
     const xx=X+(axis?s*(r>>1):num(r)-r/2|0),zz=Z+(axis?num(r)-r/2|0:s*(r>>1));
     box(xx,0,zz,t,u,t,pick(rocks));box(xx,u,zz,t,1,t,pick(greens))
    }
    if(num(4)===0)tree(X,h+2,Z);
    i+=r-1
   }
  }
  box(x,0,z,w,y-3,d,pick(rocks));
  box(x,y-3,z,w,3,d,meadow?0x6a833e:stone);
  box(x,y-1,z,w-2,1,d-2,meadow?0x729245:0xc9b894);
  if(!meadow){
   ring(x,y,z,w,2,d,ash);ring(x,y+2,z,w,1,d,cream);
   for(let i=-a;i<=a;i+=6)for(let s of [-1,1])box(x+i,y,z+s*b,2,4,2,cream)
  }
 }
 function lamp(x,y,z){
  box(x,y,z,1,6,1,wood);box(x,y+5,z,3,3,3,lantern);
  box(x,y+8,z,3,1,3,dark);box(x,y+4,z,1,1,1,gold)
 }
 function flag(x,y,z,len=18){
  box(x,y,z,1,len+9,1,dark);box(x,y+len+9,z,1,2,1,gold);
  box(x,y+len+7,z,9,1,1,gold);
  box(x,y+7,z,7,len,1,verm);
  for(let s of [-1,1]){
   box(x+3*s,y+4,z,1,len+2,1,red);
   box(x+2*s,y+len,z+1,1,3,1,gold)
  }
  for(let i=-2;i<=2;i++)box(x+i,y+len-2+Math.abs(i),z+1,1,1,1,gold)
 }
 function roof(x,y,z,a,b,style,rich){
  const layers=b+1,edge=rich?0xd69b38:0x557377;
  box(x,y-1,z,a*2-1,1,b*2-1,wood);
  let last=0;
  for(let i=0;i<layers;i++){
   const u=a-i,v=b-i,dy=Math.floor(i*.38+i*i*.39/b);
   const Y=y+dy;
   box(x,Y,z,2*u+1,1,2*v+1,i===0?edge:style);
   if(i>0&&last!==dy)box(x,Y-1,z,2*u+1,1,2*v+1,style);
   for(const s of [-1,1])for(const q of [-1,1]){
    const X=x+s*u,Z=z+q*v;
    const rise=i<3?3-i:1;
    box(X,Y,Z,1,rise,1,rich?gold:edge);
    if(i<3){
     box(X-s,Y,Z,1,rise,1,style);box(X,Y,Z-q,1,rise,1,style)
    }
    if(i===0){box(X+s,Y+2,Z+q,1,2,1,edge);box(X,Y+2,Z+q,1,1,1,edge);if(rich)box(X+s,Y+4,Z+q,1,1,1,gold)}
   }
   if(v>0&&rich)for(let j=-u+3;j<u-2;j+=3)for(let s of [-1,1])box(x+j,Y+1,z+s*v,1,1,1,0x357276);
   last=dy
  }
  const h=y+last+1;
  box(x,h,z,(a-b)*2+3,1,1,edge);
  for(let s of [-1,1])box(x+s*(a-b+1),h,z,1,2,1,edge);
  return h+1
 }
 function floor(x,y,z,a,b,h,rich,wall){
  box(x,y,z,2*a+1,h,2*b+1,wall);
  ring(x,y,z,2*a+3,2,2*b+3,rich?red:wood);
  for(const s of [-1,1]){
   for(let i=-a;i<=a;i+=rich?5:4){
    const xx=x+i,zz=z+s*(b+1);
    box(xx,y,zz,1,h,1,rich?verm:wood);
    if(i+3<=a){
     box(xx+2,y+3,zz,3,h-5,1,dark);
     box(xx+2,y+4,zz+s,2,h-6,1,num(4)?light:0x965833);
     if(rich){box(xx+2,y+4,zz+2*s,1,h-6,1,red);box(xx,y+h-2,zz+s,3,1,1,gold)}
    }
   }
   for(let i=-b;i<=b;i+=4){
    box(x+s*(a+1),y,z+i,1,h,1,rich?red:wood);
    if(i+3<=b)box(x+s*(a+1),y+3,z+i+2,2,h-5,2,num(3)?light:dark)
   }
  }
  ring(x,y+h-2,z,2*a+5,1,2*b+5,rich?red:wood);
  ring(x,y+h-1,z,2*a+5,1,2*b+5,rich?gold:dark);
  box(x,y,z+b+2,3,6,1,wood);
  if(rich){
   for(let s of [-1,1]){
    box(x+s*a,y+h-5,z+b+3,2,3,2,lantern);
    box(x+s*a,y+h-6,z+b+3,1,1,1,gold)
   }
   box(x,y+h-4,z+b+2,7,3,1,dark);
   for(let i=-1;i<=1;i++)box(x+2*i,y+h-3,z+b+3,1,1,1,gold)
  }
 }
 function hall(x,y,z,a,b,levels=1,grand=false){
  count.halls++;
  box(x,y,z,2*a+7,3,2*b+7,ash);box(x,y+2,z,2*a+9,1,2*b+9,cream);
  y+=3;
  for(let i=0;i<levels;i++){
   const h=grand?15:11;
   floor(x,y,z,a,b,h,true,grand?red:cream);
   const peak=roof(x,y+h,z,a+5,b+5,grand?0x165360:0x1d4950,true);
   if(i===levels-1)return peak;
   y+=h+5;a=Math.max(6,a-3);b=Math.max(5,b-2);
   box(x,y-4,z,2*a+3,5,2*b+3,red)
  }
 }
 function tower(x,y,z,n,a=9){
  count.towers++;
  box(x,y,z,a*2+6,4,a*2+6,ash);box(x,y+3,z,a*2+7,1,a*2+7,white);y+=4;
  for(let i=0;i<n;i++){
   const b=Math.max(4,a-Math.floor(i*.82)),h=i===0?12:9;
   box(x,y-4,z,2*b+1,4,2*b+1,red);
   floor(x,y,z,b,b,h,true,i%2?cream:0xb93e27);
   const peak=roof(x,y+h,z,b+4,b+4,0x1b4651,true);
   y=i===n-1?peak:y+h+4
  }
  box(x,y,z,1,11,1,gold);for(let i=0;i<4;i++)box(x,y+i*2,z,3,1,3,gold)
 }
 function house(x,y,z){
  const a=6+num(3),b=4+num(2),n=1+num(3),style=pick(slate);
  count.houses++;
  for(let i=0;i<n;i++){
   floor(x,y,z,a,b,8,false,pick([cream,white,0xe5c799,0xd89b6c,0xd86c3d]));
   if(i<n-1)box(x,y+8,z,2*a+5,1,2*b+5,style);
   y+=9
  }
  roof(x,y-1,z,a+2,b+2,style,false)
 }
 function ward(x,y,z,n,m){
  for(let j=0;j<m;j++)for(let i=0;i<n;i++){
   const X=x+(i-(n-1)/2)*24,Z=z+(j-(m-1)/2)*21;
   if(num(9)===0)tree(X,y,Z,2,true);
   else house(X,y,Z);
   if(num(2))tree(X-10,y,Z+7,1,num(3)===0);
   if(num(3)===0)lamp(X+9,y,Z+8)
  }
 }
 function gate(x,y,z,a=14){
  hall(x,y,z,a,6);
  box(x,y,z,11,11,22,0);
  for(let s of [-1,1]){
   box(x+s*6,y,z+8,2,12,2,red);
   box(x+s*8,y+7,z+10,3,4,3,lantern)
  }
  box(x,y+11,z+9,13,2,2,red)
 }
 function bridge(x,z,length,y,alongZ=false,slope=0){
  count.bridges++;
  const L=length>>1;
  function span(i,j,h,w,d,c){if(alongZ)box(x+j,h,z+i,d,1,w,c);else box(x+i,h,z+j,w,1,d,c)}
  for(let i=-L;i<=L;i++){
   const Y=y+Math.round(slope*i/L+5*(1-i*i/(L*L)));
   if(alongZ)box(x,Y+1,z+i,13,14,1,0);else box(x+i,Y+1,z,1,14,13,0);
   span(i,0,Y,1,13,i%6?0xc1804b:0xe9ba71);
   span(i,0,Y-1,1,15,wood);
   for(const s of [-1,1]){
    for(let k=2;k<=5;k++)span(i,s*6,Y-k,1,2,k===4?gold:red);
    for(const k of [2,4])span(i,s*6,Y+k,1,1,verm);
    const offset=Math.abs(i)%(length>110?44:36);
    const depth=5+Math.floor(Math.pow((offset-(length>110?22:18))/(length>110?22:18),2)*19);
    span(i,s*5,Y-depth,1,2,wood);span(i,s*5,Y-depth-1,1,2,red);
    if(i%5===0){
     for(let k=0;k<=5;k++)span(i,s*6,Y+k,1,1,red);
     span(i,s*6,Y+6,1,1,gold)
    }
    if(i%20===0){
     for(let k=5;k<10;k++)span(i,s*6,Y+k,1,1,wood);
     for(let k=8;k<=10;k++)span(i,s*6,Y+k,2,2,lantern)
    }
   }
   if(i%(length>110?44:36)===0){
    if(alongZ)box(x,0,z+i,13,Y-3,6,stone);else box(x+i,0,z,6,Y-3,13,stone);
    for(let j=0;j<3;j++)span(i,0,Y-5-j*7,10,15,ash)
   }
  }
 }
 function falls(x,y,z,w){
  count.falls++;
  box(x,y-2,z+4,w+4,2,20,stone);box(x,y,z+3,w,1,23,water);
  for(let j=0;j<w;j++){
   const height=y+1-num(3);
   f(x-(w>>1)+j,0,z+13,1,height,1+num(3),water)
  }
 }
 function stair(x,z,y,steps,width){
  for(let i=0;i<steps;i++){
   box(x,y-i,z+i,width+4,12,1,0);
   box(x,0,z+i,width+4,y-i,1,stone);
   box(x,y-i,z+i,width,1,1,i%6?ash:cream);
   for(let s of [-1,1]){
    box(x+s*(width/2+1),y-i,z+i,2,3,2,cream);
    if(i%8===0)lamp(x+s*(width/2+1),y-i+2,z+i)
   }
  }
 }
 // Outer peaks
 for(let i=-3;i<=3;i++){
  const x=i*84,z=-224+num(23),y=65+num(86);
  mesa(x,z,65,73,y,true);
  for(let j=0;j<15;j++)tree(x+num(57)-28,y,z+num(58)-29,1+num(2),num(7)===0);
  if(i%2) tower(x,y,z,3+num(3));else hall(x,y,z,15,8,2)
 }
 // Three principal mountains and the stepped city below the palace.
 mesa(0,-50,211,183,127);
 mesa(0,-48,143,119,168);
 for(let s of [-1,1]){
  mesa(57*s,61,85,71,107);
  mesa(55*s,116,79,43,77);
  mesa(213*s,-65,127,143,111);
  mesa(219*s,-82,91,77,s<0?150:145);
  mesa(224*s,41,109,85,85);
  mesa(213*s,112,131,65,72);
  mesa(163*s,215,135,89,62);
 }
 mesa(0,120,39,35,77);
 mesa(0,230,119,81,50);
 for(let s of [-1,1]){
  ward(89*s,127,-48,1,6);ward(39*s,127,-124,3,1);
  ward(60*s,107,57,3,3);ward(57*s,77,114,3,2);
  ward(217*s,111,-19,5,2);ward(219*s,85,41,4,3);
  ward(s*218,72,112,5,3);ward(s*183,62,216,4,4);
  ward(s*42,50,231,1,3);
  for(let j=0;j<5;j++)tree(s*(61+num(6)),168,-96+j*20,2,j%2===0);
  tower(s*48,168,-30,4,8);
  hall(s*46,168,-74,12,8,2);
  hall(s*30,168,-7,11,6);
  flag(s*16,168,5,26);flag(s*31,107,88,19);
  bridge(s*129,-20,60,119,false,-8*s);
  bridge(s*121,114,60,75,false,-2*s);
  bridge(s*200,159,40,67,true,-5);
  bridge(s*78,227,48,56,false,6*s);
  tower(s*110,62,203,4,8);
  falls(s*70,77,138,11);falls(s*240,72,145,16);
  for(let j=0;j<4;j++)tree(s*(13+num(5)),168,-14-j*8,1,j%2===0)
 }
 hall(0,168,-71,29,17,5,true);
 for(let s of [-1,1]){
  flag(s*11,236,-54,27);flag(s*23,196,-52,25);
  flag(s*48,139,13,36);
  flag(s*63,136,13,33)
 }
 hall(0,168,-27,14,7,1,true);
 tower(-220,150,-79,7,11);
 hall(219,145,-91,25,13,3,true);
 for(let s of [-1,1]){
  tree(-220+30*s,150,-86,2,true);
  hall(-220+29*s,150,-61,10,6);
  tower(219+s*31,145,-58,3,6);
  for(let j=0;j<4;j++)tree(219+s*39,145,-99+j*11,1,true);
  tower(280*s,72,109,3,6)
 }
 box(0,168,11,21,23,11,0);stair(0,10,168,92,18);gate(0,77,120);
 bridge(0,164,58,77,true);
 stair(0,193,77,28,16);gate(0,50,230,16);
 for(let s of [-1,1]){
  flag(s*13,50,242);flag(s*16,77,135,26);
  for(let i=0;i<4;i++)lamp(8*s,50,236+6*i)
 }
 // Vermilion shop awnings, spice crates and porters along the southern gate.
 function porter(x,y,z,c){
  box(x,y,z,2,1,1,dark);box(x,y+1,z,2,3,1,c);box(x,y+4,z,2,1,1,0xf7b872);
  box(x,y+5,z,2,1,1,dark);box(x,y+6,z,1,1,1,dark)
 }
 function stall(x,y,z,c){
  box(x,y,z,10,2,4,wood);
  for(let i=-4;i<=4;i++){
   if(i%4===0)box(x+i,y,z,1,7,1,wood);
   for(let j=-3;j<=3;j++)box(x+i,y+7-Math.abs(j>>1),z+j,1,1,1,i%3?c:cream);
   if(i%2===0)box(x+i,y+2,z+1,1,1,1,[verm,gold,0x618442][(i+4)%3])
  }
 }
 for(let s of [-1,1]){
  stall(22*s,50,245,verm);stall(22*s,50,260,0x1a797b);
  stall(30*s,77,131,red);stall(128*s,62,246,red);
  flag(134*s,62,252,23);
  flag(101*s,62,225,29);
  for(let j=0;j<6;j++)porter(s*(4+j*3),50,245+((j*5+12)%16),[red,0x3f7f80,0xda8830][j%3]);
  for(let j=0;j<3;j++)porter(s*(j+1),78,124+j*4,[red,0x25938e,cream][j]);
  porter(3*s,83,164+s*3,red);
  box(s*70,77,137,10,5,3,0);box(s*70,77,137,10,1,3,water)
 }
 // Clear bridge mouths through the parapets and leave a public arcade at each end.
 for(const s of [-1,1]){
  box(s*98,128,-20,16,9,11,0);box(s*158,112,-20,12,9,11,0);
  box(s*89,78,114,11,8,11,0);box(s*154,73,114,11,8,11,0);
  box(s*200,73,141,11,8,10,0);box(s*200,63,179,11,8,8,0);
  box(s*55,51,227,12,8,11,0);box(s*101,63,227,12,8,11,0);
 }
 box(0,50,270,12,8,1,0);
 return count
}
if(typeof module!=='undefined')module.exports=buildCitadel;
