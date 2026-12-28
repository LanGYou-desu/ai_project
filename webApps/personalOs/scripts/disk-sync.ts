// 每次构建单独生成静态发行镜像，禁止把用户运行盘打包进 dist。
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { BlockDevice } from '../src/kernel/disk/blockdev.ts'
import { DiskFs } from '../src/kernel/disk/fs.ts'
import { installSeed } from '../src/services/installer.ts'

const root = fileURLToPath(new URL('../', import.meta.url))
const image = path.join(root, 'disk', 'disk.img')
const dev = new BlockDevice()
const now = Date.now()
const disk = DiskFs.format(dev, { label: 'PERSONAL-OS', time: now })
installSeed(disk, now)
const seed = dev.snapshot()
fs.mkdirSync(path.dirname(image), { recursive: true })
if (process.argv.includes('--force')) fs.writeFileSync(image, seed)
else if (!fs.existsSync(image)) fs.writeFileSync(image, seed, { flag: 'wx' })
fs.writeFileSync(path.join(root, 'public', 'disk.img'), seed)
console.log('已生成独立发行镜像 public/disk.img')
