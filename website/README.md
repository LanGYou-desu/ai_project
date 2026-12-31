# LanGYou Archive · 公开作品与帖子分享站

[返回仓库总目录](../README.md) · [在线访问](https://langyousaikyo.top/) · [维护与发布指南](../scripts/README.md)

> 探索游戏与三维世界，分享作品与创作日常。

`website/` 是 [langyousaikyo.top](https://langyousaikyo.top/) 的全栈源码：一个集公开作品索引、在线游玩、离线包下载与帖子写作于一体的分享站。访客可直接浏览与试玩；注册用户可通过邮箱验证码注册、登录、找回密码、撰写帖子或投稿作品；管理员负责审核投稿与维护站点内容。

## 首页与大厅

首页展示站点简介、独立公告栏、四件精选作品和最多三篇精选帖子。管理员可在创作中心编辑公告，内容存储在 `DATA_DIR/archive.sqlite` 的 `bulletin` 记录中，与帖子置顶互不影响。作品、帖子、大厅、关于分别使用 `#works`、`#journal`、`#lobby`、`#about`。

首页插画右下角的选择器提供夏日海岸、樱色黄昏、海港星夜、雨中咖啡馆、雪夜车站、林间萤火、枫庭午后、夏夜花火、云端风车和极光冰湖十套主题。移动端选择器在插画左下角。访客偏好保存在本机。登录和注册页面每次打开随机选择一套，不改写偏好。像素字体来自 [Fusion Pixel Font](https://github.com/TakWolf/fusion-pixel-font)，许可见 [LICENSE.txt](public/assets/coast/LICENSE.txt)。

大厅用 SSE 推送文字消息、在线人数和房间变动。最近 60 条消息仅保存在内存中，重启后清空。重连时按事件 ID 补齐遗漏消息，超过保留范围则重新同步。登录用户显示用户名，游客获得随机 ID。

语音优先用 WebCodecs 编码 48 kHz 单声道 Opus，按 40 毫秒分包，通过 WebSocket 转发给同房成员。默认使用 24 kbps 可变码率，省流量模式或检测到拥塞时降至 16 kbps。静音、低于门槛或没有其他转发听众时停止发送音频。缺少编解码支持时使用 WebRTC 直连，可能需要 TURN。房间无固定人数上限，服务器不录音。

支持 AudioWorklet 的浏览器可调节最低触发音量（−65 至 −25 dBFS，默认 −46 dBFS）。智能降噪结合浏览器降噪和底噪估计，竖线表示当前实际门槛。两种传输共用低频过滤、20 毫秒预留和短暂延迟关麦。设置保存在浏览器本地。可设置环境变量 `VOICE_BENCH=1` 运行 `node scripts/test-lobby.mjs`，用生成的测试信号检查音频有效载荷、静音、门槛及停顿后恢复。

## 核心功能

- **公开作品档案**：与 [总目录](../README.md) 共用同一份作品清单（`data/projects.json`），按网页游戏、桌面游戏、三维世界、网页应用、开发工具与生成艺术六大分类展示，支持主题筛选、关键词搜索与作品详情弹窗。
- **在线游玩与离线下载**：纯前端作品托管在独立 `play` 子域；用户投稿的 ZIP 若根目录含 `index.html`，审核通过后同样自动发布至在线游玩子域。
- **邮箱账号体系**：注册与重置密码均采用邮箱验证码校验（哈希存储、限流与过期控制），账号密码使用 `scrypt` 哈希保存。
- **三级角色权限**：
  - **访客（未登录）**：浏览作品目录、在线试玩、下载离线包、阅读公开帖子、以随机 ID 参与大厅文字与语音聊天。
  - **注册用户**：发布、编辑、删除个人帖子；上传封面与 ZIP 投稿作品；修改密码。
  - **管理员**：上传/编辑/删除作品，审核通过或拒绝用户投稿，管理全站帖子（置顶、隐藏、删除），查看用户与站点统计。
- **公开帖子（Journal）**：发布后立即公开。首页优先展示置顶帖子，再按发布时间补足至三篇。完整列表在「帖子」页。搜索支持标题、正文、作者、标签和配图说明，多个关键词用空格分隔。
- **图文编辑**支持粘贴、拖放或选择最多 9 张静态 JPG、PNG 或 WebP 图片，每张最多 8 MB、4000 万像素。可添加图片说明、调整顺序、插入链接并预览。提交时由服务端转为 WebP，长边最多 4096 像素，另生成缩略图。备份或迁移时请一并保存 SQLite 备份 与 `DATA_DIR/post-images/`。
- **作品索引**仅在「全部」未搜索、未筛选时显示顶部的「本期精选」。随机按钮位于搜索框左侧，右侧为「发作品」。
- **安全边界**：在线试玩页面运行于独立子域，与主站 Cookie 隔离；ZIP 解压强制校验路径穿越、文件数量与体积上限；所有写接口均校验 CSRF Token 与角色权限。

## 技术栈

- **运行时与后端**：Node.js 22.16+、Express 4
- **前端**：原生 HTML / CSS / JavaScript（零前端构建框架）
- **数据存储** 使用 Node 内置 SQLite 与 WAL。账号、验证码、帖子、用户作品、公告、恢复任务与管理操作存入 `DATA_DIR/archive.sqlite`。`data/projects.json` 中的站长作品归属 `u_admin`，通过后台编辑的字段保存在 SQLite 的 `catalog-edits` 记录中。重新生成清单时保留作品 ID 即可沿用修改。
- **邮件服务**：Nodemailer + SMTP（开发模式支持控制台输出验证码）
- **部署架构**：Nginx 反向代理 + 静态试玩子域（或 Cloudflare Tunnel）
- **站点字体** 使用 Fusion Pixel 12px 简体中文比例版。首屏预加载 `fusion-ui.woff2`，用户内容按需加载 `fusion-full.woff2`。详见[上游授权](public/assets/coast/fusion-licenses.txt)。
- **更新字库** 新增文案后，在 `website` 目录运行 `python -m pip install "fonttools[woff]"` 和 `python scripts/build-type.py`。脚本扫描界面、脚本、服务端提示和作品清单，遇到缺字会报错。字体改变后，同步更新 HTML 预加载和 `coast.css` 的字体版本号。
- **创作中心** 管理员可编辑首页公告、发布帖子、上传作品、审核投稿、查看运行概况、管理作品档案和修改密码。管理员作品档案提供「全部、精选、我的、已隐藏」。普通用户可以发帖、投稿、管理账号，在作品档案中只看到「我的」和「已隐藏」。顶部三项仅统计本人作品数、帖子数及待审核和已通过的 ZIP 原包体积，包含已隐藏作品，排除已清理的文件及解压副本。清单作品可隐藏，不在网页中删除源文件。

## 本地运行

```bash
cd website
npm install
cp .env.example .env
```

编辑 `.env`（本地开发推荐如下配置）：

```ini
ADMIN_USERNAME=LanGYou
ADMIN_EMAIL=你的管理员邮箱
ADMIN_PASSWORD=至少10位密码
MAIL_MODE=console        # 本地开发：验证码直接打印在终端
COOKIE_SECURE=false      # 本地 HTTP 调试关闭 Secure Cookie
```

启动服务：

```bash
npm start                # 生产方式启动，访问 http://127.0.0.1:3000
npm run dev              # 开发热重载（node --watch）
```

首次启动会自动初始化管理员账号；访问登录页可注册普通用户。`MAIL_MODE=console` 下，邮箱验证码会打印在当前终端。

## 生产邮箱配置（SMTP）

生产环境的注册与密码重置依赖真实 SMTP 服务（请勿保留 `MAIL_MODE=console`）。以 QQ 邮箱为例：

1. 登录 QQ 邮箱网页版 →「设置」→「账户」。
2. 开启「POP3/IMAP/SMTP 服务」并生成 **SMTP 授权码**（非登录密码）。
3. 将以下配置写入服务器 `.env`（建议权限 `600`），重启 `langyou.service`：

```ini
MAIL_MODE=smtp
SMTP_HOST=smtp.qq.com
SMTP_PORT=465
SMTP_SECURE=true
SMTP_USER=你的QQ邮箱
SMTP_PASS=QQ邮箱SMTP授权码
MAIL_FROM=你的QQ邮箱
```

## 目录结构

```text
website/
├── server.js              # Express 入口及账号 / 帖子 / 作品 API
├── lib/
│   ├── auth.js            # HMAC 会话签发与 CSRF 校验
│   ├── password.js        # scrypt 密码哈希
│   ├── users.js           # 账号管理、旧管理员迁移与角色鉴权
│   ├── codes.js           # 邮箱验证码生成、哈希存储、限流与过期
│   ├── mailer.js          # Nodemailer 邮件发送与控制台模式
│   ├── store.js           # 投稿记录
│   ├── posts.js           # 帖子存储、搜索与分页
│   ├── post-images.js     # 配图处理、权限校验与清理
│   ├── works.js           # 站长作品与用户投稿的署名、编辑和展示
│   └── uploads.js         # multer 上传与 ZIP 安全解压
├── data/projects.json     # 站长作品、分类、主题与元数据单一事实源
├── public/
│   ├── index.html         # 首页（作品展馆 + 公开帖子）
│   ├── login.html         # 登录 / 注册 / 找回密码
│   ├── studio.html        # 创作中心与管理后台
│   ├── css/ js/ assets/   # 样式、交互脚本与本地字体
│   └── covers/            # 作品封面图（随仓库提交）
├── test/                  # 站点接口与权限测试
└── storage/               # 运行期数据与上传内容（已 gitignore）
```

## 作品投稿与 ZIP 规范

登录用户在创作中心上传封面与 ZIP 作品包后，投稿状态为「审核中」，不会立即公开。管理员审核通过后作品进入公开目录；若被拒绝，投稿者可在「作品档案」的「我的」中查看原因或删除记录。

可以直接选择整个作品文件夹，也可以上传已有的 ZIP。选择文件夹时，浏览器在本地按原相对路径打包，跳过常见凭证、版本库和依赖缓存。请在提交前展开清单逐项确认。文件夹模式不压缩，超过 600 MB 时可自行压缩后再上传。ZIP 限 600 MB、5000 个文件、解压后 1.5 GB。

审核通过后，下载提供原始 ZIP。在线试玩只解压识别出的网页目录，保留其中所有资源类型与相对路径。支持根目录、单层外包目录、`dist`、`build` 或 `run` 下的 `index.html`。没有网页入口时仍可下载。以下示例将 `dist` 用于试玩，源码和说明保留在下载包中。

```text
my-work.zip
├── dist/
│   ├── index.html
│   ├── models/scene.glb
│   ├── textures/water.ktx2
│   ├── sound/effect.ogg
│   └── engine/scene.wasm
├── src/
│   └── main.ts
└── README.md
```

站长作品的完整包提供 `run/`、`source/`、`cover.webp`、`START-HERE.txt` 和 `SHA256SUMS.txt`。见[维护与发布指南](../scripts/README.md)。封面按作品 ID 存在 `public/assets/folio/`，原实机截图供详情页切换查看。

## 测试与验证

```bash
cd website
npm test
node scripts/test-packages.mjs  # 文件夹、审核、中文路径、二进制资源与下载校验
node scripts/test-posts.mjs  # 图文发布、附件权限、作品页布局和大厅显示名
node scripts/test-lobby.mjs  # 隔离测试，使用模拟麦克风
```

## 生产部署概要

1. 服务器准备 Node.js 22.16+、Nginx（及 Certbot 或 Cloudflare 证书）。
2. 将 `website/` 部署至 `/opt/langyou/app`，执行 `npm install --omit=dev`。
3. 配置 `/opt/langyou/app/.env`（权限 `600`）：
   - 目录与域名：`DATA_DIR=/opt/langyou/data`、`PLAY_DIR=/opt/langyou/play`、`PACKAGE_DIR=/opt/langyou/downloads`、`PLAY_BASE=https://play.langyousaikyo.top`
   - 账号与邮件：`ADMIN_USERNAME`、`ADMIN_EMAIL`、`ADMIN_PASSWORD`、`MAIL_MODE=smtp` 及 `SMTP_*`
4. 使用 `systemd` 守护 `node server.js`（仅监听 `127.0.0.1:3000`）。
5. 配置 Nginx：
   - `langyousaikyo.top` 反向代理至 `127.0.0.1:3000`，`/downloads/` 映射至 `/opt/langyou/downloads/`。按下文分别设置接口上传限制。
   - `play.langyousaikyo.top` 静态根目录指向 `/opt/langyou/play`。
6. HTTPS 证书可使用 Let's Encrypt DNS-01（Cloudflare 插件）或 Cloudflare Origin CA。

### 线上安全和内存管理

- 生产环境启用 `COOKIE_SECURE=true`，设置独立的 HTTPS 试玩域名。旧版 `/play/` 链接跳往试玩域。浏览器写入时校验来源，登录后仍须通过原有权限和 CSRF 校验。控制台验证码仅供本地开发使用。
- 本机 Cloudflare Tunnel 入口使用 [langyou-api.inc](ops/langyou-api.inc) 和 [langyou-locations.inc](ops/langyou-locations.inc)。将两者放入 `/etc/nginx/snippets/`，用 `include /etc/nginx/snippets/langyou-locations.inc;` 替换主站各个 `location /api/` 块。保留独立的语音 WebSocket 精确匹配和现有协议映射。先执行 `nginx -t`。反代拓扑改变后要重新核对可信来源，传给 Node 的客户端地址只保留一项。
- 一般 API 的入口上限为 192 KiB，作品和帖子分别为 613 MiB 和 73 MiB。应用层 JSON 按用途限制为 16 或 160 KiB。作品包仍为 600 MiB，静态封面最多 12 MiB、4000 万像素。ZIP 中央目录上限为 8 MiB，含文件夹最多 10000 项，文件最多 5000 个，解压总量最多 1.5 GiB。
- [resources.conf](ops/resources.conf) 放在 `/etc/systemd/system/langyou.service.d/`。先以服务用户准备数据、下载、`play/u`、`app/public/covers/uploads` 四个可写目录。程序和作品目录禁止组及其他用户写入。核对路径后执行 `systemctl daemon-reload` 并在空闲时重启主服务。独立挂载点之间先复制到目标侧私有临时目录，复制成功后才更名发布。
- 作品上传同时最多 2 个，解压与帖子图片编码各串行处理。登录和密码更新共享 2 个执行槽和 6 个等待位。资源繁忙时返回 429。管理员运行概况中的进程峰值从最近一次启动计算，系统服务统计还包括部分文件缓存。可通过 `systemctl show langyou -p MemoryCurrent -p MemoryPeak -p NRestarts` 和 `memory.events` 复查。
- 在 `website/` 下运行 `npm run test:all`。其中 `node --test scripts/test-resources.mjs` 单独覆盖队列释放、ZIP 目录、跨挂载点回滚、请求来源和试玩域隔离。

### 分块上传和资源加载

- 支持 Web Crypto 的浏览器将 ZIP 或文件夹包按 4 MiB 分块。上传中断后，在同一账号重新选择相同文件即可续传。分块保留约 24 小时，合并成功后移除，服务端只复用同一账号的文件。投稿仍需通过审核。旧版表单仍可使用。
- 部署时同步 `ops/langyou-locations.inc`，保留 `/api/transfers/` 的分块大小配置。脚本和样式的查询版本在启动时计算，更新这些文件后需要重启网站服务。
- 大厅在线人数旁显示最近的往返时间，语音转发在高延迟时降码率并在恢复后回升。正常通话仍启用降噪与音量门槛。

### 迁移、备份与恢复

1. 首次部署前暂停写入并备份数据和附件目录。首次打开空库时，程序在同一事务中导入用户、帖子、投稿、验证码和公告。缺少用户记录时才会尝试沿用原管理员配置。原始 JSON 不会被覆盖。迁移后请勿再使用旧脚本修改 JSON。
2. 服务启动及每小时检查当天的数据库快照，按 UTC 日期写入 `DATA_DIR/backups`，校验后保留最近 7 个日期。每小时清理超过 24 小时的临时上传文件。数据库快照不含附件。每天首次检查及服务启动时在服务器临时目录恢复快照、执行完整性检查和回滚写入测试，验证后删除临时副本。备份仅保存在服务器。
3. 恢复时先停服务，保留当前数据库及配套的 WAL 和 SHM 文件。将经过校验的快照放入空目录，使用文件名 `archive.sqlite`，恢复对应附件和原服务账号权限。先在隔离环境核对管理员、帖子、投稿和审核状态，再切换目录。回滚到 JSON 版前要另行保留迁移后的新增数据。
4. 反向代理对 `/api/lobby/events` 关闭缓冲，对 `/api/lobby/audio` 启用 HTTP/1.1 WebSocket Upgrade 并保留 Host。试玩域名使用优先级高于静态扩展名的 `location ^~ /review/` 代理至应用，保留 Host，去除 Cookie 和 Authorization，关闭访问日志和缓存。预览链接有效 10 分钟，处理审核后失效。仅在隔离域名上提供预览。
5. 按磁盘可用空间管理，不启用个人配额。每笔上传预留请求体、解压所需空间及 512 MiB 余量。管理页显示运行期指标，操作记录最多保留最近 2000 条。连接数和请求计数随服务重启清零。每 5 分钟记录进程内存、CPU、磁盘余量、P95、服务错误和拒绝数，保留 7 天，管理统计接口返回最近 288 个采样点。
6. 在 `website` 下执行 `npm run test:all`，测试使用临时数据。帖子接口支持 `/api/posts?limit=6&offset=0&q=关键词`，列表不含正文，详情使用 `/api/posts/:id`。不带参数时保留旧版完整列表。

### 中国大陆云服务器部署注意

若源站位于中国大陆 ECS 且域名未完成 ICP 备案，运营商会在网络层拦截入站 80/443（80 返回备案拦截页，443 重置 TLS 连接，导致 Cloudflare 报 525）。可选处理方案：

1. **Cloudflare Tunnel（推荐）**：由服务器主动建立出站隧道，无需暴露入站 80/443。在 Cloudflare Zero Trust 创建 Tunnel，将 token 配置给 `cloudflared`，域名 CNAME 指向 `<tunnel-id>.cfargotunnel.com`。
2. **境外服务器或已备案域名**：直接按常规 Nginx + Node 方案监听 80/443。
3. **完成 ICP 备案**：备案通过后正常启用 80/443 入站服务。

## 隐私说明

站点不公开展示真实姓名、手机号、住址等个人信息；管理员与注册用户的邮箱仅用于发送验证码和找回密码，不会在公开页面暴露。上传作品包前请自行清理本地绝对路径、测试密钥与个人隐私数据；`storage/` 与 `.env` 默认不纳入版本控制。
