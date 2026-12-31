import { open } from 'node:fs/promises';
import unzipper from 'unzipper';

const invalid = () => Object.assign(Error('ZIP 目录无效或过大，请重新打包'), {status:400});
const maxDirectory = 8 * 1024 ** 2;

// Open.file allocates one record per declared entry before returning. Bound
// both the count and the bytes it can consume, including directory entries.
async function inspect(file) {
  const {size} = await file.stat();
  async function read(offset, length) {
    if (!Number.isSafeInteger(offset) || offset < 0 || offset + length > size) throw invalid();
    const b = Buffer.alloc(length);
    if ((await file.read(b, 0, length, offset)).bytesRead !== length) throw invalid();
    return b;
  }
  const n = Math.min(size, 22 + 65535);
  const tail = await read(size - n, n);
  let i = n - 22;
  while (i >= 0 && (tail.readUInt32LE(i) !== 0x06054b50 || i + 22 + tail.readUInt16LE(i+20) !== n)) i--;
  if (i < 0) throw invalid();
  let end = size - n + i;
  let count = tail.readUInt16LE(i+10);
  let bytes = tail.readUInt32LE(i+12);
  let start = tail.readUInt32LE(i+16);
  if (tail.readUInt16LE(i+4) === 0xffff || count === 0xffff || start === 0xffffffff) {
    const locator = await read(end - 20, 20);
    if (locator.readUInt32LE() !== 0x07064b50 || locator.readUInt32LE(4) || locator.readUInt32LE(16) !== 1) throw invalid();
    const offset = Number(locator.readBigUInt64LE(8));
    const record = await read(offset, 56);
    if (record.readUInt32LE() !== 0x06064b50 || record.readBigUInt64LE(16) ||
        offset + 12 + Number(record.readBigUInt64LE(4)) !== end - 20 ||
        record.readBigUInt64LE(24) !== record.readBigUInt64LE(32)) throw invalid();
    end = offset;
    count = Number(record.readBigUInt64LE(32));
    bytes = Number(record.readBigUInt64LE(40));
    start = Number(record.readBigUInt64LE(48));
  } else if (tail.readUInt32LE(i+4) || tail.readUInt16LE(i+8) !== count) throw invalid();
  if (!count || count > 10000 || bytes < 46 * count || bytes > maxDirectory || start + bytes > end ||
      end - start > maxDirectory || size - start > maxDirectory + 131072) throw invalid();
  // Point unzipper at this exact end record even if the ZIP has a comment.
  return {tailSize:n-i};
}

export async function openDirectory(path) {
  const file = await open(path, 'r');
  const options = await inspect(file).finally(() => file.close());
  return unzipper.Open.file(path, options).catch(() => { throw invalid(); });
}
