# 环影低飞 · Ringfall Patrol

<!-- archive-nav -->
[总目录](../../README.md)　[网页游戏](../README.md)　[驾驶飞行](https://langyousaikyo.top/?category=webgames&section=%E9%A9%BE%E9%A9%B6%E9%A3%9E%E8%A1%8C#works)　[作品页](https://langyousaikyo.top/#work/ringfallPatrol)　[在线体验](https://play.langyousaikyo.top/ringfallPatrol/)

**本地入口**　`index.html`
<!-- /archive-nav -->

测绘队的运输机在行星环的阴影里失联。你驾驶一架 R-07 侦察机，在峡谷间逐段找回机长留下的记录。六次出动之后，最后一次转向由你决定。

![赤砂晨航](./preview.jpg)

## 快速开始

双击 [index.html](./index.html) 即可离线游玩（单文件发行版）。需要 WebGL，建议使用开启硬件加速的新版 Edge 或 Chrome；问号菜单支持切换「精细」与「流畅」画质。

## 操作说明

侦察机自动前进。跟随目标环上方的箭头指引，尽量让白色准星落在环心；第一航段穿过 11 道环中的 6 道即可过关，后续航段还需扫描下载蓝色航标记录。

| 操作 | 键盘 | 触屏 |
| --- | --- | --- |
| 左右横移、爬升与下降 | `A D W S` 或方向键 | 左下摇杆 |
| 消耗储能加力 | `Shift` | 按住加力 |
| 减速 | `Space` | 按住减速 |
| 扫描下载记录 | `E` | 按住扫描 |
| 辅助领航 | `G` | 右上箭头 |
| 暂停 / 继续 | `Esc` | 右上暂停键及菜单按钮 |

## 飞行规则与特性

- **蓝环扫描**：进入蓝色航标前方 108 米、偏差小于 38 米的范围内，按住扫描键至少 0.72 秒并穿过环；每次下载成功后需松开按键再扫描下一目标。辅助领航仅修正飞行方向，扫描仍需手动操作。
- **机身与储能**：擦撞岩壁、地面或红色电场会扣除机身耐久；穿过航标环可修复 4 点机身并补充 13 点储能。机身归零或未达航段目标时可直接重飞。
- **星级评定**：顺利过关得一星；全部穿环且剩余机身不低于 75% 得两星；全程不使用辅助领航并精准穿越至少六成航标（偏差在环半径 45% 以内）得三星。连续穿越与提前抵达可获额外加分。
- **机身检视与回看**：主菜单点击相机按钮后左右拖动可环视 R-07 机身；点击已通关航段可回看机长记录，第六航段支持重选双结局。
- **本地存档**：航段星级、最佳得分、最终决定、画质与声音设置自动保存在浏览器本地存储中（飞行中途不设存档点）。更换文件路径、清除浏览器数据或使用隐私窗口可能影响存档读取。

![背阳冰脊实机画面](./flight.jpg)

## 项目结构

采用原生 HTML / CSS / JavaScript 与本地 Three.js 构建，街机式飞行物理与简化碰撞在桌面端与移动端保持一致；引擎气流与航标反馈由 Web Audio 实时合成，机长录音以文字呈现。

```text
ringfallPatrol/
├── index.html                  # 单文件离线发行版（由 build.js 生成）
├── shell.html                  # 开发入口模板
├── build.js                    # 单文件打包脚本
├── css/main.css                # 界面与 HUD 样式
├── preview.jpg / flight.jpg    # 实机画面预览
├── vendor/                     # Three.js、RoundedBoxGeometry 与 three-LICENSE.txt（MIT）
├── test/
│   ├── run.js                  # 26 项地形、飞行物理、评分、存档与打包一致性检查
│   └── browser.js              # Edge + playwright-core 离线端到端测试
└── js/
    ├── flight.js               # 确定性地形、六段航线、飞行积分、扫描、评分与存档校验
    ├── sky.js                  # 着色器驱动的行星环与云层天空
    ├── desert.js               # 分块网格地层与实例化峡谷岩石
    ├── airframe.js             # 截面放样、翼面挤压、分层叶片与动态喷口机身建模
    ├── view.js                 # 追踪镜头与航标导航标记
    └── game.js                 # 键鼠/触屏输入、剧情、界面与 Web Audio 音效
```

`vendor/` 内的 Three.js 与改编的 `RoundedBoxGeometry` 遵循 [MIT 许可](./vendor/three-LICENSE.txt)。

## 构建与测试

修改源码后，在本目录（需 Node.js 18+）重新生成单文件发行版并运行 26 项检查：

```bash
node build.js
node test/run.js
```

在仓库根目录运行：

```bash
npm test -- ringfallPatrol
```

可选的浏览器端到端测试（需本机 Edge 与可解析的 `playwright-core`），在离线上下文中验证结算、双结局、刷新恢复与触屏交互：

```bash
node test/browser.js
```
