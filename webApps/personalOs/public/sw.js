// personal-os 离线外壳：只在生产构建里注册（开发模式不注册，避免干扰热更新）。
// 策略：网络优先，成功后写入缓存；断网时回退缓存。
// 边界：只处理同源 GET；/api/* 一律放行不缓存（虚拟磁盘永远走真实网络）。
const PREFIX = 'personal-os:' + self.registration.scope + ':'
const CACHE = PREFIX + 'v2'
const SHELL = ['./', './index.html', './favicon.svg', './manifest.webmanifest', './lake.webp', './night.webp']

// 首次访问时页面比 worker 更早加载，主动缓存本次构建的入口脚本和样式。
async function installShell() {
  const cache = await caches.open(CACHE)
  await cache.addAll(SHELL)
  const html = await (await cache.match('./index.html')).text()
  const assets = [...html.matchAll(/(?:src|href)="(\.\/assets\/[\w.-]+\.(?:css|js)(?:\?v=[\w-]+)?)"/g)].map(match => match[1])
  await cache.addAll([...new Set(assets)])
  await self.skipWaiting()
}

self.addEventListener('install', (e) => {
  e.waitUntil(installShell())
})

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((k) => k.startsWith(PREFIX) && k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  )
})

self.addEventListener('fetch', (e) => {
  const req = e.request
  if (req.method !== 'GET') return
  const url = new URL(req.url)
  if (!url.href.startsWith(self.registration.scope) || url.pathname.endsWith('/disk.img')) return
  if (url.pathname.includes('/api/')) return
  if (req.headers.has('range')) return

  e.respondWith(
    fetch(req)
      .then((res) => {
        if (res.ok && res.type === 'basic') {
          const copy = res.clone()
          e.waitUntil(caches.open(CACHE).then((c) => c.put(req, copy)).catch(() => {}))
        }
        return res
      })
      .catch(async () => {
        const hit = await (await caches.open(CACHE)).match(req)
        if (hit) return hit
        if (req.mode === 'navigate') {
          const shell = await (await caches.open(CACHE)).match('./index.html')
          if (shell) return shell
        }
        return Response.error()
      }),
  )
})
