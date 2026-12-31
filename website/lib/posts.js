import { randomId } from './util.js';

export function createPostStore(archive) {
  const table=archive.table('posts');
  function add(post) {
    const now=new Date().toISOString();
    return table.add({...post,id:randomId('p'),createdAt:now,updatedAt:now});
  }
  const visible="kind='posts' AND coalesce(json_extract(body,'$.visible'),1)=1";
  const order="coalesce(json_extract(body,'$.pinned'),0) DESC,json_extract(body,'$.createdAt') DESC,rowid DESC";
  const count=archive.db.prepare('SELECT count(*) n FROM records WHERE '+visible);
  function page({q='',offset=0,limit=6}={}) {
    const words=String(q).slice(0,160).toLowerCase().split(/\s+/).filter(Boolean).slice(0,16);
    // Use trigrams for candidate selection. Keep exact substring matching for
    // punctuation, short Chinese words and mixed-language queries.
    const indexed=words.filter(word=>Array.from(word).length>=3 && !word.includes('\0'));
    const args=indexed.length?[indexed.map(word=>'"'+word.replaceAll('"','""')+'"').join(' AND '),...words]:words;
    const where=visible+(indexed.length?' AND rowid IN (SELECT rowid FROM post_fts WHERE post_fts MATCH ?)':'')+words.map(()=>' AND instr(terms,?)>0').join('');
    const total=count.get().n;
    const matches=words.length?archive.db.prepare('SELECT count(*) n FROM records WHERE '+where).get(...args).n:total;
    const rows=archive.db.prepare('SELECT body FROM records WHERE '+where+' ORDER BY '+order+' LIMIT ? OFFSET ?')
      .all(...args,Math.max(1,Math.min(48,Number(limit)|0)),Math.max(0,Number(offset)|0));
    return {total,matches,posts:rows.map(row=>JSON.parse(row.body))};
  }
  function desk(author,offset) {
    const mine=author!==null;
    const filter="kind='posts'"+(mine?" AND json_extract(body,'$.authorId')=?":'');
    const params=mine?[author]:[];
    const total=archive.db.prepare('SELECT count(*) n FROM records WHERE '+filter).get(...params).n;
    const rows=archive.db.prepare('SELECT body FROM records WHERE '+filter+' ORDER BY '+
      (mine?"json_extract(body,'$.createdAt') DESC,rowid DESC":order)+' LIMIT 24 OFFSET ?')
      .all(...params,Math.max(0,Number(offset)|0));
    return {total,posts:rows.map(r=>JSON.parse(r.body))};
  }
  return {...table,add,page,desk};
}
