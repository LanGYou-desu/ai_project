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
      return patch?store.update(work.id,{...patch,stagingCover:null,stagingSmall:null,stagingDemoPath:null,stagingDownloadPath:null}):store.remove(work.id);
    } finally { await recover(task,work).catch(report); }
  }
  async function clean() {
    state.cleaned+=await uploads.cleanupCopies();
    for (const folder of [uploads.tmpDir,path.join(storageDir,'chunks'),path.join(storageDir,'post-images','incoming')]) {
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

export function monitoring(archive,storageDir) {
  // Five-minute samples, seven days retained. No URLs, account IDs or headers.
  const db=archive.db;
  db.exec('CREATE TABLE IF NOT EXISTS telemetry(at INTEGER PRIMARY KEY,rss INTEGER,cpu REAL,free INTEGER,p95 INTEGER,failed INTEGER,denied INTEGER)');
  const add=db.prepare('INSERT OR REPLACE INTO telemetry VALUES(?,?,?,?,?,?,?)');
  const recent=db.prepare('SELECT * FROM telemetry ORDER BY at DESC LIMIT 288');
  let baseline=process.cpuUsage(),since=performance.now(),blocked=0,failed=0,cpu=0;
  async function sample(){
    const disk=await fs.statfs(storageDir);
    const now=Date.now(),time=performance.now(),usage=process.cpuUsage();
    cpu=Math.round((usage.user+usage.system-baseline.user-baseline.system)/Math.max(1,time-since)/10);
    since=time;baseline=usage;
    add.run(now,process.memoryUsage.rss(),cpu,disk.bavail*disk.bsize,percentile(),failed,blocked);
    db.prepare('DELETE FROM telemetry WHERE at<?').run(now-7*86400000);
    failed=blocked=0;
  }
  const record=()=>sample().catch(e=>console.error('Metric sample failed',e.code));
  const timer=setInterval(record,300000);
  timer.unref();
  const initial=setTimeout(record,15000);
  initial.unref();
  const lag=monitorEventLoopDelay({resolution:25});
  lag.enable();
  let requests=0,errors=0,pages=0;
  const elapsed=[];
  function observe(req,res,next) {
    const start=performance.now();
    res.on('finish',()=>{
      requests++;
      if (res.statusCode>=500) { errors++;failed++; }
      if ([401,403,413,429].includes(res.statusCode)) blocked++;
      if (req.method==='GET' && res.statusCode===200 && res.getHeader('content-type')?.includes('text/html')) pages++;
      if (req.path.startsWith('/api/') && !req.path.endsWith('/events')) {
        elapsed.push(performance.now()-start);
        if(elapsed.length>512)elapsed.shift();
      }
      if (req.user && !req.path.startsWith('/api/transfers') && !['GET','HEAD','OPTIONS'].includes(req.method) && (!req.path.startsWith('/api/lobby/') || req.body?.type==='remove')) {
        try {archive.audit(req.user.username,req.method+' '+(req.route?.path==='/api/lobby/action'?'/api/lobby/remove':req.route?.path||'other'),String(req.params?.id||res.locals.target||'').slice(0,80),res.statusCode);}
        catch(e){console.error('Audit write:',e.code);}
      }
    });
    next();
  }
  function percentile(){
    const sorted=elapsed.slice().sort((a,b)=>a-b);
    return Math.round(sorted[Math.ceil(.95*sorted.length)-1]||0);
  }
  function stats() {
    const trend=recent.all().reverse();
    const {rss,heapUsed,external}=process.memoryUsage();
    return {requests,pages,errors,uptime:Math.floor(process.uptime()),rss,heapUsed,external,
      peakRss:process.resourceUsage().maxRSS * 1024,
      p95:percentile(),trend,cpu,blocked,lag:Math.round(lag.percentile(95)/1e6)};
  }
  return {observe,stats,sample,close(){clearTimeout(initial);clearInterval(timer);lag.disable();}};
}
