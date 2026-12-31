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
  const widths = [390,768,1024,1440];
  async function checkType(route) {
    const outliers = await page.evaluate(async () => {
      await document.fonts.ready;
      return [...document.body.querySelectorAll('*')].filter(el =>
        (el.matches('input,textarea,select,button') || [...el.childNodes].some(n=>n.nodeType===3 && n.textContent.trim())) &&
        el.getClientRects().length && !getComputedStyle(el).fontFamily.startsWith('Coast')
      ).map(el=>[el.tagName,el.className,el.id,getComputedStyle(el).fontFamily]).slice(0,6);
    });
    assert.deepEqual(outliers,[],route+' '+JSON.stringify(outliers));
  }
  async function layout(route) {
    await checkType(route);
    if (route==='member' || route.startsWith('admin ')) {
      const titles = await page.locator('.studio-main section[id]:visible').evaluateAll(sections=>sections.map(section=>{
        const header = section.querySelector('.desk-panel > .panel-head');
        const title = header?.querySelector('h2');
        const label = header?.querySelector('.panel-kicker');
        return Boolean(title && label && !label.textContent.includes('/') &&
          header.parentNode.getBoundingClientRect().top < title.getBoundingClientRect().top &&
          parseFloat(getComputedStyle(header.parentNode).borderTopWidth) >= 1);
      }));
      assert(titles.every(Boolean),route+': panel headings');
    }
    for (const width of (route==='member' || route.startsWith('admin') ? [320,360,...widths] : widths)) {
      await page.setViewportSize({width,height:844});
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
      assert.equal(overflow,0,route+' '+width);
      if (route.startsWith('admin') || route==='member') {
        const alignment = await page.evaluate(() => {
          const box = selector => document.querySelector(selector).getBoundingClientRect();
          const editor = box('#write > .desk-panel');
          const posts = box('#write .desk-side');
          const upload = box('#upload'), account = box('#account'), guide = box('.upload-side aside');
          if (!account.width) return false;
          if (innerWidth <= 1060) return posts.top >= editor.bottom && account.top >= guide.bottom;
          return Math.abs(editor.bottom - posts.bottom)<1 && (!upload.width ||
            (Math.abs(upload.bottom - account.bottom)<1 && account.top > guide.bottom && account.left > upload.right));
        });
        assert(alignment,route+' '+width+' panel alignment');
      }
    }
  }
  const data = await page.request.get('/api/works');
  const catalog = await data.json();
  assert(!catalog.meta.works);
  const summary = await (await page.request.get('/api/meta')).json();
  assert.deepEqual(catalog.meta.stats, summary.meta.stats);
  assert.equal(summary.meta.stats.works, catalog.works.length);
  assert.equal(summary.meta.stats.assertions, catalog.works.reduce((n,w) => n + (w.tests || 0), 0));
  const parallel = await Promise.all(Array.from({length:8}, () => page.request.get('/api/works')));
  assert(parallel.every(r => r.headers().etag === data.headers().etag));
  const cached = await page.request.get('/api/works',{headers:{'If-None-Match':data.headers().etag}});
  assert.equal(cached.status(),304);
  await page.goto('/missing-test-page');
  await checkType('404');
  for(const route of ['lobby','about']){
    await page.goto('/#'+route);
    await page.waitForSelector('#'+route);
    await checkType(route);
    assert.equal(await page.locator('#gallery .card').count(),0);
    assert.equal(await page.locator('#strip img').count(),0);
    assert.equal(await page.evaluate(()=>performance.getEntriesByType('resource').some(e=>e.name.endsWith('/api/works'))),false);
  }
  await page.goto('/#works');
  await page.waitForSelector('.card');
  await page.waitForFunction(() => document.body.dataset.page==='works' && scrollY<2);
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
    assert.equal(work.preview, '/covers/' + id + '.jpg');
    const img = page.locator('.card a[href="#work/' + id + '"] img');
    await img.evaluate(node => { node.loading = 'eager'; return node.decode(); });
    assert.equal(await img.getAttribute('src'), new URL(work.cover, baseURL).href);
  }
  assert.equal(await page.locator('#gallery .art.illustrated').count(),builtins.length);
  assert.equal(new Set(builtins.map(w=>w.cover)).size,builtins.length);
  for(const w of builtins) {
    assert(w.packageFiles.run && w.packageFiles.source);
    for(const path of [w.cover, w.coverSmall]) assert((await page.request.get(path)).ok(),path);
  }
  const nextId = (await page.locator('.card a').nth(1).getAttribute('href')).split('/').pop();
  const nextWork = builtins.find(w=>w.id===nextId);
  await page.locator('.card a').first().click();
  await page.waitForSelector('dialog[open] .edition');
  await checkType('detail');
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
  const slideCount = await slides.count();
  assert(slideCount >= 5);
  const slideIds = [];
  for (let i = 0; i < slideCount; i++) {
    await slides.nth(i).click();
    const id = (await page.getAttribute('#detail','href')).split('/').pop();
    slideIds.push(id);
    await page.waitForFunction(key => {
      const img = document.querySelector('#scene');
      return img.src.includes('/' + key + '.') && img.naturalWidth > 0;
    },id);
    assert.equal(await page.locator('#backdrop img').count(),1);
  }
  const mobile = await browser.newPage({baseURL,viewport:{width:390,height:844},reducedMotion:'reduce'});
  await mobile.goto('/#works');
  await mobile.waitForFunction(key => {
    const img = document.querySelector('#scene');
    return img.currentSrc.includes('/' + key) && img.naturalWidth > 0;
  }, slideIds[0]);
  await mobile.click('#next');
  await mobile.waitForFunction(key => {
    const img = document.querySelector('#scene');
    return img.currentSrc.includes('/' + key) && img.naturalWidth > 0;
  }, slideIds[1]);
  await mobile.close();
  await slides.first().click();
  const secondHref = '#work/' + slideIds[1];
  await page.keyboard.press('ArrowRight');
  assert.equal(await page.getAttribute('#detail', 'href'), secondHref);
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
  await page.fill('#search','雨夜 便利店');
  assert.equal(await page.locator('.card').count(),1);
  await page.click('#random');
  await page.waitForSelector('dialog[open]');
  await page.goBack();
  assert(!await page.isVisible('dialog'));

  const guest = await browser.newContext({baseURL});
  for (const endpoint of ['/api/posts','/api/submissions','/api/admin/works']) {
    assert.equal((await guest.request.post(endpoint,{data:{}})).status(),401);
  }
  await page.goto('/');
  await page.waitForSelector('#pickGrid a');
  assert.equal(await page.locator('#pickGrid a').count(),4);
  assert(!await page.isVisible('#works'));
  await checkType('home');
  await page.focus('#themeButton');
  await page.keyboard.press('Enter');
  await page.keyboard.press('End');
  await page.keyboard.press('Enter');
  assert.equal(await page.inputValue('#theme'),'aurora');
  await page.keyboard.press('Space');
  await page.keyboard.press('Home');
  await page.keyboard.press('Escape');
  assert.equal(await page.inputValue('#theme'),'aurora');
  assert(!await page.isVisible('#themeOptions'));
  for (const scene of ['night','rain','snow','forest','maple','festival','windmill','aurora','summer','sakura']) {
    await page.click('#themeButton');
    await page.click('#themeOptions [data-value='+scene+']');
    await page.waitForFunction(mode=>document.documentElement.dataset.theme===mode,scene);
    const keyShadow = await page.locator('#publish summary').evaluate(el=>getComputedStyle(el).boxShadow);
    assert(keyShadow.includes('inset') && keyShadow.includes('-5px'));
  }
  await page.reload();
  assert.equal(await page.inputValue('#theme'),'sakura');
  await page.click('#publish summary');
  await page.click('#publish a[href="/publish/work"]');
  await page.waitForURL('**/login?publish=work');
  const authTheme = await page.getAttribute('html','data-theme');
  assert(['summer','sakura','night','rain','snow','forest','maple','festival','windmill','aurora'].includes(authTheme));
  await page.waitForSelector('#loginForm');
  await layout('/login');
  await page.click('[data-auth-tab=register]');
  await layout('register');
  assert.equal(await page.getAttribute('html','data-theme'),authTheme);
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
  const cardSize = () => page.locator('#studioStats > div').first().evaluate(el=>[el.offsetWidth,el.offsetHeight]);
  const memberCard = await cardSize();
  assert(!await page.isVisible('#bulletin'));
  assert(!await page.isVisible('#operations'));
  assert.equal((await page.request.put('/api/admin/bulletin',{data:{text:'权限检查'}})).status(),403);
  assert.deepEqual(await page.locator('.jump a:visible').allTextContents(), ['发帖子','投稿作品','作品档案','账号']);
  assert(!(await (await page.request.get('/api/my/works')).json()).works.some(w => w.builtin));
  assert.equal(new URL(page.url()).hash,'#submit');
  assert.equal(await page.getAttribute('html','data-theme'),'sakura');
  const tabsBeforeReturn = page.context().pages().length;
  await page.click('.studio-head-actions a');
  await page.waitForURL(new URL('/',baseURL).href);
  assert.equal(page.context().pages().length,tabsBeforeReturn);
  await page.goto('/publish/post');
  await ready();
  assert.equal(new URL(page.url()).hash,'#write');
  assert(await page.isVisible('#archive'));
  assert.deepEqual(await page.locator('#archiveTabs button:visible').allTextContents(),['我的','已隐藏']);
  assert.deepEqual(await page.locator('#studioStats span').allTextContents(),['我的作品','我的帖子','作品包体积']);
  assert.deepEqual(await page.locator('#studioStats strong').allTextContents(),['0','0','0 B']);
  for(const url of ['/api/admin/stats','/api/admin/works']) assert.equal((await page.request.get(url)).status(),403);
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
  const publicFeed = await (await guest.request.get('/api/posts')).json();
  assert(publicFeed.posts.some(post=>post.title==='修改后的手记'));
  const submission = await page.request.post('/api/submissions',{
    headers:{'x-csrf-token':session.csrf},multipart:{title:'投稿测试',description:'仅供测试',visible:'true',status:'approved',featured:'true'}
  });
  assert.equal(submission.status(),201);
  const submitted = (await submission.json()).work;
  assert.equal(submitted.status,'pending');
  assert.equal(submitted.visible,false);
  assert(!submitted.featured);
  const id = submitted.id;
  await page.goto('/dashboard?test=submitted#mine');
  await ready();
  assert.equal(new URL(page.url()).hash,'#archive');
  assert.deepEqual(await page.locator('#studioStats strong').allTextContents(),['1','1','0 B']);
  assert.equal(await page.locator('#archiveList .work-row').count(),1);
  assert.equal(await page.locator('#archiveList [data-action]').getAttribute('data-action'),'withdraw');
  await page.click('#archiveTabs [data-tab=hidden]');
  assert.equal(await page.locator('#archiveList .work-row').count(),0);
  await page.click('#archiveTabs [data-tab=mine]');
  if(process.env.OPS_SHOTS) await page.locator('.studio-hero').screenshot({path:process.env.OPS_SHOTS+'/member.png',style:'.studio-head{visibility:hidden}'});
  const memberHeaders = {'x-csrf-token':session.csrf};
  for (const route of ['/api/admin/works','/api/admin/works/'+id+'/approve']) {
    assert.equal((await page.request.post(route,{headers:memberHeaders,data:{}})).status(),403);
  }
  assert.equal((await guest.request.get('/api/works/'+id)).status(),404);
  assert.equal((await page.request.get('/api/works/'+id)).status(),404);
  await page.goto('/#journal');
  await checkType('journal');
  await page.click('#posts a');
  await checkType('post');
  assert.equal(await page.textContent('dialog p'),'首段\n<test>');
  const login = await page.request.post('/api/login',{data:{identifier:'Studio',password}});
  const headers = {'x-csrf-token':(await login.json()).csrf};
  await page.goto('/dashboard');
  await ready();
  await page.waitForSelector('#measurements dd');
  assert.deepEqual(await page.locator('.studio-main section[id]:visible').evaluateAll(nodes=>nodes.map(n=>n.id)),
    ['bulletin','write','upload','account','review','operations','archive']);
  assert.equal(await page.getAttribute('.jump a[aria-current]', 'href'),'#bulletin');
  const mine = (await (await page.request.get('/api/my/works')).json()).works;
  assert.deepEqual(mine.filter(w => w.authorName === 'Studio').map(w => w.id),builtins.map(w => w.id));
  assert(builtins.every(w => w.authorName === 'Studio' && !w.authorId));
  const original = builtins[0];
  const pathAdmin = '/api/admin/works/' + original.id;
  const pathPublic = '/api/works/' + original.id;
  assert.equal((await page.request.patch(pathAdmin,{headers,data:{visible:false,authorName:'Other'}})).status(),200);
  assert.equal((await guest.request.get(pathPublic)).status(),404);
  assert.equal((await page.request.patch(pathAdmin,{headers,data:{visible:true,featured:!original.featured}})).status(),200);
  const revised = (await (await guest.request.get('/api/works')).json()).works.find(w=>w.id===original.id);
  assert.equal(revised.authorName,'Studio');
  assert.equal(revised.featured,!original.featured);
  assert.equal((await page.request.patch(pathAdmin,{headers,data:{featured:Boolean(original.featured)}})).status(),200);
  assert.deepEqual(await page.locator('.jump a:visible').allTextContents(),['公告栏','发帖子','上传作品','待审核','运行概况','作品档案','账号']);
  assert.deepEqual(await page.locator('#archiveTabs button').allTextContents(),['全部','精选','我的','已隐藏']);
  assert.deepEqual(await page.locator('#studioStats span').allTextContents(),['注册用户','作品总数','帖子总数','作品包体积']);
  await page.fill('#archiveSearch','投稿测试');
  await page.waitForFunction(()=>document.querySelectorAll('#archiveList .work-row').length===1);
  await page.click('#archiveTabs [data-tab=mine]');
  assert.equal(await page.locator('#archiveList .work-row').count(),0);
  await page.fill('#archiveSearch','');
  await page.waitForSelector('#archiveList .work-row');
  assert.match(await page.innerText('#workPage'),new RegExp('共 '+builtins.length+' 部'));
  await page.click('#archiveTabs [data-tab=all]');
  assert(!/内置|已上传|BUILT-IN|UPLOADED/.test(await page.innerText('#archive')));
  await page.click('#nextWorks');
  assert.match(await page.innerText('#workPage'),/^2 /);
  await page.click('#prevWorks');
  await page.click('.jump a[href="#account"]');
  await page.waitForSelector('.jump a[href="#account"][aria-current]');
  assert(await page.isVisible('#account #passwordForm'));
  await page.click('.jump a[href="#archive"]');
  await page.waitForSelector('.jump a[href="#archive"][aria-current]');
  await page.locator('#archiveList [data-action="edit"]').first().click();
  await page.waitForSelector('#editModal.is-open');
  await checkType('editor');
  await page.keyboard.press('Escape');
  await page.waitForSelector('#editModal.is-open',{state:'hidden'});
  await page.evaluate(() => document.fonts.ready);
  const cdp = await page.context().newCDPSession(page);
  await cdp.send('DOM.enable');
  await cdp.send('CSS.enable');
  const {root:{nodeId}} = await cdp.send('DOM.getDocument');
  for (const selector of ['.jump a[href="#operations"]','#archiveTabs','#opsTitle','.row-main h3']) {
    const target = await cdp.send('DOM.querySelector',{nodeId,selector});
    const {fonts} = await cdp.send('CSS.getPlatformFontsForNode',target);
    assert(fonts.length && fonts.every(f=>f.isCustomFont),selector + JSON.stringify(fonts));
  }
  // Text outside the interface subset should still render with the pixel font.
  await page.evaluate(async () => {
    const sample = document.createElement('span');
    sample.id = 'fontSample';
    sample.textContent = '翡翠琉璃';
    document.querySelector('#archive').append(sample);
    sample.getBoundingClientRect();
    await document.fonts.ready;
  });
  const sample = await cdp.send('DOM.querySelector',{nodeId,selector:'#fontSample'});
  const rendered = await cdp.send('CSS.getPlatformFontsForNode',sample);
  assert(rendered.fonts.length && rendered.fonts.every(f=>f.isCustomFont));
  await page.locator('#fontSample').evaluate(el=>el.remove());
  await cdp.detach();
  await page.setViewportSize({width:1280,height:900});
  const scrolls = await page.evaluate(() => {
    const list = document.querySelector('#postList');
    const before = list.getBoundingClientRect().height;
    const copies = Array.from({length:16},()=>list.firstElementChild.cloneNode(true));
    list.append(...copies);
    const ok = list.scrollHeight > list.clientHeight && list.clientHeight > 0 &&
      list.getBoundingClientRect().height === before && getComputedStyle(list).overflowY === 'auto';
    copies.forEach(node => node.remove());
    return ok;
  });
  assert(scrolls,'Long post lists scroll without stretching the composer');
  for(const theme of await page.evaluate(()=>Object.keys(archiveThemes))){
    await page.evaluate(k=>document.documentElement.dataset.theme=k,theme);
    await layout('admin '+theme);
    if(process.env.OPS_SHOTS && ['night','sakura','rain'].includes(theme)) {
      await page.setViewportSize({width:theme==='sakura'?390:1280,height:950});
      await page.mouse.move(0,0);
      if(theme!=='rain') {
        for (const [name,selector] of [['columns','#write'],['work-area','.work-area'],['stats','.studio-hero'],['filters','#archive .panel-head']]) {
          await page.locator(selector).screenshot({path:process.env.OPS_SHOTS+'/'+theme+'-'+name+'.png',style:'.studio-head{visibility:hidden}'});
        }
      }
      if(theme!=='rain') {
        for(const id of ['bulletin','write','upload','review','archive','account']){
          await page.evaluate(id=>document.getElementById(id).scrollIntoView({behavior:'instant'}),id);
          await page.screenshot({path:process.env.OPS_SHOTS+'/'+theme+'-'+id+'.png'});
        }
      }
      await page.locator('.jump').screenshot({path:process.env.OPS_SHOTS+'/'+theme+'-nav.png'});
      await page.locator('.work-row').first().screenshot({path:process.env.OPS_SHOTS+'/'+theme+'-row.png'});
      await page.locator('#operations').screenshot({path:process.env.OPS_SHOTS+'/'+theme+'.png'});
    }
  }
  await page.setViewportSize({width:1440,height:844});
  await layout('admin');
  assert.deepEqual(await cardSize(),memberCard);
  assert.equal(await title.inputValue(),'');
  assert(await page.isVisible('#archive'));
  const bulletin = '/api/admin/bulletin';
  assert.equal((await guest.request.put(bulletin,{data:{text:'test'}})).status(),401);
  assert.equal((await page.request.put(bulletin,{headers,data:{text:'独立公告'}})).status(),200);
  assert.equal((await (await guest.request.get('/api/bulletin')).json()).text,'独立公告');
  assert((await (await guest.request.get('/api/posts')).json()).posts.some(p=>p.title==='修改后的手记'));
  const reviewUrl = '/api/admin/works/'+id;
  await page.locator('[data-review=reject]').first().evaluate(el => el.click());
  await page.waitForSelector('#decision[open]');
  await page.keyboard.press('Escape');
  await page.waitForFunction(() => !document.querySelector('.review-card[aria-busy]'));
  assert((await (await page.request.get('/api/admin/works')).json()).works.some(w => w.id===id && w.status==='pending'));
  assert.equal((await page.request.patch(reviewUrl,{headers,data:{visible:true}})).status(),409);
  const reviews = await Promise.all([1,2].map(() => page.request.post(reviewUrl+'/approve',{headers,data:{}})));
  assert.deepEqual(reviews.map(r=>r.status()).sort(), [200,409]);
  assert.equal((await page.request.post(reviewUrl+'/reject',{headers,data:{}})).status(),409);
  for(const data of [{title:'  '},{category:''}]){
    assert.equal((await page.request.patch(reviewUrl,{headers,data})).status(),400);
  }
  const stats=(await (await page.request.get('/api/admin/stats')).json()).operations;
  assert(stats.rss>0 && stats.peakRss>0 && stats.heapUsed>0);
  assert.equal(stats.uploads.active,0);
  assert.equal(stats.images.encoding.waiting,0);
  assert.equal(stats.reserved,0);
  assert(stats.history.some(entry=>entry.action.endsWith('/approve')&&entry.status===200));
  assert(stats.lastBackup);
  const published = (await (await page.request.get('/api/works/'+id)).json()).work;
  assert.equal((await guest.request.get('/api/works/'+id)).status(),200);
  await guest.close();
  assert.equal(published.title,'投稿测试');
  assert(!('authorId' in published) && !('stagingDemoPath' in published));
  const updated = await page.request.get('/api/works',{headers:{'If-None-Match':data.headers().etag}});
  assert.equal(updated.status(),200);
  assert.notEqual(updated.headers().etag,data.headers().etag);
  assert.equal((await updated.json()).meta.stats.works,catalog.works.length+1);
  assert.equal((await page.request.patch(reviewUrl,{headers,data:{visible:false}})).status(),200);
  assert.equal((await page.request.get('/api/works/'+id)).status(),404);
  assert.equal((await (await page.request.get('/api/meta')).json()).meta.stats.works,catalog.works.length);
  const reader = await page.request.post('/api/login',{data:{identifier:'Reader',password}});
  assert.equal(reader.status(),200);
  await page.goto('/dashboard?test=hidden#archive');
  await ready();
  await page.click('#archiveTabs [data-tab=hidden]');
  assert.equal(await page.locator('#archiveList .work-row').count(),1);
  assert.equal(await page.locator('#archiveList .row-badge').innerText(),'已隐藏');
  assert.equal(await page.locator('#archiveList :is(button,a)').count(),0);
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
