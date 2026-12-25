# THE VANISHED · 林薇失踪事件

<!-- archive-nav -->
[总目录](../../README.md)　[桌面游戏](../README.md)　[桌面叙事](https://langyousaikyo.top/?category=desktop&section=%E6%A1%8C%E9%9D%A2%E5%8F%99%E4%BA%8B#works)　[作品页](https://langyousaikyo.top/#work/theVanished)

**本地入口**　`node server.js`
<!-- /archive-nav -->

一款以真实时间流推进的桌面悬疑互动剧。你在凌晨接班时发现同事林薇失踪，在约 31 分钟的真实时间线内，25 个剧情事件会通过**真实 Windows 系统通知**、**真实写入磁盘的 7 份证据文件**与本地调查台聊天窗口陆续送达；错过线索或判断失误都将直接导向 5 种不同结局。

- **类型**：实时桌面悬疑剧（单机 · 真实时间线）
- **技术栈**：Node.js（零第三方依赖）+ 原生 HTML/CSS/JS + PowerShell（Windows Toast 通知）
- **单局时长**：约 31 分钟真实时间（剧情时钟 00:00 → 00:40，线索中 23:47–23:58 为失踪当晚回溯时间），支持 1x / 4x / 8x / 16x 界面倍速（接口支持 0.5x–100x）

## 核心特性与玩法

- **真实系统通知与证据落盘**：事件触发时在 Windows 右下角弹出真实 Toast 通知，并在 `evidence/` 目录按时间线实时写入 `txt` / `csv` 证据文件（采用“临时文件 + 原子替换”避免半截内容）。
- **稳健的时间线引擎**：单次 tick 最多补记 5 秒真实时间——电脑合盖休眠或系统时钟前跳时自动暂停，不会瞬间播完整局；`state.json` 损坏或截断时自动自愈。
- **3 个检查点与 5 种结局**：通过查阅证据文件、解码聊天加密消息（Base64）并在关键检查点做出判断累积“注意力”分数（满分 16 分），与最终行动共同决定 5 种结局。

## 快速开始

### 运行环境要求

- Node.js 18+（零第三方依赖，无需 `npm install`）
- 现代浏览器
- 真实系统通知需 Windows（PowerShell 调用 WinRT Toast API）；macOS / Linux 或设置 `VANISHED_NO_NOTIFY=1` 时自动降级为仅在网页调查台内显示通知记录，不影响主流程

### 启动方式

Windows 一键启动：

```bat
start.bat
```

命令行启动（跨平台）：

```bash
cd gamesDesktop/theVanished
node server.js
```

启动后浏览器自动打开 `http://127.0.0.1:8768`，时间线立即开始推进。

### 环境变量

| 变量 | 默认值 | 说明 |
| --- | --- | --- |
| `PORT` | `8768` | 监听端口（非法值回退为 8768） |
| `HOST` | `127.0.0.1` | 监听地址（默认仅监听本机） |
| `VANISHED_DATA_DIR` | 项目根目录 | `evidence/` 与 `state.json` 存放路径（测试或多开用） |
| `VANISHED_SPEED` | `1` | 启动初始倍速 |
| `VANISHED_NO_NOTIFY` | 未设置 | 设为 `1` 时禁用系统弹窗（网页内仍保留通知记录） |
| `VANISHED_NOTIFY_TIMEOUT_MS` | `30000` | 通知进程超时强杀毫秒数（防止消息框回退长期阻塞） |
| `NO_BROWSER` | 未设置 | 设为 `1` 或加 `--no-browser` 参数时不自动打开浏览器 |

## 操作说明与规则

### 界面与操作流程

1. 留意右下角弹出的系统通知与调查台聊天窗口；收到林薇的 Base64 加密消息可自行解码。
2. 证据文件会实时出现在 `evidence/` 目录，既可在网页调查台查看（查看即计分），也可直接用资源管理器打开。
3. 右上角下拉框可随时切换 1x / 4x / 8x / 16x 播放倍速。
4. 在 3 个检查点出现后作答（未出现不可提前作答，无效选项不消耗作答机会）；事件结束后分数冻结，确保结算一致。

### 计分与结局判定

| 计分项 | 分值规则 |
| --- | --- |
| 查看证据文件 | 每份 +1，共 7 份，上限 7（每份仅计一次） |
| 检查点答对 | 每个 +2（共 3 个检查点，合计 6） |
| 最终行动正确 | 除检查点 +2 外额外 +3（行动正确合计 +5） |
| 满分 | `7 + 2 × 3 + 3 = 16` |

| 结局 | 判定条件（满分 16） | 简述 |
| --- | --- | --- |
| 真相大白（`perfect`） | 最终行动正确且注意力 ≥ 11 | 救出林薇，老周落网 |
| 营救成功，真凶在逃（`good`） | 最终行动正确且注意力 ≥ 8 | 救出林薇，但证据不足 |
| 迟到的救援（`okay`） | 行动正确且注意力 ≥ 4；或行动错误但注意力 ≥ 8 | 救出林薇，但错失最佳时机 |
| 一夜之差（`bad`） | 行动错误且注意力 4–7 | 次日清晨才找到她 |
| 沉默的夜班（`worst`） | 行动错误且注意力 ≤ 3 | 三天后才找到她 |

### 本地 HTTP 接口

所有写接口均强制要求 `Content-Type: application/json`，防止跨站表单对本机服务的 CSRF 提交：

| 方法 | 路径 | 说明 |
| --- | --- | --- |
| `GET` | `/api/state` | 返回完整状态（`elapsed`、`attention`、`delivered`、`checkpoint`、`ended`、`endingTitle`、`endingText`、`finalScore` 等） |
| `POST` | `/api/answer` | 提交检查点答案 `{cid, option}`；未出现或非法选项返回 `400` |
| `POST` | `/api/view` | 读取证据正文 `{file}` 并计分 |
| `POST` | `/api/speed` | 设置倍速 `{speed}`（服务端夹紧到 `0.5–100`） |
| `POST` | `/api/restart` | 重开一局；附带 `?fresh=1` 时同步清空 `evidence/` |

### 已知限制

- Toast 失败时会回退为系统消息框并阻塞直至点击，超过 `VANISHED_NOTIFY_TIMEOUT_MS`（默认 30 秒）后自动清理进程。
- 端口已被占用时程序会报错退出，不会自动切换端口；前端每 1.5 秒轮询 `/api/state`。

## 安全边界与数据/隐私

- **本地文件读写范围**：仅读写项目根目录（或 `VANISHED_DATA_DIR`）下的 `evidence/` 与 `state.json`（均已加入 `.gitignore`），不触碰系统其他路径。静态资源与 `/api/view` 均拒绝路径穿越。
- **通知脚本安全**：`notify.ps1` 使用 `-TitleB64` / `-TextB64` Base64 参数传递文案，内容不进入命令行解析，避免命令注入。
- **联网与凭证**：完全离线运行，仅监听本机 `127.0.0.1`，不联网、无需账号或凭证；请求体上限 64 KB（超限返回 `413`）。
- **退出与清理**：在控制台按 `Ctrl+C` 或关闭启动窗口即可停止服务；通过页面重开（`?fresh=1`）或手动删除 `evidence/` 与 `state.json` 可清理进度，删除 `theVanished/` 目录即彻底卸载。

## 目录结构

```text
theVanished/
├── server.js            # 本地 HTTP 服务：时间线调度、通知触发、证据落盘与 API
├── notify.ps1           # Windows Toast 通知脚本（Base64 参数化调用）
├── start.bat            # Windows 一键启动脚本
├── package.json         # 脚本定义（start / test）
├── lib/
│   ├── story.js         # 25 个事件时间线与 5 种结局文案
│   ├── engine.js        # 时间线推进、计分、结局判定与存档自愈
│   └── notify.js        # Node → PowerShell 通知桥与超时清理
├── public/
│   ├── index.html       # 调查台页面
│   ├── style.css        # 界面样式
│   └── app.js           # 聊天、证据查看、案件板与状态轮询
├── test/
│   └── run.js           # 自动化测试套件
├── evidence/            # 【运行时生成】真实证据文件（已加入 .gitignore）
└── state.json           # 【运行时生成】进度存档（已加入 .gitignore）
```

## 测试与验证

项目内运行（当前 **42 项测试**全部通过；测试使用 `VANISHED_DATA_DIR` 隔离到临时目录，不污染正式进度）：

```bash
cd gamesDesktop/theVanished
node test/run.js
# 或 npm test
```

仓库根目录统一测试调度器：

```bash
npm test -- theVanished
```

覆盖范围：剧情数据完整性（25 事件 / 5 结局 / 7 证据 / 3 检查点）、时间线投递与去重、时钟跳变/回拨防护、损坏存档自愈、计分与检查点冻结、5 种结局阈值判定、通知 Base64 编码与非 Windows 降级，以及 HTTP 冒烟安全测试（畸形请求、413 超限、路径穿越、JSON 头校验、倍速夹紧）。
