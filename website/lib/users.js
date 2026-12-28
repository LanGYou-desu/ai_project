import { openArchive } from './database.js';
import path from 'node:path';
import crypto from 'node:crypto';
import { readJson } from './util.js';
import { hashPassword, verifyPassword } from './password.js';

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function normalizeEmail(email) {
  return String(email || '').trim().toLowerCase();
}

export function isEmail(email) {
  return EMAIL_RE.test(normalizeEmail(email));
}

export function publicUser(user) {
  if (!user) return null;
  return {
    id: user.id,
    username: user.username,
    email: user.email,
    role: user.role,
    createdAt: user.createdAt,
    disabled: Boolean(user.disabled),
  };
}

export async function createUserStore({ storageDir, archive=openArchive(storageDir), adminUsername, adminEmail, adminPassword }) {
  const table=archive.table('users');
  if (!table.snapshot().length) {
    // Migrate the previous single-owner auth.json if present.
    const legacy = await readJson(path.join(storageDir, 'auth.json'), null);
    let adminRecord = null;
    if (legacy?.salt && legacy?.hash) {
      adminRecord = {
        id: 'u_admin',
        username: adminUsername || legacy.username || 'LanGYou',
        email: normalizeEmail(adminEmail || ''),
        role: 'admin',
        salt: legacy.salt,
        hash: legacy.hash,
        verified: true,
        disabled: false,
        passwordVersion: Number(legacy.version) || 1,
        createdAt: legacy.createdAt || new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };
    } else {
      if (!adminPassword || adminPassword.length < 10) throw new Error('首次启动需要 ADMIN_PASSWORD（至少 10 位）');
      if (!isEmail(adminEmail)) throw new Error('首次启动需要有效的 ADMIN_EMAIL');
      const { salt, hash } = await hashPassword(adminPassword);
      adminRecord = {
        id: 'u_admin',
        username: adminUsername || 'LanGYou',
        email: normalizeEmail(adminEmail),
        role: 'admin',
        salt, hash,
        verified: true,
        disabled: false,
        passwordVersion: 1,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };
    }
    table.add(adminRecord);
  }
  if (!table.snapshot().some(u=>u.role==='admin')) throw Error('Missing administrator');
  const snapshot=table.snapshot;
  function mutate(fn) {
    return archive.transaction(()=>{
      const current={users:table.list()};
      const user=fn(current);
      if (user) table.save(user);
      return user;
    });
  }

  async function list() {
    return (await snapshot()).slice();
  }

  async function findById(id) {
    return table.get(id);
  }

  const byName=archive.db.prepare("SELECT body FROM records WHERE kind='users' AND terms=?");
  const byMail=archive.db.prepare("SELECT body FROM records WHERE kind='users' AND lower(json_extract(body,'$.email'))=?");
  const readAccount=row=>row?JSON.parse(row.body):null;
  async function findByLogin(identifier) {
    const value = String(identifier || '').trim().toLowerCase();
    if (!value) return null;
    return readAccount(byName.get(value)||byMail.get(value));
  }

  async function findByEmail(email) {
    const value = normalizeEmail(email);
    return readAccount(byMail.get(value));
  }

  async function usernameTaken(username) {
    const value = String(username || '').trim().toLowerCase();
    return Boolean(byName.get(value));
  }

  async function create({ username, email, password, role = 'user' }) {
    const name = String(username || '').trim();
    const mail = normalizeEmail(email);
    if (name.length < 2 || name.length > 24) throw new Error('用户名需要 2–24 个字符');
    if (!/^[\p{L}\p{N}_-]+$/u.test(name)) throw new Error('用户名只能包含文字、字母、数字、下划线和连字符');
    if (!isEmail(mail)) throw new Error('请输入有效的邮箱');
    if (String(password || '').length < 8) throw new Error('密码至少需要 8 位');
    const { salt, hash } = await hashPassword(password);
    return mutate((current) => {
      if (current.users.some((u) => String(u.username).toLowerCase() === name.toLowerCase())) throw Object.assign(Error('这个用户名已被使用'),{status:409});
      if (current.users.some((u) => normalizeEmail(u.email) === mail)) throw Object.assign(Error('这个邮箱已经注册'),{status:409});
      const user = {
        id: 'u_' + crypto.randomBytes(8).toString('hex'),
        username: name,
        email: mail,
        role: role === 'admin' ? 'admin' : 'user',
        salt, hash,
        verified: true,
        disabled: false,
        passwordVersion: 1,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };
      current.users.push(user);
      return user;
    });
  }

  async function verifyCredentials(identifier, password) {
    const user = await findByLogin(identifier);
    if (!user || user.disabled) return null;
    const ok = await verifyPassword(password, user);
    return ok ? user : null;
  }

  async function setPassword(id, nextPassword) {
    if (String(nextPassword || '').length < 8) throw new Error('新密码至少需要 8 位');
    const { salt, hash } = await hashPassword(nextPassword);
    return mutate((current) => {
      const user = table.get(id);
      if (!user) return null;
      user.salt = salt; user.hash = hash;
      user.passwordVersion = (Number(user.passwordVersion) || 1) + 1;
      user.updatedAt = new Date().toISOString();
      return user;
    });
  }

  async function update(id, patch) {
    return mutate((current) => {
      const user = table.get(id);
      if (!user) return null;
      if (user.role==='admin' && !user.disabled && (patch.disabled===true || patch.role==='user') &&
          !current.users.some(u=>u.id!==id && u.role==='admin' && !u.disabled)) {
        throw Object.assign(Error('至少需要保留一名管理员'),{status:409});
      }
      if (patch.role === 'admin' || patch.role === 'user') user.role = patch.role;
      if (typeof patch.disabled === 'boolean') user.disabled = patch.disabled;
      user.updatedAt = new Date().toISOString();
      return user;
    });
  }

  return { close:archive.close, snapshot, list, findById, findByLogin, findByEmail, usernameTaken, create, verifyCredentials, setPassword, update };
}
