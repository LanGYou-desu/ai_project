import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { createImageStore, DiskError, IMAGE_SIZE } from './image-store.mjs'
export { IMAGE_SIZE, MAGIC } from './image-store.mjs'

function body(req, limit) {
  return new Promise((resolve, reject) => {
    let size = 0
    const chunks = []
    req.on('error', reject)
    req.on('data', chunk => {
      size += chunk.length
      if (size > limit) {
        // 继续排空流，让客户端收到完整的 413 响应。
        if (size - chunk.length <= limit) reject(new DiskError(413, '请求体过大'))
        return
      }
      chunks.push(chunk)
    })
    req.on('end', () => {
      if (size <= limit) resolve(Buffer.concat(chunks, size))
    })
  })
}

function json(res, status, data) {
  res.writeHead(status, { 'content-type': 'application/json; charset=utf-8' })
  res.end(JSON.stringify(data))
}

export function createDiskHandler({ dir = 'disk' } = {}) {
  const store = createImageStore(path.resolve(fileURLToPath(new URL('../', import.meta.url)), dir))
  const routes = new Map([
    ['/api/hello', { GET: () => ({ ok: true, name: 'personal-os disk controller', version: 1, size: IMAGE_SIZE }) }],
    ['/api/disk/status', { GET: store.status }],
    ['/api/disk/backups', { GET: store.list }],
    ['/api/disk', {
      async GET() {
        const current = await store.read()
        if (!current) throw new DiskError(404, '还没有磁盘镜像')
        return current
      },
      async PUT(req) {
        const bytes = await body(req, IMAGE_SIZE)
        const sha = await store.put(bytes, req.headers['x-disk-sha'])
        return { ok: true, size: bytes.length, sha }
      },
    }],
    ['/api/disk/restore', {
      async POST(req) {
        const bytes = await body(req, 1024)
        let data
        try { data = JSON.parse(bytes.toString('utf8')) }
        catch { throw new DiskError(400, '请求体必须是 JSON') }
        const sha = await store.restore(data?.name, req.headers['x-disk-sha'])
        return { ok: true, sha }
      },
    }],
  ])

  return async function handleDisk(req, res) {
    res.setHeader('cache-control', 'no-store')
    res.setHeader('x-content-type-options', 'nosniff')
    try {
      const route = routes.get(req.url?.split('?')[0])
      if (!route) throw new DiskError(404, '未知接口')
      if (!Object.hasOwn(route, req.method)) {
        res.setHeader('allow', Object.keys(route).join(', '))
        throw new DiskError(405, '不支持此请求方法')
      }
      if (req.method !== 'GET' && req.headers['sec-fetch-site'] === 'cross-site') {
        throw new DiskError(403, '不允许跨站写盘')
      }
      const result = await route[req.method](req)
      if (result.bytes) {
        res.writeHead(200, {
          'content-type': 'application/octet-stream',
          'content-length': result.bytes.length,
          'x-disk-sha': result.sha,
        })
        res.end(result.bytes)
      } else json(res, 200, result)
    } catch (error) {
      if (res.destroyed) return
      if (error instanceof DiskError) return json(res, error.status, { error: error.message, sha: error.sha })
      console.error('磁盘操作失败', error.code)
      json(res, 500, { error: '磁盘操作失败' })
    }
  }
}
