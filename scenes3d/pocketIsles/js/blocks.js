'use strict';
// User blocks are stored separately so no editing operation can destroy the original island.
const Blocks = (() => {
  const colors=['#ff5440','#ffb938','#87cd36','#129f81','#4185f5','#a16bea','#ff97bc','#fff5ce','#93502f','#283a50'];
  const names=['朱红','琥珀','青柠','松绿','海蓝','紫藤','樱粉','奶白','栗棕','深灰'];
  const limit=1200;
  function valid(b) {
    return b && Number.isInteger(b.x) && Number.isInteger(b.z) && Math.abs(b.x)<=19 && Math.abs(b.z)<=19 &&
      Number.isFinite(b.y) && b.y>=-.5 && b.y<=34 && colors.includes(b.color);
  }
  function read(str) {
    try {
      const data=JSON.parse(str);
      if(Array.isArray(data))return data.filter(valid).slice(0,limit).map(({x,y,z,color})=>({x,y,z,color}));
    } catch { /* Ignore truncated saves. */ }
    return [];
  }
  function history(initial) {
    const stack=[initial];
    let cursor=0;
    return {
      get items(){return stack[cursor];},
      get canUndo(){return cursor>0;},
      get canRedo(){return cursor+1<stack.length;},
      change(items){
        stack.splice(cursor+1,Infinity,items);
        if(stack.length>81)stack.shift();else cursor++;
      },
      undo(){if(cursor>0)cursor--;},
      redo(){if(cursor+1<stack.length)cursor++;}
    };
  }
  function box(b,id) {
    return {...b,id,w:1,h:1,d:1,group:'custom'};
  }
  function solid(b) {
    return !b.group || b.group==='custom' || b.group==='light';
  }
  function candidate(hit,point,normal,color) {
    const snap=(position,size,value,n)=>n===0 ? Math.round(value) : Math.round(position+n*(size+1)/2);
    const x=snap(hit.x,hit.w,point.x,normal.x);
    const z=snap(hit.z,hit.d,point.z,normal.z);
    const y=normal.y!==0 ? hit.y+normal.y*(hit.h+1)/2 :
      hit.group==='custom' ? hit.y : Math.floor(point.y)+.5;
    return {x,y:Math.round(y*1000)/1000,z,color};
  }
  function overlaps(a,b) {
    return solid(b) && Math.abs(a.x-b.x)<(1+b.w)*.5-.01 &&
      Math.abs(a.y-b.y)<(1+b.h)*.5-.01 && Math.abs(a.z-b.z)<(1+b.d)*.5-.01;
  }
  return {read,box,solid,history,candidate,overlaps,valid,colors,names,limit};
})();
if(typeof module!=='undefined')module.exports=Blocks;
