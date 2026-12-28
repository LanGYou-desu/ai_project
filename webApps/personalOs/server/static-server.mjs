import { open, realpath } from 'node:fs/promises'
import { pipeline } from 'node:stream/promises'
import path from 'node:path'

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.webp': 'image/webp',
  '.ico': 'image/x-icon',
  '.woff2': 'font/woff2',
  '.map': 'application/json',
  '.webmanifest': 'application/manifest+json; charset=utf-8',
  '.mp3': 'audio/mpeg',
  '.wav': 'audio/wav',
  '.ogg': 'audio/ogg',
  '.m4a': 'audio/mp4',
}

function inside(root, file) {
  const rel = path.relative(root, file)
  return !path.isAbsolute(rel) && rel !== '..' && !rel.startsWith('..' + path.sep)
}

export function createStaticHandler(dist) {
  return async function serve(req, res) {
    res.setHeader('x-content-type-options', 'nosniff')
    if (!['GET', 'HEAD'].includes(req.method)) return res.writeHead(405, { allow: 'GET, HEAD' }).end()
    let route
    try { route = decodeURIComponent(req.url.split('?')[0]) }
    catch { return res.writeHead(400).end() }
    if (!route.startsWith('/') || /[\0\\:]/.test(route)) return res.writeHead(400).end()

    const index = !path.extname(route)
    let file
    try {
      const root = await realpath(dist)
      const requested = path.resolve(root, '.' + route)
      if (!inside(root, requested)) return res.writeHead(403).end()
      const target = await realpath(index ? path.join(root, 'index.html') : requested)
      if (!inside(root, target)) return res.writeHead(403).end()
      file = await open(target, 'r')
      const info = await file.stat()
      if (!info.isFile()) return res.writeHead(404).end()
      const ext = path.extname(target).toLowerCase()
      const immutable = /^\/assets\/.+-[\w-]{8,}\.[a-z0-9]+$/i.test(route)
      res.writeHead(200, {
        'content-length': info.size,
        'content-type': MIME[ext] ?? 'application/octet-stream',
        'cache-control': immutable ? 'public, max-age=31536000, immutable'
          : ext === '.html' || ext === '.img' || route === '/sw.js' ? 'no-store' : 'no-cache',
      })
      if (req.method === 'HEAD') return res.end()
      await pipeline(file.createReadStream(), res)
    } catch (error) {
      if (res.headersSent || res.destroyed) return res.destroy()
      if (error.code === 'ENOENT' && index) {
        return res.writeHead(503, { 'content-type': 'text/plain; charset=utf-8' }).end('请先运行 npm run build')
      }
      res.writeHead(error.code === 'ENOENT' ? 404 : 500).end()
    } finally {
      await file?.close().catch(() => {})
    }
  }
}
