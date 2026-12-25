# DESKTOP SIEGE · 桌面保卫战

<!-- archive-nav -->
[总目录](../../README.md)　[桌面游戏](../README.md)　[策略与推演](https://langyousaikyo.top/?category=desktop&section=%E7%AD%96%E7%95%A5%E4%B8%8E%E6%8E%A8%E6%BC%94#works)　[作品页](https://langyousaikyo.top/#work/desktopSiege)

**本地入口**　`node server.js`
<!-- /archive-nav -->

一个从本机真实文件元数据生成敌人的俯视双摇杆桌面防御射击游戏。启动时程序扫描当前用户目录（桌面、文档、下载、图片、音乐、视频）与系统进程名，将真实文件名映射为不同行为的敌人，在原生 Canvas 战场中展开 20 波主线与无尽波次防御。

- **类型**：俯视双摇杆防御射击（Canvas 动作游戏）
- **技术栈**：Node.js（零第三方依赖）+ 原生 HTML5 Canvas / Web Audio
- **单局时长**：20 波主线 + 4 个 Boss + 无尽模式，约 20–40 分钟

## 核心特性与玩法

- **真实文件名生成敌人**：所有敌人名称来自本机用户目录中的真实文件名与系统进程名，扩展名决定敌人类型。
- **波次与 Boss 设计**：
  - 第 `n` 波（从 1 起）敌人构成确定性生成：炮灰 `round(4 + 1.4(n+1))`、冲锋者 `round(1 + 0.7(n+1))`、重甲 `round(0.35(n+1))`、虫群 `round(0.6(n+1))`、分裂者 `round(0.3(n+1))`、治疗者（第 5 波起）`round(0.2(n+1))`，Boss 波额外 +1（第 1 波 8 个 → 第 20 波 77 个）。
  - 主题按 `documents → pictures → processes → mixed → system → downloads` 循环，Boss 波主题与 Boss 来源一致。
  - 敌人血量随波次放大 `1 + 0.14(n-1)` 倍，速度放大 `1 + 0.02(n-1)` 倍。
  - **Boss 波次**：第 5 / 10 / 15 / 20 波分别取自下载 / 文档 / 图片 / 系统主题下磁盘中最大的文件，具备五向弹幕与成长血量（基础 1500 HP）。
  - **无尽模式**：第 21 波起持续增强，每 3 轮出现 1 个 Boss（第 22 / 25 / 28… 波）。
- **连击与掉落道具**：
  - 击杀累积连击（最高 ×2 计分，3 秒无击杀清零）；每清空一波额外奖励 `100 + 波数 × 25` 分。
  - 敌人随机掉落 6 种道具：极速（射速 ×1.8，6 秒）、散射（三连发，6 秒）、护盾（+45）、修复（+35 HP）、冻结（全场减速 55%，4 秒）、穿透（可穿透 2 个敌人，5 秒）。
- **缓存与确定性**：相同扫描结果与随机种子下波次完全确定；首次扫描后自动写入 `scan-cache.json`（默认 6 小时有效），避免重复遍历磁盘。

## 快速开始

### 运行环境要求

- Node.js 18+（零第三方依赖，无需 `npm install`）
- 现代浏览器（支持 HTML5 Canvas 与 Web Audio）
- 支持 Windows（提供一键启动脚本 `start.bat`），macOS / Linux 可直接通过 `node server.js` 启动

### 启动方式

Windows 一键启动：

```bat
start.bat
```

命令行启动（跨平台）：

```bash
cd gamesDesktop/desktopSiege
node server.js
```

启动后自动打开 `http://127.0.0.1:8769`（如需手动触发重新扫描，可调用 `POST /api/rescan` 或使用 `--fresh` 启动）。

### 环境变量与启动参数

| 环境变量 / 参数 | 默认值 | 说明 |
| --- | --- | --- |
| `PORT` | `8769` | 本地监听端口（固定绑定 `127.0.0.1`） |
| `DS_SEED` | `20810719` | 波次随机种子，下发给浏览器以保证前后端一致 |
| `DS_CACHE_TTL_MS` | `21600000` | 扫描缓存有效期（毫秒）；`0` 永不过期，负数禁用缓存 |
| `DS_FRESH=1` / `--fresh` | 关闭 | 忽略 `scan-cache.json`，启动时强制重新扫描 |
| `NO_BROWSER=1` / `--no-browser` | 关闭 | 启动服务但不自动打开浏览器 |

## 操作说明与机制

### 基础操作

| 操作 | 作用 |
| --- | --- |
| `W` `A` `S` `D` / 方向键 | 角色移动 |
| 鼠标移动 | 瞄准方向 |
| 按住鼠标左键 | 持续射击 |

### 敌人类别（按扩展名映射）

每个扩展名仅对应唯一类别，波次内各类敌人数量由波次规格决定，真实文件名用于命名与主题匹配。

| 类别 | 对应扩展名 | 行为特征 |
| --- | --- | --- |
| 炮灰（fodder） | `txt` `doc` `docx` `log` `md` `json` `csv` `ini` `xls` `ppt` | 慢速基础单位 |
| 冲锋者（rusher） | `exe` `msi` `scr` `bat` `cmd` `lnk` | 高速直冲（速度 ×1.35） |
| 重甲（tank） | `pdf` `zip` `rar` `7z` `iso` | 高血量低移速 |
| 分裂者（splitter） | `tar` `gz` `apk` | 击毁后分裂为 3 个碎片（碎片血量随波次成长） |
| 虫群（swarm） | `dll` `sys` `tmp` `dat` `bin` | 成群出现的小型单位 |
| 治疗者（healer） | `jpg` `png` `gif` `bmp` `webp` `mp4` `mp3` `wav` `avi` | 每 1 秒治疗最近受伤同伴 10 HP；玩家靠近时后撤 |
| Boss | 对应主题下磁盘中最大的文件 | 五向弹幕 + 高血量（基础 1500 HP，随波次放大） |

### 本地 HTTP 接口

| 方法 | 路径 | 说明 |
| --- | --- | --- |
| `GET` | `/api/scan` | 返回扫描摘要（文件数、进程数、Top 目录、最大文件、样例名） |
| `GET` | `/api/waves` | 返回 20 波敌人名单、扫描摘要、`seed` 与竞技场尺寸 |
| `POST` | `/api/rescan` | 强制重新扫描磁盘并重建波次 |
| `GET` | `/`、`/index.html`、`/style.css`、`/game.js` | `public/` 静态资源 |
| `GET` | `/lib/rng.js`、`/lib/engine.js`、`/lib/waves.js` | 白名单引擎脚本（供浏览器加载） |

## 安全边界与数据/隐私

- **本地文件读写范围**：
  - **只读扫描**：仅扫描当前用户主目录（`USERPROFILE` / `HOME` / `os.homedir()`）下的 `Desktop`、`Documents`、`Downloads`、`Pictures`、`Music`、`Videos` 六个子目录；最多采集 `cap`（默认 3000）条，自动跳过 `node_modules`、`AppData`、`.git`、`Windows` 等目录。若无法确定绝对主目录则直接拒绝扫描。
  - **不读文件内容**：仅读取文件名、扩展名、大小与所属目录；文件名经清洗处理（移除非法字符、零宽字符与前导点，最长截断 26 字符）。
  - **唯一写入文件**：项目目录下的 `scan-cache.json`（已加入 `.gitignore`，不入库）。
- **路径与服务防护**：扫描与静态资源解析均执行 `realpath` 校验，不跟随符号链接或目录联接；路径穿越一律返回 `404`；`/lib/` 仅放行 3 个白名单脚本；请求体上限 64 KiB（超限返回 `413` 并断连）；响应附带 `X-Content-Type-Options: nosniff`。
- **联网与凭证**：完全离线运行，仅监听本机回环 `127.0.0.1`，不联网上传任何扫描信息，无需账号或凭证。
- **退出与清理**：在启动窗口按 `Ctrl+C` 或直接关闭控制台窗口即可停止服务；删除 `scan-cache.json` 可清除本地扫描缓存，删除整个 `desktopSiege/` 目录即彻底清理。

## 目录结构

```text
desktopSiege/
├── server.js            # 本地 HTTP 服务、扫描调度、波次 API 与静态资源分发
├── start.bat            # Windows 一键启动脚本
├── package.json         # 脚本定义（start / scan / test）
├── lib/
│   ├── scanner.js       # 用户目录与系统进程扫描（边界校验与缓存读写）
│   ├── waves.js         # 20 波主线与无尽波次确定性生成器
│   ├── engine.js        # 纯逻辑游戏引擎（Node / 浏览器 UMD 双模式）
│   └── rng.js           # 确定性伪随机数（mulberry32）
├── public/
│   ├── index.html       # 游戏页面
│   ├── style.css        # 界面样式
│   └── game.js          # Canvas 渲染、Web Audio 音效与输入处理
├── test/
│   └── run.js           # 自动化测试套件
└── scan-cache.json      # 【运行时生成】扫描缓存（已加入 .gitignore）
```

## 测试与验证

项目内运行（当前 **54 项测试**全部通过）：

```bash
cd gamesDesktop/desktopSiege
node test/run.js
# 或 npm test
```

仓库根目录统一测试调度器：

```bash
npm test -- desktopSiege
```

覆盖范围：扫描器（文件名清洗、夹具目录扫描、去重、主目录边界拒绝、不跟随符号链接、缓存损坏/过期/禁用）、波次生成（20 波 + 4 Boss 确定性、扩展名唯一映射、无尽波次）、游戏引擎（移动、射击、连击、道具、Boss 弹幕、穿透去重、治疗冷却、边界约束）与 HTTP 服务安全（`/api/waves`、路径穿越、`/lib` 白名单、超大请求体 413、方法不匹配 405）。
