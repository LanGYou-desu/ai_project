import { chromium } from 'playwright-core';
import { createUserStore } from '../lib/users.js';
import { mkdtemp, rm, readFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { once } from 'node:events';
import { spawn } from 'node:child_process';
import { randomBytes } from 'node:crypto';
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
    env:{...process.env, HOST:'127.0.0.1',PORT:'0',PLAY_BASE:'/play',DATA_DIR:storageDir, PLAY_DIR:join(storageDir,'play'),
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
  const headers={'x-csrf-token':(await login.json()).csrf};
  const shot=async (p,file)=>{
    if(process.env.ARCHIVE_SHOTS) await p.screenshot({path:join(process.env.ARCHIVE_SHOTS,file+'.png')});
  };
  await guest.goto('/#works');
  await guest.waitForSelector('#featured');
  for (const width of [320,390,768,1024,1440]) {
    await guest.setViewportSize({width,height:850});
    if(width===320) await shot(guest,'narrow');
    assert(await guest.evaluate(()=>{
      const sort=document.querySelector('#sortButton');
      const box=selector=>document.querySelector(selector).getBoundingClientRect();
      return box('#random').right<=box('#works label').left &&
        box('#works label').right<=box('#works .compose-link').left &&
        getComputedStyle(sort).display==='flex' && sort.scrollWidth<=sort.clientWidth && sort.scrollHeight<=sort.clientHeight &&
        document.documentElement.scrollWidth<=innerWidth &&
        document.querySelector('#featured').getBoundingClientRect().bottom<=document.querySelector('#gallery').getBoundingClientRect().top;
    }),'layout '+width);
  }
  await shot(guest,'works');
  await guest.click('[data-cat=three]');
  assert(!await guest.isVisible('#featured'));
  await guest.click('[data-cat=""]');
  assert(await guest.isVisible('#featured'));
  await guest.fill('#search','雨夜');
  assert(!await guest.isVisible('#featured'));
  await guest.click('#works .compose-link');
  await guest.waitForURL('**/login?publish=work');
  await guest.setViewportSize({width:390,height:844});
  await guest.goto('/#lobby');
  await guest.waitForSelector('.channel');
  await page.goto('/#lobby');
  await page.waitForSelector('.channel');
  assert.equal(await page.textContent('#visitor'),'Reader');
  assert.match(await guest.textContent('#visitor'),/#\w{6}/);
  await page.fill('#chat input','hello');
  await page.click('#chat button');
  await guest.waitForSelector('#messages p');
  assert.match(await guest.textContent('#messages small'),/^Reader /);
  await page.goto('/publish/post');
  await page.waitForSelector('body.role-user');
  await page.fill('#postForm [name=title]','夏日海岸');
  await page.fill('#postForm [name=body]','**旅行记录** <test> https://example.org/ \n');
  await page.fill('#postForm [name=tags]','海风, 旅途');
  await page.click('#attachLink');
  await page.fill('#linkEditor [name=address]','https://example.com/path');
  await page.fill('#linkEditor [name=label]','我的游记');
  await page.click('#linkEditor [type=submit]');
  const file=async name=>({name:name+'.webp',mimeType:'image/webp',buffer:await readFile(new URL('../public/assets/coast/'+name+'.webp',import.meta.url))});
  await page.setInputFiles('#postForm input[type=file]',await Promise.all(['summer','night'].map(file)));
  await page.waitForSelector('#attachments .picture-row:nth-child(2)');
  await page.fill('.picture-row:first-child input','海边小镇');
  await page.click('[aria-label="上移图片 2"]');
  await page.waitForTimeout(120);
  await page.reload();
  await page.waitForSelector('#attachments .picture-row:nth-child(2)');
  assert.equal(await page.inputValue('.picture-row:nth-child(2) input'),'海边小镇');
  await shot(page,'compose');
  await page.click('#previewPost');
  assert.equal(await page.locator('#preview p a').count(),2);
  assert.equal(await page.locator('#preview .post-photos img').count(),2);
  await page.keyboard.press('Escape');
  await page.click('#postForm [type=submit]');
  await page.waitForSelector('[data-post-action=edit]');
  const post=(await (await guest.request.get('/api/posts')).json()).posts[0];
  assert.equal(post.images[1].alt,'海边小镇');
  const imageURL='/api/post-images/'+post.images[0].id;
  assert.equal((await guest.request.get(imageURL)).headers()['content-type'],'image/webp');
  await guest.goto('/#journal');
  await guest.fill('#postSearch','无匹配');
  await guest.waitForSelector('#clearPostSearch');
  await guest.fill('#postSearch','Reader 旅途 海边小镇');
  await guest.waitForSelector('#posts img');
  await shot(guest,'posts');
  await guest.click('#posts a');
  assert.equal(await guest.locator('dialog p a').count(),2);
  assert.equal(await guest.locator('dialog test').count(),0);
  await guest.locator('dialog[open]').evaluate(el=>Promise.all(el.getAnimations().map(a=>a.finished)));
  await shot(guest,'read');
  await guest.locator('.post-photos button').first().click();
  await guest.keyboard.press('ArrowRight');
  assert.equal(await guest.textContent('.photo-viewer figcaption'),'海边小镇');
  await guest.keyboard.press('Escape');
  await page.click('[data-post-action=edit]');
  await page.click('[aria-label="移除图片 1"]');
  await page.click('#postForm [type=submit]');
  await page.waitForFunction(()=>!document.querySelector('#postForm').dataset.editing);
  assert.equal((await guest.request.get(imageURL)).status(),404);
  const forged=await page.request.post('/api/posts',{headers,data:{title:'测试',images:[{id:post.images[1].id}]}});
  assert.equal(forged.status(),400);
  const broken=await page.request.post('/api/posts',{headers,multipart:{post:JSON.stringify({title:'测试',images:[{}]}),pictures:{name:'bad.png',mimeType:'image/png',buffer:Buffer.from('not an image')}}});
  assert.equal(broken.status(),400);
  const admin=await page.request.post('/api/login',{data:{identifier:'Studio',password}});
  const auth={'x-csrf-token':(await admin.json()).csrf};
  assert.equal((await page.request.patch('/api/posts/'+post.id,{headers:auth,data:{visible:false}})).status(),200);
  const hidden='/api/post-images/'+post.images[1].id;
  assert.equal((await guest.request.get(hidden+'?thumb=1')).status(),404);
  assert.equal((await page.request.get(hidden)).status(),200);
  assert.equal((await page.request.delete('/api/posts/'+post.id,{headers:auth})).status(),200);
  assert.equal((await page.request.get(hidden)).status(),404);
  assert.deepEqual(errors,[]);
  console.log('Passed collection filters, guest/member names, image drafts, links, search, gallery, edits and attachment visibility.');
} finally {
  await browser?.close();
  if (child && child.exitCode === null) {
    const exited = once(child,'exit');
    child.kill();
    await exited;
  }
  await rm(storageDir,{recursive:true,force:true});
}
