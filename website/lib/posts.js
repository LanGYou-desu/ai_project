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
    const where=visible+words.map(()=>' AND instr(terms,?)>0').join('');
    const total=count.get().n;
    const matches=words.length?archive.db.prepare('SELECT count(*) n FROM records WHERE '+where).get(...words).n:total;
    const rows=archive.db.prepare('SELECT body FROM records WHERE '+where+' ORDER BY '+order+' LIMIT ? OFFSET ?')
      .all(...words,Math.max(1,Math.min(48,Number(limit)|0)),Math.max(0,Number(offset)|0));
    return {total,matches,posts:rows.map(row=>JSON.parse(row.body))};
  }
  return {...table,add,page};
}
