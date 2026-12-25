# 午夜清台 · Midnight Break

<!-- archive-nav -->
[总目录](../../README.md)　[网页游戏](../README.md)　[体育竞技](https://langyousaikyo.top/?category=webgames&section=%E4%BD%93%E8%82%B2%E7%AB%9E%E6%8A%80#works)　[作品页](https://langyousaikyo.top/#work/midnightBreak)　[在线体验](https://play.langyousaikyo.top/midnightBreak/)

**本地入口**　`index.html`
<!-- /archive-nav -->

夜航球房明早就要交房了。你接过父亲留在收银台的钥匙，沿着十二局旧球谱，找回母亲退掉省队入选通知的原因。灯熄灭之前，由你决定这张球桌的去处。

![夜航球房](./preview.jpg)

## 快速开始

双击 [index.html](./index.html) 即可离线游玩（单文件发行版，无需联网或安装）。推荐使用支持 WebGL 并开启硬件加速的新版 Edge 或 Chrome；窄屏设备会自动旋转球桌布局。

## 操作说明

点击或拖动台面选定击球方向：白色虚线预览母球路径，空心圆标记预计接触点，金线指示目标球初始运动方向（瞄准线不保证当前力度足以抵达目标）。

| 操作 | 键鼠 / 界面操作 |
| --- | --- |
| 选定击球方向 | 点击或拖动球桌台面 |
| 微调角度 | `←` / `→`（按住 `Shift` 精细微调） |
| 调节击球力度 | `↑` / `↓` 或底部力度滑条 |
| 切换杆法（低杆 / 中杆 / 高杆） | 底部杆法开关（高杆跟进、低杆回拉） |
| 出杆击球 | `Space` 或点击「出杆」 |
| 自由摆球（母球落袋或犯规后） | 点击台面合法空位 |
| 切换视角（斜俯视 / 正俯视） | 点击顶部球桌视角按钮 |
| 撤回上一杆 / 教练试算（单人） | 点击底部「撤回」或「教练」按钮 |
| 离开本局确认 | `Esc` |

## 游戏模式与规则

- **故事模式（十二局）**：涵盖清台、顺序进袋、先碰库边、黑 8 收尾四类挑战，通关后触发双结局抉择。先碰库边要求母球触碰首颗目标球前先反弹；顺序进袋仅校验落袋次序；母球与最后一颗目标球同杆落袋判负。
- **双人对局**：本地同屏轮流击球。首次合法进袋决定全色或花色，打进己方球可连杆；未碰球、首碰不符或母球落袋时由对手自由摆球。先清完己方球后，另起一杆合法打进黑 8 获胜；提前进黑 8 或进黑 8 犯规判负。
- **自由练球与教练**：练球不限杆数。单人模式支持撤回与「教练」试算——教练按同一套物理规则给出一条可行进袋线与建议力度（不会自动出杆），密集球堆或全受阻局面可能无解。
- **本地存档**：已通关的故事局、最佳杆数、结局与静音设置保存在浏览器 `localStorage` 中；进行中的球局不跨刷新保留，更换文件路径或清理浏览器数据可能使原存档不可用。

![末局瞄准示例](./table.jpg)

## 项目结构

```text
midnightBreak/
├── index.html                # 单文件离线发行版（由 build.js 生成）
├── shell.html                # 开发壳页面
├── build.js                  # 单文件打包脚本
├── css/club.css              # 球房界面与 HUD 样式
├── preview.jpg / table.jpg   # 实机预览图
├── vendor/                   # Three.js、RoundedBoxGeometry 与 three-LICENSE.txt（MIT）
├── test/
│   ├── run.js                # 27 项物理、规则、存档与一致性测试
│   └── browser.js            # Edge + playwright-core 离线端到端测试
└── js/
    ├── table.js              # 240 Hz 固定步长球体碰撞、库边、袋口、摩擦与高低杆物理
    ├── club.js               # 十二局剧情、球房规则、结算与存档校验
    ├── coach.js              # 几何反射候选路线与同物理内核试算
    ├── materials.js          # 台呢、木纹与球体材质生成
    ├── room.js               # 夜航球房 3D 场景与环境反射
    ├── view.js               # 相机、景深与瞄准可视化
    └── game.js               # 输入、出杆动画、撤回栈、模态交互与 Web Audio 音效
```

说明：物理引擎未模拟跳球、弧线球与完整三维旋转摩擦。`vendor/` 内 Three.js 及改编的 `RoundedBoxGeometry` 依 [MIT 许可](./vendor/three-LICENSE.txt) 使用。

## 构建与测试

修改源码后，在本目录（需 Node.js 18+）重新打包并执行 27 项检查（覆盖十二局逐杆通关、六袋口、碰撞、杆法、犯规、双人结算、存档与离线包一致性）：

```bash
node build.js
node test/run.js
```

在仓库根目录运行：

```bash
npm test -- midnightBreak
```

可选的浏览器端到端测试（需本机 Edge 与可解析的 `playwright-core`），在断网环境下校验单文件首局、练球、双人局、竖屏触控、双结局与刷新恢复：

```bash
node test/browser.js
```
