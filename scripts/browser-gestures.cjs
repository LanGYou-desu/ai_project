'use strict';
// Inline at build time. Each HTML entry stays usable as an independent local file.
// Keep native single-finger scrolling, controls and app-level multi-touch handlers.
const fs=require('node:fs'),path=require('node:path');
const root=path.join(__dirname,'..');
const guard=String.raw`<!-- browser-gestures -->
<style>html,body{touch-action:pan-x pan-y;-webkit-touch-callout:none;overscroll-behavior:none!important}</style>
<script>
(()=>{
  const cancel=e=>{if(e.cancelable)e.preventDefault()};
  const capture={capture:true,passive:false};
  for(const type of ['gesturestart','gesturechange','gestureend'])addEventListener(type,cancel,capture);
  addEventListener('wheel',e=>{if(e.ctrlKey||e.metaKey)cancel(e)},capture);
  addEventListener('touchmove',e=>{if(e.touches.length>1)cancel(e)},capture);
})();
</script>
<!-- /browser-gestures -->`;
let entries=0,changed=0;
function update(name){
  const s=fs.readFileSync(name,'utf8');
  if(!/^<!doctype\s+html/i.test(s.trimStart())&&!/<html\b/i.test(s))return;
  const line=s.includes('\r\n')?'\r\n':'\n';
  const section=guard.replace(/\r?\n/g,line);
  const mark=/<!-- browser-gestures -->[\s\S]*?<!-- \/browser-gestures -->/;
  const viewport=/<meta\b[^>]*\bname\s*=\s*["']?viewport\b[^>]*>/i;
  let out=mark.test(s)?s.replace(mark,()=>section):s.replace(viewport,m=>m+line+section);
  if(!mark.test(out))throw Error('Missing viewport in '+name);
  entries++;
  if(out!==s){
    changed++;
    if(!process.argv.includes('--check'))fs.writeFileSync(name,out);
    else console.error('Outdated gesture guard:',name);
  }
}
function visit(dir){
  for(const d of fs.readdirSync(dir,{withFileTypes:true})){
    if(d.isSymbolicLink()||d.name.startsWith('.')||/^(node_modules|vendor|dist|build|coverage|venv|reverse experiment|hustDesktop|mcLauncher)$/.test(d.name))continue;
    const full=path.join(dir,d.name);
    if(d.isDirectory())visit(full);
    else if(/\.html?$/i.test(d.name)&&!['aoTaiTrail.html','caveEcho.html','fieldArchive.html'].includes(d.name))update(full);
  }
}
for(const dir of ['gamesWeb','gamesDesktop','devTools','scenes3d','webApps','webArt','website/public'])visit(path.join(root,dir));
console.log({entries,changed});
if(changed&&process.argv.includes('--check'))process.exitCode=1;
