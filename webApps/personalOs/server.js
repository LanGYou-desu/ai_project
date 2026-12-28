import http from 'node:http'
import { fileURLToPath } from 'node:url'
import { createDiskHandler } from './server/disk-server.mjs'
import { createStaticHandler } from './server/static-server.mjs'

const host = process.env.HOST || '127.0.0.1'
const port = Number(process.env.PORT || 5180)
const disk = createDiskHandler({ dir: process.env.DISK_DIR || 'disk' })
const assets = createStaticHandler(fileURLToPath(new URL('./dist', import.meta.url)))

http.createServer((req, res) => {
  const handler = req.url?.startsWith('/api/') ? disk : assets
  void handler(req, res)
}).listen(port, host, () => console.log(`Personal OS 已启动 http://${host}:${port}`))
