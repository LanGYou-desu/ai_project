import { createWriteStream } from 'node:fs';
import fsp from 'node:fs/promises';
import path from 'node:path';
import multer from 'multer';
import sharp from 'sharp';
import { openDirectory } from './zip-directory.js';
import { createPool, imageTasks } from './resources.js';
import { pipeline } from 'node:stream/promises';
import { ensureDir, formatBytes, randomId } from './util.js';

const invalid = message => Object.assign(new Error(message), {status:400});
const COVER_EXT = new Set(['.jpg', '.jpeg', '.png', '.webp', '.avif']);
const MAX_EXTRACT_BYTES = 1.5 * 1024 * 1024 * 1024;
const MAX_EXTRACT_FILES = 5000;

async function validateCover(file, ext) {
  const expected = {'.jpg':'jpeg','.jpeg':'jpeg','.webp':'webp','.png':'png','.avif':'heif'}[ext];
  const meta = await sharp(file, {limitInputPixels:40000000,failOn:'error'}).metadata().catch(()=>null);
  if (!expected || meta?.format !== expected || (expected === 'heif' && meta.compression !== 'av1') ||
      !meta.width || !meta.height || meta.pages > 1) {
    throw invalid('请上传与扩展名一致的静态封面，最多 4000 万像素');
  }
}

export async function createUploads({ storageDir, publicDir, playDir, packageDir }) {
  const tmpDir = path.join(storageDir, 'tmp');
  const stagingDir = path.join(storageDir, 'staging');
  const stagingCoverDir = path.join(stagingDir, 'covers');
  const stagingPlayDir = path.join(stagingDir, 'play');
  const stagingPackageDir = path.join(stagingDir, 'packages');
  await ensureDir(tmpDir);
  await ensureDir(stagingCoverDir);
  await ensureDir(stagingPlayDir);
  await ensureDir(stagingPackageDir);
  await ensureDir(playDir);
  await ensureDir(packageDir);
  await ensureDir(path.join(publicDir, 'covers', 'uploads'));

  const storage = multer.diskStorage({
    destination: (_req, _file, cb) => cb(null, tmpDir),
    filename: (_req, file, cb) => {
      const ext = path.extname(file.originalname || '').toLowerCase();
      cb(null, randomId('tmp') + ext);
    },
  });

  const directories = createPool(1, 3);
  const uploader = multer({
    storage,
    limits: { fileSize: 600 * 1024 * 1024 + 1, files: 2, fields: 20, fieldSize: 32 * 1024, fieldNameSize: 64 },
    fileFilter: (_req, file, cb) => {
      const ext = path.extname(file.originalname || '').toLowerCase();
      if (file.fieldname === 'cover') {
        if (!COVER_EXT.has(ext) || !String(file.mimetype || '').startsWith('image/')) {
          return cb(invalid('封面只支持 JPG / PNG / WebP / AVIF'));
        }
        return cb(null, true);
      }
      if (file.fieldname === 'package') {
        if (ext !== '.zip') return cb(invalid('作品包必须是 ZIP 文件'));
        return cb(null, true);
      }
      return cb(invalid('未知的上传字段'));
    },
  });

  async function moveFile(src, dest) {
    // Demo paths end with '/'. Use a plain destination for atomic renames.
    src = path.resolve(src);
    dest = path.resolve(dest);
    try {
      await fsp.rename(src, dest);
    } catch (err) {
      if (err.code !== 'EXDEV') throw err;
      // systemd mounts each writable directory separately. Copy into a private
      // sibling and expose the complete file/tree only after copying succeeds.
      const temp = await fsp.mkdtemp(path.join(path.dirname(dest), '.incoming-langyou-'));
      const copy = path.join(temp, 'payload');
      try {
        const directory = (await fsp.lstat(src)).isDirectory();
        if (directory) await fsp.cp(src, copy, {recursive:true, force:false, errorOnExist:true});
        else await fsp.copyFile(src, copy);
        await fsp.rename(copy, dest);
        await fsp.rm(src, {recursive:directory});
      } finally {
        await fsp.rm(temp, {recursive:true,force:true});
      }
    }
  }

  function sanitizeText(value, max = 2000) {
    return String(value ?? '').replace(/\u0000/g, '').trim().slice(0, max);
  }

  function parseTags(value) {
    return String(value || '')
      .split(/[,，、\n]/)
      .map((s) => s.trim())
      .filter(Boolean)
      .slice(0, 8);
  }

  async function extractZip(zipPath, targetDir) {
    const directory = await openDirectory(zipPath);
    const entries = [], seen = new Set();
    let total = 0;
    for (const entry of directory.files) {
      if (entry.type === 'Directory') continue;
      const raw = entry.path.replace(/\\/g, '/').replace(/^(\.\/)+/, '');
      const parts = raw.split('/');
      if (parts.some(x=>!x || x==='.' || x==='..' || /[:\x00-\x1f]|[. ]$/.test(x)) ||
          seen.has(raw.toLowerCase()) || (entry.externalFileAttributes >>> 28) === 10) {
        throw invalid('压缩包中有非法或重复路径，请检查后再上传');
      }
      if (parts.some(x=>/^(?:\.git|\.deploy|\.ssh|\.aws|\.npmrc|\.netrc|\.env(?!\.example$).*|id_rsa|id_ed25519|credentials\.json|secrets?\.json)$/i.test(x)) ||
          /\.(pem|key|pfx)$/i.test(raw)) throw invalid('压缩包中包含凭证文件或私有目录，请移除后再上传');
      if (entry.flags & 1) throw invalid('请先解除 ZIP 加密');
      seen.add(raw.toLowerCase());
      total += entry.uncompressedSize;
      if (seen.size > MAX_EXTRACT_FILES) throw invalid('压缩包文件数量超过 5000 个');
      if (!Number.isSafeInteger(total) || total > MAX_EXTRACT_BYTES) throw invalid('解压后体积超过 1.5 GB 限制');
      if (parts[0]!=='__MACOSX' && !['.DS_Store','Thumbs.db'].includes(parts.at(-1))) entries.push({entry,raw});
    }
    if (!entries.length) throw invalid('压缩包中没有作品文件');
    // Preserve the original ZIP for download. Only a recognized web root goes
    // to the play domain, including its entire subtree regardless of extension.
    const names = new Set(entries.map(e=>e.raw));
    const first = entries[0].raw.split('/')[0]+'/';
    const base = entries.every(e=>e.raw.startsWith(first)) && !['dist/','build/','run/'].includes(first) ? first : '';
    const roots = ['run/dist/','run/build/','run/','dist/','build/',''].map(s=>base+s);
    const root = roots.find(r=>names.has(r+'index.html'));
    if (root === undefined) return false;
    await ensureDir(targetDir);
    let expanded=0;
    for (const {entry,raw} of entries) {
      if (!raw.startsWith(root)) continue;
      expanded+=entry.uncompressedSize;
      const dest = path.resolve(targetDir,raw.slice(root.length));
      if (!dest.startsWith(path.resolve(targetDir)+path.sep)) throw invalid('压缩包中包含非法路径');
      await ensureDir(path.dirname(dest));
      let bytes = 0;
      await pipeline(entry.stream(), async function* (chunks) {
        for await (const chunk of chunks) {
          bytes += chunk.length;
          if (bytes > entry.uncompressedSize) throw invalid('ZIP 文件大小与目录不符');
          yield chunk;
        }
        if (bytes !== entry.uncompressedSize) throw invalid('ZIP 文件内容不完整');
      }, createWriteStream(dest,{flags:'wx'})).catch(err=>{
        if (err.code==='ENOSPC') throw err;
        throw invalid('作品解压失败，请检查文件内容与路径');
      });
    }
    return {expanded};
  }

  async function processUpload({ body, files, store, extra = {} }) {
    const created = [];
    try {
      return await saveUpload({body, files, store, extra, created});
    } catch (err) {
      await Promise.all(created.map(file => fsp.rm(file, {force:true,recursive:true}).catch(()=>{})));
      throw err;
    } finally {
      for (const f of Object.values(files || {}).flat()) {
        if (f?.path) await fsp.rm(f.path,{force:true}).catch(()=>{});
      }
    }
  }

  async function saveUpload({body, files, store, extra, created}) {
    const title = sanitizeText(body.title, 80);
    const subtitle = sanitizeText(body.subtitle, 80);
    const tagline = sanitizeText(body.tagline, 200);
    const description = sanitizeText(body.description, 3000);
    const category = sanitizeText(body.category, 40) || 'art';
    const tags = parseTags(body.tags);
    const tech = parseTags(body.tech);
    const accent = /^#[0-9a-fA-F]{6}$/.test(sanitizeText(body.accent, 7)) ? sanitizeText(body.accent, 7) : '#c9c4b8';
    const featured = String(body.featured || '') === 'true';
    const visible = String(body.visible || 'true') !== 'false';
    if (title.length < 2) throw invalid('请填写作品标题（至少 2 个字符）');
    if (!['webgames', 'desktop', 'three', 'apps', 'tools', 'art'].includes(category)) throw invalid('作品分类不合法');

    const coverFile = files?.cover?.[0] || null;
    const packageFile = files?.package?.[0] || null;
    if (!coverFile && !packageFile && !tagline && !description) throw invalid('请至少上传封面、作品包，或填写作品介绍');

    const id = randomId('u');
    const now = new Date().toISOString();
    const staging = extra.status === 'pending';
    let cover = null, coverSmall=null, stagingSmall=null;
    let demoPath = null;
    let downloadPath = null;
    let stagingCover = null;
    let stagingDemoPath = null;
    let stagingDownloadPath = null;
    let downloadSize = 0;
    let storageBytes=coverFile?.size||0;
    let kind = 'image';

    if (coverFile?.size>12*1024*1024) throw Object.assign(Error('封面最大 12 MB'),{status:413});
    if (coverFile) {
      const ext = path.extname(coverFile.originalname || '').toLowerCase();
      await validateCover(coverFile.path, ext);
      const name = id + (ext === '.jpeg' ? '.jpg' : ext);
      const dest = path.join(staging ? stagingCoverDir : path.join(publicDir, 'covers', 'uploads'), name);
      const small=id+'-416.webp';
      const thumb=path.join(path.dirname(dest),small);
      created.push(thumb);
      await imageTasks.run(()=>sharp(coverFile.path,{limitInputPixels:40000000,failOn:'error'})
        .rotate().resize({width:416,height:832,fit:'inside',withoutEnlargement:true})
        .webp({quality:86}).toFile(thumb).catch(e=>{
          if(e.code==='ENOSPC')throw e;
          throw invalid('无法生成缩略图，请检查封面');
        }));
      if(staging) stagingSmall=small;
      else coverSmall='/covers/uploads/'+small;
      await moveFile(coverFile.path, dest);
      created.push(dest);
      cover = staging ? null : '/covers/uploads/' + name;
      if (staging) stagingCover = name;
    }

    if (packageFile) {
      const dest = path.join(staging ? stagingPackageDir : packageDir, id + '.zip');
      await moveFile(packageFile.path, dest);
      created.push(dest);
      downloadPath = staging ? null : id + '.zip';
      if (staging) stagingDownloadPath = id + '.zip';
      downloadSize = packageFile.size || 0;
      const target = path.join(staging ? stagingPlayDir : playDir, 'u', id);
      created.push(target);
      const hasIndex = await directories.run(() => extractZip(dest, target));
      if (hasIndex) {
        storageBytes+=hasIndex.expanded;
        demoPath = staging ? null : 'u/' + id + '/';
        if (staging) stagingDemoPath = 'u/' + id + '/';
        kind = 'web';
      } else {
        await fsp.rm(target, { recursive: true, force: true });
        kind = coverFile ? 'image' : 'download';
      }
    }

    if (cover && !packageFile) kind = 'image';
    if (!coverFile && !packageFile) kind = 'text';

    const work = {
      id, title, subtitle, tagline, description, category, tags, tech, accent,
      cover, coverSmall, demoPath, downloadPath, downloadSize, kind,
      featured: Boolean(featured), visible: Boolean(visible),
      createdAt: now, updatedAt: now,
      builtin: false,
      ...extra,
    };
    if (staging) {
      work.storageBytes=storageBytes+downloadSize;
      const quota=Number(process.env.PENDING_QUOTA_MB)*1024**2;
      if(quota>0) {
        const used=store.snapshot().filter(w=>w.status==='pending' && w.authorId===work.authorId)
          .reduce((sum,w)=>sum+Number(w.storageBytes||w.downloadSize||0),0);
        if(used+work.storageBytes>quota) throw Object.assign(Error('待审文件超出存储配额，请撤回旧投稿或等待审核'),{status:413});
      }
      work.stagingCover = stagingCover || null;
      work.stagingSmall=stagingSmall;
      work.stagingDemoPath = stagingDemoPath || null;
      work.stagingDownloadPath = stagingDownloadPath || null;
    }
    await store.add(work);
    return work;
  }

  async function restore(work) {
    const pairs=[];
    if (work.stagingSmall) pairs.push([stagingCoverDir,path.join(publicDir,'covers','uploads'),work.stagingSmall]);
    if (work.stagingCover) pairs.push([stagingCoverDir,path.join(publicDir,'covers','uploads'),work.stagingCover]);
    if (work.stagingDownloadPath) pairs.push([stagingPackageDir,packageDir,work.stagingDownloadPath]);
    if (work.stagingDemoPath) pairs.push([stagingPlayDir,playDir,work.stagingDemoPath]);
    for (const [stage,live,key] of pairs) {
      const src=path.join(stage,key), dest=path.join(live,key);
      if (!key || key.includes('..') || !src.startsWith(stage+path.sep) || !dest.startsWith(live+path.sep)) throw Error('Invalid staging path');
      if (!(await fsp.stat(src).catch(e=>{if(e.code!=='ENOENT') throw e;}))) await moveFile(dest,src);
    }
  }

  async function preview(work,type) {
    const name = type==='cover' ? work.stagingCover : work.stagingDownloadPath;
    if (!name || name!==path.basename(name)) return null;
    const file=path.join(type==='cover'?stagingCoverDir:stagingPackageDir,name);
    if (type==='files') {
      const entries=(await directories.run(()=>openDirectory(file))).files.filter(f=>f.type!=='Directory');
      return {count:entries.length,bytes:entries.reduce((n,f)=>n+f.uncompressedSize,0),
        files:entries.slice(0,100).map(f=>({name:f.path,size:f.uncompressedSize}))};
    }
    return file;
  }

  async function publishWork(work) {
    if (!work || work.status !== 'pending') return {};
    const patch = {
      cover: work.cover || null,
      demoPath: work.demoPath || null,
      downloadPath: work.downloadPath || null,
      kind: work.stagingCover && !work.stagingDownloadPath ? 'image' : work.kind || 'image',
      stagingCover: null,
      stagingDemoPath: null,
      stagingDownloadPath: null,
    };

    const moved = [];
    const promote = async (src, dest) => {
      await moveFile(src, dest);
      moved.push([src, dest]);
    };
    try {
      if (work.stagingCover) {
        const ext = path.extname(work.stagingCover).toLowerCase();
        const name = path.basename(work.stagingCover);
        if (name !== work.stagingCover || !COVER_EXT.has(ext)) throw new Error('待审核封面路径无效');
        await ensureDir(path.join(publicDir, 'covers', 'uploads'));
        await promote(path.join(stagingCoverDir, name), path.join(publicDir, 'covers', 'uploads', name));
        patch.cover = '/covers/uploads/' + name;
      }
      if (work.stagingSmall) {
        const name=work.stagingSmall;
        if(name!==work.id+'-416.webp'||path.basename(name)!==name) throw invalid('缩略图路径无效');
        await promote(path.join(stagingCoverDir,name),path.join(publicDir,'covers','uploads',name));
        patch.coverSmall='/covers/uploads/'+name;
        patch.stagingSmall=null;
      }
      if (work.stagingDownloadPath) {
        const name = path.basename(work.stagingDownloadPath);
        if (name !== work.stagingDownloadPath || !name.endsWith('.zip')) throw new Error('待审核作品包路径无效');
        await ensureDir(packageDir);
        await promote(path.join(stagingPackageDir, name), path.join(packageDir, name));
        patch.downloadPath = name;
      }
      if (work.stagingDemoPath) {
        const rel = String(work.stagingDemoPath).replace(/\\/g, '/');
        if (rel.includes('..') || !rel.startsWith('u/')) throw new Error('待审核演示路径无效');
        await ensureDir(path.dirname(path.join(playDir, rel)));
        await promote(path.join(stagingPlayDir, rel), path.join(playDir, rel));
        patch.demoPath = rel;
      }
      return patch;
    } catch (error) {
      for (const [src, dest] of moved.reverse()) {
        try { await moveFile(dest, src); } catch {}
      }
      throw error;
    }
  }

  async function discardWork(work) {
    if (!work) return;
    const targets = [];
    if (work.stagingSmall) targets.push(path.join(stagingCoverDir,path.basename(work.stagingSmall)));
    if (work.stagingCover) targets.push(path.join(stagingCoverDir, path.basename(work.stagingCover)));
    if (work.stagingDownloadPath) targets.push(path.join(stagingPackageDir, path.basename(work.stagingDownloadPath)));
    if (work.stagingDemoPath && !String(work.stagingDemoPath).includes('..')) targets.push(path.join(stagingPlayDir, work.stagingDemoPath));
    for (const target of targets) {
      await fsp.rm(target, { recursive: true, force: true });
    }
  }

  function describeSize(bytes) {
    return formatBytes(bytes);
  }

  async function cleanupCopies() {
    let removed=0;
    // Only names created by our cross-mount copier, never arbitrary uploads.
    for(const dir of [stagingCoverDir,stagingPackageDir,path.join(stagingPlayDir,'u'),
        path.join(publicDir,'covers','uploads'),packageDir,path.join(playDir,'u')]) {
      const entries=await fsp.readdir(dir,{withFileTypes:true}).catch(e=>{if(e.code!=='ENOENT')throw e;return [];});
      for(const item of entries) {
        if(!item.isDirectory()||!/^\.incoming-langyou-[a-zA-Z0-9]{6}$/.test(item.name))continue;
        const tmp=path.join(dir,item.name);
        if(Date.now()-(await fsp.lstat(tmp)).mtimeMs<86400000)continue;
        await fsp.rm(tmp,{recursive:true,force:true});
        removed++;
      }
    }
    return removed;
  }
  return { cleanupCopies,restore, preview, uploader, processUpload, publishWork, discardWork, describeSize, tmpDir, stagingDir };
}
