# 空洞信号 · Hollow Signal

<!-- archive-nav -->
[总目录](../../README.md)　[网页游戏](../README.md)　[叙事解谜](https://langyousaikyo.top/?category=webgames&section=%E5%8F%99%E4%BA%8B%E8%A7%A3%E8%B0%9C#works)　[作品页](https://langyousaikyo.top/#work/HollowSignal)　[在线体验](https://play.langyousaikyo.top/HollowSignal/)

**本地入口**　`npm ci → npm start`
<!-- /archive-nav -->

一部约 30–50 分钟的第一人称 3D 心理恐怖短篇。故事发生在俄勒冈州奥里森湖水下废弃的哈尔西恩研究站：玩家扮演声学研究员艾瑞斯·维尔，沿四章线性关卡逐层下潜，收集十二份档案，听完妹妹蕾恩留下的最后一段磁带，并在两个不可逆的结局之间做出抉择。游戏内全部剧情、界面、提示、档案、字幕与菜单均为简体中文。

- **运行方式**：本地 Node.js 静态服务器（Three.js 与中文字体子集已随项目打包，运行时零外网请求）
- **环境要求**：Node.js 20+，支持 WebGL2 与指针锁定的桌面版 Chromium / Edge
- **内容与体验提示**：包含心理压迫、感官失真、暗示性死亡与哀伤描写；**强烈建议佩戴耳机**并在合适环境中游玩

## 快速开始

### 方式一：Windows 一键启动

双击项目目录下的 `启动游戏.bat`，脚本会自动检查 Node.js、复用已在运行的本地服务器并打开浏览器；关闭窗口或按 `Ctrl+C` 停止服务。

### 方式二：命令行启动

```bash
cd gamesWeb/HollowSignal
npm ci          # 仅安装开发测试依赖（playwright-core）；仅游玩时也可直接 npm start
npm start       # 启动本地静态服务器并自动打开 http://127.0.0.1:4173/
```

常用环境变量（PowerShell 示例）：

```powershell
# 指定端口
$env:PORT = 8080
npm start

# 仅启动服务器，不自动打开浏览器
$env:NO_OPEN = '1'
npm start
```

按 `Ctrl+C` 停止服务器。

## 核心玩法与操作说明

### 键鼠操作

| 输入 | 动作 |
| --- | --- |
| `W` `A` `S` `D` | 行走 |
| 鼠标 | 环顾视角（需指针锁定） |
| `Shift` | 冲刺（脚步声更响） |
| `C` | 蹲伏（移动更安静） |
| `E` | 交互 / 进入或离开藏身处 |
| `F` | 开关手电筒 |
| `J` | 打开案件记录 |
| `Esc` | 暂停 / 关闭当前档案或界面 |

### 章节结构与档案系统

- 游戏包含 **4 个线性章节**（低水位 / 聆听层 / 薄墙 / 空洞）与 **12 份可收集档案**，分布在各章场景与交互物中。
- 档案收集进度跨章节保存在「案件记录」中供随时回看；通关后可重新开始最终章节体验不同分支。
- 界面支持调节 Low / Medium / High 三档画质、字幕、胶片颗粒、视野（FOV）、减少动态效果与音量。

<details>
<summary>展开查看四章流程要点、密码与结局说明（含剧透）</summary>

1. **第一章 · 低水位**：探索检修隧道、维修办公室与安保门，找到蕾恩的检修卡并刷开电梯。
2. **第二章 · 聆听层**：穿行泵层、观察室与主断路器，寻回三枚陶瓷保险丝恢复辅助电源，取得蕾恩的工牌。
3. **第三章 · 薄墙**：在船员层、安保办公室、变电站与追逐段中输入工牌密码 `0317`，躲入储物柜避开聆听者并恢复电梯电源。
4. **第四章 · 空洞**：穿过记忆走廊与共振展厅，听完七段最终磁带录音后做出不可逆选择：
   - **静水**：切断电源
   - **空洞**：回答信号

</details>

## 目录结构与技术要点

```text
HollowSignal/
├── 启动游戏.bat               # Windows 一键启动脚本
├── index.html                # 静态界面骨架与中文文案
├── styles.css                # 界面、中文排版与响应式布局
├── server.mjs                # 零依赖本地静态服务器（支持 WAV Range 流式请求与 COOP/COEP）
├── package.json              # start / test 脚本与 playwright-core 开发依赖
├── src/
│   ├── main.js               # 启动入口与字体预加载
│   ├── game/
│   │   ├── Game.js           # 游戏状态机、章节流程、交互与存档
│   │   └── Save.js           # 单槽位本地存档逻辑
│   ├── story/
│   │   └── content.js        # 章节、12 份档案、对白、磁带与结局文本
│   ├── ui/
│   │   └── UI.js             # HUD、菜单、档案、密码键盘与结局界面
│   ├── engine/               # AudioSystem / Geometry / Input / Materials / Player / Pool / RenderPipeline / Settings / StaticBatch / Textures
│   └── world/                # BaseLevel / Chapter1–4 / ChapterKit / Detail / Dressing / Listener / Props
├── vendor/
│   └── three/                # 内置 Three.js（three.module.js / BufferGeometryUtils.js / LICENSE）
├── assets/
│   ├── menu-bg.jpg           # 主菜单背景图
│   ├── fonts/                # 拉丁字体与中文字体子集（NotoSansSC-Game / NotoSerifSC-Game）
│   ├── audio/                # 流式 WAV 环境声（含 manifest.json）与音效
│   └── textures/             # 运行时纹理资产
├── tools/
│   ├── smoke-test.mjs        # 93 项自动化冒烟测试
│   ├── capture-ui-shots.mjs  # 1280×720 与 1600×900 界面截图采集脚本
│   ├── diag-perf.mjs         # 三档画质 × 四章性能诊断脚本
│   ├── build-cjk-fonts.mjs   # 中文字体子集字符提取工具（开发用）
│   └── qa-*.mjs / diag-*.mjs # 专项 QA 与调试脚本
├── docs/                     # DESIGN.md / PERFORMANCE.md / STORY.md / TESTING.md
├── .gitignore
└── README.md
```

### 技术要点

- **全离线 3D 管线**：Three.js 放置于 `vendor/three/`，基于 WebGL2 采用程序化材质、纹理、建筑与道具，结合静态合批、烘焙光照、遮挡/斜向剔除、LOD、对象池与流式 WAV 环境声；动态分辨率以 60 FPS 为目标（保底 ≥ 30 FPS）。
- **中文字体子集打包**：运行时仅加载 `assets/fonts/NotoSansSC-Game.woff2`（界面）与 `assets/fonts/NotoSerifSC-Game.woff2`（标题与档案），覆盖游戏内全部可见字符。若新增文案需重新生成子集，将原始 `NotoSansSC[wght].ttf` 与 `NotoSerifSC[wght].ttf` 放入 `assets/fonts/.src/` 后执行：

```bash
node tools/build-cjk-fonts.mjs
pyftsubset assets/fonts/.src/NotoSansSC.ttf --text-file=assets/fonts/.src/chars.txt --flavor=woff2 --output-file=assets/fonts/NotoSansSC-Game.woff2 --layout-features=kern,liga,clig,calt,locl --no-hinting
pyftsubset assets/fonts/.src/NotoSerifSC.ttf --text-file=assets/fonts/.src/chars.txt --flavor=woff2 --output-file=assets/fonts/NotoSerifSC-Game.woff2 --layout-features=kern,liga,clig,calt,locl --no-hinting
```

## 测试与验证

自动化测试依赖 `playwright-core`（请先在项目目录执行 `npm ci`）：

```bash
# 项目目录内运行 93 项自动化冒烟测试
cd gamesWeb/HollowSignal
npm test

# 或在仓库根目录运行快捷命令
npm test -- HollowSignal
```

- **冒烟测试（`tools/smoke-test.mjs`）**：共 93 项，在临时端口 `4186` 启动服务并替换指针锁定 API（不抢占桌面鼠标），覆盖启动、菜单、画质档位、序章、四章流程、存档/继续、密码键盘重试、躲藏、死亡重生、追逐、最终磁带、双结局与页面报错校验。
- **界面截图（`tools/capture-ui-shots.mjs`）**：先启动 `npm start`，再执行 `node tools/capture-ui-shots.mjs`，输出 1280×720 与 1600×900 关键界面截图至 `qa-output/ui-shots/`（已 `.gitignore`）。
- **性能诊断（`tools/diag-perf.mjs`）**：执行 `node tools/diag-perf.mjs`，依次采样三档画质 × 四章场景的帧时间、p95、绘制调用与三角形数量（无头浏览器不受垂直同步限制，应以帧时间与绘制调用为准）。

## 说明、限制与许可

- **操作与平台限制**：仅支持桌面键鼠与允许指针锁定的浏览器（切换窗口后部分浏览器需重新点击画面恢复锁定），暂不支持手柄、触屏与移动端。
- **存档与字体**：存档与设置保存在浏览器 `localStorage`（单槽位），清理站点数据会清除进度；新增文案若未重跑子集生成流程可能出现系统字体回退。
- **测试浏览器路径**：自动化脚本默认调用 Windows 版 Edge；在其他环境使用其他 Chromium 浏览器时需调整脚本中的浏览器可执行文件路径。
- **第三方许可**：内置 Three.js 遵循 MIT License，详见 [`vendor/three/LICENSE`](./vendor/three/LICENSE)。
