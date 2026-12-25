# 罪恶湾地平线 · VICE BAY HORIZON

<!-- archive-nav -->
[总目录](../../README.md)　[网页游戏](../README.md)　[驾驶飞行](https://langyousaikyo.top/?category=webgames&section=%E9%A9%BE%E9%A9%B6%E9%A3%9E%E8%A1%8C#works)　[作品页](https://langyousaikyo.top/#work/viceBayHorizon)　[在线体验](https://play.langyousaikyo.top/viceBayHorizon/)

**本地入口**　`npm ci → npm run dev -- --host 127.0.0.1`
<!-- /archive-nav -->

基于 TypeScript、Three.js 与 Vite 构建的热带海湾 3D 开放世界动作驾驶游戏。在罪恶湾的海岸街道与码头之间切换两位主角——**Mira Sol** 擅长精准射击，**Nico Reed** 擅长高速驾驶。进入城市后可前往霓虹光柱或打开 Pulse 手机接取合约，沿小地图寻找载具与目标。

## 快速开始

本项目源码入口依赖 Vite 转换，需在安装 Node.js 与 npm 的环境中启动。在本目录执行：

```bash
npm ci
npm run dev -- --host 127.0.0.1
```

使用支持 **WebGL 2** 并开启硬件加速的桌面浏览器访问终端打印的本地地址。标题页可切换初始主角与画质档位（`ultra` / `medium`）；帧率偏低时可调低画质，点击画面重新捕获鼠标控制。

## 操作说明

| 操作 | 按键 |
| --- | --- |
| 步行移动 / 驾驶载具 | `W A S D`（驾驶时亦支持方向键） |
| 转动视角 | 鼠标移动（点击画面锁定指针） |
| 攻击 / 射击 | 鼠标左键 |
| 越肩精确瞄准 | 鼠标右键 |
| 切换武器（步行） | `1–5` 或鼠标滚轮 |
| 换弹（步行）/ 切换车载电台（驾驶） | `R` |
| 冲刺（步行）/ 氮气加速（驾驶） | `Shift`（驾驶使用左 `Shift`） |
| 跳跃（步行）/ 手刹漂移（驾驶） | `Space` |
| 上下车 / 登船 | `F` |
| 开关车灯（警车同步开关警笛） | `H` |
| 切换主角（步行） | `Tab` |
| 打开 / 关闭 Pulse 手机 | `P` |
| 切换时间与光照预设 | `T` |

## 核心特性

- **双主角即时切换**：步行状态下按 `Tab` 在 **Mira Sol**（射击散布更小、枪械伤害提升）与 **Nico Reed**（载具操控与性能加成）之间切换。
- **陆海载具与冲刺挑战**：内置 6 类程序化建模载具（`supercar`、`muscle`、`sedan`、`suv`、`police`、`speedboat`），支持跟车尾流积蓄氮气、手刹漂移、海滩与码头登船及水面滑行操控；驾驶时自动触发 45 秒「海湾冲刺」里程计时并记录本地最佳成绩。
- **武器与通缉系统**：提供拳头、9mm 手枪、微型冲锋枪、泵动霰弹枪与 RPG-7 共 5 种武器，含越肩瞄准、弹道曳光、爆破范围伤害、街头拾取物以及 LCPD 通缉追捕机制。
- **合约任务与 Pulse 手机**：包含「海滩超跑劫案」「码头毒枭清剿」「大洋大道午夜狂飙」三项合约/赛事，可通过地图霓虹光柱或按 `P` 打开 Pulse 手机接取；手机同时支持付费呼叫超跑、补给弹药护甲与清除通缉。
- **视觉与音频**：支持 `ultra`（实时软阴影 + HDR `UnrealBloomPass` 后处理）与 `medium` 两档画质，可按 `T` 切换昼夜光照，搭配 Web Audio 合成引擎声、枪声、警笛与车载电台。

## 项目结构

```text
viceBayHorizon/
├── index.html                        # 页面外壳、标题页、HUD 与 Pulse 手机界面
├── package.json                      # Vite / TypeScript / Three.js 依赖与脚本
├── tsconfig.json                     # TypeScript 编译配置
├── vite.config.ts                    # Vite 构建配置
├── dist/                             # 生产构建输出目录
├── test/
│   └── vehicles.mjs                  # 无头载具物理、几何法线与碰撞校验脚本
└── src/
    ├── main.ts                       # 游戏主循环、渲染管线、镜头与交互调度
    ├── style.css                     # 标题页、HUD 与手机样式
    ├── types.ts                      # 公共类型定义
    ├── core/InputManager.ts          # 键鼠、滚轮与 Pointer Lock 管理
    ├── audio/SoundEngine.ts          # WebAudio 音效与车载电台
    ├── effects/VFXSystem.ts          # 曳光、火花、烟雾、胎痕与爆炸特效
    ├── world/
    │   ├── CityWorld.ts              # 热带海湾城市、道路、建筑碰撞与拾取物
    │   └── ProceduralTextures.ts     # 程序化贴图生成
    ├── entities/
    │   ├── Coachwork.ts              # 车身放样、轮毂与镀铬件几何构建
    │   ├── Vehicle.ts                # 6 类载具物理、尾流氮气与快艇操控
    │   ├── HumanoidModel.ts          # 双主角与 NPC 人形模型动画
    │   ├── PlayerController.ts       # 步行移动、武器库、装弹与生命护甲
    │   └── NPC.ts                    # 平民、帮派与警员行为
    ├── systems/
    │   ├── MissionSystem.ts          # 3 项合约与赛事状态机
    │   └── TrafficAndWantedSystem.ts # 动态交通、警力生成与通缉系统
    └── ui/HUDAndMinimap.ts           # HUD、小地图、提示条与 Pulse 手机交互
```

## 构建与验证

在本目录执行生产构建与预览（校验 TypeScript 类型并生成 `dist/`）：

```bash
npm run build
npm run preview -- --host 127.0.0.1
```

可独立运行无头载具与碰撞校验脚本：

```bash
node test/vehicles.mjs
```

在仓库根目录运行统一检查（执行 `npm run build`）：

```bash
npm test -- viceBayHorizon
```
