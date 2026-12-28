import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { mkdtemp, mkdir, rm, writeFile } from 'node:fs/promises'
import { createServer } from 'node:http'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { createStaticHandler } from '../server/static-server.mjs'

describe('独立静态服务', () => {
  let root: string
  let base: string
  let server: ReturnType<typeof createServer>

  beforeAll(async () => {
    root = await mkdtemp(path.join(tmpdir(), 'personal-os-static-'))
    const dist = path.join(root, 'dist')
    await mkdir(path.join(dist, 'assets'), { recursive: true })
    await writeFile(path.join(dist, 'index.html'), '<main>桌面</main>')
    await writeFile(path.join(dist, 'assets/index-12abcdef.js'), 'export {}')
    await writeFile(path.join(dist, 'disk.img'), 'seed')
    await writeFile(path.join(root, 'disk.img'), 'private')
    server = createServer(createStaticHandler(dist))
    await new Promise<void>(resolve => server.listen(0, '127.0.0.1', resolve))
    const address = server.address()
    if (!address || typeof address === 'string') throw new Error('无法启动测试服务器')
    base = 'http://127.0.0.1:' + address.port
  })

  afterAll(async () => {
    await new Promise<void>(resolve => server.close(() => resolve()))
    await rm(root, { recursive: true, force: true })
  })

  it('基础盘只提供发行内容，HEAD 与 GET 元数据相同', async () => {
    const head = await fetch(base + '/disk.img', { method: 'HEAD' })
    expect(head.status).toBe(200)
    expect(head.headers.get('content-length')).toBe('4')
    expect(head.headers.get('cache-control')).toBe('no-store')
    expect(await head.text()).toBe('')
    expect(await (await fetch(base + '/disk.img')).text()).toBe('seed')
  })

  it('导航可回退到入口，缺失的脚本返回 404', async () => {
    const navigation = await fetch(base + '/desktop')
    expect(await navigation.text()).toContain('桌面')
    expect(navigation.headers.get('cache-control')).toBe('no-store')
    const asset = await fetch(base + '/assets/index-12abcdef.js')
    expect(asset.headers.get('cache-control')).toContain('immutable')
    expect((await fetch(base + '/assets/missing.js')).status).toBe(404)
  })

  it('拒绝越界路径、错误编码和写入', async () => {
    expect((await fetch(base + '/..%2fdisk.img')).status).toBe(403)
    expect((await fetch(base + '/%ZZ')).status).toBe(400)
    expect((await fetch(base + '/disk.img', { method: 'PUT' })).status).toBe(405)
  })
})
