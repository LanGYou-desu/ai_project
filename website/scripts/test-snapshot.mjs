import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { jsonSnapshot } from '../lib/snapshot.js';
import { writeJsonAtomic } from '../lib/util.js';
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
  const store = await createStore(dir);
  await Promise.all(Array.from({ length: 12 }, (_, id) => store.add({ id })));
  (await store.list()).reverse();
  assert.deepEqual((await store.list()).map(w => w.id), Array.from({ length: 12 }, (_, i) => i));
  await store.remove(0);
  assert.equal(await store.get(0), null);
  await writeJsonAtomic(store.file, { works: null });
  await assert.rejects(store.add({ id: 42 }), /Invalid works/);
});
