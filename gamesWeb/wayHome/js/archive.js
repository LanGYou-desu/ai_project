'use strict';
function makeArchive(C,engines){
 const legacy=['bloomstead.v1','emberSpire.v1','ridgeLine.v1','tidebound.save.v1'];
 const key='wayHome.v1';
 const blank=()=>({id:'wayHome',version:1,routes:{},journeys:{}});
 function verify(i,data){
  if(!engines[i]||!data||typeof data!=='object')throw Error('无法识别路线');
  return i===3?engines[i].restore(JSON.stringify(data)):engines[i].load(data)
 }
 const paths=book=>C.ids.map(id=>C.pathOf(book.routes[id]));
 function active(book){
  const choices=paths(book),sig=C.signature(choices);
  if(!sig)return null;
  const scenes=C.script(choices);
  return {sig,scenes,choices,state:C.read(scenes,book.journeys[sig])}
 }
 function unpack(book,data){
  if(data?.id==='wayHome'){
   const copy=blank();
   if(data.version!==1||!data.routes||!data.journeys||typeof data.routes!=='object'||typeof data.journeys!=='object'||Array.isArray(data.routes)||Array.isArray(data.journeys))throw Error('不支持的版本');
   for(const [id,v] of Object.entries(data.routes))copy.routes[id]=verify(C.ids.indexOf(id),v);
   for(const [sig,j] of Object.entries(data.journeys)){
    if(!/^route(?:\.[01]{8}){4}$/.test(sig))throw Error('终章记录不完整');
    const scenes=C.script(sig.split('.').slice(1).map(s=>[...s].map(Number)));
    if(C.read(scenes,j)!==j)throw Error('终章记录不完整');
    copy.journeys[sig]=j
   }
   return [copy,'整个《归途》存档']
  }
  const i=data?.version===1&&data?.port!==undefined?3:engines.findIndex(g=>g.id&&g.id===data?.id);
  const checked=verify(i,data);
  return [{...book,routes:{...book.routes,[C.ids[i]]:checked}},'「'+C.names[i]+'」这条路线']
 }
 return {key,blank,legacy,paths,active,verify,unpack}
}
if(typeof module!=='undefined')module.exports=makeArchive;
