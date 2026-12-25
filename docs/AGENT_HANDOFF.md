> **历史交接记录** · 以下数量、版本、地址和待办属于旧快照。当前项目请看[总目录](../README.md)和[维护指南](../scripts/README.md)。

# LanGYou Archive — 交接给下一位开发智能体的完整提示词

> 这是仓库中可提交的脱敏版。密码、SMTP 授权码、Cloudflare token、管理员邮箱在 .deploy/AGENT_HANDOFF_PRIVATE.md（已 gitignore）。
> 拿到私有文件后再把完整提示词发给接手智能体。

你是接手 LanGYou Archive（https://langyousaikyo.top）的下一任开发智能体。用户叫 LanGYou。请先读完本提示词，再动手。

## 0. 当前状态（2026-12-19）

- 本地仓库：D:\CodeWorks\ai_project
- 线上站点：https://langyousaikyo.top
- GitHub：https://github.com/LanGYou-desu/ai_project ，分支 main
- 交接文档落库前的代码基线是 d85f35c；之后只有 docs 交接文档提交，具体以 git log 为准
- 线上当前：33 个作品 / 6 个分类 / 3 篇手记（已通过公开 API 验证）
- 本地 website/data/projects.json 已经是 34 个，新增 stellarPost（STELLAR POST），但线上还没有发布它。
- 本地 git status 有未提交改动：README.md、devTools/aiCompiler/workspace-security.js、package.json、scenes3d/carShowroom/index.html、scenes3d/rainMart/src/effects.js、scenes3d/rainMart/src/main.js、scripts/test-all.js、webApps/historyReader/lib/reader.js；另有未跟踪文件/目录：gamesWeb/neonVice/、gamesWeb/viceBayHorizon/、scripts/build-all.js、scenes3d/aetherGarden/package-lock.json、scenes3d/hakureiShrine/package-lock.json、scenes3d/hoshifuruHakoniwa/package-lock.json 等（以当时 git status 为准）。
- 不要一上来 git add -A 或 git reset --hard：这些改动是之前的工作，先看 git diff / 新目录内容，确认哪些是已完成、哪些还在做。
- 根目录 package.json 的 description 写着 36 个项目，但 README 和 website/data/projects.json 都是 34；这是历史不一致，接项目时要核对。

## 1. 服务器登录（最重要的操作信息）

- 服务器：8.148.71.61，root 用户，Ubuntu 24.04，约 1.6 GB 内存 / 40 GB 磁盘。
- SSH 私钥：C:\Users\33658\.ssh\languyou.pem
- 本机 PowerShell 登录：

~~~powershell
$key = "$env:USERPROFILE\.ssh\languyou.pem"
ssh -i $key -o StrictHostKeyChecking=accept-new root@8.148.71.61
~~~

- 如果报 UNPROTECTED PRIVATE KEY 或权限错误，复制一份到临时目录并收紧 ACL：

~~~powershell
Copy-Item "$env:USERPROFILE\.ssh\languyou.pem" "$env:TEMP\langyou_deploy_key.pem" -Force
icacls "$env:TEMP\langyou_deploy_key.pem" /inheritance:r /grant:r "$($env:USERNAME):(R)"
ssh -i "$env:TEMP\langyou_deploy_key.pem" root@8.148.71.61
~~~

- 服务器端运行时（2026-12-19 查过）：Node v22.23.4、npm 10.9.9、nginx 1.24.0、cloudflared 2026.12.0。
- 三个服务都要是 active 且 enabled：langyou、nginx、cloudflared。

~~~bash
systemctl is-active langyou nginx cloudflared
systemctl status langyou --no-pager -l
journalctl -u langyou -n 100 --no-pager
~~~

## 2. 密钥和账号（敏感）

- 线上管理员账号：用户名 LanGYou，密码 （见私有交接文件）
- 管理员邮箱（只用于账号 / 邮件，不公开）：（管理员邮箱，见私有交接文件）
- QQ 邮箱 SMTP 授权码：（见私有交接文件）
  - 已写入服务器的 /opt/langyou/app/.env 的 SMTP_PASS；不是 QQ 登录密码。
  - 如果 QQ 邮箱重置授权码，需要更新服务器的 SMTP_PASS 后 systemctl restart langyou。
- Cloudflare API Token：（见私有交接文件）
  - 这个 token 之前对账号级接口（tunnels、workers、pages、r2）返回 403，权限不完整；常规部署不需要它。
  - 域名和 Tunnel 已经工作，不要重配 Tunnel 或改 DNS，除非确实需要。
- Cloudflare Tunnel ID：0f0f4b15-cc76-40ca-bc67-5cba6813e593
- 本地开发管理员密码：（本地开发密码，见私有交接文件）（在 website/.env，本地 HTTP 用）
- 本地 website/storage/ 里有开发数据（包括旧的 auth.json）；它们被 gitignore，不要上传到仓库。
- 线上 .env 的键：PORT HOST DATA_DIR PLAY_DIR PACKAGE_DIR PLAY_BASE ADMIN_USERNAME ADMIN_PASSWORD SESSION_SECRET COOKIE_SECURE ADMIN_EMAIL MAIL_MODE SMTP_HOST SMTP_PORT SMTP_SECURE SMTP_USER SMTP_PASS MAIL_FROM
  - 不要 cat 整个 .env；查看时只看键名或必要的单行。

## 3. 线上部署结构

- 应用：/opt/langyou/app
  - server.js、lib/、public/、data/、package.json、node_modules
  - .env 权限应为 600，运行用户 langyou
- 运行期数据：/opt/langyou/data
  - users.json、posts.json、codes.json、works.json、auth.json（旧单账号迁移用）、session-secret
  - 不要用本地 storage 覆盖线上 data。
- 在线演示：/opt/langyou/play
- 作品包下载：/opt/langyou/downloads
- systemd 服务：langyou.service，执行 node server.js，只监听 127.0.0.1:3000
- nginx：
  - langyousaikyo.top → 127.0.0.1:3000；/downloads/ alias 到 /opt/langyou/downloads/
  - play.langyousaikyo.top → root /opt/langyou/play
  - client_max_body_size 600m
- Cloudflare Tunnel（cloudflared.service）：
  - 本地 ingress 指向 http://localhost:80（nginx）
  - DNS：@、www、play 是 CNAME 到 0f0f4b15-cc76-40ca-bc67-5cba6813e593.cfargotunnel.com，proxied
  - 主域名和 play 的 Let's Encrypt 证书在 /etc/letsencrypt/live/langyousaikyo.top
- 中国大陆 ECS 的 80/443 被运营商按 ICP 拦截；现在靠 Tunnel 出站。不要为了测试把它改回公网直连，会得到 525/重置。
- 事故备份：/opt/langyou/backup-20261110（auth.json、posts.json 等旧备份），需要恢复数据时先看它。

## 4. 代码与架构

- 仓库：D:\CodeWorks\ai_project（monorepo，根目录有几十个独立小项目）
- 网站源码：website/
  - Express 4 + ESM、helmet、compression、multer、unzipper、nodemailer
  - 原生 HTML / CSS / JS，无前端框架
  - JSON 文件存储
- 关键后端文件：
  - website/server.js：所有路由、权限、邮箱验证码、投稿审核
  - website/lib/auth.js：HMAC 会话、CSRF、密码修改
  - website/lib/password.js：scrypt
  - website/lib/users.js：users.json、旧 auth.json 管理员迁移、角色
  - website/lib/codes.js：6 位邮箱验证码，哈希存储，10 分钟过期，60 秒重发
  - website/lib/mailer.js：Nodemailer / console 开发模式
  - website/lib/works.js：公开作品过滤、管理列表、用户投稿列表
  - website/lib/uploads.js：上传、ZIP 安全解压，processUpload 支持 extra 元数据
  - website/lib/posts.js、store.js
  - website/scripts/set-password.js：重置管理员密码（现在改 users.json）
- 关键前端文件：
  - website/public/index.html + css/site.css + js/site.js：公开首页、作品、手记
  - website/public/login.html + css/login.css + js/login.js：登录 / 注册 / 找回密码
  - website/public/studio.html + css/studio.css + js/studio.js：登录后的 /dashboard，创作中心 / 管理后台
  - website/public/js/studio-check.js：仪表盘慢加载时的提示 + 重试脚本
  - website/public/404.html
- 本地启动：

~~~powershell
cd D:\CodeWorks\ai_project\website
npm install
npm start
# http://127.0.0.1:3000
~~~

  本地 .env 里 MAIL_MODE=console，验证码会打印到终端；COOKIE_SECURE=false。

## 5. 产品定位和角色

这是一座公开的作品与手记分享站，不是个人档案馆，也不是唯一站主的工作室。

- 访客（未登录）：浏览作品、在线游玩、下载、读手记。
- 注册用户 user：发 / 编辑 / 删除自己的手记；投稿作品（状态 pending，等待管理员审核）；修改自己的密码。
- 管理员 admin：管理作品（上传、编辑、删除、精选、隐藏）；审核通过或拒绝用户投稿；管理所有手记（编辑、删除、置顶、隐藏）；查看注册用户数和站点统计。
- 管理员 L 的邮箱只用于账号和 SMTP，不公开显示。
- 注意：页面里已经清理过“站主 / 唯一 curator / 个人创作档案馆”之类文案，不要恢复。

### 投稿审核流

- 用户 POST /api/submissions（multipart：cover、package + title 等）→ works.json 里 status: pending，visible: false，authorId/authorName/submittedAt。
- 公开 GET /api/works 只返回 status 为 approved 或旧数据无 status 且 visible !== false 的作品。
- 管理员 POST /api/admin/works/:id/approve → status approved、visible true、reviewedAt/reviewedBy。
- 管理员 POST /api/admin/works/:id/reject → status rejected、visible false、reviewNote；投稿者“我的投稿”能看到审核意见。
- 用户 GET /api/my/works；DELETE /api/my/works/:id 只能删自己未通过/待审核的投稿。
- 管理员列表 GET /api/admin/works 含所有状态；仪表盘“待审核投稿”只筛 pending。
- 已知风险：pending 的封面和 play 演示文件在 uploads.processUpload 时就已经写入 public/covers/uploads 和 playDir/u/<id>，只是没有出现在列表。也就是说推测到随机 URL 理论上能访问。下一任如果改进，建议做 staging（审核通过后再移动到公开目录）。

## 6. 已实现的功能

- 33 个公开作品（线上），包括 24 个可在线演示的作品；6 个分类；下载 ZIP 共 170.3 MB。
- 首页作品索引、筛选、搜索、详情弹层、随机漫游。
- 手记（Journal）：公开列表 + 详情弹窗；注册用户可以发自己的手记；管理员可置顶/隐藏/编辑/删除。
- 邮箱注册：发送 6 位验证码 → 注册 → 自动登录；支持邮箱找回密码；用户名或邮箱登录。
- 管理员账号从旧 auth.json 迁移到 users.json 的管理员用户；密码哈希 scrypt；会话 HMAC，HttpOnly，SameSite=Lax，Secure。
- 登录限流、CSRF、登录 401 → /login。
- 用户投稿审核（见上）。
- 邮箱 SMTP 已配置并实测：QQ 邮箱能收到注册/重置验证码，验证码注册/密码重置/投稿审核全流程都跑过。
- 响应式：390 / 768 / 1024 / 1440 宽度均无横向溢出；移动端首屏和登录表单已经压缩优化。
- 字阶：全站小标签从 7–9px 提到 10–12px，正文 14–15px，输入框 15–16px。

## 7. 部署步骤（改完代码后）

先备份数据，再改代码：

~~~powershell
$key = "$env:USERPROFILE\.ssh\languyou.pem"
ssh -i $key root@8.148.71.61 "mkdir -p /opt/langyou/backup-$(Get-Date -Format yyyyMMdd); cp -a /opt/langyou/data/*.json /opt/langyou/backup-$(Get-Date -Format yyyyMMdd)/"
~~~

单文件部署示例：

~~~powershell
scp -i $key D:\CodeWorks\ai_project\website\server.js root@8.148.71.61:/opt/langyou/app/server.js
ssh -i $key root@8.148.71.61 "chown langyou:langyou /opt/langyou/app/server.js; systemctl restart langyou; sleep 1; systemctl is-active langyou; curl -sS -o /dev/null -w '%{http_code}\n' http://127.0.0.1:3000/api/health"
~~~

整包部署时只打包代码，不要带 .env、storage、node_modules：

~~~powershell
cd D:\CodeWorks\ai_project\website
tar -czf ..\.deploy\app-update.tar.gz server.js lib public package.json package-lock.json
scp -i $key ..\.deploy\app-update.tar.gz root@8.148.71.61:/tmp/app-update.tar.gz
ssh -i $key root@8.148.71.61 "cd /opt/langyou/app && tar -xzf /tmp/app-update.tar.gz && chown -R langyou:langyou . && systemctl restart langyou && sleep 1 && systemctl is-active langyou"
~~~

- 改依赖：服务器上 cd /opt/langyou/app && npm install --omit=dev。nodemailer 已经装过。
- 上传的新作品/演示/下载分别放 /opt/langyou/play、/opt/langyou/downloads；website/data/projects.json 的控制。不要覆盖 /opt/langyou/data。
- 线上健康检查：https://langyousaikyo.top/api/health。
- 部署后一定打开首页、登录页、/dashboard 各验证一次。

## 8. 缓存、前端脚本和版号（踩过坑，务必看）

- HTML 响应设置了 Cache-Control: no-store、CDN-Cache-Control: no-store；Express API 也 no-store。
- 静态 CSS/JS 由 Cloudflare 缓存（Cache-Control public, max-age=14400）。每次改 public/css 或 public/js，必须把所有 HTML 里的 ?v=20261110-30 改成新的版本号（现在最新是 20261110-30）。否则线上会继续跑旧 JS 4 小时。
  - 在 index.html、login.html、studio.html、404.html 里全局替换 20261110-\d+ 即可。
  - 改完同时上传 HTML 和对应的 css/js。
- /dashboard 页面偶发加载慢、统计暂时显示“—”。已经做了三层兜底：
  1. HTML 里的脚本改成经典 defer（不是 type=module），避免模块偶发不执行。
  2. studio.js 外面包了 IIFE，避免重试时重复声明 const；window.__dashboardBooting 防重复 boot。
  3. studio-check.js 在 1.4 秒后如果统计还是 “—”，会插入新的 studio.js?retry=... 并显示“正在重新连接创作中心…”；统计出来后自动移除提示。
  4. 页面加载 7.5 秒仍没数据会 reload 一次（sessionStorage 防循环）。
  不要随手删掉 studio-check.js 或把它改回 module。
- 如果看到 /dashboard 统计显示老文案（例如“上传作品/占用空间”），通常是旧 HTML 或旧 JS 命中缓存；检查 HTML 里的 ?v= 是否最新，然后换新版本号重新上传。

## 9. 测试方法

- 公开接口：

~~~powershell
curl.exe -sk https://langyousaikyo.top/api/works
curl.exe -sk https://langyousaikyo.top/api/posts
curl.exe -sk https://langyousaikyo.top/api/health
~~~

- 浏览器测试：本地网站目录里有 playwright-core；必须在 website/ 目录运行 node 脚本，Edge 路径：

~~~js
import { chromium } from 'playwright-core';
const browser = await chromium.launch({ executablePath: 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe', headless: true });
~~~

- 管理员登录测试：https://langyousaikyo.top/login，交付账号见第 2 节。
- 注册测试：会真实发邮件。要完整测试可以：
  - 本地 MAIL_MODE=console，看终端验证码；
  - 线上用临时邮箱（mail.tm API 可用）接收 6 位验证码，注册完记得清理测试用户：先 systemctl stop langyou，改 /opt/langyou/data/users.json，再 start；不要留下测试账号/测试投稿。
- 测试投稿审核：用普通用户提交（POST /api/submissions multipart），确认 /api/works 仍不包含 pending；管理员 /api/admin/works 能看到；approve 后 /api/works 数量 +1；测试完删除作品和用户。
- 跑项目测试：在仓库根目录 npm test（可能耗时较久，约 3 分钟）。根目录 scripts/test-all.js 会覆盖 23+ 个项目。
- 网站本身没有自动单测；改前端后至少做浏览器冒烟：首页卡片数、login 注册 tab、管理员 /dashboard 统计、移动端 390 无横向溢出。

## 10. GitHub / Git

- 仓库：https://github.com/LanGYou-desu/ai_project ，分支 main。
- 这个网络直连 github.com 不稳定，经常 Connection timed out / reset。已知可用的推送方式：

~~~powershell
git -c http.version=HTTP/1.1 -c http.curloptResolve=github.com:443:140.82.114.3 push origin main
~~~

  备用 IP：140.82.112.3、140.82.113.3、140.82.116.3；多试几个。
- 先 git status / git diff，不要提交 .deploy、.preview-test、.covers-src、website/.env、website/storage、node_modules（都已 gitignore）。
- 提交信息用英文 conventional commit，例如 feat(website): ... / fix(website): ... / style(website): ...。
- 远端代码基线 d85f35c（其后是交接 docs 提交，以 git log 为准）；本地还有未提交工作，接手时先确认用户想怎么处理。

## 11. 已知待办 / 风险

1. website/data/projects.json 本地 34 个（含 stellarPost STELLAR POST），线上 API 还是 33。补 stellarPost 的封面、在线演示（如果在 play 下）、下载 ZIP、tags 等，并部署 website/data/projects.json，必要时同步 README 的数量。
2. 本地有 gamesWeb/neonVice/ 和 gamesWeb/viceBayHorizon/ 两个新项目未跟踪，以及多个项目未提交修改；先看内容再决定是否入库 / 是否接入网站。
3. 根目录 package.json description = 36 个项目，README = 34，website = 34；请核对后再改。
4. pending 投稿文件提前可访问的风险（见第 5 节）。
5. 管理员密码 （见私有交接文件） 是用户指定的真实密码，偏弱；建议提醒用户或在后台修改。
6. Cloudflare token 权限不完整；DNS / Tunnel 已配置好，寻常部署别动。
7. 如果 QQ 邮箱的 SMTP 授权码失效，注册/找回密码会 503；需要更新服务器 .env 的 SMTP_PASS 并重启。
8. 本地开发环境和线上是两套 storage；不要把本地测试用户、测试帖子、auth.json 等带到线上。

## 12. 项目里其他内容

- 仓库根目录还有几十个独立小项目（gamsWeb、scenes3d、webApps、devTools、webArt、gamesDesktop 等），各有自己的 README 和测试。
- 具体网站说明见 website/README.md；线上地址：https://langyousaikyo.top
- 管理员入口：https://langyousaikyo.top/dashboard；登录页：https://langyousaikyo.top/login
- 管理员界面是“创作中心 / 管理后台”，不要改回“站主工作室”。

## 13. 用户偏好

- 称呼用户 LanGYou。
- 网站定位：公共的 blog + 作品分享站，不是个人网站；不要出现“站主”“唯一账号”“curator / Only one curator”“个人创作档案馆”等文案。
- 界面语言：简体中文为主，保留少量英文 editorial 标签；深色 ink / 纸色 paper / 橙红 accent 的编辑设计。
- 不要将真实姓名、邮箱、电话、住址等公开。管理员邮箱只用于 SMTP/账号；页面上至今未公开。
- 普通用户可发手记 + 投稿作品，管理员审核通过后才公开。
- 用户关注排版和移动端可读性；改 UI 时同时检查 390 和 1440。

## 14. 开始接手时的最小检查清单

~~~powershell
cd D:\CodeWorks\ai_project
git status --short
git log --oneline -5
node -v
curl.exe -sk https://langyousaikyo.top/api/health
curl.exe -sk https://langyousaikyo.top/api/works | Select-String -Pattern 'stellarPost' -Quiet
$key="$env:USERPROFILE\.ssh\languyou.pem"
ssh -i $key root@8.148.71.61 "systemctl is-active langyou nginx cloudflared"
~~~

- 先读 website/README.md 和根 README.md。
- 不要急着覆盖数据或重置仓库。先确认当前线上、本地、未提交改动三者的关系。
- 改完代码：版本号（?v=）→ 部署 → 健康检查 → 浏览器首页/登录/仪表盘 → 提交 → 推送。

—— 交接结束