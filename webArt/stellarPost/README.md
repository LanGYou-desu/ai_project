# 星海邮局 · Stellar Post

<!-- archive-nav -->
[总目录](../../README.md)　[生成艺术](../README.md)　[风景与文字](https://langyousaikyo.top/?category=art&section=%E9%A3%8E%E6%99%AF%E4%B8%8E%E6%96%87%E5%AD%97#works)　[作品页](https://langyousaikyo.top/#work/stellarPost)　[在线体验](https://play.langyousaikyo.top/stellarPost/)

**本地入口**　`node server.js`
<!-- /archive-nav -->

> 把想说的话，寄给夜空。

写下 80 字以内的一句话，它会立刻变成星图里的一颗星。鼠标靠近时星星会轻轻让开，点开别人的星，便能读到他们没说完的心事。纯手写 Canvas 星场与悬停星座连线，零第三方依赖、零构建步骤——**不需要 XAMPP / Apache / PHP / 数据库**，单个 Node 进程即可运行。

## 快速开始

需要 Node.js 18 或以上版本。服务默认仅绑定 `127.0.0.1`，局域网与公网均无法访问。

### 一键启动（Windows）

双击 `start.bat`（或运行 `start.ps1`），将自动启动服务并打开浏览器。

### 手动启动

```bash
node server.js                 # 默认 http://127.0.0.1:5177/
node server.js --port 8080     # 指定端口
node server.js --no-open       # 只启动服务，不自动打开浏览器
PORT=8080 node server.js       # 通过环境变量指定端口
```

### 生成离线体验页（可选）

```bash
node preview.mjs preview.html
```

会打包出一份不依赖后端、仅在当前页面展示示例星信的单文件 HTML（若目标文件已存在则中止）。

## 玩法与交互

| 操作 | 效果 |
| --- | --- |
| 在「投递」框写一句话 | 提交后立刻化作星图中的一颗新星 |
| 鼠标靠近星星 | 星星被轻轻推开，光标与邻近星点连成星座线 |
| 悬停 / `Tab` 聚焦 / 点击星星 | 浮出那颗星里的文字与投递日期 |
| 滚动页面 | 星空随滚动产生视差漂移，顶部进度条提示阅读位置 |
| 静待几秒 | 偶有流星划过夜空 |

同一网络每 12 秒可投递一次；星信内容公开可见，请勿填写个人隐私信息。

## HTTP 接口

| 方法 | 路径 | 说明 |
| --- | --- | --- |
| `GET` | `/api/wishes` | 返回最近 120 条星信：`{ ok, count, wishes }` |
| `POST` | `/api/wishes` | 投递一条星信：支持 JSON `{ "text": "..." }` 或普通表单字段 `text` |

- JSON 提交成功返回 `201` 与 `{ ok, wish, count }`；普通表单提交成功返回 `302` 重定向回首页（关闭 JavaScript 仍可正常投递与阅读）。
- 参数校验失败返回 `400`，触发投递频率限制返回 `429`。

## 目录结构

```text
stellarPost/
├── index.html            页面骨架（星图由服务端首屏注入）
├── server.js             零依赖 Node 服务（静态白名单 + 星信接口）
├── preview.mjs           单文件离线体验页生成脚本
├── start.bat             Windows 一键启动（cmd，纯 ASCII）
├── start.ps1             Windows 一键启动（PowerShell）
├── assets/
│   ├── css/style.css     星场、卡片、响应式与动效降级样式
│   ├── js/app.js         Canvas 星场渲染、星座连线交互与投递表单
│   └── favicon.svg
└── data/
    └── wishes.json       星信持久化数据文件
```

## 技术与数据配置

- **星场渲染**：Canvas 逐帧绘制三层景深视差、鼠标引力、光标星座连线与随机流星；`prefers-reduced-motion` 模式下自动退化为静态星空。
- **确定性星图**：服务端将每条星信渲染为可聚焦按钮（无 JS 亦可悬停阅读）；星星坐标基于内容 ID 做 djb2 散列（模 `2147483647`），Node 与浏览器共用同一算法，刷新前后位置完全一致。
- **安全与落盘**：`data/wishes.json` 采用「临时文件 + 原子重命名」写入，最多保留 400 条；`data/`、`server.js` 等不在静态白名单内，直接访问返回 `404`。
- **限流与零依赖**：按来源 IP 在内存中维护 12 秒节流（重启后清空）；仅使用 Node 内置模块（`http` / `fs` / `path` / `crypto` / `child_process`）。
- **常用调整**：
  - 清空星图：将 `data/wishes.json` 内容改为 `[]`。
  - 调整字数上限：修改 `server.js` 中的 `MAX_TEXT`，并同步更新 `index.html` 的 `maxlength`。
  - 调整投递间隔：修改 `server.js` 中的 `RATE_MS`。

## 验证与手动检查

本项目未登记仓库自动化测试，启动本地服务后可按以下清单手动验证：

1. 运行 `node server.js` 并打开 `http://127.0.0.1:5177/`，确认 Canvas 星空动画、鼠标引力与星座连线流畅且无控制台报错。
2. 投递一条 80 字以内的星信，刷新页面后确认该星信仍在原坐标位置，且 `data/wishes.json` 已更新。
3. 12 秒内连续提交两次验证 `429` 限流提示，提交空文本或超长文本验证 `400` 校验；悬停、点击与 `Tab` 聚焦星星均可正常浮出内容。
4. 在浏览器访问 `/data/wishes.json` 与 `/server.js`，确认静态白名单生效并返回 `404`。
5. 验证禁用 JavaScript 时的表单提交与阅读降级，以及开启 `prefers-reduced-motion` 后的静态星空效果。

## 来历

最初是写在 XAMPP（Apache + PHP 5.6）环境下的练手小站，本目录为其独立化版本：

- 后端由 PHP 重写为零依赖 Node 服务，摆脱 Apache / PHP / XAMPP 依赖；
- 保留服务端首屏渲染星图（无 JS 也能阅读）与原有视觉交互；
- 原有星信数据文件完整迁移保留。
