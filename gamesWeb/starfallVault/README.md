# 沉星仪 · Starfall Vault

<!-- archive-nav -->
[总目录](../../README.md)　[网页游戏](../README.md)　[叙事解谜](https://langyousaikyo.top/?category=webgames&section=%E5%8F%99%E4%BA%8B%E8%A7%A3%E8%B0%9C#works)　[作品页](https://langyousaikyo.top/#work/starfallVault)　[在线体验](https://play.langyousaikyo.top/starfallVault/)

**本地入口**　`index.html`
<!-- /archive-nav -->

1894 年，北冕号失踪后的第七夜，潮水将姐姐的「沉星仪」送回灯塔。一款单场景 3D 机械解谜短篇：还原她出海时的天空、辨认礁群中的航道，并决定如何回应迷雾里的求救信号。包含四道递进机关与一章双分支终局抉择（通关后可重选结局）。

- **运行方式**：单文件离线发行版 [`index.html`](./index.html)，内嵌全部脚本、样式、许可与音频，双击即可离线游玩
- **环境与体验建议**：推荐开启硬件加速的新版 Chrome / Edge（精细画质需 WebGL 2 与浮点颜色缓冲支持）；首次操作后播放舱内环境声与机械音效，建议佩戴耳机

![游戏开始画面](./preview.jpg)

## 快速开始

- **直接游玩**：双击项目根目录下的 [`index.html`](./index.html) 即可离线运行。
- **分文件开发与重新打包**：修改源码后需 Node.js 18+ 重新构建单文件发行版：

```sh
cd gamesWeb/starfallVault
node build.js
```

## 核心玩法与操作说明

| 交互模块 | 操作说明 |
| --- | --- |
| 环视与镜头 | 拖动空白处旋转视角，滚轮或左下方 `+`/`-` 缩放；准星键恢复初始视角，三角键切换俯视；按 `V` 进入或退出观赏模式 |
| 机关一 · 星环 | 拖动圆环、轻点刻度或使用侧栏箭头调整，红宝石指向处为当前读数；支持按 `1` / `2` / `3` 选环、方向键转动，确认正确后机盖开启 |
| 机关二 · 机芯 | 点击镶红宝石的主轮顺时针旋转，侧栏左箭头可反转；主轮间按航海日志规则联动（小轮为随动装饰，传动按谜题规则驱动，未做刚体碰撞模拟） |
| 机关三 · 星图 | 依据线索依次点亮星位；点错不会清空已发现路线，支持逐步撤回 |
| 机关四 · 灯语 | 轻点晶石发短闪，按住 ≥ 350 毫秒发长闪；亦可通过界面的两个专用按钮录入 |
| 日志与设置 | 点击书本图标翻阅已发现的航海日志；每道机关最多提供三级提示；菜单支持切换画质、全屏与重新开始（小屏幕下任务区可上下滚动） |

![机芯近景](./interior.jpg)

## 目录结构与技术要点

```text
starfallVault/
├── index.html                  # 构建生成的单文件离线发行版（内嵌源码、样式、许可与音频）
├── shell.html                  # 分文件开发入口
├── build.js                    # 单文件内嵌打包脚本（Node.js 18+）
├── preview.jpg / interior.jpg  # 游戏预览图与机芯近景图
├── css/
│   └── vault.css               # 界面样式
├── js/
│   ├── atelier.js              # 程序化纹理生成（金属划痕 / 木纹 / 表盘 / 海图 / 环境反射）
│   ├── model.js                # 工作台与沉星仪几何建模、开盖、机芯联动与灯语反馈
│   ├── renderer.js             # 镜头控制、拾取、阴影、SSAO、景深与色调映射
│   ├── logic.js                # 机关状态规则与存档校验（纯逻辑，可独立测试）
│   ├── story.js                # 航海日志叙事文案与三级提示
│   └── game.js                 # 输入调度、界面状态、音频与本地存档
├── audio/
│   ├── cabin.mp3               # 舱内环境声
│   └── ratchet.mp3             # 机械棘轮音效
├── vendor/
│   ├── three.min.js            # Three.js 运行时
│   ├── RoundedBoxGeometry.js   # 改编的圆角盒几何体
│   └── three-LICENSE.txt       # Three.js MIT 许可文本
├── test/
│   ├── run.js                  # 15 项核心逻辑与离线包一致性测试
│   └── browser.js              # 可选断网端到端浏览器交互实测（Playwright）
└── README.md
```

## 测试与验证

需要 Node.js 18+：

```sh
# 项目目录内运行核心测试（15 项）
cd gamesWeb/starfallVault
node test/run.js

# 或在仓库根目录运行快捷命令
npm test -- starfallVault
```

- **核心测试（`test/run.js`）**：15 项自动检查，覆盖全部 512 种齿轮组合、错解校验、撤回、两条结局、存档校验及单文件离线包一致性。
- **可选浏览器实测（`test/browser.js`）**：需要本地可用的 `playwright-core` 与 Edge（可用 `BROWSER_CHANNEL` 指定已安装的 Chromium 通道）。在断网浏览器上下文中打开单文件 `index.html`，模拟拖动星环、转动齿轮、点星与长按晶石，验证结局触发与刷新续玩：

```sh
node test/browser.js
```

## 说明与许可

- **进度保存**：游戏进度、画质与静音设置自动保存于浏览器 `localStorage`；私密浏览、更改本地文件路径、清理站点数据或浏览器存储限制可能导致进度无法读取。
- **第三方资源与许可**：`vendor/` 中的 Three.js 与改编的 `RoundedBoxGeometry` 按 [MIT 许可](./vendor/three-LICENSE.txt) 使用；`audio/` 中的两段非音乐音效由 Sound 生成并已内嵌至单文件发行版中。
