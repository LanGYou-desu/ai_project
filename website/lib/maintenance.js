import fs from 'node:fs/promises';
import path from 'node:path';
import { monitorEventLoopDelay } from 'node:perf_hooks';

export function maintenance({archive,store,works,uploads,storageDir}) {
  const jobs=archive.jobs;
  const state={lastBackup:null,lastCleanup:null,cleaned:0,lastError:null};
  const report=e=>{state.lastError=new Date().toISOString();console.error('Archive maintenance:',e.code||e.message);};
  async function recover(task,work) {
    if (task==='publish') {
      if (store.get(work.id)?.status==='pending') await uploads.restore(work);
    } else if (task==='delete') {
      if (!store.get(work.id)) await works.removeFiles(work);
    } else if (task==='reject' && store.get(work.id)?.status==='rejected') await uploads.discardWork(work);
    jobs.finish(work.id);
  }
  async function approve(work,patch) {
    jobs.add('publish',work);
    try {
      const moved=await uploads.publishWork(work);
      const saved=store.update(work.id,{...moved,...patch});
      if (!saved) throw Error('Submission missing');
      jobs.finish(work.id);
      return saved;
    } catch(e) {
      await recover('publish',work).catch(report);
      throw e;
    }
  }
  async function discard(work,patch) {
    const task=patch?'reject':'delete';
    jobs.add(task,work);
    try {
      return patch?store.update(work.id,{...patch,stagingCover:null,stagingDemoPath:null,stagingDownloadPath:null}):store.remove(work.id);
    } finally { await recover(task,work).catch(report); }
  }
  async function clean() {
    for (const folder of [uploads.tmpDir,path.join(storageDir,'post-images','incoming')]) {
      const files=await fs.readdir(folder,{withFileTypes:true}).catch(e=>{if(e.code!=='ENOENT') throw e;return [];});
      for (const f of files) {
        if (!f.isFile()) continue;
        const file=path.join(folder,f.name);
        const info=await fs.stat(file).catch(()=>null);
        if (info && Date.now()-info.mtimeMs>86400000) {await fs.rm(file,{force:true});state.cleaned++;}
      }
    }
    state.lastCleanup=new Date().toISOString();
  }
  async function run() {
    try {state.lastBackup=await archive.checkpoint();} catch(e){report(e);}
    await clean().catch(report);
  }
  async function start() {
    for (const {task,work} of jobs.list()) await recover(task,work).catch(report);
    await run();
    setInterval(run,3600000).unref();
  }
  return {start,approve,discard,stats:()=>({...state,unfinished:jobs.list().length})};
}

export function monitoring(archive) {
  const lag=monitorEventLoopDelay({resolution:25});
  lag.enable();
  let requests=0,errors=0,pages=0;
  const elapsed=[];
  function observe(req,res,next) {
    const start=performance.now();
    res.on('finish',()=>{
      requests++;
      if (res.statusCode>=500) errors++;
      if (req.method==='GET' && res.statusCode===200 && res.getHeader('content-type')?.includes('text/html')) pages++;
      if (req.path.startsWith('/api/') && !req.path.endsWith('/events')) {
        elapsed.push(performance.now()-start);
        if(elapsed.length>512)elapsed.shift();
      }
      if (req.user && !['GET','HEAD','OPTIONS'].includes(req.method) && (!req.path.startsWith('/api/lobby/') || req.body?.type==='remove')) {
        try {archive.audit(req.user.username,req.method+' '+(req.route?.path==='/api/lobby/action'?'/api/lobby/remove':req.route?.path||'other'),String(req.params?.id||res.locals.target||'').slice(0,80),res.statusCode);}
        catch(e){console.error('Audit write:',e.code);}
      }
    });
    next();
  }
  function stats() {
    const sorted=elapsed.slice().sort((a,b)=>a-b);
    const {rss,heapUsed,external}=process.memoryUsage();
    return {requests,pages,errors,uptime:Math.floor(process.uptime()),rss,heapUsed,external,
      peakRss:process.resourceUsage().maxRSS * 1024,
      p95:Math.round(sorted[Math.ceil(.95*sorted.length)-1]||0),lag:Math.round(lag.percentile(95)/1e6)};
  }
  return {observe,stats};
}
