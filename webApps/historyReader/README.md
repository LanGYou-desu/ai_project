# 历史朗读者 · The History Reader

<!-- archive-nav -->
[总目录](../../README.md)　[网页应用](../README.md)　[学习与阅读](https://langyousaikyo.top/?category=apps&section=%E5%AD%A6%E4%B9%A0%E4%B8%8E%E9%98%85%E8%AF%BB#works)　[作品页](https://langyousaikyo.top/#work/historyReader)

**本地入口**　`npm ci → npm start`
<!-- /archive-nav -->

把你的浏览器历史变成一首关于今天的小说。它不是分析工具，也不是监控软件，而是一件将浏览轨迹转化为文学叙事的本地装置——读取指定时间段的访问记录，辨识其中的寻找、停留、切换与漂移，写成一段关于你的短篇故事。

## 快速开始

需要 Node.js 16 或以上版本，仅依赖 `sql.js`（纯 JS SQLite）。

### 一键启动（Windows）

1. 确保本机已安装 Chrome、Edge 或 Chromium。
2. 双击 `start.bat`。
3. 浏览器会自动打开 `http://127.0.0.1:8769`，选择时间段即可阅读。

### 手动启动

```bash
npm install        # 或 npm ci
npm start          # 等价于 node server.js
```

启动后访问 `http://127.0.0.1:8769`。

### 环境变量

| 变量 | 默认值 | 作用 |
| --- | --- | --- |
| `PORT` | `8769` | 监听端口 |
| `HOST` | `127.0.0.1` | 监听地址（默认仅限本机） |
| `HR_NO_OPEN` / `DSH_NO_OPEN` | — | 设为 `1` 时不自动打开浏览器（适合测试或服务器环境） |
| `HR_ALLOW_REMOTE` | — | 设为 `1` 才允许非本机 `Host` 访问，需配合 `HOST=0.0.0.0` 使用 |

## 支持的浏览器

支持 Google Chrome、Microsoft Edge 与 Chromium（含同结构的 Chromium 衍生浏览器）。程序会自动扫描 `Default` 及 `Profile 1/2/…` 等所有配置文件，按 Chrome → Edge → Chromium 的顺序读取首个存在的历史库：

| 平台 | 查找路径 |
| --- | --- |
| Windows | `%LOCALAPPDATA%\Google\Chrome\User Data\<Profile>\History`、`%LOCALAPPDATA%\Microsoft\Edge\User Data\<Profile>\History` |
| macOS | `~/Library/Application Support/Google/Chrome/<Profile>/History`、`~/Library/Application Support/Microsoft Edge/<Profile>/History`、`~/Library/Application Support/Chromium/<Profile>/History` |
| Linux | `~/.config/google-chrome/<Profile>/History`、`~/.config/microsoft-edge/<Profile>/History`、`~/.config/chromium/<Profile>/History` |

Windows 平台已实测；macOS / Linux 路径按各平台惯例实现，尚未在真机验证。

## 使用说明

### 时间段选择

页面支持预设区间（1 / 3 / 7 / 14 / 30 天，默认 7 天）以及自定义起止日期（含结束日全天，按本地时区计算）。

### 上传 JSON

若当前环境无法直接读取浏览器历史，可先导出 JSON 后点击页面上的「上传 JSON 文件」：

```json
[
  {"url": "https://example.com", "title": "标题", "visitTime": 1690000000000}
]
```

同时支持包装结构 `{"visits": [...], "timeRange": {"startMs": 0, "endMs": 0}}`。限制与容错行为如下：

- 请求体上限 **1 MB**，记录条数上限 **20000 条**（超限返回 `413` / `400`）。
- `visitTime` 支持毫秒时间戳、数字字符串或可被 `Date` 解析的时间字符串。
- 缺少有效时间戳的记录会被**丢弃**（不会以当前时间填充）；若全部无效则返回 `400` 并说明原因。
- 缺失的 `url` / `title` 分别回退为 `about:blank` / `(无标题)`。

## 工作原理

- 自动定位 Chrome / Edge / Chromium 的 SQLite `History` 数据库（`visits` + `urls` 表）。
- 为避开浏览器正在写入导致的文件锁，先将 `History` 连同 `-wal` / `-shm` / `-journal` 复制到临时目录，由 `sql.js` 读取完毕后立即删除副本。
- 静态资源服务使用 `path.relative` 校验路径，防止目录穿越。
- 将访问记录按间隔 > 30 分钟切分为若干「时段」，按以下优先级依次匹配行为模式，再由叙事模板生成章节文本：

| 模式 | 含义 | 判定条件 |
| --- | --- | --- |
| `racing` | 匆忙 | 访问密度 ≥ 1.5 次/分钟且访问 ≥ 8 次 |
| `absorbed` | 沉浸 | 访问 ≤ 3 次但持续 ≥ 60 分钟 |
| `searching` | 寻找 | 主域名占比 ≥ 50% 且该域名 ≥ 5 次 |
| `scattered` | 漂移 | 域名 ≥ 3 个且访问 ≥ 10 次 |
| `oscillating` | 犹豫 | 恰好 2 个域名且访问 ≥ 4 次 |
| `steady` | 平稳 | 以上条件均不满足 |

## HTTP 接口

### `GET /api/history`

| 参数 | 说明 |
| --- | --- |
| `days` | 最近 N 天，`1`–`3650`，默认 `7` |
| `start` / `end` | 自定义区间 `YYYY-MM-DD`，须同时提供，结束日含全天 |
| `limit` | 最多读取的访问条数，`1`–`5000`，默认 `500` |

参数非法返回 `400` 并附可读 `error`；找不到历史库返回 `404`。

### `POST /api/upload`

接收上述 JSON 请求体，成功返回 `200`。两个接口的响应结构一致：

```json
{
  "date": "2026 年 9 月 1 日 — 2026 年 9 月 8 日",
  "summary": "……",
  "overview": "……",
  "chapters": [
    {
      "time": "10:00 — 10:35",
      "duration": "35 分钟",
      "pattern": "searching",
      "topDomain": "example.com",
      "visits": 12,
      "domains": 3,
      "narrative": "……"
    }
  ],
  "ending": "……",
  "source": "Microsoft Edge"
}
```

- `source` 表示数据来源（浏览器名或「上传的 JSON」）。
- 上传接口额外返回 `skipped`（被丢弃的无效记录数）。
- 命中 `limit` 时，摘要与概览会注明「只统计了最近 N 条」，避免将截断误认为全量统计。

## 目录结构

```text
historyReader/
├── server.js            本地 HTTP 服务器（静态资源、API 与参数校验）
├── lib/
│   ├── reader.js        历史库定位、临时复制、sql.js 查询与上传数据归一化
│   └── narrator.js      时段切分、行为模式识别与文学叙事生成
├── public/              前端界面（index.html / css/style.css / js/app.js）
├── test/
│   └── run.js           零依赖自动化测试
├── package.json
└── start.bat            Windows 一键启动脚本
```

## 测试与验证

测试套件零外部依赖，仅使用 Node 内置 `assert`：

```bash
# 本目录运行
npm test                 # 等价于 node test/run.js

# 仓库根目录运行
npm test -- historyReader
```

当前 **47 个用例**全部通过，覆盖：

- 静态资源路径穿越（明文 `..`、`%2e%2e%2f`、`..%5c`、非法编码、目录本身）
- HTTP 层行为（静态资源、404、413、400、Host 校验、畸形请求行后服务存活）
- 叙事生成（空数据、单条、脏时间戳、排序、时段切分、六种模式、域名回退、截断提示）
- 跨平台浏览器路径识别（Windows / macOS / Linux）与日期校验（含 `2026-02-30` 等非法日期）
- 上传数据归一化（数组与包装对象、非法 JSON、`null` 条目、时间戳解析、超量拒绝）
- `readHistory` 参数校验、真实历史库读取或明确的 `NO_HISTORY_FILE` 错误

## 隐私与安全

- 默认仅监听 `127.0.0.1` 并校验 `Host` 请求头（防范 DNS Rebinding），局域网设备无法访问。
- 所有数据仅在本机内存中处理，不向任何外部服务器上传。
- 读取历史库时仅使用临时副本，查询完毕立即清理。
- 若确需跨设备访问，请显式配置 `HOST=0.0.0.0` 与 `HR_ALLOW_REMOTE=1` 并自行评估风险。
