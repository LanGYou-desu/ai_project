'use strict';
// All three routes start with the same budget. Resolve letters without random events.
const builds=[[6,'farm'],[15,'home'],[22,'home'],[16,'farm'],[10,'upgrade'],[11,'home'],[4,'home'],null,null,[10,'upgrade'],[13,'home'],[24,'home'],null,null,[10,'upgrade'],[18,'home'],null,null];
function route(ending){
 const ops=[];
 for(let day=1;day<=18;day++){
  if(day%3===2)ops.push(['choice',day===14?2:1]);
  const item=builds[day-1];
  if(ending&&item&&!(ending===1&&[12,16].includes(day)))ops.push(['build',...item]);
  ops.push(['day'])
 }
 return ops
}
module.exports=route;
