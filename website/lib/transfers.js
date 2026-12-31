import {createHash,randomUUID} from 'node:crypto';
import {createReadStream,createWriteStream} from 'node:fs';
import fs from 'node:fs/promises';
import {join} from 'node:path';
import {pipeline} from 'node:stream/promises';
import {createPool} from './resources.js';

const block=4*1024**2;
const hex=/^[0-9a-f]{64}$/;
const error=(message,status=400)=>Object.assign(Error(message),{status});
const hash=s=>createHash('sha256').update(s).digest('hex');
const size=path=>fs.stat(path).then(s=>s.size).catch(e=>{if(e.code==='ENOENT')return -1;throw e;});

export async function transfers({app,uploads,store,packageDir,requireAuth,requireCsrf,wrap,reserved}) {
  const dir=join(uploads.tmpDir,'..','chunks');
  await fs.mkdir(dir,{recursive:true,mode:0o700});
  const slots=createPool(4);
  const part=(user,digest)=>join(dir,hash(user.id+'-'+digest));
  const active=new Set();
  function plan(req,input) {
    const {chunks,bytes}=input||{};
    if (!Number.isSafeInteger(bytes)||bytes<1||bytes>600*1024**2||!Array.isArray(chunks)||
        chunks.length!==Math.ceil(bytes/block)||chunks.some(h=>typeof h!=='string'||!hex.test(h))) throw error('分块清单无效');
    const key=hash(bytes+':'+chunks.join(''));
    const files=chunks.map(h=>part(req.user,h));
    return {chunks,bytes,key,files};
  }
  async function existing(req,key,bytes) {
    // Only consider the caller's own files. Never reveal other authors' submissions.
    const prev=store.snapshot().find(w=>w.authorId===req.user.id&&w.packageKey===key&&w.downloadSize===bytes&&
      (w.downloadPath||w.stagingDownloadPath));
    if (!prev)return;
    const name=prev.downloadPath||prev.stagingDownloadPath;
    if(!/^[\w-]+\.zip$/.test(name))return;
    const file=join(prev.downloadPath?packageDir:join(uploads.stagingDir,'packages'),name);
    if(await size(file)===bytes)return file;
  }
  app.post('/api/transfers',requireAuth,requireCsrf,wrap(async(req,res)=>{
    const {files,bytes,key}=plan(req,req.body);
    if(await existing(req,key,bytes))return res.json({missing:[],duplicate:true});
    const missing=[];
    for (let i=0;i<files.length;i++) {
      if(await size(files[i])!==Math.min(block,bytes-i*block)) missing.push(i);
    }
    res.json({missing});
  }));
  app.put('/api/transfers/:digest',requireAuth,requireCsrf,wrap((req,res)=>slots.run(async()=>{
    const digest=req.params.digest;
    const bytes=Number(req.get('content-length'));
    if(!hex.test(digest)||!Number.isSafeInteger(bytes)||bytes<1||bytes>block)throw error('分块大小不正确',413);
    const disk=await fs.statfs(dir);
    if(disk.bavail*disk.bsize-reserved()<512*1024**2+4*block)throw error('暂时没有足够的存储空间',507);
    const dest=part(req.user,digest),temp=join(dir,randomUUID()+'.part');
    let received=0;
    const check=createHash('sha256');
    try {
      await pipeline(req,async function*(stream){
        for await(const data of stream){received+=data.length;check.update(data);yield data;}
      },createWriteStream(temp,{flags:'wx',mode:0o600}));
      if(received!==bytes||check.digest('hex')!==digest)throw error('分块校验失败');
      await fs.rename(temp,dest);
      res.sendStatus(204);
    } finally {await fs.rm(temp,{force:true});}
  })));
  async function finish(req,pending,save) {
    if(!req.body?.transfer)return save({});
    if(req.files?.package?.length||typeof req.body.transfer!=='string')throw error('作品包重复');
    let input;
    try {input=JSON.parse(req.body.transfer);}catch{throw error('分块清单无效');}
    const {files,bytes,chunks,key}=plan(req,input);
    if(typeof input.request!=='string'||!/^[a-f0-9-]{36}$/.test(input.request))throw error('缺少上传标识');
    const receipt=hash(JSON.stringify([req.user.id,pending,key,input.request]));
    const prior=store.snapshot().find(w=>w.receipt===receipt);
    if(prior)return prior;
    if(active.has(receipt))throw error('作品正在处理',409);
    active.add(receipt);
    const output=join(uploads.tmpDir,randomUUID()+'.zip');
    try {
      const source=await existing(req,key,bytes);
      if(source) {
        await fs.copyFile(source,output);
        // The file may have changed independently of the database.
        const handle=await fs.open(output,'r');
        try {
          const buffer=Buffer.allocUnsafe(block);
          for(let i=0;i<chunks.length;i++){
            const length=Math.min(block,bytes-i*block);
            const result=await handle.read(buffer,0,length,i*block);
            if(result.bytesRead!==length||hash(buffer.subarray(0,length))!==chunks[i])throw error('已有文件校验不一致',409);
          }
        } finally {await handle.close();}
      }
      else {
        async function* read(){
          for(let i=0;i<chunks.length;i++) {
            const check=createHash('sha256');
            let length=0;
            for await(const buf of createReadStream(files[i])) {
              check.update(buf);length+=buf.length;yield buf;
            }
            if(check.digest('hex')!==chunks[i]||length!==Math.min(block,bytes-i*block)){
              await fs.rm(files[i],{force:true});
              throw error('分块已失效，请重新提交',409);
            }
          }
        }
        await pipeline(read(),createWriteStream(output,{flags:'wx'})).catch(e=>{
          if(e.code==='ENOENT')throw error('分块已过期，请重新提交',409);
          throw e;
        });
      }
      req.files.package=[{path:output,size:bytes,originalname:'project.zip'}];
      const work=await save({receipt,packageKey:key});
      await Promise.allSettled([...new Set(files)].map(p=>fs.unlink(p)));
      return work;
    } finally {
      active.delete(receipt);
      await fs.rm(output,{force:true});
    }
  }
  return {finish,stats:slots.stats};
}
