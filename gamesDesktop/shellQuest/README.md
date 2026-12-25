# REAL SHELL QUEST · 真实文件历险

<!-- archive-nav -->
[总目录](../../README.md)　[桌面游戏](../README.md)　[编程与终端](https://langyousaikyo.top/?category=desktop&section=%E7%BC%96%E7%A8%8B%E4%B8%8E%E7%BB%88%E7%AB%AF#works)　[作品页](https://langyousaikyo.top/#work/shellQuest)

**本地入口**　`node server.js`
<!-- /archive-nav -->

一款在真实磁盘沙盒目录中展开的命令行考古解谜冒险（代号 `ARCHIVE-7`）。游戏会在项目下生成包含 57 个真实文件（含 tar 归档内 3 个条目，共 60 个内容单元）的 `world/` 沙盒，玩家在内置终端里使用 `ls`、`cat`、`grep`、`find`、`base64`、`untar` 等命令逐层破译 3 幕共 13 道口令，唤醒自我封存的 ECHO 核心。

- **类型**：命令行考古解谜（单机 · 真实磁盘沙盒）
- **技术栈**：Node.js（零第三方依赖）+ 原生 HTML/CSS/JS
- **单局时长**：约 40–60 分钟（3 幕 · 13 个口令），同种子下世界完全确定可复现

## 核心特性与玩法

- **确定性真实世界**：`lib/worldgen.js` 先写入同级临时 staging 目录，再原子替换目标目录 `world/`，同步产出不含时间戳的 `世界清单.json`，同种子重复生成完全一致；启动时若清单版本、种子或文件缺失会自动重建。
- **三幕递进式解谜**：

| 幕次 | 区域 | 主题 | 主要谜题手法 |
| --- | --- | --- | --- |
| 第 1 幕 | 门房大厅 | 寻找入口 | 藏头诗、登记表推理、Base64、日志 `grep`、种子文件 |
| 第 2 幕 | 数据迷宫 | 深入地下 | ROT13、十六进制（`unhex`）、`untar` 解压 + 凯撒移位、`grep -n`、碎片拼接 |
| 第 3 幕 | 核心室 | 唤醒核心 | 四枚碎片按序拼接 + Base64、XOR 解密 |

- **受控真实终端**：内置终端执行白名单命令并真实读取 `world/` 文件，支持最多 8 级管道组合；你也可以直接用系统资源管理器翻看 `world/` 目录。

## 快速开始

### 运行环境要求

- Node.js 18+（零第三方依赖，无需 `npm install`）
- 现代浏览器
- 支持 Windows（提供 `start.bat`），macOS / Linux 可直接执行 `node server.js`

### 启动方式

Windows 一键启动：

```bat
start.bat
```

命令行启动与常用维护命令：

```bash
cd gamesDesktop/shellQuest
node server.js             # 启动于 http://127.0.0.1:8767（自动生成世界并打开浏览器）
node server.js --fresh     # 重新生成世界并重置进度
node lib/worldgen.js       # 仅重新生成世界（支持指定目录与种子；危险目录会被拒绝）
```

### 环境变量

| 变量 | 默认值 | 说明 |
| --- | --- | --- |
| `PORT` | `8767` | 本地监听端口；设为 `0` 由系统分配 |
| `HOST` | `127.0.0.1` | 监听地址；默认仅本机，**切勿随意改为 `0.0.0.0`** |
| `NO_BROWSER` | 未设置 | 设为 `1` 时不自动打开浏览器 |
| `WORLD_DIR` | `./world` | 自定义沙盒世界目录（测试或多实例用） |
| `STATE_FILE` | `./state.json` | 自定义进度存档路径 |
| `PUBLIC_DIR` | `./public` | 静态页面目录 |

## 操作说明与接口

### 内置命令速查

游戏内输入 `help` 可随时查看完整手册，支持最多 8 级管道（如 `cat 档案区/记录13.txt | base64 -d`）。

| 分类 | 命令与别名 | 说明 |
| --- | --- | --- |
| 导航与列举 | `pwd`、`cd`、`ls`（`-l`）、`tree`、`stat`、`file` | 浏览沙盒目录与文件属性；符号链接标为 `@` |
| 查看与检索 | `cat`（别名 `type`）、`head`、`tail`、`find`、`grep`（`-i`/`-n`）、`wc`、`sort`（`-n`）、`strings` | `grep` 按字面搜索防 ReDoS；`find` 支持 `*` 通配 |
| 编解码与工具 | `xxd`（别名 `hex`）、`unhex`、`base64`、`rot13`、`caesar`、`xor`、`echo`、`untar` | 破译密文与解压归档（`untar` 为唯一写入命令） |
| 进度与终端 | `flag <答案>`、`hint`、`history`、`clear` | 提交口令、获取提示、查看最近 200 条历史、清屏 |

### 本地 HTTP API

| 方法 | 路径 | 说明 |
| --- | --- | --- |
| `POST` | `/api/exec` | 执行命令，体为 `{"line":"cat 欢迎.txt"}`，返回 `{output, code, cwd, state}` |
| `GET` | `/api/state` | 查询当前进度、幕次、任务、故事与统计 |
| `POST` | `/api/reset` | 重置进度；附带 `?world=1` 时同步重建世界 |
| `GET` | `/api/manifest` | 返回 `{version, seed, fileCount, diskFileCount}` |

## 安全边界与数据/隐私

- **本地文件读写范围**：
  - 仅操作项目目录下的 `world/`、`世界清单.json` 与 `state.json`（均已加入 `.gitignore`）。
  - 世界生成器拒绝将项目根目录、上级目录、文件系统根目录或符号链接/目录联接作为目标，防止误删源码。
  - 游戏内除 `untar` 外均为只读命令；`untar` 严格校检 tar 头校验和，拒绝绝对路径、盘符、反斜杠、`..`、NUL、Windows 保留设备名及符号链接/设备条目，限制最多 500 个条目与 32MB 总大小，使用 `wx`（`O_EXCL`）独占写入不覆盖已有不同文件，并在写入前后复检 `realpath`。
- **命令与沙盒隔离**：
  - 采用命令白名单且**无 shell 解释**，禁止 `;` `&` `<` `>` 反引号 `$` `(` `)` `{` `}` `=` `%` `:` `\` 与 NUL。
  - `lib/paths.js` 执行词法包含 + 最深已存在祖先 `realpath` 双重检查；`tree` / `find` / `grep` 递归时不跟随符号链接；直接拒绝 `CON` / `NUL` / `COM1` / `LPT1` 等 Windows 保留设备名。
  - 资源上限：单命令超时 5 秒、输出 1MB、文本读 4MB、tar 读 16MB、`xxd` 前 1024 字节、`find`/`tree`/列表/匹配上限分别为 2000/800/5000/5000、命令行上限 10000 字符。
- **HTTP 与网络边界**：
  - 完全离线运行，无需凭证；默认只监听 `127.0.0.1`，不向局域网暴露命令接口。
  - API 校验 `Host`（防 DNS rebinding）与 `Origin`/`Host` 同源（防 CSRF），`POST` 强制 `Content-Type: application/json`，请求体上限 1MB（超限返回 `413`），响应带 `Cache-Control: no-store` 与 `X-Content-Type-Options: nosniff`。
  - *残余风险说明*：硬链接无法通过 `realpath` 识别；`world/` 为本机真实目录，本机有权限的用户可直接修改。程序默认运行在可信本机环境。
- **退出与清理**：在控制台按 `Ctrl+C` 或关闭启动窗口停止服务；运行 `node server.js --fresh` 或删除 `world/`、`世界清单.json`、`state.json` 即可重置，删除整个 `shellQuest/` 目录即彻底清理。

## 目录结构

```text
shellQuest/
├── server.js            # 本地 HTTP 服务：静态页面与 /api/exec 命令执行
├── start.bat            # Windows 一键启动脚本
├── package.json         # 脚本定义（start / worldgen / test）
├── lib/
│   ├── worlddata.js     # 3 幕剧情与 13 道谜题定义
│   ├── worldgen.js      # 确定性世界生成器（原子替换与 tar 打包）
│   ├── commands.js      # 白名单命令引擎（真实读取沙盒）
│   ├── paths.js         # 词法 + realpath 双重路径边界守卫
│   ├── state.js         # 进度、口令、提示与幕次状态（原子写入）
│   ├── crypto-utils.js  # Base64 / ROT13 / Caesar / XOR / Hex 实现
│   └── rng.js           # 确定性伪随机数
├── public/
│   ├── index.html       # 终端页面
│   ├── style.css        # 界面样式
│   └── app.js           # 前端终端交互与状态展示
├── test/
│   └── run.js           # 自动化测试套件
├── world/               # 【运行时生成】真实沙盒目录（已加入 .gitignore）
├── 世界清单.json         # 【运行时生成】世界清单（已加入 .gitignore）
└── state.json           # 【运行时生成】进度存档（已加入 .gitignore）
```

## 测试与验证

项目内运行（当前 **148 项断言**全部通过）：

```bash
cd gamesDesktop/shellQuest
node test/run.js
# 或 npm test
```

仓库根目录统一测试调度器：

```bash
npm test -- shellQuest
```

覆盖范围：世界与清单确定性、危险目标目录拒绝、沙盒注入拦截（`..`、盘符、UNC、ADS、反引号、`$()`、重定向、设备名、NUL）、符号链接/目录联接边界、`untar` 安全与幂等性、全部命令与管道行为、存档原子写入与损坏回退、13 道口令全流程通关，以及 HTTP 安全（路径穿越、跨站 Origin、非法 Host、1MB 413、`--fresh` 重置）。
