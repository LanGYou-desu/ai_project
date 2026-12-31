import { transfers } from './lib/transfers.js';
import { createPool } from './lib/resources.js';
import { mountReview } from './lib/review.js';
import { postImages } from './lib/post-images.js';
import { openArchive } from './lib/database.js';
import { maintenance, monitoring } from './lib/maintenance.js';
import { mountLobby } from './lib/lobby.js';
import 'dotenv/config';
import express from 'express';
import helmet from 'helmet';
import compression from 'compression';
import path from 'node:path';
import fsp from 'node:fs/promises';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { createAuth } from './lib/auth.js';
import { createStore } from './lib/store.js';
import { createWorks } from './lib/works.js';
import { createPostStore } from './lib/posts.js';
import { createUploads } from './lib/uploads.js';
import { createUserStore, publicUser, normalizeEmail, isEmail } from './lib/users.js';
import { createCodeStore } from './lib/codes.js';
import { createMailer } from './lib/mailer.js';
import { ensureDir, formatBytes } from './lib/util.js';

const appDir = path.dirname(fileURLToPath(import.meta.url));
const publicDir = path.join(appDir, 'public');
const storageDir = path.resolve(process.env.DATA_DIR || path.join(appDir, 'storage'));
const playDir = path.resolve(process.env.PLAY_DIR || path.join(storageDir, 'play'));
const packageDir = path.resolve(process.env.PACKAGE_DIR || path.join(storageDir, 'packages'));
const port = Number(process.env.PORT || 3000);
const host = process.env.HOST || '127.0.0.1';
const secureCookie = String(process.env.COOKIE_SECURE || 'true') !== 'false';
const adminUsername = process.env.ADMIN_USERNAME || 'LanGYou';
const adminEmail = process.env.ADMIN_EMAIL || '';

await ensureDir(storageDir);
await ensureDir(playDir);
await ensureDir(packageDir);

async function loadSecret() {
  if (process.env.SESSION_SECRET && process.env.SESSION_SECRET.length >= 32) return process.env.SESSION_SECRET;
  const file = path.join(storageDir, 'session-secret');
  try {
    const value = (await fsp.readFile(file, 'utf8')).trim();
    if (value.length >= 32) return value;
  } catch {}
  const value = crypto.randomBytes(48).toString('base64url');
  await fsp.writeFile(file, value + '\n', { mode: 0o600 });
  return value;
}

const secret = await loadSecret();
const archive=openArchive(storageDir);
const store=createStore(archive);
const metrics=monitoring(archive,storageDir);
const users = await createUserStore({
  archive,
  storageDir,
  adminUsername,
  adminEmail,
  adminPassword: process.env.ADMIN_PASSWORD || '',
});
const auth = await createAuth({ users, secret, secureCookie });
const codes = await createCodeStore({ archive, secret });
const mailer = createMailer({
  mode: process.env.MAIL_MODE || (process.env.SMTP_PASS ? 'smtp' : 'console'),
  host: process.env.SMTP_HOST || 'smtp.qq.com',
  port: process.env.SMTP_PORT || 465,
  secure: String(process.env.SMTP_SECURE || 'true') !== 'false',
  user: process.env.SMTP_USER || adminEmail,
  pass: process.env.SMTP_PASS || '',
  from: process.env.MAIL_FROM || process.env.SMTP_USER || adminEmail,
});
const adminUser = (await users.findById('u_admin')) || (await users.list()).find((u) => u.role === 'admin');
const works = await createWorks({ owner: adminUser, edits: archive.table('catalog-edits'), appDir, playBase: process.env.PLAY_BASE || 'https://play.langyousaikyo.top', store, playDir, packageDir, publicDir, storageDir });
const postStore = createPostStore(archive);
const uploads = await createUploads({ storageDir, publicDir, playDir, packageDir });

const maintenanceJobs=maintenance({archive,store,works,uploads,storageDir});
await maintenanceJobs.start();

// Legacy posts had no author. Attribute them to the admin account once.
if (adminUser) {
  for (const post of await postStore.list()) {
    if (!post.authorId) {
      await postStore.update(post.id, { authorId: adminUser.id, authorName: adminUser.username, authorRole: 'admin' });
    }
  }
}

const app = express();
app.disable('x-powered-by');
app.use(metrics.observe);
app.set('trust proxy', 'loopback');

app.use((req, res, next) => {
  const requestId = crypto.randomBytes(6).toString('hex');
  req.requestId = requestId;
  res.setHeader('X-Request-ID', requestId);
  next();
});

app.use(helmet({
  contentSecurityPolicy: {
    directives: {
      defaultSrc: ["'self'"],
      scriptSrc: ["'self'", 'https://static.cloudflareinsights.com'],
      styleSrc: ["'self'", "'unsafe-inline'"],
      imgSrc: ["'self'", 'blob:', 'data:', 'https://play.langyousaikyo.top'],
      fontSrc: ["'self'"],
      connectSrc: ["'self'", 'https://cloudflareinsights.com'],
      frameSrc: ["https://play.langyousaikyo.top"],
      mediaSrc: ["'self'", 'https://play.langyousaikyo.top'],
      objectSrc: ["'none'"],
      baseUri: ["'self'"],
      formAction: ["'self'"],
      frameAncestors: ["'self'"],
    },
  },
  crossOriginEmbedderPolicy: false,
  crossOriginResourcePolicy: { policy: 'cross-origin' },
  referrerPolicy: { policy: 'strict-origin-when-cross-origin' },
}));
app.use(compression());
// Reject foreign browser writes before parsing a body, including login and
// guest lobby requests. Non-browser clients still require the normal tokens.
const smallJson = express.json({limit:'16kb', inflate:false});
const postJson = express.json({limit:'160kb', inflate:false});
const formBody = express.urlencoded({extended:false, limit:'160kb', parameterLimit:40, inflate:false});
app.use('/api', (req,res,next) => {
  res.setHeader('Cache-Control', 'no-store');
  if (['GET','HEAD','OPTIONS'].includes(req.method)) return next();
  const site = req.get('sec-fetch-site');
  const origin = req.get('origin');
  const expected = (secureCookie ? 'https' : req.protocol) + '://' + req.get('host');
  if ((site && !['same-origin','none'].includes(site)) || (origin !== undefined && origin !== expected)) {
    return res.status(403).json({error:'请从本站页面提交请求'});
  }
  if (req.is('application/x-www-form-urlencoded')) return formBody(req,res,next);
  const parse = /^\/(posts|lobby)(\/|$)/i.test(req.path) ? postJson : smallJson;
  parse(req,res,next);
});

app.get('/studio.html', (_req, res) => res.redirect('/dashboard'));
app.get('/favicon.ico', (_req, res) => {
  res.setHeader('Cache-Control', 'public, max-age=604800, stale-while-revalidate=86400');
  res.sendFile(path.join(publicDir, 'assets', 'coast', 'cat.svg'), { cacheControl: false, etag: true });
});
// Keep uploaded HTML off the authenticated origin, even via old /play links.
if (secureCookie) {
  const play = new URL(process.env.PLAY_BASE || 'https://play.langyousaikyo.top');
  if (play.protocol !== 'https:' || play.origin === new URL(process.env.SITE_ORIGIN || 'https://langyousaikyo.top').origin) {
    throw new Error('需要独立的 HTTPS 试玩域名');
  }
  app.use('/play', (req,res) => {
    if (!['GET','HEAD'].includes(req.method) || req.get('host') === play.host) return res.sendStatus(404);
    res.redirect(302, play.href.replace(/\/$/,'') + req.url);
  });
} else {
  app.use('/play', express.static(playDir, { maxAge: '1h', fallthrough: true }));
}

// Serve content-addressed stylesheet and script links through every HTML entry point.
const assetVersions = new Map();
for(const dir of ['js','css']) {
  for(const name of await fsp.readdir(path.join(publicDir,dir))) {
    if(!/\.(js|css)$/.test(name)) continue;
    const bytes=await fsp.readFile(path.join(publicDir,dir,name));
    assetVersions.set('/'+dir+'/'+name,crypto.createHash('sha256').update(bytes).digest('hex').slice(0,16));
  }
}
function versionAssets(html) {
  return html.replace(/(src|href)="(\/(?:js|css)\/[\w.-]+)(?:\?v=[^"]+)?"/g,
    (link,attr,url)=>assetVersions.has(url) ? attr+'="'+url+'?v='+assetVersions.get(url)+'"' : link);
}
app.get(['/index.html','/login.html','/404.html'],(req,res)=>sendHtml(res,path.basename(req.path)));
app.use(express.static(publicDir, {
  index: false,
  maxAge: '1h',
  setHeaders(res, filePath) {
    if (filePath.endsWith('.html')) res.setHeader('Cache-Control', 'no-cache');
    else if ((filePath.endsWith('.css') || filePath.endsWith('.js')) && res.req?.query?.v) {
      res.setHeader('Cache-Control', 'public, max-age=2592000, immutable');
    } else if (
      filePath.includes(path.sep + 'covers' + path.sep) ||
      filePath.includes(path.sep + 'assets' + path.sep + 'fonts' + path.sep) ||
      filePath.includes(path.sep + 'assets' + path.sep + 'coast' + path.sep) ||
      filePath.includes(path.sep + 'assets' + path.sep + 'folio' + path.sep) ||
      filePath.includes(path.sep + 'assets' + path.sep + 'editions' + path.sep) ||
      filePath.includes(path.sep + 'assets' + path.sep + 'plates' + path.sep)
    ) {
      res.setHeader('Cache-Control', 'public, max-age=604800, stale-while-revalidate=86400');
    }
  },
}));

app.use('/downloads', express.static(packageDir, { maxAge: '7d', fallthrough: true }));

const wrap = (fn) => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);

function requireAuth(req, res, next) {
  if (!req.user) return res.status(401).json({ error: '请先登录' });
  next();
}

function requireAdmin(req, res, next) {
  if (!req.user) return res.status(401).json({ error: '请先登录' });
  if (req.user.role !== 'admin') return res.status(403).json({ error: '需要管理员权限' });
  next();
}

function requireCsrf(req, res, next) {
  const token = req.get('x-csrf-token') || '';
  if (!req.session || !token || token !== req.session.csrf) {
    return res.status(403).json({ error: 'CSRF 校验失败，请刷新页面后重试' });
  }
  next();
}

// Only public payloads enter this cache. Old revisions can be garbage collected.
const responses = new WeakMap();
function sendPublicJson(req, res, payload) {
  let cached = responses.get(payload);
  if (!cached) {
    const body = JSON.stringify(payload);
    const etag = '"' + crypto.createHash('sha1').update(body).digest('hex') + '"';
    cached = { body, etag };
    responses.set(payload, cached);
  }
  const { body, etag } = cached;
  res.setHeader('ETag', etag);
  res.setHeader('Cache-Control', 'public, no-cache, must-revalidate');
  if (req.fresh) return res.status(304).end();
  res.type('application/json').send(body);
}

const MAX_RATE_KEYS = 4096;
const attempts = new Map();
function clientKey(req) {
  return req.ip || 'unknown';
}
function pruneRateMap(map, now) {
  for (const [key, item] of map) {
    if ((!item.blockedUntil || item.blockedUntil <= now) && item.resetAt <= now) map.delete(key);
  }
}
function checkRate(req) {
  const key = clientKey(req);
  const now = Date.now();
  const item = attempts.get(key);
  if (!item) return { ok: true };
  if (item.blockedUntil && item.blockedUntil > now) {
    return { ok: false, retry: Math.ceil((item.blockedUntil - now) / 1000) };
  }
  if (item.resetAt < now) {
    attempts.delete(key);
    return { ok: true };
  }
  return { ok: item.count < 6 };
}
function noteFailure(req) {
  const key = clientKey(req);
  const now = Date.now();
  if (!attempts.has(key) && attempts.size >= MAX_RATE_KEYS) pruneRateMap(attempts, now);
  if (!attempts.has(key) && attempts.size >= MAX_RATE_KEYS) {
    const oldest = attempts.keys().next().value;
    if (oldest !== undefined) attempts.delete(oldest);
  }
  const item = attempts.get(key) || { count: 0, resetAt: now + 15 * 60 * 1000, blockedUntil: 0 };
  item.count += 1;
  if (item.count >= 6) item.blockedUntil = now + 15 * 60 * 1000;
  attempts.set(key, item);
}

const codeAttempts = new Map();
function checkCodeRate(req) {
  const key = clientKey(req);
  const now = Date.now();
  const item = codeAttempts.get(key);
  if (!item || item.resetAt < now) {
    if (!item && codeAttempts.size >= MAX_RATE_KEYS) pruneRateMap(codeAttempts, now);
    if (!item && codeAttempts.size >= MAX_RATE_KEYS) return false;
    codeAttempts.set(key, { count: 1, resetAt: now + 60 * 60 * 1000 });
    return true;
  }
  if (item.count >= 10) return false;
  item.count += 1;
  return true;
}

const rateSweep = setInterval(() => {
  const now = Date.now();
  pruneRateMap(attempts, now);
  pruneRateMap(codeAttempts, now);
}, 5 * 60 * 1000);
rateSweep.unref();





app.get('/api/health', (_req, res) => {
  res.json({ ok: true, service: 'langyou-archive', time: new Date().toISOString() });
});

app.get('/api/meta', async (_req, res, next) => {
  try {
    sendPublicJson(_req, res, await works.publicMeta());
  } catch (err) { next(err); }
});

app.get('/api/works', async (_req, res, next) => {
  try {
    sendPublicJson(_req, res, await works.publicWorks());
  } catch (err) { next(err); }
});

app.get('/api/works/:id', async (req, res, next) => {
  try {
    const found = await works.getWork(req.params.id);
    if (!found) return res.status(404).json({ error: '作品不存在' });
    sendPublicJson(req, res, found);
  } catch (err) { next(err); }
});

function decoratePost(post) {
  return {
    ...post,
    authorName: post.authorName || adminUser?.username || 'LanGYou',
    authorRole: post.authorRole || 'admin',
  };
}

function publicPost(post) {
  const { id, title, body, tags, images = [], pinned, createdAt, updatedAt, authorName, authorRole } = decoratePost(post);
  return { id, title, body, tags, images, pinned, createdAt, updatedAt, authorName, authorRole };
}

let publishedPosts;
async function publicPosts() {
  const source = await postStore.snapshot();
  if (publishedPosts?.source === source) return publishedPosts;
  const posts = source.filter(p => p.visible !== false)
    .sort((a, b) => Number(Boolean(b.pinned)) - Number(Boolean(a.pinned)) || String(b.createdAt).localeCompare(String(a.createdAt)))
    .map(publicPost);
  publishedPosts = { source, listing: { posts }, byId: new Map(posts.map(post => [post.id, { post }])) };
  return publishedPosts;
}

app.get('/api/posts', wrap(async (req, res) => {
  if (req.query.limit!==undefined || req.query.q!==undefined) {
    const page=postStore.page(req.query);
    page.posts=page.posts.map(p=>{
      const {body,...summary}=publicPost(p);
      return summary;
    });
    return sendPublicJson(req,res,page);
  }
  sendPublicJson(req, res, (await publicPosts()).listing);
}));

app.get('/api/posts/:id', wrap(async (req, res) => {
  const row=postStore.get(req.params.id);
  const found=row && row.visible!==false ? {post:publicPost(row)} : null;
  if (!found) return res.status(404).json({ error: '帖子不存在' });
  sendPublicJson(req, res, found);
}));

// The public endpoints above have identical responses for every visitor.
app.use(wrap(async (req, _res, next) => {
  const session = await auth.sessionFromRequest(req);
  if (session) {
    req.session = session;
    req.user = session.user;
  }
  next();
}));

const lobbyIceServers = [
  { urls: 'stun:stun.cloudflare.com:3478' },
  { urls: 'stun:stun.miwifi.com:3478' },
  { urls: 'stun:stun.l.google.com:19302' },
];
if (process.env.TURN_URL) {
  const turn = { urls: process.env.TURN_URL.split(',').map((s) => s.trim()).filter(Boolean) };
  if (process.env.TURN_USER) turn.username = process.env.TURN_USER;
  if (process.env.TURN_PASS) turn.credential = process.env.TURN_PASS;
  lobbyIceServers.push(turn);
}
const closeLobby = mountLobby(app, clientKey, { iceServers: lobbyIceServers, secureCookie });
const media = await postImages(storageDir, postStore);
app.get('/api/post-images/:image', media.serve);

const bulletin=archive.table('bulletin');
app.get('/api/bulletin', wrap(async (req,res) => {
  sendPublicJson(req,res,(bulletin.get('main') || {text:'大厅已开放，免登录即可聊天和加入语音房间。作品审核通过后上架，帖子可直接发布。'}));
}));
app.put('/api/admin/bulletin', requireAdmin, requireCsrf, wrap(async (req,res) => {
  const text = req.body?.text;
  if (typeof text !== 'string' || !text.trim() || text.length > 300) {
    return res.status(400).json({error:'公告须为 1 到 300 个字符'});
  }
  const entry = {text:text.trim(), updatedAt:new Date().toISOString()};
  bulletin.save({...entry,id:'main'});
  res.json(entry);
}));

function deskPage(req,res,author) {
  const page=postStore.desk(author,req.query.offset);
  res.json({...page,posts:page.posts.map(decoratePost)});
}
app.get('/api/my/posts', requireAuth, async (req, res, next) => {
  try {
    if(req.query.offset!==undefined) return deskPage(req,res,req.user.id);
    const list = (await postStore.list())
      .filter((p) => p.authorId === req.user.id)
      .sort((a, b) => String(b.createdAt).localeCompare(String(a.createdAt)))
      .map(decoratePost);
    res.json({ posts: list });
  } catch (err) { next(err); }
});

function readPostBody(body = {}) {
  const title = String(body.title || '').trim().slice(0, 120);
  const content = String(body.body || '').trim().slice(0, 20000);
  const tags = (Array.isArray(body.tags) ? body.tags : String(body.tags || '').split(/[,，、]/))
    .map((s) => String(s).trim()).filter(Boolean).slice(0, 8);
  return { title, content, tags };
}

app.post('/api/posts', requireAuth, requireCsrf, media.write(async (req,res,_existing,images,commit) => {
  const { title, content, tags } = readPostBody(req.body);
  if (title.length < 2) return res.status(400).json({ error: '标题至少 2 个字符' });
  if (!content && !images.length) return res.status(400).json({ error: '请填写正文或添加配图' });
  const post = await commit(postStore.add({
    title, body:content, tags, images,
    pinned: req.user.role === 'admin' && Boolean(req.body.pinned),
    visible: req.user.role !== 'admin' || req.body.visible !== false,
    authorId:req.user.id, authorName:req.user.username, authorRole:req.user.role,
  }));
  res.status(201).json({ok:true,post:decoratePost(post)});
}));

app.patch('/api/posts/:id', requireAuth, requireCsrf, media.write(async (req,res,existing,images,commit) => {
  const body = req.body || {};
  const patch = {images};
  if (typeof body.title === 'string') patch.title = body.title.trim().slice(0,120);
  if (typeof body.body === 'string') patch.body = body.body.trim().slice(0,20000);
  if (Array.isArray(body.tags)) patch.tags = body.tags.map(s=>String(s).trim()).filter(Boolean).slice(0,8);
  if (req.user.role === 'admin') {
    if (typeof body.pinned === 'boolean') patch.pinned = body.pinned;
    if (typeof body.visible === 'boolean') patch.visible = body.visible;
  }
  if (patch.title !== undefined && patch.title.length < 2) return res.status(400).json({error:'标题至少 2 个字符'});
  if (!(patch.body ?? existing.body) && !images.length) return res.status(400).json({error:'请填写正文或添加配图'});
  const updated = await commit(postStore.update(existing.id,patch));
  res.json({ok:true,post:decoratePost(updated)});
}));

app.delete('/api/posts/:id', requireAuth, requireCsrf, media.write(async (_req,res,existing,_images,commit) => {
  await commit(postStore.remove(existing.id));
  res.json({ok:true});
}));

app.get('/api/session', (req, res) => {
  if (!req.user) return res.json({ authenticated: false });
  res.json({ authenticated: true, user: publicUser(req.user), csrf: req.session.csrf, expiresAt: req.session.exp });
});

// Acquire before consuming a verification code. Include the complete password
// change (verification and hashing) in a single slot.
const passwords = createPool(2, 6);
const limited = pool => handler => wrap((req,res,next) => pool.run(() => {
  if (!res.destroyed) return handler(req,res,next);
}));
const passwordAction = limited(passwords);
const mailAction = limited(createPool(3));
app.post('/api/login', passwordAction(async (req, res) => {
  const gate = checkRate(req);
  if (!gate.ok) return res.status(429).json({ error: '尝试次数过多，请 15 分钟后再试' });
  const identifier = String(req.body?.identifier || req.body?.username || '').trim();
  const password = String(req.body?.password || '');
  if (!identifier || !password) return res.status(400).json({ error: '请输入用户名/邮箱和密码' });
  const session = await auth.login(identifier, password);
  if (!session) {
    noteFailure(req);
    return res.status(401).json({ error: '用户名、邮箱或密码不正确' });
  }
  attempts.delete(clientKey(req));
  auth.setCookie(res, session.token);
  res.json({ ok: true, user: publicUser(session.user), csrf: session.csrf, expiresAt: session.exp });
}));

app.post('/api/auth/send-code', mailAction(async (req, res, next) => {
  try {
    if (secureCookie && mailer.mode === 'console') return res.status(503).json({error:'邮件服务尚未配置，请联系管理员'});
    if (!checkCodeRate(req)) return res.status(429).json({ error: '请求过于频繁，请稍后再试' });
    const email = normalizeEmail(req.body?.email);
    const purpose = req.body?.purpose === 'reset' ? 'reset' : 'register';
    if (!isEmail(email)) return res.status(400).json({ error: '请输入有效的邮箱' });
    const existing = await users.findByEmail(email);
    if (purpose === 'register' && existing) return res.status(409).json({ error: '这个邮箱已经注册，可以直接登录' });
    // Do not reveal whether a reset email exists.
    if (purpose === 'reset' && !existing) return res.json({ ok: true });
    const code = await codes.issue(email, purpose);
    try {
      await mailer.sendCode({ to: email, code, purpose });
    } catch (mailErr) {
      codes.cancel(email,purpose,code);
      const e = new Error(mailErr.message === '邮件服务尚未配置' ? '邮件服务尚未配置，请联系管理员' : '验证码邮件发送失败，请稍后再试');
      e.status = 503;
      throw e;
    }
    res.json({ ok: true, ...(mailer.mode === 'console' ? { dev: true } : {}) });
  } catch (err) { next(err); }
}));

app.post('/api/auth/register', passwordAction(async (req, res, next) => {
  try {
    const username = String(req.body?.username || '').trim();
    const email = normalizeEmail(req.body?.email);
    const password = String(req.body?.password || '');
    const code = String(req.body?.code || '').trim();
    if (!isEmail(email)) return res.status(400).json({ error: '请输入有效的邮箱' });
    if (!/^[\p{L}\p{N}_-]{2,24}$/u.test(username) || username.length>24) return res.status(400).json({error:'用户名需要 2–24 位文字、字母、数字、下划线或连字符'});
    if (!code) return res.status(400).json({ error: '请输入邮箱验证码' });
    if (String(password || '').length < 8) return res.status(400).json({ error: '密码至少需要 8 位' });
    if (await users.findByEmail(email)) return res.status(409).json({ error: '这个邮箱已经注册，可以直接登录' });
    if (await users.usernameTaken(username)) return res.status(409).json({ error: '这个用户名已被使用' });
    const ok = await codes.consume(email, 'register', code);
    if (!ok) return res.status(400).json({ error: '验证码不正确或已过期' });
    const user = await users.create({ username, email, password, role: 'user' });
    const session = auth.issue(user);
    auth.setCookie(res, session.token);
    res.status(201).json({ ok: true, user: publicUser(user), csrf: session.csrf, expiresAt: session.exp });
  } catch (err) { next(err); }
}));

app.post('/api/auth/reset', passwordAction(async (req, res, next) => {
  try {
    const email = normalizeEmail(req.body?.email);
    const code = String(req.body?.code || '').trim();
    const password = String(req.body?.password || '');
    if (!isEmail(email)) return res.status(400).json({ error: '请输入有效的邮箱' });
    if (String(password || '').length < 8) return res.status(400).json({ error: '新密码至少需要 8 位' });
    const user = await users.findByEmail(email);
    if (!user) return res.status(400).json({ error: '验证码不正确或已过期' });
    const ok = await codes.consume(email, 'reset', code);
    if (!ok) return res.status(400).json({ error: '验证码不正确或已过期' });
    const updated = await users.setPassword(user.id, password);
    const session = auth.issue(updated);
    auth.setCookie(res, session.token);
    res.json({ ok: true, user: publicUser(updated), csrf: session.csrf, expiresAt: session.exp });
  } catch (err) { next(err); }
}));

app.post('/api/logout', requireAuth, requireCsrf, (req, res) => {
  auth.clearCookie(res);
  res.json({ ok: true });
});

async function freeDiskBytes(dir) {
  try {
    if (typeof fsp.statfs !== 'function') return null;
    const info = await fsp.statfs(dir);
    const bytes = Number(info.bavail) * Number(info.bsize);
    return Number.isFinite(bytes) && bytes >= 0 ? bytes : null;
  } catch {
    return null;
  }
}

const reserveFloor = 512 * 1024 * 1024;
let reserved=0;
const workUploads = createPool(2);
const transfer=await transfers({app,uploads,store,packageDir,requireAuth,requireCsrf,wrap,reserved:()=>reserved});
const receiveWork = uploads.uploader.fields([{name:'cover',maxCount:1},{name:'package',maxCount:1}]);
function uploadWork(pending) {
  return wrap((req,res) => workUploads.run(async () => {
    const cap=613*1024**2;
    const incoming=Number(req.headers['content-length']||cap);
    if(incoming>cap) return res.status(413).json({error:'封面和作品包合计超过上传限制'});
    const need=cap+1.5*1024**3;
    const free=await Promise.all([storageDir,playDir,packageDir].map(freeDiskBytes));
    if (free.some(bytes=>bytes!=null && bytes-reserved<need+reserveFloor)) {
      return res.status(507).json({error:'存储空间不足以完成上传与解压，请稍后重试'});
    }
    if (res.destroyed) return;
    reserved+=need;
    try {
      await new Promise((resolve,reject)=>receiveWork(req,res,err=>err?reject(err):resolve()));
      const work = await transfer.finish(req,pending,details=>uploads.processUpload({
        body:req.body, files:req.files, store,
        extra:{
          ...details,
          ...(pending ? {status:'pending',visible:false,featured:false} : {status:'approved'}),
          authorId:req.user.id, authorName:req.user.username, submittedAt:new Date().toISOString(),
        },
      }));
      res.locals.target=work.id;
      res.status(201).json({ok:true, work});
    } finally {
      reserved-=need;
      // A replay or an invalid manifest can finish before processUpload runs.
      for(const file of Object.values(req.files||{}).flat()) {
        if(file?.path) await fsp.rm(file.path,{force:true}).catch(()=>{});
      }
    }
  }));
}
app.post('/api/submissions', requireAuth, requireCsrf, uploadWork(true));

// Archive tables need only these fields for filtering and local pagination.
// Preserve the full responses for existing clients and fetch editor fields on demand.
function deskWorks(list) {
  return list.map(w=>{
    const {id,title,subtitle,tagline,authorName,authorId,categoryName,categoryCn,category,tags,
      status,builtin,visible,featured,cover,coverSmall,reviewNote,downloadSize,downloadPath,
      stagingDownloadPath,stagingCover,stagingDemoPath,createdAt,submittedAt}=w;
    return {id,title,subtitle,tagline,authorName,authorId,categoryName,categoryCn,category,tags,
      status,builtin,visible,featured,cover,coverSmall,reviewNote,downloadSize,downloadPath,
      stagingDownloadPath,stagingCover,stagingDemoPath,createdAt,submittedAt,
      description:status==='pending'?w.description:undefined};
  });
}
app.get('/api/my/works', requireAuth, async (req, res, next) => {
  try {
    const data = await works.userWorks(req.user.id);
    res.json({ works: req.query.view==='desk'?deskWorks(data.works):data.works });
  } catch (err) { next(err); }
});

// Serialize the entire read / file promotion / metadata update for one work.
// Store writes alone cannot protect concurrent review and withdrawal requests.
const workWrites = new Map();
function serializeWork(handler) {
  return async (req, res, next) => {
    const key = req.params.id;
    const previous = workWrites.get(key) || Promise.resolve();
    const task = previous.catch(()=>{}).then(() => handler(req, res, next));
    workWrites.set(key, task);
    try { await task; } catch (error) { next(error); }
    finally { if (workWrites.get(key) === task) workWrites.delete(key); }
  };
}

app.delete('/api/my/works/:id', requireAuth, requireCsrf, serializeWork(async (req, res, next) => {
  try {
    const existing = await store.get(req.params.id);
    if (!existing || existing.authorId !== req.user.id) return res.status(404).json({ error: '投稿不存在' });
    if (existing.status === 'approved') return res.status(400).json({ error: '已公开的作品不能由投稿者删除' });
    await maintenanceJobs.discard(existing);
    res.json({ ok: true });
  } catch (err) { next(err); }
}));

app.post('/api/admin/works/:id/approve', requireAdmin, requireCsrf, serializeWork(async (req, res, next) => {
  try {
    const existing = await store.get(req.params.id);
    if (!existing) return res.status(404).json({ error: '作品不存在' });
    if (existing.status !== 'pending') return res.status(409).json({ error: '这条投稿已处理，请刷新审核列表' });
    const patch = { status: 'approved', visible: true, reviewedAt: new Date().toISOString(), reviewedBy: req.user.username, reviewNote: '' };
    if (typeof req.body?.featured === 'boolean') patch.featured = req.body.featured;
    const updated = await maintenanceJobs.approve(existing,patch);
    res.json({ ok: true, work: updated });
  } catch (err) { next(err); }
}));

app.post('/api/admin/works/:id/reject', requireAdmin, requireCsrf, serializeWork(async (req, res, next) => {
  try {
    const existing = await store.get(req.params.id);
    if (!existing) return res.status(404).json({ error: '作品不存在' });
    if (existing.status !== 'pending') return res.status(409).json({ error: '这条投稿已处理，请刷新审核列表' });
    const note = String(req.body?.note || '').trim().slice(0, 500);
    const updated = await maintenanceJobs.discard(existing, {
      status: 'rejected', visible: false,
      reviewedAt: new Date().toISOString(), reviewedBy: req.user.username, reviewNote: note,
    });
    res.json({ ok: true, work: updated });
  } catch (err) { next(err); }
}));

mountReview(app,{store,uploads,requireAdmin,requireCsrf,wrap,playBase:process.env.PLAY_BASE || 'https://play.langyousaikyo.top'});
app.get('/api/admin/works/:id/preview/:type', requireAdmin, wrap(async (req,res)=>{
  const work=store.get(req.params.id);
  const {type}=req.params;
  if(work?.status!=='pending'||!['cover','package','files'].includes(type)) return res.sendStatus(404);
  const result=await uploads.preview(work,type);
  if(!result) return res.sendStatus(404);
  if(type==='files') return res.json(result);
  if(type==='package') return res.download(result,work.id+'.zip');
  return res.sendFile(result,{cacheControl:false});
}));

app.get('/api/admin/works/:id',requireAdmin,wrap(async(req,res)=>{
  const work=await works.findManaged(req.params.id);
  if(!work)return res.sendStatus(404);
  res.json({work});
}));
app.get('/api/admin/works', requireAdmin, async (_req, res, next) => {
  try {
    const { meta, works: list } = await works.adminWorks();
    res.json({ meta, categories: meta.categories, works: _req.query.view==='desk'?deskWorks(list):list });
  } catch (err) { next(err); }
});

app.get('/api/admin/posts', requireAdmin, async (_req, res, next) => {
  try {
    if(_req.query.offset!==undefined) return deskPage(_req,res,null);
    const list = (await postStore.list())
      .sort((a, b) => (Number(Boolean(b.pinned)) - Number(Boolean(a.pinned))) || String(b.createdAt).localeCompare(String(a.createdAt)))
      .map(decoratePost);
    res.json({ posts: list });
  } catch (err) { next(err); }
});

app.get('/api/admin/users', requireAdmin, async (_req, res, next) => {
  try {
    const [posts, accounts] = await Promise.all([postStore.snapshot(), users.snapshot()]);
    const counts = new Map();
    for (const { authorId } of posts) counts.set(authorId, (counts.get(authorId) || 0) + 1);
    const workCounts = new Map();
    for (const { authorId } of (await works.adminWorks()).works) {
      workCounts.set(authorId, (workCounts.get(authorId) || 0) + 1);
    }
    const list = accounts.map((u) => ({
      workCount: workCounts.get(u.id) || 0,
      ...publicUser(u),
      postCount: counts.get(u.id) || 0,
    }));
    res.json({ users: list });
  } catch (err) { next(err); }
});

app.patch('/api/admin/users/:id', requireAdmin, requireCsrf, async (req, res, next) => {
  try {
    if (req.params.id === req.user.id) return res.status(400).json({ error: '不能修改自己的角色或状态' });
    const target = await users.findById(req.params.id);
    if (!target) return res.status(404).json({ error: '用户不存在' });
    const patch = {};
    if (req.body?.role === 'admin' || req.body?.role === 'user') patch.role = req.body.role;
    if (typeof req.body?.disabled === 'boolean') patch.disabled = req.body.disabled;
    if (target.role === 'admin' && (patch.role === 'user' || patch.disabled === true)) {
      const admins = (await users.list()).filter((u) => u.role === 'admin' && !u.disabled);
      if (admins.length <= 1) return res.status(400).json({ error: '至少需要保留一名管理员' });
    }
    const updated = await users.update(target.id, patch);
    res.json({ ok: true, user: publicUser(updated) });
  } catch (err) { next(err); }
});

let cachedSize;
function packageBytes() {
  if(!cachedSize || Date.now()>cachedSize.until) {
    cachedSize={until:Date.now()+15000,promise:measurePackages().catch(e=>{cachedSize=null;throw e;})};
  }
  return cachedSize.promise;
}
async function measurePackages() {
  const files = (await fsp.readdir(packageDir, { withFileTypes: true })).filter(f => f.isFile());
  let total = 0;
  // Bound filesystem concurrency even when several old versions are retained.
  for (let i = 0; i < files.length; i += 8) {
    const sizes = await Promise.all(files.slice(i, i + 8).map(async file => {
      try { return (await fsp.stat(path.join(packageDir, file.name))).size; }
      catch (err) {
        if (err.code === 'ENOENT') return 0; // Removed while the dashboard loaded.
        throw err;
      }
    }));
    total += sizes.reduce((sum, size) => sum + size, 0);
  }
  return total;
}

app.get('/api/admin/stats', requireAdmin, async (_req, res, next) => {
  try {
    const [stats, posts, accounts, uploadBytes, storageFree] = await Promise.all([
      works.stats(), archive.db.prepare("SELECT count(*) n FROM records WHERE kind='posts'").get().n, users.snapshot(), packageBytes(), freeDiskBytes(packageDir),
    ]);
    const userCount = accounts.length;
    res.json({
      ...stats,
      operations:{...metrics.stats(),uploads:workUploads.stats(),chunks:transfer.stats(),images:media.stats(),...maintenanceJobs.stats(),reserved,history:archive.history(),...closeLobby.stats?.()},
      posts,
      users: userCount,
      uploadBytes,
      uploadBytesLabel: formatBytes(uploadBytes),
      storageFree,
      storageFreeLabel: storageFree !== null ? formatBytes(storageFree) : null,
    });
  } catch (err) { next(err); }
});

app.post('/api/admin/works', requireAdmin, requireCsrf, uploadWork(false));

app.patch('/api/admin/works/:id', requireAdmin, requireCsrf, serializeWork(async (req, res, next) => {
  try {
    const existing = await works.findManaged(req.params.id);
    if (!existing) return res.status(404).json({ error: '作品不存在或不可编辑' });
    if (existing.status && existing.status !== 'approved' &&
        (req.body?.visible === true || req.body?.featured === true)) {
      return res.status(409).json({ error: '请先在审核列表中通过投稿，再公开或设为精选' });
    }
    const body = req.body || {};
    const patch = {};
    for (const key of ['title', 'subtitle', 'tagline', 'description', 'category', 'accent']) {
      if (typeof body[key] === 'string') patch[key] = body[key].trim().slice(0, key === 'description' ? 3000 : 220);
    }
    if (Array.isArray(body.tags)) patch.tags = body.tags.map((s) => String(s).trim()).filter(Boolean).slice(0, 8);
    if (Array.isArray(body.tech)) patch.tech = body.tech.map((s) => String(s).trim()).filter(Boolean).slice(0, 8);
    if (typeof body.featured === 'boolean') patch.featured = body.featured;
    if (typeof body.visible === 'boolean') patch.visible = body.visible;
    if (patch.title !== undefined && patch.title.length < 2) return res.status(400).json({ error: '标题至少 2 个字符' });
    if (patch.category !== undefined && !['webgames', 'desktop', 'three', 'apps', 'tools', 'art'].includes(patch.category)) {
      return res.status(400).json({ error: '分类不合法' });
    }
    const updated = await works.updateManaged(existing, patch);
    res.json({ ok: true, work: updated });
  } catch (err) { next(err); }
}));

app.delete('/api/admin/works/:id', requireAdmin, requireCsrf, serializeWork(async (req, res, next) => {
  try {
    const existing = await store.get(req.params.id);
    if (!existing) return res.status(404).json({ error: '作品不存在或不可删除' });
    await maintenanceJobs.discard(existing);
    res.json({ ok: true });
  } catch (err) { next(err); }
}));

const changePassword = passwordAction(async (req, res, next) => {
  try {
    const currentPassword = String(req.body?.currentPassword || '');
    const newPassword = String(req.body?.newPassword || '');
    if (newPassword.length < 8) return res.status(400).json({ error: '新密码至少需要 8 位' });
    const ok = await auth.changePassword(req.user.id, currentPassword, newPassword);
    if (!ok) return res.status(401).json({ error: '当前密码不正确' });
    const fresh = await users.findById(req.user.id);
    const session = auth.issue(fresh);
    auth.setCookie(res, session.token);
    res.json({ ok: true, csrf: session.csrf, expiresAt: session.exp });
  } catch (err) { next(err); }
});
app.post('/api/account/password', requireAuth, requireCsrf, changePassword);
app.post('/api/admin/password', requireAuth, requireCsrf, changePassword);

function sendHtml(res, file, { cacheControl = 'no-store' } = {}) {
  res.setHeader('Cache-Control', cacheControl);
  if (cacheControl.includes('no-store')) res.setHeader('CDN-Cache-Control', 'no-store');
  fsp.readFile(path.join(publicDir,file),'utf8').then(html=>res.type('html').send(versionAssets(html)))
    .catch(()=>res.sendStatus(500));
}

const SITE_ORIGIN = (process.env.SITE_ORIGIN || 'https://langyousaikyo.top').replace(/\/$/, '');
const escapeXml = (value) => String(value ?? '')
  .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&apos;');
const escapeHtmlAttr = (value) => String(value ?? '')
  .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

let cachedIndexTemplate = null;
async function getIndexTemplate() {
  const file = path.join(publicDir, 'index.html');
  const st = await fsp.stat(file);
  if (!cachedIndexTemplate || cachedIndexTemplate.mtimeMs !== st.mtimeMs || cachedIndexTemplate.size !== st.size) {
    cachedIndexTemplate = { mtimeMs: st.mtimeMs, size: st.size, html: versionAssets(await fsp.readFile(file, 'utf8')) };
  }
  return cachedIndexTemplate.html;
}

function renderSharePage(template, { title, description, image, url, jsonLd }) {
  const fullTitle = escapeHtmlAttr(title);
  const fullDesc = escapeHtmlAttr(description);
  const fullUrl = escapeHtmlAttr(url);
  const fullImg = escapeHtmlAttr(image);
  const ldScript = jsonLd
    ? `\n  <script type="application/ld+json">${JSON.stringify(jsonLd).replace(/</g, '\\u003c')}</script>`
    : '';
  return template
    .replace(/<title>[^<]*<\/title>/i, `<title>${fullTitle}</title>\n  <link rel="canonical" href="${fullUrl}" />${ldScript}`)
    .replace(/<meta\s+name="description"\s+content="[^"]*"\s*\/?>/i, `<meta name="description" content="${fullDesc}" />`)
    .replace(/<meta\s+property="og:title"\s+content="[^"]*"\s*\/?>/i, `<meta property="og:title" content="${fullTitle}" />`)
    .replace(/<meta\s+property="og:description"\s+content="[^"]*"\s*\/?>/i, `<meta property="og:description" content="${fullDesc}" />`)
    .replace(/<meta\s+property="og:url"\s+content="[^"]*"\s*\/?>/i, `<meta property="og:url" content="${fullUrl}" />`)
    .replace(/<meta\s+property="og:image"\s+content="[^"]*"\s*\/?>/i, `<meta property="og:image" content="${fullImg}" />`);
}

app.get('/sitemap.xml', wrap(async (_req, res) => {
  const [{ works: workList }, { listing: { posts: postList } }] = await Promise.all([works.publicWorks(), publicPosts()]);
  const urls = [
    { loc: SITE_ORIGIN + '/', priority: '1.0', changefreq: 'daily' },
  ];
  for (const w of workList) {
    urls.push({
      loc: SITE_ORIGIN + '/work/' + encodeURIComponent(w.id),
      lastmod: w.updatedAt || w.createdAt || null,
      priority: w.featured ? '0.9' : '0.8',
      changefreq: 'weekly',
    });
    if (w.demoUrl) {
      urls.push({ loc: w.demoUrl, lastmod: w.updatedAt || null, priority: '0.7', changefreq: 'monthly' });
    }
  }
  for (const p of postList) {
    urls.push({
      loc: SITE_ORIGIN + '/post/' + encodeURIComponent(p.id),
      lastmod: p.updatedAt || p.createdAt || null,
      priority: p.pinned ? '0.8' : '0.7',
      changefreq: 'weekly',
    });
  }
  const xml = '<?xml version="1.0" encoding="UTF-8"?>\n'
    + '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'
    + urls.map((u) => {
      const lastmod = u.lastmod ? `<lastmod>${escapeXml(String(u.lastmod).slice(0, 10))}</lastmod>` : '';
      return `  <url><loc>${escapeXml(u.loc)}</loc>${lastmod}<changefreq>${u.changefreq}</changefreq><priority>${u.priority}</priority></url>`;
    }).join('\n')
    + '\n</urlset>\n';
  res.setHeader('Content-Type', 'application/xml; charset=utf-8');
  res.setHeader('Cache-Control', 'public, max-age=3600, stale-while-revalidate=86400');
  res.send(xml);
}));

app.get('/work/:id', wrap(async (req, res) => {
  const found = await works.getWork(req.params.id);
  if (!found) return sendHtml(res.status(404),'404.html');
  const w = found.work;
  const label = w.subtitle && w.subtitle !== w.title ? `${w.subtitle} · ${w.title}` : (w.subtitle || w.title);
  const cover = w.cover ? (w.cover.startsWith('http') ? w.cover : SITE_ORIGIN + w.cover) : SITE_ORIGIN + '/assets/coast/summer.webp';
  const shareUrl = SITE_ORIGIN + '/work/' + encodeURIComponent(w.id);
  const desc = w.description || w.tagline || `${label} — LanGYou Archive 收录作品。`;
  const html = renderSharePage(await getIndexTemplate(), {
    title: `${label} — LanGYou Archive`,
    description: desc,
    image: cover,
    url: shareUrl,
    jsonLd: {
      '@context': 'https://schema.org',
      '@type': 'SoftwareApplication',
      name: label,
      description: desc,
      url: shareUrl,
      image: cover,
      applicationCategory: w.category === 'webgames' || w.category === 'desktop' ? 'GameApplication' : 'MultimediaApplication',
      operatingSystem: w.demoUrl ? 'Web' : 'Windows',
      author: { '@type': 'Person', name: w.authorName || 'LanGYou' },
    },
  });
  res.setHeader('Content-Type', 'text/html; charset=utf-8');
  res.setHeader('Cache-Control', 'public, max-age=60, stale-while-revalidate=300');
  res.send(html);
}));

app.get('/post/:id', wrap(async (req, res) => {
  const found = (await publicPosts()).byId.get(req.params.id);
  if (!found) return sendHtml(res.status(404),'404.html');
  const p = found.post;
  const excerpt = String(p.body || '').replace(/\s+/g, ' ').trim().slice(0, 160) || 'LanGYou Archive 社区帖子';
  const image = p.images?.[0]?.id ? `${SITE_ORIGIN}/api/post-images/${p.images[0].id}` : SITE_ORIGIN + '/assets/coast/summer.webp';
  const shareUrl = SITE_ORIGIN + '/post/' + encodeURIComponent(p.id);
  const html = renderSharePage(await getIndexTemplate(), {
    title: `${p.title} — LanGYou Archive`,
    description: excerpt,
    image,
    url: shareUrl,
    jsonLd: {
      '@context': 'https://schema.org',
      '@type': 'Article',
      headline: p.title,
      description: excerpt,
      url: shareUrl,
      image,
      datePublished: p.createdAt || undefined,
      dateModified: p.updatedAt || p.createdAt || undefined,
      author: { '@type': 'Person', name: p.authorName || 'LanGYou' },
    },
  });
  res.setHeader('Content-Type', 'text/html; charset=utf-8');
  res.setHeader('Cache-Control', 'public, max-age=60, stale-while-revalidate=300');
  res.send(html);
}));

// Use fixed destinations so login can resume a publish action without an arbitrary redirect.
app.get(['/publish/post', '/publish/work'], (req, res) => {
  res.setHeader('Cache-Control', 'private, no-store');
  const post = req.path.replace(/\/$/, '') === '/publish/post';
  if (!req.user) return res.redirect(302, post ? '/login?publish=post' : '/login?publish=work');
  const target = post ? 'write' : req.user.role === 'admin' ? 'upload' : 'submit';
  return res.redirect(302, '/dashboard#' + target);
});
app.get(['/login', '/login/'], (_req, res) => sendHtml(res, 'login.html'));
app.get(['/dashboard', '/dashboard/', '/studio', '/studio/'], wrap(async (req, res) => {
  if (!req.user) return res.redirect(302, '/login?t=' + Date.now());
  return sendHtml(res, 'studio.html');
}));
app.get(['/', '/index.html'], (_req, res) => sendHtml(res, 'index.html', { cacheControl: 'public, max-age=60, stale-while-revalidate=300' }));

app.use((req, res) => {
  if (req.path.startsWith('/api/')) return res.status(404).json({ error: '接口不存在' });
  sendHtml(res.status(404),'404.html');
});

app.use((err, _req, res, _next) => {
  if(res.headersSent) return _next(err);
  if (err.path || err.syscall) {
    if (err.code === 'ENOENT' || err.status === 404) return res.status(404).json({error:'文件不存在'});
    if (err.status === 416) return res.sendStatus(416);
    if (err.code !== 'ENOSPC') err.status=500;
  }
  if (err.type === 'entity.too.large') return res.status(413).json({error:'请求内容过大'});
  if (err.type === 'entity.parse.failed') return res.status(400).json({error:'请求格式不正确'});
  if (err.status === 429) res.set('Retry-After','3');
  if(err.code==='ENOSPC') return res.status(507).json({error:'磁盘空间不足，上传未完成'});
  const status = err.name === 'MulterError' ? (err.code === 'LIMIT_FILE_SIZE' ? 413 : 400) : (err.status || 500);
  const message = err.name === 'MulterError'
    ? (err.code === 'LIMIT_FILE_SIZE' ? '文件太大：封面最大 12 MB，作品包最大 600 MB' : '上传失败：' + err.message)
    : (status === 500 ? '服务器开小差了，请稍后再试' : err.message);
  if (status >= 500) console.error('[request]', res.getHeader('X-Request-ID'), err.name, err.code || status);
  res.status(status).json({ error: message, requestId: res.getHeader('X-Request-ID') });
});

const server = app.listen(port, host, () => {
  console.log('[langyou] listening on http://' + host + ':' + server.address().port);
  console.log('[langyou] storage:', storageDir);
  console.log('[langyou] play:', playDir);
  console.log('[langyou] packages:', packageDir);
  console.log('[langyou] mail:', mailer.mode);
});

server.headersTimeout=15000;
server.requestTimeout=600000;
server.keepAliveTimeout=5000;
server.maxHeadersCount=100;
server.on('upgrade',closeLobby.upgrade);
async function shutdown(signal) {
  closeLobby();
  console.log('[langyou] shutting down (' + signal + ')');
  await new Promise((resolve) => server.close(resolve));
  metrics.close();
  archive.close();
  process.exit(0);
}
process.once('SIGTERM', () => shutdown('SIGTERM'));
process.once('SIGINT', () => shutdown('SIGINT'));
