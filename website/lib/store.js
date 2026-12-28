export function createStore(archive) {
  const table=archive.table('works');
  return {...table, stats(){
    const works=table.snapshot();
    return {uploads:works.length,featured:works.filter(w=>w.featured).length};
  }};
}
