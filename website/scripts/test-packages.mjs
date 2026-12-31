import { formatBytes } from '../lib/util.js';
import {get as httpGet} from 'node:http';
import unzipper from 'unzipper';
import { chromium } from 'playwright-core';
import { createUserStore } from '../lib/users.js';
import { mkdtemp, rm, readFile, mkdir, writeFile, readdir } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { once } from 'node:events';
import { spawn } from 'node:child_process';
import { createHash, randomBytes, randomUUID } from 'node:crypto';
import assert from 'node:assert/strict';

const storageDir = await mkdtemp(join(tmpdir(), 'archive-test-'));
const password = randomBytes(20).toString('hex');
let child, browser;
try {
  const users = await createUserStore({
    storageDir, adminUsername:'Studio', adminEmail:'admin@example.com', adminPassword:password
  });
  await users.create({username:'Reader',email:'reader@example.com',password});
  users.close();
  child = spawn(process.execPath,['server.js'],{
    cwd:new URL('../',import.meta.url),windowsHide:true,
    env:{...process.env, HOST:'127.0.0.1',PORT:'0',PLAY_BASE:'https://play.example.invalid',DATA_DIR:storageDir, PLAY_DIR:join(storageDir,'play'),
      PACKAGE_DIR:join(storageDir,'packages'),COOKIE_SECURE:'false',MAIL_MODE:'console',
      ADMIN_USERNAME:'Studio',ADMIN_EMAIL:'admin@example.com',ADMIN_PASSWORD:password,SESSION_SECRET:password},
    stdio:['ignore','pipe','inherit']
  });
  const baseURL = await new Promise((resolve,reject) => {
    const timeout = setTimeout(() => reject(new Error('Test server unavailable')),10000);
    child.stdout.on('data', chunk => {
      const url = String(chunk).match(/http:\/\/127\.0\.0\.1:\d+/);
      if (url) { clearTimeout(timeout); resolve(url[0]); }
    });
  });
  browser = await chromium.launch(process.env.BROWSER_PATH ? {executablePath:process.env.BROWSER_PATH} :
    {channel:process.platform === 'win32' ? 'msedge' : 'chrome'});
  const page = await browser.newPage({baseURL,reducedMotion:'reduce'});
  const errors = [];
  page.on('pageerror',e => errors.push(e.message));
  page.setDefaultTimeout(6500);
  const guest = await browser.newPage({baseURL,viewport:{width:390,height:844}});
  guest.setDefaultTimeout(8000);
  guest.on('pageerror',e=>errors.push(e.message));
  const login=await page.request.post('/api/login',{data:{identifier:'Reader',password}});
  assert.equal(login.status(),200);
  const memberHeaders={'x-csrf-token':(await login.json()).csrf};
  const partial=Buffer.from('piece');
  const checksum=b=>createHash('sha256').update(b).digest('hex');
  const partKey=checksum(partial);
  const putPart=(key,data)=>page.request.put('/api/transfers/'+key,{headers:memberHeaders,data});
  const transfer=(chunks,bytes)=>page.request.post('/api/transfers',{headers:memberHeaders,data:{chunks,bytes}});
  assert.equal((await putPart(partKey,Buffer.from('other'))).status(),400);
  assert.equal((await putPart(partKey,partial)).status(),204);
  assert.deepEqual((await (await transfer([partKey],partial.length)).json()).missing,[]);
  const folder=join(storageDir,'example');
  const assets=['dist/index.html','dist/模型/湖面.glb','dist/audio/bgm.ogg','dist/bin/codec.wasm',
    'dist/layers/terrain.dat','dist/纹理/水.ktx2','dist/fonts/demo.woff2','src/game.ts','manual.pdf','LICENSE'];
  const skipped=['.env','node_modules/dep/main.js','.ssh/id_rsa'];
  for(const path of [...assets,...skipped]) {
    const file=join(folder,path);
    await mkdir(dirname(file),{recursive:true});
    await writeFile(file, path==='dist/index.html'?'<p>folder test</p>':randomBytes(path==='dist/bin/codec.wasm'?4*1024**2:330));
  }
  await page.setViewportSize({width:360,height:840});
  await page.goto('/publish/work');
  await page.waitForSelector('body.role-user');
  const control=page.locator('#submissionForm .folder-upload');
  await control.locator('input').setInputFiles(folder);
  await control.getByText(/共 10 个文件/).waitFor();
  await control.locator('summary').click();
  assert.match(await control.locator('pre').innerText(),/跳过  .env/);
  assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
  const chunks=[];
  const input=page.locator('#subPackageInput');
  const length=await input.evaluate(el=>el.files[0].size);
  for(let offset=0;offset<length;offset+=256*1024){
    const part=await input.evaluate(async(el,i)=>{
      const buf=new Uint8Array(await el.files[0].slice(i,i+256*1024).arrayBuffer());
      let text='';
      for(let j=0;j<buf.length;j+=8192)text+=String.fromCharCode(...buf.subarray(j,j+8192));
      return btoa(text);
    },offset);
    chunks.push(Buffer.from(part,'base64'));
  }
  const bytes=Buffer.concat(chunks);
  await page.fill('#submissionForm [name=title]','文件夹测试');
  const payload=bytes;
  const first=payload.subarray(0,4*1024**2);
  const keys=[checksum(first),checksum(payload.subarray(first.length))];
  assert.equal((await putPart(keys[0],first)).status(),204);
  assert.deepEqual((await (await transfer(keys,bytes.length)).json()).missing,[1]);
  let sentParts=0;
  await page.route('**/api/transfers/*',route=>{
    if(++sentParts===1)return route.abort();
    return route.continue();
  });
  const response=page.waitForResponse(r=>r.url().endsWith('/api/submissions') && r.request().method()==='POST');
  await page.click('#subSubmit');
  const sent=await response;
  assert.equal(sent.status(),201,await sent.text());
  const work=(await sent.json()).work;
  assert.equal(sentParts,2);
  assert.equal((await (await transfer(keys,bytes.length)).json()).duplicate,true);
  const retry={title:'repeat',transfer:JSON.stringify({chunks:keys,bytes:bytes.length,request:randomUUID()})};
  const submit=()=>page.request.post('/api/submissions',{headers:memberHeaders,multipart:retry});
  const retryId=(await (await submit()).json()).work.id;
  assert.equal((await (await submit()).json()).work.id,retryId);
  assert.equal((await page.request.delete('/api/my/works/'+retryId,{headers:memberHeaders})).status(),200);
  assert.equal(work.status,'pending');
  assert.equal(work.kind,'web');
  assert(work.storageBytes>work.downloadSize);
  assert.equal(work.downloadSize,bytes.length);
  await page.waitForFunction(label=>document.querySelector('#studioStats > div:last-child strong')?.textContent===label,formatBytes(bytes.length));
  const url='/downloads/'+work.id+'.zip';
  const play='/play/u/'+work.id+'/';
  assert.equal((await guest.request.get(url)).status(),404);
  assert.equal((await guest.request.get(play)).status(),404);
  const admin=await page.request.post('/api/login',{data:{identifier:'Studio',password}});
  const auth={'x-csrf-token':(await admin.json()).csrf};
  const cross=await page.request.post('/api/transfers',{headers:auth,data:{chunks:keys,bytes:bytes.length}});
  assert.deepEqual((await cross.json()).missing,[0,1]);
  const preview='/api/admin/works/'+work.id+'/preview/';
  assert.equal((await guest.request.get(preview+'files')).status(),401);
  assert.equal((await (await page.request.get(preview+'files')).json()).count,assets.length);
  assert.deepEqual(await (await page.request.get(preview+'package')).body(),Buffer.from(bytes));
  const ticket=await page.request.post(preview.slice(0,-1),{headers:auth,data:{}});
  assert.equal(ticket.status(),200);
  const staged=new URL((await ticket.json()).url);
  const checkPreview=()=>new Promise((resolve,reject)=>{
    httpGet(baseURL+staged.pathname,{headers:{Host:staged.host}},resp=>{
      const chunks=[];
      resp.on('data',chunk=>chunks.push(chunk));
      resp.on('end',()=>resolve(new Response(Buffer.concat(chunks),{status:resp.statusCode,headers:resp.headers})));
    }).on('error',reject);
  });
  const previewFile=await checkPreview();
  assert.equal(previewFile.status,200);
  assert.match(previewFile.headers.get('content-security-policy'),/sandbox allow-scripts/);
  assert.deepEqual(Buffer.from(await previewFile.arrayBuffer()),await readFile(join(folder,'dist/index.html')));
  const approve=await page.request.post('/api/admin/works/'+work.id+'/approve',{headers:auth,data:{}});
  assert.equal(approve.status(),200,await approve.text());
  assert.equal((await checkPreview()).status,404);
  assert.equal((await page.request.get(preview+'package')).status(),404);
  const result=await guest.request.get(url);
  assert.equal(result.status(),200);
  const zip=await result.body();
  assert.deepEqual(zip,Buffer.from(bytes));
  const contents=await unzipper.Open.buffer(zip);
  assert.deepEqual(contents.files.map(f=>f.path).sort(),[...assets].sort());
  for(const entry of contents.files) {
    const source=await readFile(join(folder,entry.path));
    assert.deepEqual(await entry.buffer(),source);
    const web=await guest.request.get(play+entry.path.replace(/^dist\//,''));
    if(entry.path.startsWith('dist/')) assert.deepEqual(await web.body(),source);
    else assert.equal(web.status(),404);
  }
  const bad=await page.request.post('/api/admin/works',{headers:auth,multipart:{title:'invalid',package:{name:'bad.zip',mimeType:'application/zip',buffer:Buffer.from('invalid')}}});
  assert.equal(bad.status(),400);
  assert.deepEqual(await readdir(join(storageDir,'tmp')),[]);
  assert.deepEqual(await readdir(join(storageDir,'packages')),[work.id+'.zip']);
  assert.deepEqual(errors,[]);
  console.log('Passed folder upload, moderation, full ZIP, Unicode assets, binary integrity, dist isolation and invalid ZIP cleanup.');
} finally {
  await browser?.close();
  if (child && child.exitCode === null) {
    const exited = once(child,'exit');
    child.kill();
    await exited;
  }
  await rm(storageDir,{recursive:true,force:true});
}
