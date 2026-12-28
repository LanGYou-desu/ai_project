import { stat, readFile } from 'node:fs/promises';

export function freeze(value) {
  if (value && typeof value === 'object' && !Object.isFrozen(value)) {
    for (const child of Object.values(value)) freeze(child);
    Object.freeze(value);
  }
  return value;
}

// One immutable revision per file. Check replacements as well as in-place edits.
// Only readers of the same revision share a pending read, including during writes.
export function jsonSnapshot(file, fallback) {
  let current;
  return async function snapshot() {
    let info;
    try {
      info = await stat(file, { bigint: true });
    } catch (err) {
      if (err.code !== 'ENOENT' || fallback === undefined) throw err;
      current = undefined;
      return freeze(fallback);
    }
    const key = [info.dev, info.ino, info.size, info.mtimeNs, info.ctimeNs].join('/');
    if (current?.key === key) return current.promise;
    const promise = readFile(file, 'utf8').then(JSON.parse).then(freeze);
    current = { key, promise };
    try {
      return await promise;
    } catch (err) {
      if (current?.promise === promise) current = undefined;
      throw err;
    }
  };
}
