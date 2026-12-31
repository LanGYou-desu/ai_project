import { mkdir, unlink } from 'node:fs/promises';
import path from 'node:path';
import { randomUUID } from 'node:crypto';
import multer from 'multer';
import sharp from 'sharp';
import { createPool, imageTasks } from './resources.js';

// Each upload is unique. Keep the source on disk and avoid retaining libvips
// operations between requests on the small production host.
sharp.cache(false);
sharp.concurrency(1);

const bad = (message,status=400) => Object.assign(new Error(message),{status});
const remove = file => unlink(file).catch(e=>{if(e.code!=='ENOENT') console.error('Image cleanup failed',e.code);});
const maxPictures = 9;
export async function postImages(storageDir, store) {
  const dir = path.join(storageDir,'post-images');
  const tmp = path.join(dir,'incoming');
  await mkdir(tmp,{recursive:true});
  const fileOf = (id,thumb=false) => path.join(dir,id+(thumb?'-small':'')+'.webp');
  const erase = id => Promise.all([remove(fileOf(id)),remove(fileOf(id,true))]);
  const receive = multer({dest:tmp,limits:{
    files:maxPictures,fields:1,fieldSize:160000,fileSize:8*1024*1024
  }}).array('pictures',maxPictures);
  const pending = new Map();
  const encoders = imageTasks;
  const writes = createPool(16);
  let processing = 0;
  async function encode(file,alt) {
    const id = randomUUID();
    try {
      const src = sharp(file.path,{limitInputPixels:40000000,failOn:'error',sequentialRead:true});
      const meta = await src.metadata();
      if (!['jpeg','png','webp'].includes(meta.format) || meta.pages>1) throw bad('请选择静态 JPG、PNG 或 WebP 图片');
      const {width,height,size} = await src.rotate().resize({
        width:4096,height:4096,fit:'inside',withoutEnlargement:true
      }).webp({quality:91,smartSubsample:true}).toFile(fileOf(id));
      await sharp(fileOf(id)).resize(540,540,{fit:'inside',withoutEnlargement:true})
        .webp({quality:82}).toFile(fileOf(id,true));
      return {id,alt,width,height,size};
    } catch(err) {
      await erase(id);
      if(err.status) throw err;
      if(err.code==='ENOSPC') throw bad('图片存储空间不足',507);
      throw bad('图片无法读取，请选择 4000 万像素以内的静态 JPG、PNG 或 WebP 图片');
    }
  }
  // Multipart carries a JSON post plus new files. Reordering retained images
  // never grants access to an image belonging to a different post.
  async function parse(req,res) {
    if(!req.is('multipart/form-data')) return;
    await new Promise((resolve,reject)=>receive(req,res,err=>err?reject(
      bad(err.code==='LIMIT_FILE_SIZE'?'每张图片最多 8 MB':'最多上传 9 张图片，请检查附件',err.code==='LIMIT_FILE_SIZE'?413:400)
    ):resolve()));
    try { req.body=JSON.parse(req.body.post); }
    catch { throw bad('帖子格式不正确'); }
  }
  function write(handler) {
    return (req,res,next) => writes.run(async () => {
      const key=req.params.id;
      const created=[];
      let saved=false, release;
      const hasUpload=req.is('multipart/form-data');
      if(hasUpload && processing>=4) throw bad('当前上传较多，请稍后再试',429);
      if(hasUpload) processing++;
      try {
        await parse(req,res);
        if(key) {
          const prev=pending.get(key);
          const done=new Promise(resolve=>{release=()=>{resolve();if(pending.get(key)===done)pending.delete(key);};});
          pending.set(key,done);
          await prev;
        }
        const existing=key?await store.get(key):null;
        if(key&&!existing) throw bad('帖子不存在',404);
        if(key&&req.user.role!=='admin'&&req.user.id!==existing.authorId) throw bad('只能管理自己的帖子',403);
        const old=existing?.images || [];
        const body=req.method==='DELETE'?{}:req.body;
        if(!body || typeof body!=='object' || Array.isArray(body)) throw bad('帖子格式不正确');
        let images=old;
        if(req.method==='DELETE') images=[];
        else if(body.images!==undefined || req.files?.length) {
          if(!Array.isArray(body.images)||body.images.length>maxPictures) throw bad('最多添加 9 张配图');
          images=[];
          let index=0;
          for(const entry of body.images) {
            const alt=String(entry?.alt||'').trim().slice(0,120);
            if(entry?.id) {
              const prior=old.find(p=>p.id===entry.id);
              if(!prior || images.some(p=>p.id===entry.id)) throw bad('附件已失效，请刷新后重新选择');
              images.push({...prior,alt});
            } else {
              const file=req.files?.[index++];
              if(!file) throw bad('缺少图片文件');
              const picture=await encoders.run(()=>{
                if (res.destroyed) throw bad('上传已取消');
                return encode(file,alt);
              });
              created.push(picture.id);
              images.push(picture);
            }
          }
          if(index!==(req.files?.length||0)) throw bad('配图与上传文件数量不符');
        }
        const commit = async operation => {
          const post = await operation;
          saved=true;
          await Promise.all(old.filter(p=>!images.some(item=>item.id===p.id)).map(p=>erase(p.id)));
          return post;
        };
        await handler(req,res,existing,images,commit);
      } finally {
        release?.();
        if(hasUpload) processing--;
        if(!saved) await Promise.all(created.map(erase));
        if(Array.isArray(req.files)) await Promise.all(req.files.map(f=>remove(f.path)));
      }
    }).catch(next);
  }
  let ownerIndex;
  async function findOwner(id) {
    const source = store.snapshot ? await store.snapshot() : await store.list();
    if (ownerIndex?.source !== source) {
      const map = new Map();
      for (const post of source) {
        if (!Array.isArray(post.images)) continue;
        for (const pic of post.images) {
          if (pic?.id) map.set(pic.id, post);
        }
      }
      ownerIndex = { source, map };
    }
    return ownerIndex.map.get(id) || null;
  }
  async function serve(req,res,next) {
    try {
      const id=req.params.image;
      if(!/^[a-f0-9-]{36}$/.test(id)) return res.sendStatus(404);
      const owner=await findOwner(id);
      if(!owner || (owner.visible===false && req.user?.role!=='admin' && req.user?.id!==owner.authorId)){
        return res.sendStatus(404);
      }
      if (owner.visible === false) {
        res.set('Cache-Control','private, no-store');
      } else {
        res.set('Cache-Control','public, max-age=300, must-revalidate');
      }
      res.sendFile(fileOf(id,req.query.thumb==='1'),{cacheControl:false,etag:true});
    } catch(err) { next(err); }
  }
  return {write,serve,stats:()=>({receiving:processing,encoding:encoders.stats()})};
}
