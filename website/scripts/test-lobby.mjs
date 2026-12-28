import { chromium } from 'playwright-core';
import { createUserStore } from '../lib/users.js';
import { mkdtemp, rm } from 'node:fs/promises';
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
  browser = await chromium.launch({
    ...(process.env.BROWSER_PATH ? {executablePath:process.env.BROWSER_PATH} :
      {channel:process.platform === 'win32' ? 'msedge' : 'chrome'}),
    args:['--use-fake-device-for-media-stream','--use-fake-ui-for-media-stream']
  });
  const errors = [];
  async function visit(width) {
    const page = await browser.newPage({baseURL, viewport:{width,height:868}});
    page.on('pageerror',err=>errors.push(err.message));
    page.setDefaultTimeout(10000);
    await page.goto('/#lobby');
    await page.waitForSelector('.channel');
    assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth),width);
    return page;
  }
  const [a,b] = await Promise.all([visit(1280),visit(390)]);
  assert.notEqual(await a.textContent('#visitor'),await b.textContent('#visitor'));
  assert.equal((await a.request.post('/api/lobby/action',{data:{type:'message',text:'test'}})).status(),401);
  await a.fill('#chat input','访客 <b>消息</b>');
  await a.click('#chat button');
  await b.waitForSelector('#messages p');
  assert.equal(await b.textContent('#messages p'),'访客 <b>消息</b>');
  for (const page of [a,b]) {
    await page.locator('.channel').first().click();
    await page.waitForSelector('#leave');
  }
  for (const page of [a,b]) {
    await page.waitForFunction(()=>{
      const audio=document.querySelector('#lobby audio');
      return audio?.currentTime>0.15 && audio.srcObject.getAudioTracks()[0]?.readyState==='live';
    });
  }
  for(const page of [a,b]) {
    assert.match(await page.textContent('#voiceNote'),/转发/);
    assert.ok(await page.locator('#lobby audio[data-speaker]').count());
    await page.waitForFunction(()=>!!document.querySelector('#rooms .talking'));
  }
  await a.click('#mute');
  await b.waitForFunction(()=>document.querySelector('#rooms').textContent.includes('静音'));
  await a.click('#leave');
  await b.goto('/#journal');
  await a.waitForFunction(()=>document.querySelector('.channel').textContent.endsWith('0 人'));
  assert.equal(await b.locator('audio').count(),0);
  await b.addInitScript(()=>{window.AudioEncoder=undefined;});
  await b.goto('/#lobby');
  await b.reload();
  for(const page of [a,b]){
    await page.locator('.channel').first().click();
    await page.waitForSelector('#leave');
  }
  await b.waitForFunction(()=>document.querySelector('#lobby audio')?.currentTime>0.15);
  assert.match(await b.textContent('#voiceNote'),/直连/);
  await b.click('#leave');
  await a.click('#leave');
  const streams = [];
  try {
    for(let i=0;i<8;i++){
      const response=await fetch(baseURL+'/api/lobby/events');
      const reader=response.body.getReader();
      streams.push(reader);
      let body='';
      while(!body.includes('\n\n')) body+=new TextDecoder().decode((await reader.read()).value);
      const {data}=JSON.parse(body.split('\n')[0].slice(6));
      const joined=await fetch(baseURL+'/api/lobby/action',{method:'POST',
        headers:{'Content-Type':'application/json','x-lobby-token':data.token},body:JSON.stringify({type:'join',room:2})});
      assert.equal(joined.status,204);
    }
    await a.waitForFunction(()=>document.querySelectorAll('.channel')[2].textContent.endsWith('8 人'));
  } finally { for (const reader of streams) await reader.cancel(); }
  assert.deepEqual(errors,[]);
  console.log('Guest IDs, chat, bidirectional fake audio, mute, teardown and 8 room admissions passed.');
} finally {
  await browser?.close();
  if (child && child.exitCode === null) {
    const exited = once(child,'exit');
    child.kill();
    await exited;
  }
  await rm(storageDir,{recursive:true,force:true});
}
