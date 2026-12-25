# 赛博安全学院 · Cyber Academy

<!-- archive-nav -->
[总目录](../../README.md)　[网页应用](../README.md)　[学习与阅读](https://langyousaikyo.top/?category=apps&section=%E5%AD%A6%E4%B9%A0%E4%B8%8E%E9%98%85%E8%AF%BB#works)　[作品页](https://langyousaikyo.top/#work/cyberAcademy)　[在线体验](https://play.langyousaikyo.top/cyberAcademy/)

**本地入口**　`node server.js --no-lab`
<!-- /archive-nav -->

一款面向**零基础学习者到进阶安全从业者**的完整网络安全训练营：串联课本式课程（13 门 × 5 章 = 65 章）、示例教学（13 个 demo）、10 关实战战役（其中 L1–L7 各含 1 个扩展场景）、20 个独立挑战、真实本地靶场（5 类漏洞）、8 个真实 CLI 工具链以及 15 章小型教材与 4 份附录。不局限于模拟网页，真实端口扫描器、抓包分析、命令行工具与练习素材一应俱全。

## 快速开始

### 一键启动（Windows 推荐）

```powershell
.\start.ps1     # 或双击 start.bat
# 自动执行：生成练习素材 → 启动游戏与本地靶场 → 打开浏览器
```

### 手动启动

```bash
node server.js
# 游戏：http://localhost:8080   靶场：http://127.0.0.1:8090

node server.js --no-lab          # 只启动静态站（游戏退回模拟模式）
PORT=9000 node server.js         # 自定义端口（HOST 同理，默认仅绑定 127.0.0.1）
node lab/lab.js                  # 仅启动本地靶场
```

### 纯网页体验

直接双击 `index.html` 即可离线运行纯前端版本（零依赖，不含真实靶场）。

> 注意：`file://` 页面的 Origin 为 `null`，本地靶场会拒绝其调用**命令注入 / 文件读取**等危险端点（安全边界）。如需使用 `lab exec` / `lab read`，请通过 `http://localhost:8080` 访问游戏。

## 学习路线

```text
1. 学原理     course 1~13   13 门课 × 5 章 = 65 章课本（每章：原理 → 示例 → 输出 → 练习）
2. 看示例     demo <主题>    13 个教学演示（先看步骤，再动手复现）
3. 打关卡     L0~L9         10 关实战，其中 L1~L7 各含 1 个扩展任务场景（scenario）
4. 做挑战     challenge     20 个独立挑战（密码 / 逆向 / 取证 / 日志 / 流量 / 钓鱼 / OSINT / AI 注入等）
5. 上靶场     lab / browser 真实本地靶场：SQLite 注入 / 命令注入 RCE / 越权 / 路径穿越 / 反射 XSS
6. 用真工具   tools/*.js    在真实终端运行扫描器、爆破器与抓包工具（配合 practice/ 素材）
7. 查教材     docs          15 章安全手册 + 4 份附录 + 40 条术语表（docs term <词>）
8. 复盘巩固   review        查看学习进度，生成复习清单并轮换测验
```

## 十关战役

L1–L7 每关均附带 1 个独立扩展场景（通过 `scenario` 切换）：

| 关卡 | 主题 | 主线任务 | 扩展场景（`scenario`） |
| --- | --- | --- | --- |
| L0 | 新兵训练营 | 终端基础 / 扫描 / 连接 | — |
| L1 | 网络侦察 | 端口扫描与 Banner 识别定位后门 | 档案服务器深挖 |
| L2 | 密码破译 | Base64 → ROT13 → 维吉尼亚 | XOR 密文 |
| L3 | Web 渗透 | SQLi + XSS（真实靶场可鼠标操作） | 配置泄露 |
| L4 | 逆向工程 | 汇编分析与 Patch 绕过 | 第二道锁（`strings` 提取明文） |
| L5 | 数字取证 | 文件魔数 / `strings` / 隐写分析 | GPS 情报（EXIF） |
| L6 | 终极渗透 | 侦察 → SQLi → 爆破 → SSH → 获取 Flag | root 权限（shadow 爆破） |
| L7 | 应急响应 | 日志分析 → 定位后门 → 隔离处置 | 同源排查（威胁狩猎） |
| L8 | 恶意文件分析 | PE 样本静态分析 → 解码载荷 | — |
| L9 | AI 安全 | 提示注入诱导模型泄露机密 | — |

- 主线任务描述只交代目标、不剧透解法（由自动化测试保证）。
- `hint` 提供 3 级渐进提示（思路 → 方向 → 答案，高等级扣除 XP）；主线与扩展场景的提示进度相互独立。
- 右上角常驻任务面板实时展示当前场景目标，可通过 `panel on|off` 切换。

## 二十个独立挑战

弱口令攻坚 / 凯撒连环 / XOR 之秘 / 十六进制猎手 / 魔数侦探 / 日志追凶 / 漏洞猎人 / 彩虹之下（SHA256） / 命令注入实战（需靶场） / 任意文件读取（需靶场） / 编码多米诺 / 哈希三连 / 端口侦探 / 代码审计二 / **流量分析（pcap 面板）** / 日志分析二 / **钓鱼甄别（邮箱 GUI）** / **AI 提示注入** / **OSINT 情报拼图** / **WiFi 握手包爆破**。

使用 `board` 查看本机最佳用时与错误数排行榜，使用 `mistakes` 查看错题本。

## 真实工具链与练习素材

以下命令可在你的真实终端中直接运行：

```bash
node tools/scanlab.js 127.0.0.1 --ports 1-1000    # 真实 TCP 端口扫描
node tools/bannerlab.js 127.0.0.1 1337            # 真实 Banner 抓取
node tools/hashlab.js sha256 password             # 真实哈希计算（md5/sha1/sha256/sha512）
node tools/cracklab.js <哈希>                     # 真实字典爆破（rockyou-mini）
node tools/hexlab.js practice/crackme.bin         # 真实 hexdump
node tools/stringslab.js practice/usb.dd          # 真实 strings
node tools/httplab.js login <url> "admin'--" x    # 真实 HTTP 注入客户端
node tools/pcapgen.js practice/login.pcap hunter2 # 生成真实 pcap（Wireshark 可打开）
node make-practice.js                             # 生成全部练习素材
```

- **练习素材（`practice/`）**：`crackme.bin`（ELF）、`usb.dd`（磁盘镜像）、`login.pcap`（可用 Wireshark 打开定位明文密码）、`phishing.eml` 与 `normal.eml`（钓鱼/正常邮件对比）、`auth.log` / `web.log`（日志）；弱密码字典生成至 `tools/rockyou-mini.txt`。
- **真实浏览器模式**：靶场在线时输入 `browser`，可在游戏内打开真实靶场浏览器窗口，用鼠标点击登录框并手工输入 SQL 注入载荷。

## 靶场安全边界

本地靶场的 5 类漏洞（SQL 注入 / XSS 反射 / 命令注入 RCE / IDOR 越权 / 路径穿越）全部保持真实可利用，同时严格限制在本机沙箱内：

| 安全边界 | 说明 |
| --- | --- |
| 仅绑定 `127.0.0.1` | 静态站与靶场所有服务均不监听局域网或公网 |
| 静态站白名单 | 仅对外提供 `index.html` / `css/` / `js/`；靶场机密、源码、测试、练习素材均返回 404 |
| 路径穿越沙箱 | `/api/read` 仍允许 `../../server.js` 逃出 `lab-files`，但无法读取项目目录之外的系统文件 |
| 命令注入限额 | 真实执行，但限制 3 秒超时、64 KB 输出上限、4 并发上限；超时终止整棵进程树，不留孤儿进程 |
| 跨站防护 | 危险端点（ping / read / ssh / banner / scan）仅接受本机 Origin；`curl`、工具与靶场自身页面不受影响 |
| 请求体上限 | 超过 64 KB 返回 413；畸形请求目标返回 400，避免拖垮同进程运行的游戏与靶场 |
| TCP 上限 | 后门 / SSH 服务限制单行缓冲 8 KB 与 30 秒空闲超时，防止内存膨胀和连接悬挂 |

> 修复要点（教学内容）：参数化查询、输出转义、禁止拼接 shell、路径规范化与目录白名单、服务端鉴权。

## 命令速查

| 分类 | 命令 |
| --- | --- |
| 流程 | `start` `resume` `next` `save` `reset` `clear` |
| 状态 | `help` `mission` `status` `levels` `map` `hint` `learn` |
| 学习 | `course <n> <章>` `quiz <n>` `review` `demo <主题>` `docs <章>` `docs term <词>` `docs search <词>` `guide` |
| 挑战 | `challenge <n>` `submit <flag或答案>` `ai <内容>` `board`（排行榜） `mistakes`（错题本） |
| 任务 | `scenario <编号\|main>`（扩展场景） |
| 靶场 | `lab` `lab get <文件>` `lab exec <命令>` `lab read <路径>` `lab open` `browser` `browser close` |
| 界面 | `theme <名称>` `panel on\|off` `sound on\|off` `export`（学习报告） |
| 文件 | `ls` `cat <文件>` `file <文件>` `strings <文件>` `tail <文件>` `hexdump <文件>` |
| 密码 | `b64 -d\|-e` `rot13` `caesar -s <位移>` `vig -e\|-d -k <密钥>` `xor -k <密钥>` `md5` `sha256` `crack <哈希>` |
| 工具 | `tools`（工具列表） `tools <命令>`（工具手册） |
| 其它 | `credits` |

- `review` 支持子命令：`review` 查看进度，`review <关键词>` 筛选课程标题，`review pending` 仅显示未完成测验，`review plan` 生成本轮复习清单，`review next` 在清单内轮换并打开测验。
- 支持 Tab 补全命令与文件名；`help <关键词>` 可按关键词检索。各关卡还提供专属命令（如 `scan` / `login` / `quarantine` / `ask`），输入 `help` 查看当前关卡可用命令。

## 界面与学习辅助

- `theme`：6 套界面配色（绿光 / 琥珀 / 海蓝 / 白底 / 紫罗兰 / 矩阵雨）。
- `panel`：开关右上角任务面板，实时展示当前场景目标。
- `docs`：15 章安全手册 + 4 份附录（命令 / 端口 / 魔数 / 术语速查），支持 `docs term <词>` 查术语。
- `tools <命令>`：14 个工具的实操手册（用法、示例与预期输出）。
- **激励与防刷分**：内置 25 个成就、XP 与等级体系、自动存档（记录关卡、场景与提示进度，可通过 `resume` 续玩）；测验每题仅首次计分，`hint` 高等级提示扣 XP 且用满后不重复扣分。

## 测试与验证

项目包含 8 套零依赖自动化测试，共 371 项断言，无需外网（仅连接本机临时端口）：

```bash
# 仓库根目录一键运行全部 8 套测试
npm test -- cyberAcademy

# 本目录逐个运行
node test/smoke.js               # 82 项：密码学 / 课程 / 挑战 / 场景 / 教材 / 主题 / 示例与实现一致性
node test/playthrough.js         # 146 项：10 关 + 扩展场景 + 20 挑战 + 全部命令 + 存档
node test/lab-test.js            # 46 项：真实靶场 5 类漏洞 + MiniSQL 降级引擎
node test/lab-game-test.js       # 25 项：游戏与靶场端到端联调
node test/lab-security-test.js   # 24 项：靶场安全边界（沙箱 / 跨站 / 超时 / 并发 / 孤儿进程）
node test/audit.js               # 16 项：文档与教学完整性审计
node test/server-test.js         # 14 项：静态服务器安全（目录穿越 / 白名单）
node test/tools-test.js          # 18 项：真实 CLI 工具链与参数错误处理

# 本目录一次跑完（bash）
for f in audit lab-game-test lab-security-test lab-test playthrough server-test smoke tools-test; do node test/$f.js || exit 1; done
```

## 项目结构

```text
cyberAcademy/
├── index.html                 前端入口
├── server.js                  本地静态站与靶场启动入口
├── make-practice.js           练习素材生成器
├── start.ps1 / start.bat / server-run.ps1
├── css/
│   └── style.css              6 套主题、任务面板与 GUI 样式
├── js/
│   ├── crypto.js / core.js / tools.js / main.js
│   ├── course.js              13 门课 × 5 章 + 课后测验
│   ├── challenges.js          20 个独立挑战 + GUI（pcap / 邮箱）
│   ├── demo.js                13 个示例教学
│   ├── docs.js                知识手册与术语表
│   ├── lab.js                 靶场客户端与真实浏览器面板
│   └── levels/                level0.js ~ level9.js（10 关与扩展场景）
├── lab/
│   ├── lab.js                 真实本地靶场（SQLite / HTTP / TCP / 5 类漏洞与安全边界）
│   └── lab-files/             靶场静态与练习文件
├── tools/                     8 个真实 CLI 工具脚本 + rockyou-mini.txt
├── practice/                  真实练习素材（pcap / eml / 日志 / 二进制）
├── docs/
│   └── 评审与优化报告.md      历史评审记录
└── test/                      8 套自动化测试（371 项断言）
```

## 免责声明

所有靶机与目标均为本地虚构，仅用于安全学习与实验。现实环境中请仅对**获得明确授权的系统**开展测试。靶场默认仅绑定 `127.0.0.1`，切勿暴露至公网。

> 技术本身没有善恶，选择的人才有。—— 学院院长
