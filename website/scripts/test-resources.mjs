import test from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { randomUUID } from 'node:crypto';
import { once } from 'node:events';
import fs, { mkdir, mkdtemp, readFile, readdir, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createPool } from '../lib/resources.js';
import { openDirectory } from '../lib/zip-directory.js';
import { createUploads } from '../lib/uploads.js';

async function temporary(t) {
  const dir=await mkdtemp(join(tmpdir(),'archive-budget-'));
  t.after(()=>rm(dir,{recursive:true,force:true}));
  return dir;
}

test('native work is bounded, queued FIFO and releases slots after a failure', async () => {
  const pool=createPool(1,2);
  const first=Promise.withResolvers();
  const job=pool.run(()=>first.promise);
  const order=[];
  const next=pool.run(()=>order.push(1));
  const final=pool.run(()=>order.push(2));
  await assert.rejects(pool.run(()=>{}),{status:429});
  assert.deepEqual(pool.stats(),{active:1,waiting:2});
  first.reject(new Error('cancelled'));
  await assert.rejects(job,/cancelled/);
  await Promise.all([next,final]);
  assert.deepEqual(order,[1,2]);
  assert.deepEqual(pool.stats(),{active:0,waiting:0});
});

test('ZIP directory limits apply before extraction and long comments are supported',async t=>{
  const path=join(await temporary(t),'sample.zip');
  const zip=Buffer.from('UEsDBBQAAAAAACF9n11H3dx5AgAAAAIAAAAFAAAAYS50eHRva1BLAQIUABQAAAAAACF9n11H3dx5AgAAAAIAAAAFAAAAAAAAAAAAAACAAQAAAABhLnR4dFBLBQYAAAAAAQABADMAAAAlAAAAVABhYWFhYWFhYWFhYWFhYWFhYWFhYWFhYWFhYWFhYWFhYWFhYWFhYWFhYWFhYWFhYWFhYWFhYWFhYWFhYWFhYWFhYWFhYWFhYWFhYWFhYWFhYWFhYWE=','base64');
  await writeFile(path,zip);
  const directory=await openDirectory(path);
  assert.equal((await directory.files[0].buffer()).toString(),'ok');
  const end=zip.length-22-84;
  for (const [field,value] of [[8,10001],[12,9*1024**2]]) {
    const copy=Buffer.from(zip);
    if (field===8) {
      copy.writeUInt16LE(value,end+8);
      copy.writeUInt16LE(value,end+10);
    } else copy.writeUInt32LE(value,end+field);
    await writeFile(path,copy);
    await assert.rejects(openDirectory(path),{status:400});
  }
});

test('approval across mounts publishes entire demo trees and restores them on rollback',async t=>{
  const storageDir=await temporary(t);
  const playDir=join(storageDir,'play');
  const uploads=await createUploads({storageDir,playDir,publicDir:join(storageDir,'public'),packageDir:join(storageDir,'zip')});
  const work={id:'id',status:'pending',stagingDemoPath:'u/id/'};
  const source=join(uploads.stagingDir,'play',work.stagingDemoPath);
  const dest=join(playDir,work.stagingDemoPath);
  await mkdir(join(source,'models'),{recursive:true});
  await writeFile(join(source,'models','tree.glb'),'model');
  await writeFile(join(source,'index.html'),'demo');
  const rename=fs.rename;
  t.mock.method(fs,'rename',async (a,b)=>{
    if (a.startsWith(playDir)!==b.startsWith(playDir)) throw Object.assign(Error('mount boundary'),{code:'EXDEV'});
    return rename(a,b);
  });
  const fail=t.mock.method(fs,'cp',async()=>{throw Object.assign(Error('storage full'),{code:'ENOSPC'});});
  await assert.rejects(uploads.publishWork(work),{code:'ENOSPC'});
  fail.mock.restore();
  assert.deepEqual(await readdir(join(playDir,'u')),[]);
  assert.equal((await uploads.publishWork(work)).demoPath,work.stagingDemoPath);
  assert.equal(await readFile(join(dest,'models','tree.glb'),'utf8'),'model');
  await uploads.restore(work);
  assert.deepEqual(await readdir(join(playDir,'u')),[]);
  assert.equal(await readFile(join(source,'index.html'),'utf8'),'demo');
});

test('secure mode enforces write origins, body budgets and separate game origin', {timeout:20000}, async t=>{
  const dir=await mkdtemp(join(tmpdir(),'archive-origins-'));
  const child=spawn(process.execPath,['server.js'],{
    cwd:new URL('../',import.meta.url),windowsHide:true,stdio:['ignore','pipe','inherit'],
    env:{...process.env,HOST:'127.0.0.1',PORT:'0',DATA_DIR:dir,PLAY_DIR:join(dir,'play'),
      PACKAGE_DIR:join(dir,'downloads'),SITE_ORIGIN:'https://site.example.invalid',
      PLAY_BASE:'https://play.example.invalid',COOKIE_SECURE:'true',MAIL_MODE:'console',
      SESSION_SECRET:randomUUID(),ADMIN_PASSWORD:randomUUID(),ADMIN_USERNAME:'Test',ADMIN_EMAIL:'test@example.invalid'}
  });
  t.after(async()=>{
    if(child.exitCode===null && child.signalCode===null) {
      const done=once(child,'exit');
      child.kill();
      await done;
    }
    await rm(dir,{recursive:true,force:true});
  });
  const base=await new Promise((resolve,reject)=>{
    child.once('exit',()=>reject(Error('test service stopped')));
    child.stdout.on('data',data=>{
      const address=String(data).match(/http:\/\/127\.0\.0\.1:\d+/);
      if(address) resolve(address[0]);
    });
  });
  const game=await fetch(base+'/play/u/demo/?v=1',{redirect:'manual'});
  assert.equal(game.headers.get('location'),'https://play.example.invalid/u/demo/?v=1');
  const request=(headers,body='{}')=>fetch(base+'/api/login',{
    method:'POST',headers:{'content-type':'application/json',...headers},body
  });
  assert.equal((await request({origin:'https://play.example.invalid'})).status,403);
  assert.equal((await request({'sec-fetch-site':'cross-site'})).status,403);
  assert.equal((await request({origin:base.replace('http:','https:')})).status,400);
  assert.equal((await request({},JSON.stringify({text:'x'.repeat(17000)}))).status,413);
  const invalid=await request({},'{"private":"sample"');
  assert.equal(invalid.status,400);
  assert.doesNotMatch(await invalid.text(),/sample/);
  assert.equal((await fetch(base+'/api/admin/stats')).status,401);
  assert.equal((await fetch(base+'/api/health')).status,200);
});
