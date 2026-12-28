// 单进程镜像仓库。只处理字节和版本，FAT 的解释与修复留给浏览器。
import { createHash, randomUUID } from 'node:crypto'
import { mkdir, readFile, writeFile, rename, rm, readdir, stat } from 'node:fs/promises'
import path from 'node:path'

export const IMAGE_SIZE = 512 * 512
export const MAGIC = 'POSDISK1'
const KEEP = 8
const backupName = name => typeof name === 'string' && /^disk-[\w.-]+\.img$/.test(name) && !name.includes('..')
const digest = bytes => createHash('sha256').update(bytes).digest('hex').slice(0, 16)

export class DiskError extends Error {
  constructor(status, message, sha) {
    super(message)
    this.status = status
    this.sha = sha
  }
}

function validate(bytes) {
  if (bytes.length !== IMAGE_SIZE) throw new DiskError(400, '镜像尺寸必须是 256 KiB')
  if (!bytes.subarray(0, MAGIC.length).equals(Buffer.from(MAGIC))) {
    throw new DiskError(400, '这不是 Personal OS 磁盘镜像')
  }
}

export function createImageStore(dir) {
  const file = path.join(dir, 'disk.img')
  const backups = path.join(dir, 'backups')
  // 在获取完整请求体后才排队。版本比较、备份、替换必须在同一个任务中完成。
  let tail = Promise.resolve()
  let initialized = false
  const serial = operation => (...args) => {
    const result = tail.then(async () => {
      if (!initialized) {
        await mkdir(backups, { recursive: true })
        initialized = true
      }
      return operation(...args)
    })
    tail = result.catch(() => {})
    return result
  }

  async function read() {
    try {
      const bytes = await readFile(file)
      return { bytes, sha: digest(bytes) }
    } catch (error) {
      if (error.code === 'ENOENT') return null
      throw error
    }
  }

  async function names() {
    const entries = await readdir(backups, { withFileTypes: true })
    return entries.filter(e => e.isFile() && backupName(e.name)).map(e => e.name).sort()
  }

  async function list() {
    return Promise.all((await names()).map(async name => {
      const info = await stat(path.join(backups, name))
      return { name, size: info.size, mtime: info.mtimeMs }
    }))
  }

  async function status() {
    const current = await read()
    return {
      exists: !!current, sha: current?.sha ?? null, size: current?.bytes.length ?? 0,
      mtime: current ? (await stat(file)).mtimeMs : 0, backups: (await names()).length,
    }
  }

  async function commit(bytes, expected) {
    validate(bytes)
    const current = await read()
    if (expected !== undefined && expected !== (current?.sha ?? 'missing')) {
      throw new DiskError(409, '磁盘版本已变化，请刷新后再操作', current?.sha ?? null)
    }
    const sha = digest(bytes)
    if (current?.sha === sha) return sha

    const id = randomUUID()
    const tmp = file + '.tmp.' + id
    try {
      await writeFile(tmp, bytes, { flag: 'wx' })
      if (current) {
        const stamp = new Date().toISOString().replace(/[:.]/g, '-')
        const backup = path.join(backups, `disk-${stamp}-${id}.img`)
        await writeFile(backup, current.bytes, { flag: 'wx' })
      }
      await rename(tmp, file)
    } finally {
      await rm(tmp, { force: true })
    }
    // 清理失败不改变已提交的版本，下一次写入时再次尝试。
    try {
      for (const name of (await names()).slice(0, -KEEP)) await rm(path.join(backups, name))
    } catch (error) {
      console.warn('备份轮转失败', error.code)
    }
    return sha
  }

  async function restore(name, expected) {
    if (!backupName(name)) throw new DiskError(400, '备份文件名不合法')
    if (!(await names()).includes(name)) throw new DiskError(404, '备份不存在')
    // 先读入待恢复的内容，轮转可能会移除最早的备份。
    return commit(await readFile(path.join(backups, name)), expected)
  }

  return { read: serial(read), status: serial(status), list: serial(list), put: serial(commit), restore: serial(restore) }
}
