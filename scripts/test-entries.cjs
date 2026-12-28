'use strict';
// Smoke the playable catalog using local files only. No HTTP listener or live data.
const fs = require('node:fs/promises');
const path = require('node:path');
const {chromium} = require(require.resolve('playwright-core', {paths:[path.resolve(__dirname,'../website')]}));
const root = path.resolve(__dirname, '..');
const manifest = require('../website/data/projects.json');
const folders = {webgames:'gamesWeb',three:'scenes3d',apps:'webApps',art:'webArt'};
const entry = {
  aoTaiTrail:'aoTaiTrail.html', caveEcho:'caveEcho.html', fieldArchive:'fieldArchive.html',
  rainMart:'start.html', hakureiShrine:'hakureiShrine.html', naiwaModel:'gallery.html',
};
const builds = {viceBayHorizon:'dist',stillwater:'dist',personalOs:'dist',inkSaga:'public'};
const origin = 'http://127.0.0.1';
const names = process.argv.slice(2);
const works = manifest.works.filter(w=>w.demo && (!names.length || names.includes(w.id)));
const mime = {'.js':'text/javascript','.mjs':'text/javascript','.css':'text/css','.html':'text/html; charset=utf-8',
  '.json':'application/json','.wasm':'application/wasm','.svg':'image/svg+xml','.glb':'model/gltf-binary'};

async function smoke(browser, {category,id}) {
  const dir = path.join(root,folders[category],id,builds[id] || '');
  const page = await browser.newPage({viewport:{width:800,height:500},serviceWorkers:'block'});
  const errors = new Set();
  page.on('pageerror', e=>errors.add(e.message.slice(0,200)));
  try {
    await page.route('**/*',async route=>{
      const request=route.request(), url=new URL(request.url());
      if(url.origin!==origin) return route.abort();
      let file;
      try { file=path.resolve(dir,'.'+decodeURIComponent(url.pathname)); }
      catch { return route.abort(); }
      if(!file.startsWith(dir+path.sep)) return route.abort();
      if(!['GET','HEAD'].includes(request.method())) return route.fulfill({status:405,body:''});
      const ext=path.extname(file);
      try {
        if(id==='naiwaModel' && url.pathname==='/viewer.js'){
          const deps=path.join(root,'gamesWeb/viceBayHorizon/node_modules');
          const esbuild=require(require.resolve('esbuild',{paths:[deps]}));
          const build=await esbuild.build({entryPoints:[path.join(dir,'viewer.mjs')],bundle:true,nodePaths:[deps],write:false});
          return await route.fulfill({body:Buffer.from(build.outputFiles[0].contents),contentType:mime['.js']});
        }
        const real=await fs.realpath(file);
        if(!real.startsWith(dir+path.sep)) return route.abort();
        return await route.fulfill({path:file,contentType:mime[ext]});
      } catch {
        if(['script','stylesheet','document'].includes(request.resourceType())) errors.add('Missing '+url.pathname);
        return route.fulfill({status:404,body:''});
      }
    });
    const response=await page.goto(origin+'/'+(entry[id]||'index.html'),{waitUntil:'load',timeout:40000});
    if(!response.ok()) throw Error('HTTP '+response.status());
    if(id==='naiwaModel'){
      await page.click('#start');
      await page.waitForSelector('#stage canvas',{timeout:30000});
    }
    await page.setViewportSize({width:390,height:720});
    await page.waitForTimeout(350);
    if(!await page.locator('body').evaluate(b=>b.innerText.trim().length || !!b.querySelector('canvas,svg,img,iframe'))) {
      errors.add('Empty page');
    }
    if(errors.size) throw Error([...errors].join(', '));
  } finally {
    await page.close();
  }
}

(async()=>{
  if(!works.length) throw Error('No matching playable entries');
  const browser=await chromium.launch({
    ...(process.env.BROWSER_PATH ? {executablePath:process.env.BROWSER_PATH} : {channel:process.platform==='win32'?'msedge':'chrome'}),
    args:['--enable-unsafe-swiftshader','--use-angle=swiftshader']
  });
  let failures=0;
  try {
    for(const work of works){
      try { await smoke(browser,work); console.log('PASS',work.id); }
      catch(e){ failures++; console.error('FAIL',work.id,e.message.slice(0,350)); }
    }
  } finally { await browser.close(); }
  console.log(works.length-failures+'/'+works.length+' browser entries passed');
  if(failures)process.exitCode=1;
})().catch(err=>{console.error(err);process.exitCode=1;});
