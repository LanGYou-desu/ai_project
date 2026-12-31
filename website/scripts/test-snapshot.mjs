import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { jsonSnapshot } from '../lib/snapshot.js';
import { writeJsonAtomic } from '../lib/util.js';
import { openArchive } from '../lib/database.js';
import { createPostStore } from '../lib/posts.js';
import { createCodeStore } from '../lib/codes.js';
import { createUploads } from '../lib/uploads.js';
import { maintenance } from '../lib/maintenance.js';
import { createStore } from '../lib/store.js';

test('readers share a revision, detect atomic replacements and recover after invalid JSON', async t => {
  const dir = await mkdtemp(join(tmpdir(), 'archive-snapshot-'));
  t.after(() => rm(dir, { recursive: true, force: true }));
  const file = join(dir, 'data.json');
  const read = jsonSnapshot(file, []);
  assert.deepEqual(await read(), []);
  await writeJsonAtomic(file, [{ status: 'pending' }]);
  const revisions = await Promise.all(Array.from({ length: 16 }, read));
  assert(revisions.every(r => r === revisions[0]));
  assert.throws(() => { revisions[0][0].status = 'approved'; }, TypeError);
  await writeJsonAtomic(file, [{ status: 'deleted' }]);
  assert.equal((await read())[0].status, 'deleted');
  await writeFile(file, '{');
  await assert.rejects(read(), SyntaxError);
  await writeJsonAtomic(file, [1]);
  assert.deepEqual(await read(), [1]);
  await rm(file);
  assert.deepEqual(await read(), []);
});

test('concurrent writes retain all submissions and callers can sort their own lists', async t => {
  const dir = await mkdtemp(join(tmpdir(), 'archive-store-'));
  t.after(() => rm(dir, { recursive: true, force: true }));
  const archive=openArchive(dir);
  const store=createStore(archive);
  await Promise.all(Array.from({ length: 12 }, (_, id) => store.add({ id })));
  (await store.list()).reverse();
  assert.deepEqual((await store.list()).map(w => w.id), Array.from({ length: 12 }, (_, i) => i));
  await store.remove(0);
  assert.equal(await store.get(0), null);
  archive.close();
});

test('migration is one-time, search is paginated, snapshots survive restart and rollback',async t=>{
  const dir=await mkdtemp(join(tmpdir(),'archive-migrate-'));
  t.after(()=>rm(dir,{recursive:true,force:true}));
  await writeJsonAtomic(join(dir,'posts.json'),{posts:Array.from({length:17},(_,i)=>({
    id:'p'+i,title:'春日',authorName:'Reader',visible:i!==1,pinned:i===0,body:'chapter '+i,images:[{alt:'桜'}]
  }))});
  let db=openArchive(dir);
  const p=createPostStore(db);
  assert.equal(p.page({q:'reader 桜'}).matches,16);
  assert.equal(p.page().posts[0].id,'p0');
  assert.equal(p.page({offset:12}).posts.length,4);
  assert.throws(()=>db.transaction(()=>{p.remove('p0');throw Error('abort');}));
  assert(p.get('p0'));
  assert.equal(p.desk(null,0).total,17);
  p.update('p0',{title:'春日旅行记',authorId:'writer'});
  assert.equal(p.page({q:'春日旅行'}).matches,1);
  assert.equal(p.desk('writer',0).total,1);
  p.remove('p0');
  assert.equal(p.page({q:'春日旅行'}).matches,0);
  const backup=await db.checkpoint();
  db.close();
  db=openArchive(dir);
  assert.equal(createPostStore(db).page().total,15);
  assert.equal(db.db.prepare('PRAGMA quick_check').get().quick_check,'ok');
  db.close();
  const {DatabaseSync}=await import('node:sqlite');
  const copy=new DatabaseSync(join(dir,'backups',backup),{readOnly:true});
  assert.equal(copy.prepare('SELECT count(*) n FROM records').get().n,16);
  copy.close();
});

test('approval failures roll files back, restart resumes cleanup and mail retries are immediate',async t=>{
  const storageDir=await mkdtemp(join(tmpdir(),'archive-recovery-'));
  t.after(()=>rm(storageDir,{recursive:true,force:true}));
  const archive=openArchive(storageDir);
  const store=createStore(archive);
  const codes=await createCodeStore({archive,secret:'test'});
  const mail=['test@example.invalid','register'];
  const first=await codes.issue(...mail);
  codes.cancel(...mail,first);
  const second=await codes.issue(...mail);
  assert(await codes.consume(...mail,second));
  const uploads=await createUploads({storageDir,publicDir:join(storageDir,'public'),playDir:join(storageDir,'play'),packageDir:join(storageDir,'zip')});
  const flow=maintenance({archive,storageDir,store,uploads});
  const file=join(uploads.tmpDir,'cover.png');
  await writeFile(file,'temporary');
  await assert.rejects(uploads.processUpload({store,body:{title:'invalid'},files:{cover:[{path:file,originalname:'cover.png'}]}}),{status:400});
  await writeFile(file,Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=','base64'));
  const work=await uploads.processUpload({store,body:{title:'cover'},files:{cover:[{path:file,originalname:'cover.png'}]},extra:{status:'pending'}});
  assert.equal(work.kind,'image');
  const patch={status:'approved',visible:true};
  const update=store.update;
  store.update=()=>{throw Error('simulated write failure');};
  await assert.rejects(flow.approve(work,patch),/simulated/);
  assert.equal(store.get(work.id).status,'pending');
  assert(await uploads.preview(work,'cover'));
  store.update=update;
  archive.jobs.add('publish',work);
  await uploads.publishWork(work);
  await flow.start();
  assert.equal(archive.jobs.list().length,0);
  const saved=await flow.approve(work,patch);
  assert.match(saved.coverSmall,/-416.webp$/);
  assert.equal(saved.kind,'image');
  assert.equal(saved.status,'approved');
  await assert.rejects(uploads.processUpload({body:{title:'x'},files:{},store}),{status:400});
  await assert.rejects(uploads.processUpload({body:{title:'test'},files:{cover:[{size:13*1024**2}]},store}),{status:413});
  archive.close();
});


test('resource samples rotate without recording request details',async t=>{
  const {monitoring}=await import('../lib/maintenance.js');
  const dir=await mkdtemp(join(tmpdir(),'archive-stats-'));
  t.after(()=>rm(dir,{recursive:true,force:true}));
  const archive=openArchive(dir);
  const metrics=monitoring(archive,dir);
  try {
    archive.db.exec('INSERT INTO telemetry(at) VALUES(1)');
    for(const statusCode of [403,429,503]){
      metrics.observe({method:'POST',path:'/api/demo'},{statusCode,on:(event,cb)=>cb()},()=>{});
    }
    await metrics.sample();
    const {trend}=metrics.stats();
    assert.equal(trend.length,1);
    assert.equal(trend[0].denied,2);
    assert.equal(trend[0].failed,1);
    assert(trend[0].free>0 && trend[0].rss>0);
    assert(!JSON.stringify(trend).includes('demo'));
  } finally {metrics.close();archive.close();}
});
