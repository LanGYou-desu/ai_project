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
  const widths = [390,768,1024,1440];
  async function layout(route) {
    for (const width of widths) {
      await page.setViewportSize({width,height:844});
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
      assert.equal(overflow,0,route+' '+width);
    }
  }
  const data = await page.request.get('/api/works');
  const catalog = await data.json();
  assert(!catalog.meta.works);
  const cached = await page.request.get('/api/works',{headers:{'If-None-Match':data.headers().etag}});
  assert.equal(cached.status(),304);
  await page.goto('/#works');
  await page.waitForSelector('.card');
  await page.waitForFunction(() => Math.abs(document.getElementById('works').getBoundingClientRect().top)<2);
  await layout('/');
  assert.equal(await page.locator('.card').count(),catalog.works.length);
  const builtins = catalog.works.filter(w=>w.builtin);
  const manifest = JSON.parse(await readFile(new URL('../data/projects.json',import.meta.url),'utf8'));
  assert.deepEqual(builtins.map(w=>w.id),manifest.works.map(w=>w.id));
  for(const {id,download,section,category,demo} of manifest.works){
    const work=builtins.find(w=>w.id===id);
    assert.equal(work.downloadUrl,'/downloads/'+download);
    assert.equal(work.section,section);
    assert.equal(work.category,category);
    assert.equal(work.demoUrl,demo?'/play/'+demo:null);
    assert(work.edition || (work.description && work.cover && work.tags.length));
  }
  for (const id of ['fieldArchive','aoTaiTrail','caveEcho']) {
    const work = builtins.find(w => w.id === id);
    assert.equal(work.demoUrl, '/play/' + id + '/');
    assert.equal(work.cover, '/covers/' + id + '.jpg');
    const img = page.locator('.card a[href="#work/' + id + '"] img');
    await img.evaluate(node => { node.loading = 'eager'; return node.decode(); });
    assert.equal(await img.getAttribute('src'), new URL(work.cover, baseURL).href);
  }
  assert.equal(await page.locator('.art .plate').count(),32);
  assert.equal(await page.locator('.art.illustrated').count(),5);
  assert.equal(new Set(builtins.filter(w=>w.plate).map(w=>w.plate.join('/'))).size,32);
  const nextId = (await page.locator('.card a').nth(1).getAttribute('href')).split('/').pop();
  const nextWork = builtins.find(w=>w.id===nextId);
  await page.locator('.card a').first().click();
  await page.waitForSelector('dialog[open] .edition');
  const start = page.url();
  await page.keyboard.press('ArrowRight');
  assert.notEqual(page.url(),start);
  assert.equal(await page.locator('dialog .cover img').count(),1);
  assert.equal(await page.locator('dialog #modalTitle').innerText(),nextWork.title);
  if(nextWork.demoUrl)assert.equal(await page.locator('dialog .hot').getAttribute('href'),new URL(nextWork.demoUrl,baseURL).href);
  await page.click('#earlier');
  assert.equal(page.url(),start);
  await page.click('#compare');
  assert.equal(await page.locator('#compare').getAttribute('aria-pressed'),'true');
  await page.click('#close');
  const slides = page.locator('#strip button');
  assert(await slides.count() >= 5);
  for (let i = 0; i < 5; i++) {
    await slides.nth(i).click();
    const id = (await page.getAttribute('#detail','href')).split('/').pop();
    await page.waitForFunction(key => {
      const img = document.querySelector('#scene');
      return img.src.endsWith('/' + key + '.webp') && img.naturalWidth > 0;
    },id);
    assert.equal(await page.locator('#backdrop img').count(),1);
  }
  // A desktop context may reuse its cached full-resolution art after resize.
  const mobile = await browser.newPage({baseURL,viewport:{width:390,height:844},reducedMotion:'reduce'});
  await mobile.goto('/');
  await mobile.waitForFunction(() => document.querySelector('#scene').currentSrc.endsWith('/rainMart-800.webp'));
  await mobile.click('#next');
  await mobile.waitForFunction(() => document.querySelector('#scene').currentSrc.endsWith('/aetherGarden-800.webp'));
  await mobile.close();
  await slides.first().click();
  await page.keyboard.press('ArrowRight');
  assert.match(await page.innerText('h1'),/Aether/);
  await page.click('#prev');
  await page.click('#detail');
  await page.click('dialog .save');
  await page.keyboard.press('Escape');
  await page.click('#shelf');
  await page.click('#list');
  await page.reload();
  await page.waitForSelector('.compact .card');
  assert.equal(await page.locator('.card').count(),1);
  await page.click('[data-cat=""]');
  await page.click('[data-cat=three]');
  await page.fill('#search','雨夜便利店');
  assert.equal(await page.locator('.card').count(),1);
  await page.click('#random');
  await page.waitForSelector('dialog[open]');
  await page.goBack();
  assert(!await page.isVisible('dialog'));

  await page.goto('/dashboard');
  await page.waitForSelector('#loginForm');
  await layout('/login');
  await page.click('[data-auth-tab=register]');
  await layout('register');
  await page.click('[data-auth-tab=login]');
  await page.click('[data-auth-go=reset]');
  await page.waitForSelector('#resetForm');
  await page.click('[data-auth-go=login]');
  await page.fill('#loginIdentifier','Reader');
  await page.fill('#loginPassword',password);
  await page.click('#loginForm button[type=submit]');
  const ready = () => page.waitForFunction(() => {
    const stats=document.querySelector('.studio-stats strong');
    return stats && stats.textContent!=='—';
  });
  await ready();
  await layout('member');
  assert(!await page.isVisible('#archive'));
  const title = page.locator('#postForm [name=title]');
  const body = page.locator('#postForm [name=body]');
  await title.fill('公开手记');
  await body.fill('首段\n<test>');
  await page.reload();
  await ready();
  assert.equal(await body.inputValue(),'首段\n<test>');
  await page.click('#previewPost');
  assert.equal(await page.textContent('#preview p'),'首段\n<test>');
  await page.keyboard.press('Escape');
  await page.click('#postForm [type=submit]');
  await page.waitForSelector('[data-post-action=edit]');
  await title.fill('保留新稿');
  await page.click('[data-post-action=edit]');
  await page.click('#cancelPost');
  assert.equal(await title.inputValue(),'保留新稿');
  await page.click('[data-post-action=edit]');
  await title.fill('修改后的手记');
  await page.click('#postForm [type=submit]');
  await page.getByRole('heading',{name:'修改后的手记'}).waitFor();
  assert.equal(await title.inputValue(),'保留新稿');
  const session = await (await page.request.get('/api/session')).json();
  const submission = await page.request.post('/api/submissions',{
    headers:{'x-csrf-token':session.csrf},multipart:{title:'投稿测试',description:'仅供测试'}
  });
  assert.equal(submission.status(),201);
  const id = (await submission.json()).work.id;
  assert.equal((await page.request.get('/api/works/'+id)).status(),404);
  await page.goto('/#journal');
  await page.click('#posts a');
  assert.equal(await page.textContent('dialog p'),'首段\n<test>');
  const login = await page.request.post('/api/login',{data:{identifier:'Studio',password}});
  const headers = {'x-csrf-token':(await login.json()).csrf};
  await page.goto('/dashboard');
  await ready();
  await layout('admin');
  assert.equal(await title.inputValue(),'');
  assert(await page.isVisible('#archive'));
  const reviewUrl = '/api/admin/works/'+id;
  page.once('dialog', dialog => dialog.dismiss());
  await page.locator('[data-review=reject]').first().evaluate(el => el.click());
  await page.waitForFunction(() => !document.querySelector('.review-card[aria-busy]'));
  assert((await (await page.request.get('/api/admin/works')).json()).works.some(w => w.id===id && w.status==='pending'));
  const reviews = await Promise.all([1,2].map(() => page.request.post(reviewUrl+'/approve',{headers,data:{}})));
  assert.deepEqual(reviews.map(r=>r.status()).sort(), [200,409]);
  assert.equal((await page.request.post(reviewUrl+'/reject',{headers,data:{}})).status(),409);
  for(const data of [{title:'  '},{category:''}]){
    assert.equal((await page.request.patch(reviewUrl,{headers,data})).status(),400);
  }
  const published = (await (await page.request.get('/api/works/'+id)).json()).work;
  assert.equal(published.title,'投稿测试');
  assert(!('authorId' in published) && !('stagingDemoPath' in published));
  assert.deepEqual(errors,[]);
  console.log('Passed gallery, login, journal, drafts, moderation, API caching and layouts at', widths);
} finally {
  await browser?.close();
  if (child && child.exitCode === null) {
    const exited = once(child,'exit');
    child.kill();
    await exited;
  }
  await rm(storageDir,{recursive:true,force:true});
}
