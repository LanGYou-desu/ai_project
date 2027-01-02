# AI Compiler · AI 编译器

<!-- archive-nav -->
[总目录](../../README.md)　[开发工具](../README.md)　[代码编辑](https://langyousaikyo.top/?category=tools&section=%E4%BB%A3%E7%A0%81%E7%BC%96%E8%BE%91#works)　[作品页](https://langyousaikyo.top/#work/aiCompiler)

**本地入口**　`npm ci → npm start`
<!-- /archive-nav -->

一款 VSCode 布局的桌面「AI 编译器」（v1.2.0）：将编辑器中的代码通过 OpenAI 兼容接口发送给大语言模型，由模型扮演解释器模拟执行，并将运行输出流式呈现在内置终端中，同时集成多文件工作区、Markdown 预览、代码解释、错误修复与对话式 AI 助手。

- **类型**：AI 辅助代码编辑与模拟运行桌面工具
- **技术栈**：Electron 37（主进程 `main.js`）+ Express 4 本地后端（`server.js`）+ 原生前端（Monaco 编辑器与 codicon 从 CDN 加载）
- **版本**：`1.2.0`（见 `package.json`）

## 核心特性

- **VSCode 风格工作台**：包含活动栏、双可拖拽侧栏、可调高底部面板、状态栏与多文件 Tab（未保存以 `•` 标记，关闭窗口时提醒保存，布局尺寸持久化于 `localStorage`）。
- **多语言高亮与模板**：内置 Python / JavaScript / TypeScript / C / C++ / Java / Go 语法高亮与示例模板。
- **真实工作区文件管理（仅桌面版）**：侧栏资源管理器支持浏览、双击打开、新建文件/文件夹、重命名、刷新与递归删除（含右键菜单）；浏览器模式（`npm run server`）下自动禁用文件系统功能，其余 AI 功能可用。
- **流式模拟运行与交互输入**：点击「运行」流式输出至内置终端；当模型输出 `[需要输入]` 时可在终端继续输入交互；终端支持自动滚动开关、复制输出与清空。
- **Markdown 渲染与实时预览**：AI 聊天/解释/修复面板支持 Markdown 渲染（含代码块一键复制与外链打开）；打开 `.md` 文件时右侧自动启用实时 Markdown 预览。
- **集成 AI 能力**：
  - **AI 助手**：支持「提问代码」（自动携带语言与当前代码，保留最近 24 条多轮对话）与「生成代码」（一键应用到编辑器）。
  - **代码解释**：逐段解析当前代码并输出至底部「解释」面板。
  - **错误自动修复**：运行报错后可在「修复」面板一键生成并应用修复代码。
- **内置设置页**：可视化配置 `baseUrl`、`apiKey`、`model`、`temperature`、`maxTokens`、`fontSize`、`port` 并支持「测试连接」。

## 快速开始

### 运行环境要求

- Node.js 18+ 与 npm（首次运行需安装 Electron / Express / dotenv 等依赖）
- **网络要求**：编辑器内核（Monaco）与图标字体（codicon）从 `cdn.jsdelivr.net` 加载，离线环境下编辑器与图标不可用；运行代码需连接可用的 OpenAI 兼容接口（云端 API 或本地 Ollama 等网关）
- 打包 Windows 安装程序（`npm run release`）需在 Windows 主机执行，且需开启「开发者模式」、管理员权限或预置 electron-builder 缓存（避免 `winCodeSign` 缺少符号链接权限失败）

### 安装与启动

```bash
cd devTools/aiCompiler
npm ci                 # 首次安装依赖（或 npm install）
npm start              # 启动 Electron 桌面版
```

Windows 也可直接双击项目根目录的 `启动.bat`（未安装 `node_modules` 时会自动执行 `npm install` 后启动）。

仅启动后端并通过浏览器访问（不含本地工作区文件系统能力）：

```bash
npm run server         # 默认访问 http://127.0.0.1:3000
```

首次打开后，点击左侧活动栏「设置」图标填写接口地址、API 密钥与模型名称，点击「测试连接」确认无误后点击「保存」，即可点击「运行」。

## 使用指南与配置

### 常用快捷键

| 快捷键 | 作用 |
| --- | --- |
| `Ctrl+Enter` | 模拟运行当前编辑器代码 |
| `Ctrl+S` | 保存当前文件（未命名缓冲将触发另存为） |
| `Ctrl+W` | 关闭当前编辑器标签页 |
| `Ctrl+\`` | 切换底部终端面板 |
| `Ctrl+B` | 切换左侧资源管理器侧栏 |
| `Esc` | 关闭设置面板或右键菜单 |

编辑器标签页支持右键菜单（保存 / 关闭 / 关闭其他 / 关闭全部）。

### 配置项说明

开发模式优先读取项目目录 `config.json`（设置页写入），缺失字段回退项目目录 `.env`（模板见 `.env.example`）；打包安装版仅读取 `%APPDATA%\ai-compiler\config.json`，不读取 `.env`。

| `config.json` 字段 | `.env` 回退变量 | 说明 | 示例 |
| --- | --- | --- | --- |
| `baseUrl` | `BASE_URL` | OpenAI 兼容接口地址（仅允许 `http://` 或 `https://`，自动去末尾 `/` 与重复 `/chat/completions`，保留 query 参数） | `https://api.deepseek.com/v1` |
| `apiKey` | `API_KEY` | 接口密钥（接口永不回显明文，仅返回 `hasApiKey`） | `sk-...` |
| `model` | `MODEL` | 模型名称 | `deepseek-chat` |
| `port` | `PORT` | 本地后端端口（默认 `3000`，下次启动生效） | `3000` |
| `temperature` | `TEMPERATURE` | 采样温度 `0–2`（留空使用模型默认） | `1.0` |
| `maxTokens` | `MAX_TOKENS` | 单次最大输出 token（留空使用模型默认） | `4096` |
| `fontSize` | `EDITOR_FONT_SIZE` | 编辑器字号 `9–32`（默认 `14`） | `16` |

### 打包 Windows 安装程序

```bash
npm run release        # 产出 release/AI编译器 Setup 1.2.0.exe（NSIS 向导安装包）
```

> 说明：仓库当前保留的历史安装包为 `release/AI编译器 Setup 1.0.0.exe`；重新执行 `npm run release` 将按 `package.json` 版本产出 `1.2.0` 安装包。未签名安装包首次运行可能触发 Windows SmartScreen 提示。

### 已知限制

- Monaco 与 codicon 优先从外网 CDN 加载；离线或 CDN 不可达时自动降级为内置基础文本编辑模式（仍支持运行、解释、修复与工作区保存）。
- 上游流式 SSE 断线不会自动续传，需重新运行。

## 安全边界与数据/隐私

- **本地文件读写范围**：
  - 桌面版工作区文件操作仅限于用户主动打开的目录范围，所有路径均通过 `workspace-security.js` 执行词法 + `realpath` 双重校验，拒绝符号链接/目录联接（junction）指向工作区外；单文件读取上限 5MB。
  - 浏览器模式（`npm run server`）不开放任何本地工作区读写接口。
- **联网范围**：
  - 后端固定监听 `127.0.0.1`，不向局域网暴露。
  - 外联仅发生在两处：前端向 `cdn.jsdelivr.net` 加载 Monaco/codicon 资源；后端按用户配置的 `baseUrl` 转发当前代码、提问与对话上下文（最多 24 条）。
- **凭证存放位置与防护**：
  - 开发模式明文保存于项目目录 `config.json`（已加入 `.gitignore`，采用“临时文件 + rename”原子写入，非 Windows 权限 `0600`）或本地 `.env`；安装版保存于 `%APPDATA%\ai-compiler\config.json`。**请勿强制将 `config.json` 或 `.env` 提交到 Git 仓库**；若怀疑泄露请立即在服务商后台轮换密钥。
  - `GET /api/config` 只返回 `hasApiKey` 不回显密钥；`POST /api/test-config` 仅在目标地址与已保存 `baseUrl` 一致时才允许复用已保存密钥，防止把本机密钥转发到陌生地址。
- **SSRF、滥用与请求边界**：
  - 仅允许 `http`/`https` 协议，拒绝带用户名/密码的 URL 及云元数据链路本地地址（`169.254.0.0/16`、`fe80::/10`），保留对本机/内网地址（如 Ollama）的支持。
  - `/api/*` 校验 `Origin` 与 `Host` 仅限本机回环（防 CSRF 与 DNS rebinding）；请求体上限 4MB、代码 ≤ 200,000 字符、提问/报错 ≤ 32,000 字符、历史总长 ≤ 400,000 字符（超限返回 `413`）；上游并发上限 4（超限返回 `429`）；连接超时 30s、流空闲超时 60s；响应带 `X-Content-Type-Options: nosniff`、`Referrer-Policy: no-referrer` 与 CSP。
- **退出与清理**：关闭桌面窗口或终端按 `Ctrl+C` 退出；删除 `config.json` / `.env`（或 `%APPDATA%\ai-compiler\config.json`）即可移除本地凭证与配置；安装版可通过 Windows「应用和功能」卸载。

## 目录结构

```text
aiCompiler/
├── main.js                   # Electron 主进程：窗口管理、IPC 工作区操作与后端启动
├── preload.js                # contextBridge 暴露 window.fs / window.shell / window.appEvents
├── server.js                 # Express 本地后端：配置管理、AI 代理（SSE）、安全与并发限制
├── workspace-security.js     # 工作区路径词法 + realpath 双重边界校验
├── 启动.bat                  # Windows 一键安装并启动脚本
├── package.json              # 依赖、npm 脚本与 electron-builder 配置
├── package-lock.json         # 依赖锁文件
├── .env.example              # 环境变量配置示例
├── public/
│   ├── index.html            # VSCode 风格界面骨架
│   ├── style.css             # 界面样式
│   ├── sse.js                # 纯函数 SSE 解析核心
│   ├── markdown-core.js      # 纯函数 Markdown 渲染与转义核心
│   ├── markdown.js           # 代码块复制与外链打开 DOM 交互
│   ├── output.js             # 底部终端、流式请求与拖拽布局
│   ├── editor.js             # Monaco 编辑器、多 Tab 与运行/解释/修复流程
│   ├── explorer.js           # 资源管理器树与右键菜单
│   ├── preview.js            # Markdown 实时预览面板
│   ├── assistant.js          # 右侧 AI 助手（提问代码 / 生成代码）
│   └── settings.js           # 设置面板
├── release/                  # Windows 安装包输出目录（含历史 1.0.0 安装包）
└── test/                     # 5 个测试文件（共 85 个单元测试用例）
```

## 测试与验证

项目内运行（基于 `node --test` 与 mock 上游，无需真实 API 密钥；当前 **90 个用例**全部通过）：

```bash
cd devTools/aiCompiler
npm test
```

仓库根目录统一测试调度器：

```bash
npm test -- aiCompiler
```

测试分布：

| 测试文件 | 用例数 | 覆盖内容 |
| --- | ---: | --- |
| `test/api.test.js` | 28 | 配置读写、语言白名单、历史截断、上游错误转发、流式透传与各 AI 端点 |
| `test/security.test.js` | 19 | `baseUrl` 规范化、密钥不外泄、SSRF/云元数据拦截、Origin/Host 校验、上限、健康检查与安全响应头 |
| `test/upstream.test.js` | 14 | 非流式 JSON 转 SSE、连接重试、连接/空闲超时、端口校验、原子写配置与端到端 SSE 解析 |
| `test/frontend-core.test.js` | 21 | `public/sse.js` 分片/CRLF/错误解析与 `public/markdown-core.js` 表格/任务列表/流式代码块/转义防注入 |
| `test/workspace-security.test.js` | 8 | 工作区词法 + `realpath` 校验（拒绝符号链接/目录联接逃逸） |
