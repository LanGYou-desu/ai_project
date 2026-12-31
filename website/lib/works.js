import { freeze, jsonSnapshot } from './snapshot.js';
import fsp from 'node:fs/promises';
import path from 'node:path';
import { formatBytes } from './util.js';

export async function createWorks({ owner, edits, appDir, playBase, store, playDir, packageDir, publicDir, storageDir }) {
  const dataFile = path.join(appDir, 'data', 'projects.json');

  const catalog = jsonSnapshot(dataFile);
  let cached;

  function joinUrl(base, rel) {
    if (!rel) return null;
    return String(base).replace(/\/$/, '') + '/' + String(rel).replace(/^\/+/, '');
  }

  function categoryOf(meta, id) {
    return meta.categories.find((c) => c.id === id) || { id, name: String(id).toUpperCase(), cn: id, accent: '#c9c4b8' };
  }

  function decorateBuiltin(meta, w) {
    const cat = categoryOf(meta, w.category);
    return {
      ...w,
      builtin: true,
      editable: true,
      authorName: owner.username,
      status: 'approved',
      visible: w.visible !== false,
      kind: w.demo ? 'web' : (w.desktop ? 'desktop' : 'download'),
      categoryName: cat.name,
      categoryCn: cat.cn,
      categoryAccent: cat.accent,
      demoUrl: w.demo ? joinUrl(playBase, w.demo) : null,
      downloadUrl: w.download ? joinUrl('/downloads', w.download) : null,
      downloads: w.download ? [{ label: '下载作品', url: joinUrl('/downloads', w.download), size: w.downloadSize || '' }] : [],
      createdAt: null,
      updatedAt: w.updatedAt || null,
    };
  }

  function decorateUpload(meta, w) {
    const cat = categoryOf(meta, w.category);
    const status = w.status || 'approved';
    const demoUrl = w.demoPath ? joinUrl(playBase, w.demoPath) : null;
    const downloadUrl = w.downloadPath ? joinUrl('/downloads', w.downloadPath) : null;
    return {
      ...w,
      status,
      builtin: false,
      editable: true,
      categoryName: cat.name,
      categoryCn: cat.cn,
      categoryAccent: cat.accent,
      demoUrl,
      downloadUrl,
      downloads: downloadUrl ? [{ label: w.downloadLabel || '下载作品', url: downloadUrl, size: w.downloadSize ? formatBytes(w.downloadSize) : '' }] : [],
    };
  }

  function isPublic(w) {
    if (w.status) return w.status === 'approved' && w.visible !== false;
    return w.visible !== false;
  }

  // Keep file paths in the manifest and persist only the editor's overrides.
  function catalogWorks(meta, items, overrides, managed = false) {
    const patches = new Map(overrides.map(row => [row.id, row]));
    return items.map(item => {
      const work = decorateBuiltin(meta, { ...item, ...patches.get(item.id) });
      return managed ? { ...work, authorId: owner.id } : work;
    });
  }

  async function findManaged(id) {
    const upload = store.get(id);
    if (upload) return upload;
    const { works, ...meta } = await catalog();
    const item = works.find(work => work.id === id);
    return item && decorateBuiltin(meta, { ...item, ...edits.get(id) });
  }

  function updateManaged(work, patch) {
    if (!work.builtin) return store.update(work.id, patch);
    const row = edits.save({ ...edits.get(work.id), id: work.id, ...patch, updatedAt: new Date().toISOString() });
    return { ...work, ...row };
  }

  async function publicSnapshot() {
    const [source, uploads] = await Promise.all([catalog(), store.snapshot()]);
    const overrides = edits.snapshot();
    if (cached?.source === source && cached.uploads === uploads && cached.overrides === overrides) return cached;
    const { works: items, ...meta } = source;
    const builtins = catalogWorks(meta, items, overrides).filter(isPublic);
    const published = uploads.filter(isPublic).map((w) => {
      const { authorId, receipt, packageKey, reviewNote, reviewedBy, stagingCover, stagingSmall, stagingDemoPath, stagingDownloadPath, ...work } = decorateUpload(meta, w);
      return work;
    }).sort((a, b) => String(b.createdAt || '').localeCompare(String(a.createdAt || '')));
    const works = [...builtins, ...published];
    const byId = new Map();
    for (const work of works) {
      if (!byId.has(work.id)) byId.set(work.id, Object.freeze({ meta, work }));
    }
    meta.stats = {
      ...meta.stats,
      works: works.length,
      assertions: works.reduce((sum, w) => sum + (Number(w.tests) || 0), 0),
      categories: new Set(works.map(w => w.category)).size,
    };
    const summary = { meta, categories: meta.categories };
    cached = {
      source, uploads, overrides, byId, summary: freeze(summary), listing: freeze({ ...summary, works }),
      stats: Object.freeze({
        works: works.length, uploads: uploads.length,
        assertions: meta.stats.assertions, categories: meta.stats.categories,
        featured: works.filter(w => w.featured).length,
        pending: uploads.filter(w => w.status === 'pending').length,
      }),
    };
    return cached;
  }

  async function publicWorks() {
    return (await publicSnapshot()).listing;
  }

  async function publicMeta() {
    return (await publicSnapshot()).summary;
  }

  async function adminWorks() {
    const { works: items, ...meta } = await catalog();
    const uploads = await store.list();
    const builtins = catalogWorks(meta, items, edits.snapshot(), true);
    const rank = { pending: 0, rejected: 1, approved: 2 };
    const decoratedUploads = uploads.map((w) => decorateUpload(meta, w)).sort((a, b) => {
      const byStatus = (rank[a.status] ?? 3) - (rank[b.status] ?? 3);
      return byStatus || String(b.createdAt || '').localeCompare(String(a.createdAt || ''));
    });
    return { meta, works: [...builtins, ...decoratedUploads] };
  }

  async function userWorks(userId) {
    const { works: items, ...meta } = await catalog();
    const uploads = (await store.list())
      .filter((w) => w.authorId === userId)
      .sort((a, b) => String(b.createdAt || '').localeCompare(String(a.createdAt || '')));
    const owned = userId === owner.id ? catalogWorks(meta, items, edits.snapshot(), true) : [];
    return { meta, works: [...owned, ...uploads.map((w) => decorateUpload(meta, w))] };
  }

  async function getWork(id) {
    return (await publicSnapshot()).byId.get(id) || null;
  }

  async function stats() {
    return (await publicSnapshot()).stats;
  }

  async function removeFiles(work) {
    const targets = [];
    if (work.cover && String(work.cover).startsWith('/covers/uploads/')) {
      targets.push(path.join(publicDir, work.cover.replace(/^\//, '')));
    }
    if (work.demoPath && !String(work.demoPath).includes('..')) {
      targets.push(path.join(playDir, work.demoPath));
    }
    if (work.downloadPath && !String(work.downloadPath).includes('..')) {
      targets.push(path.join(packageDir, work.downloadPath));
    }
    if(work.coverSmall && work.coverSmall==='/covers/uploads/'+work.id+'-416.webp') {
      targets.push(path.join(publicDir,'covers','uploads',path.basename(work.coverSmall)));
    }
    if(work.stagingSmall) targets.push(path.join(storageDir,'staging','covers',path.basename(work.stagingSmall)));
    if (work.stagingCover) targets.push(path.join(storageDir, 'staging', 'covers', path.basename(work.stagingCover)));
    if (work.stagingDemoPath && !String(work.stagingDemoPath).includes('..')) targets.push(path.join(storageDir, 'staging', 'play', work.stagingDemoPath));
    if (work.stagingDownloadPath) targets.push(path.join(storageDir, 'staging', 'packages', path.basename(work.stagingDownloadPath)));
    for (const target of targets) {
      await fsp.rm(target, { recursive: true, force: true });
    }
  }

  return { catalog, findManaged, updateManaged, publicMeta, publicWorks, adminWorks, userWorks, getWork, stats, removeFiles };
}
