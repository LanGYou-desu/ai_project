import crypto from 'node:crypto';

const TTL_MS = 10 * 60 * 1000;
const RESEND_MS = 60 * 1000;
const MAX_ATTEMPTS = 6;

function hashCode(email, purpose, code, secret) {
  return crypto.createHmac('sha256', secret).update([email, purpose, code].join(':')).digest('hex');
}

export async function createCodeStore({ archive, secret }) {
  const table=archive.table('codes');
  function mutate(fn) {
    return archive.transaction(()=>{
      const before=table.list();
      const data={codes:before.filter(c=>c.expiresAt>Date.now()).map(c=>({...c}))};
      const result=fn(data);
      for (const c of before) if (!data.codes.some(x=>x.email===c.email && x.purpose===c.purpose)) table.remove(c.purpose+'|'+c.email);
      for (const c of data.codes) if (!before.some(x=>x.hash===c.hash && x.createdAt===c.createdAt && x.attempts===c.attempts)) table.save(c);
      return result;
    });
  }

  async function issue(email, purpose) {
    const normalized = String(email).trim().toLowerCase();
    return mutate((data) => {
      const last = data.codes.filter((c) => c.email === normalized && c.purpose === purpose).sort((a,b)=>b.createdAt-a.createdAt)[0];
      if (last && Date.now() - last.createdAt < RESEND_MS) {
        const wait = Math.ceil((RESEND_MS - (Date.now() - last.createdAt)) / 1000);
        const err = new Error('请 ' + wait + ' 秒后再获取验证码');
        err.status = 429;
        throw err;
      }
      data.codes = data.codes.filter((c) => !(c.email === normalized && c.purpose === purpose));
      const code = String(crypto.randomInt(0, 1000000)).padStart(6, '0');
      data.codes.push({
        email: normalized, purpose, hash: hashCode(normalized, purpose, code, secret),
        attempts: 0, createdAt: Date.now(), expiresAt: Date.now() + TTL_MS,
      });
      return code;
    });
  }

  async function consume(email, purpose, code) {
    const normalized = String(email).trim().toLowerCase();
    const value = String(code || '').trim();
    return mutate((data) => {
      const record = data.codes.find((c) => c.email === normalized && c.purpose === purpose);
      if (!record) return false;
      record.attempts = (record.attempts || 0) + 1;
      if (record.attempts > MAX_ATTEMPTS || record.expiresAt < Date.now()) {
        data.codes = data.codes.filter((c) => c !== record);
        return false;
      }
      if (record.hash !== hashCode(normalized, purpose, value, secret)) return false;
      data.codes = data.codes.filter((c) => c !== record);
      return true;
    });
  }

  function cancel(email,purpose,code) {
    const normalized=email.trim().toLowerCase();
    const hash=hashCode(normalized,purpose,code,secret);
    mutate(data=>{data.codes=data.codes.filter(c=>c.hash!==hash);});
  }
  return { issue, consume, cancel };
}
