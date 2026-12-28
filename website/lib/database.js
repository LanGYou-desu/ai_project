import { DatabaseSync, backup } from 'node:sqlite';
import { mkdirSync, existsSync, readFileSync, chmodSync } from 'node:fs';
import { readdir, rename, unlink } from 'node:fs/promises';
import { join } from 'node:path';
import { freeze } from './snapshot.js';

export function openArchive(dir) {
  mkdirSync(dir, {recursive:true});
  const file = join(dir,'archive.sqlite');
  const db = new DatabaseSync(file);
  chmodSync(file,0o600);
  db.exec('PRAGMA busy_timeout=5000; PRAGMA journal_mode=WAL; PRAGMA synchronous=FULL');
  function transaction(fn) {
    db.exec('BEGIN IMMEDIATE');
    try {
      const result = fn();
      if (result?.then) throw new Error('SQLite transaction cannot wait for asynchronous work');
      db.exec('COMMIT');
      return result;
    } catch (err) {
      db.exec('ROLLBACK');
      throw err;
    }
  }
  const key = (kind,row) => kind==='codes' ? row.purpose+'|'+row.email : String(row.id);
  const search = p => [p.title,p.body,p.authorName,...(p.tags||[]),...(p.images||[]).map(i=>i.alt)].join(' ').toLowerCase();
  function fields(kind,row) {
    return [kind,key(kind,row),JSON.stringify(row),kind==='posts'?search(row):kind==='users'?String(row.username).trim().toLowerCase():''];
  }
  try {
    transaction(()=>{
      db.exec(`
        CREATE TABLE IF NOT EXISTS records(
          kind TEXT NOT NULL, id TEXT NOT NULL, body TEXT NOT NULL CHECK(json_valid(body)),
          terms TEXT NOT NULL, PRIMARY KEY(kind,id));
        CREATE INDEX IF NOT EXISTS post_order ON records(kind,
          coalesce(json_extract(body,'$.visible'),1), coalesce(json_extract(body,'$.pinned'),0) DESC,
          json_extract(body,'$.createdAt') DESC);
        CREATE INDEX IF NOT EXISTS account_login ON records(kind,terms) WHERE kind='users';
        CREATE INDEX IF NOT EXISTS account_email ON records(kind,lower(json_extract(body,'$.email'))) WHERE kind='users';
        CREATE TABLE IF NOT EXISTS audit(seq INTEGER PRIMARY KEY, at TEXT, actor TEXT, action TEXT, target TEXT, status INTEGER);
        CREATE TABLE IF NOT EXISTS jobs(id TEXT PRIMARY KEY, task TEXT, body TEXT);
      `);
      const version=db.prepare('PRAGMA user_version').get().user_version;
      if (version>1) throw Error('Unknown archive schema');
      if (version) return;
      const insert=db.prepare('INSERT INTO records VALUES(?,?,?,?)');
      for (const kind of ['users','posts','works','codes','bulletin']) {
        const source=join(dir,kind+'.json');
        if (!existsSync(source)) continue;
        const legacy=JSON.parse(readFileSync(source,'utf8'));
        const rows=kind==='bulletin'?[{...legacy,id:'main'}]:legacy[kind];
        if (!Array.isArray(rows) || (kind==='users' && !rows.some(u=>u.role==='admin'))) throw Error('Invalid '+kind);
        for (const row of rows) {
          if (kind!=='codes' && row.id==null) throw Error('Missing id in '+kind);
          insert.run(...fields(kind,row));
        }
      }
      db.exec('PRAGMA user_version=1');
    });
  } catch(err) { db.close(); throw err; }

  const get=db.prepare('SELECT body FROM records WHERE kind=? AND id=?');
  const all=db.prepare('SELECT body FROM records WHERE kind=? ORDER BY rowid');
  const insert=db.prepare('INSERT INTO records VALUES(?,?,?,?)');
  const put=db.prepare('INSERT INTO records VALUES(?,?,?,?) ON CONFLICT(kind,id) DO UPDATE SET body=excluded.body,terms=excluded.terms');
  const del=db.prepare('DELETE FROM records WHERE kind=? AND id=?');
  const version=db.prepare('PRAGMA data_version');
  const cache=new Map();
  function table(kind) {
    function snapshot() {
      const revision=version.get().data_version;
      let hit=cache.get(kind);
      if (!hit || hit.revision!==revision) {
        hit={revision,rows:freeze(all.all(kind).map(r=>JSON.parse(r.body)))};
        cache.set(kind,hit);
      }
      return hit.rows;
    }
    function find(id) {
      const row=get.get(kind,String(id));
      return row ? JSON.parse(row.body) : null;
    }
    function write(row,stmt=put) {
      stmt.run(...fields(kind,row));
      cache.delete(kind);
      return row;
    }
    function update(id,patch) {
      return transaction(()=>{
        const row=find(id);
        return row && write({...row,...patch,id,updatedAt:new Date().toISOString()});
      });
    }
    function remove(id) {
      const row=find(id);
      del.run(kind,String(id));
      cache.delete(kind);
      return row;
    }
    return {snapshot,list:()=>snapshot().slice(),get:find,add:row=>write(row,insert),save:row=>write(row),update,remove};
  }
  const log=db.prepare('INSERT INTO audit(at,actor,action,target,status) VALUES(?,?,?,?,?)');
  function audit(actor,action,target,status) {
    log.run(new Date().toISOString(),actor,action,target,status);
    db.exec('DELETE FROM audit WHERE seq <= (SELECT max(seq)-2000 FROM audit)');
  }
  const history=()=>db.prepare('SELECT at,actor,action,target,status FROM audit ORDER BY seq DESC LIMIT 40').all();
  const jobs={
    add:(task,work)=>db.prepare('INSERT INTO jobs VALUES(?,?,?)').run(work.id,task,JSON.stringify(work)),
    finish:id=>db.prepare('DELETE FROM jobs WHERE id=?').run(id),
    list:()=>db.prepare('SELECT task,body FROM jobs').all().map(x=>({task:x.task,work:JSON.parse(x.body)}))
  };
  const folder=join(dir,'backups');
  let saving;
  async function save() {
    mkdirSync(folder,{recursive:true,mode:0o700});
    const name='archive-'+new Date().toISOString().slice(0,10)+'.sqlite';
    const dest=join(folder,name);
    const tmp=dest+'.part';
    if (!existsSync(dest)) {
      await backup(db,tmp);
      chmodSync(tmp,0o600);
      const copy=new DatabaseSync(tmp,{readOnly:true});
      try { if (copy.prepare('PRAGMA quick_check').get().quick_check!=='ok') throw Error('Backup verification failed'); }
      finally { copy.close(); }
      await rename(tmp,dest);
    }
    const previous=(await readdir(folder)).filter(n=>/^archive-\d{4}-\d\d-\d\d\.sqlite$/.test(n)).sort();
    for (const n of previous.slice(0,-7)) await unlink(join(folder,n));
    return name;
  }
  function checkpoint() {
    return saving ??= save().finally(()=>{saving=null;});
  }
  return {db,file,table,transaction,audit,history,jobs,checkpoint,close:()=>db.close()};
}
