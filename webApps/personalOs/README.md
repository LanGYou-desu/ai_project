# 个人操作系统 · personalOs

<!-- archive-nav -->
[总目录](../../README.md)　[网页应用](../README.md)　[创作与工作台](https://langyousaikyo.top/?category=apps&section=%E5%88%9B%E4%BD%9C%E4%B8%8E%E5%B7%A5%E4%BD%9C%E5%8F%B0#works)　[作品页](https://langyousaikyo.top/#work/personalOs)　[在线体验](https://play.langyousaikyo.top/personalOs/)

**本地入口**　`npm ci → npm run dev`
<!-- /archive-nav -->

把个人网站做成一台「可以开机、可以折腾的电脑」：具备桌面、窗口管理器、文件夹、真终端、程序化音乐播放器，以及一块存放在项目目录中、可在浏览器内真实读写的 256 KiB 虚拟磁盘。打开它，看到的不是一张名片，而是一台迷你计算机。

## 快速开始

需要 Node.js 20 及以上版本，无其他系统依赖。

### Windows 一键启动

双击 `start.bat`（纯 ASCII 编码、无 BOM，避免控制台代码页乱码）。首次运行会自动执行 `npm install`，随后打开浏览器访问 `http://localhost:5180`。

### 手动运行

```bash
npm install            # 或 npm ci
npm run dev            # 开发模式（自动打开 http://localhost:5180）
npm test               # 运行全部 114 个自动化测试
npm run check          # 类型检查（svelte-check，0 错误 0 警告）
npm run build          # 生产构建并生成种子磁盘镜像
npm start              # 生产模式：静态产物 + 磁盘 API（http://localhost:5180）
```

## 核心特性

- **桌面与窗口管理**：菜单栏、Dock、快速启动器（`Ctrl/Cmd+K`）；窗口支持拖拽、八向缩放、贴边吸附（左/右半屏、顶部最大化）、双击标题栏最大化，旋转屏幕或缩放视口后自动拉回屏内。
- **九款内置应用**：关于我、项目、联系、文件、终端、音乐、系统设置、任务管理器、记事本。
- **真实终端**：提供 `ls`、`cat`、`cd`、`df`、`fsck`、`neofetch`、`dmesg` 等 30 个命令，支持 `>` / `>>` 输出重定向、Tab 补全、有上限的回滚缓冲，以及跨会话持久化的命令历史。
- **文件管理器**：支持 `Ctrl+C/X/V` 剪贴板（跨窗口共享、复制自动避让重名）与按名称 / 大小 / 时间排序。
- **程序化音乐播放器**：基于 Web Audio 实时合成 chiptune 曲目，并附带频谱可视化。
- **视觉与动效**：玻璃拟态风格、明暗双主题与四种程序化壁纸；全部图标均为自绘 SVG（带景深高光与外投影），源码与界面零 emoji；Dock 悬停联动缩放，非活动窗口交通灯置灰。
- **移动端与 PWA**：适配刘海屏安全区、小屏布局与放大触控热区，触屏单击图标即打开；提供 manifest 与离线外壳（Service Worker 仅在生产构建注册），可「添加到主屏幕」全屏运行。
- **隔离与健壮性**：应用异常被隔离在各自窗口内（可一键重试），未捕获错误写入内核日志并弹窗提示；锁屏后窗口与磁盘状态原样保留。

## 快捷键

浏览器与操作系统会保留部分系统热键（如 `Alt+F4`、`Win` 组合、`Ctrl+W`），本项目映射了可拦截的 Windows 习惯子集：

| 按键 | 作用 | Windows 对应 |
| --- | --- | --- |
| `Alt+Tab` / `Alt+Shift+Tab` | 切换窗口 / 反向切换 | 一致 |
| `Alt+W` / `Alt+M` | 关闭 / 最小化当前窗口 | 替代系统占用的 `Alt+F4` 与 `Win+向下` |
| `Ctrl+Alt+左` / `右` | 贴左半屏 / 贴右半屏 | `Win+左` / `右` |
| `Ctrl+Alt+上` / `下` | 最大化 / 还原（未最大化则最小化） | `Win+上` / `下` |
| `Ctrl+Alt+D` | 显示桌面 / 再按恢复全部窗口 | `Win+D` |
| `Ctrl+Alt+L` | 锁定屏幕（解锁后窗口原样保留） | `Win+L` |
| `F1` | 打开「关于我」 | `F1` 帮助 |
| `Ctrl/Cmd+K` | 打开启动器（搜索应用与磁盘文件） | 替代系统占用的 `Win` 键 |
| `Esc` | 关闭菜单 / 取消选择 | 一致 |

应用内快捷键（仅在对应窗口聚焦时生效，不抢占输入框与按钮焦点）：

| 按键 | 应用 | 作用 |
| --- | --- | --- |
| `F2` / `Delete` / `Enter` / `Backspace` / `F5` | 文件 | 重命名 / 删除 / 打开 / 上一级 / 刷新 |
| `Ctrl+C` / `Ctrl+X` / `Ctrl+V` | 文件 | 复制 / 剪切 / 粘贴（跨窗口共享） |
| `Ctrl+S` / `Ctrl+Shift+S` | 记事本 | 保存 / 另存为 |
| `Ctrl+L` | 终端 | 清屏 |
| `Ctrl+C` | 终端 | 有选区时复制，否则发送中断（同 Windows Terminal） |
| `空格` | 音乐 | 播放 / 暂停 |
| 右键点击 | 桌面 / Dock 图标 / 文件行 / 窗口标题栏 | 对应上下文菜单或窗口系统菜单 |

## 虚拟磁盘

系统配置、会话状态与用户文件全部存储在虚拟磁盘镜像上：

- 容量 256 KiB（512 块 × 512 字节），采用自研 FAT-lite 格式（详见 [DISK.md](./DISK.md)）。
- 在终端中写入的文件会落盘到 `disk/disk.img`，关闭并重开浏览器后依然保留。
- 删除 `disk/disk.img` 后刷新页面，系统会自动格式化并重新「装机」。
- 在终端运行 `fsck` 检查一致性、`fsck -y` 自动修复；在「系统设置」中支持备份、回滚、导出与导入镜像。

磁盘按运行环境自动选择持久化模式：

| 模式 | 触发条件 | 能力 |
| --- | --- | --- |
| `http` | 启动伙伴服务器（`npm run dev` 或 `npm start`） | 读写 `disk/disk.img`，带乐观锁与自动备份 |
| `static` | 纯静态托管（如 GitHub Pages） | 只读基础镜像 + 浏览器本地暂存 |
| `local` | 伙伴服务器不可用但浏览器可用 | 读写 `localStorage` 镜像 |
| `memory` | 无持久化环境（如单元测试） | 内存盘 |

## 目录结构

```text
personalOs/
├── index.html           前端入口
├── server.js            生产模式静态服务与磁盘 API 入口
├── start.bat            Windows 一键启动脚本
├── DISK.md              FAT-lite 虚拟磁盘格式规范
├── disk/
│   └── disk.img         运行时虚拟磁盘镜像（未纳入版本控制）
├── public/              静态资源、种子镜像、manifest 与 Service Worker
├── src/
│   ├── boot/            开机自检流程
│   ├── kernel/          内核（wm / router / disk / vfs / proc / syscall / eventbus / log / clock）
│   ├── drivers/         磁盘持久化驱动、Web Audio 与输入驱动
│   ├── services/        装机（installer）、会话（session）、搜索与主题服务
│   ├── shell/           桌面外壳（BootScreen / LoginScreen / 菜单栏 / Dock / 启动器 / 窗口框 / 右键菜单 / Toast）
│   ├── apps/            九款内置应用与注册表
│   ├── ui/              自绘 SVG 图标（线描字与应用瓷砖）
│   └── data/            profile.ts（关于我 / 项目 / 联系占位内容）与曲库
├── server/
│   └── disk-server.mjs  零依赖「硬盘控制器」（dev 与生产共用）
├── scripts/
│   └── disk-sync.ts     构建前生成种子镜像
├── tools/
│   └── disk-dump.ts     离线查看磁盘镜像（超级块、目录树、块图、fsck）
└── tests/               114 项自动化测试
```

如需自定义个人内容，修改 `src/data/profile.ts` 即可同步更新关于我、项目列表、联系方式与桌面图标。

## 测试与质量

```bash
# 本目录运行测试与类型检查
npm test
npm run check

# 仓库根目录运行测试
npm test -- personalOs
```

测试套件共 114 个用例，覆盖以下模块：

- **文件系统**：读写、跨块、错误码、空间回收、根目录扩容、块归属、递归复制（含重名与自嵌套防护及失败清理）。
- **fsck**：FAT 截断、孤儿块、交叉链、自环、校验和损坏与随机位翻转模糊测试（修复后保证一致且幂等）。
- **装机与内核**：同时间戳逐字节一致的金样镜像、脏位生命周期、崩溃重启自动修复、能力门控（`ro` / `rw` / `sys`）。
- **终端与服务器**：命令解析、30 个命令的真实文件系统行为、补全；真实 HTTP 读写、乐观锁 409、备份回滚与参数校验。
- **窗口管理与 PWA**：拖拽缩放夹取、吸附、恢复矩形、视口重排（reflow）、`Alt+Tab` 环形切换、显示桌面；manifest 校验与离线外壳策略（跳过非 GET 与 `/api/*`）。
- **代码规范**：全仓源码与文档零 emoji（图标必须自绘 SVG）、`svelte-check` 零错误零警告、组件编译冒烟。

## 部署

- **Node 服务器部署**：执行 `npm run build && npm start`，同时提供静态产物、可写虚拟磁盘与自动备份。
- **纯静态托管**：上传 `dist/` 目录即可。系统以只读基础盘启动，改动暂存于浏览器本地，可随时导出镜像。
- **PWA 支持**：部署后移动端浏览器可「添加到主屏幕」以独立窗口全屏启动；Service Worker 采用网络优先策略，`/api/*` 永不缓存。

运行时生成的磁盘镜像与备份文件均由 `.gitignore` 忽略，不提交至代码库。
