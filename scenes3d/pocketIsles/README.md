# 掌心屿 · Pocket Isles

<!-- archive-nav -->
[总目录](../../README.md)　[三维世界](../README.md)　[体素沙盘](https://langyousaikyo.top/?category=three&section=%E4%BD%93%E7%B4%A0%E6%B2%99%E7%9B%98#works)　[作品页](https://langyousaikyo.top/#work/pocketIsles)　[在线体验](https://play.langyousaikyo.top/pocketIsles/)

**本地入口**　`index.html`
<!-- /archive-nav -->

一座能捧在手里拆开、拼回去的交互式 3D 体素小岛。内置三座风格迥异的岛屿、自由体素搭建与本地 AI 手势控制；渲染引擎、手部识别模型与 WebAssembly 运行时全部打包在本地，完全离线可用。

![灯塔湾的白昼](preview.jpg)

## 快速开始

### 方式一：离线直接打开（推荐）

完整解压后直接双击 [`index.html`](index.html) 即可在浏览器中打开。无需联网、无需安装依赖，也无需配置任何 API 密钥。

- 推荐使用支持 **WebGL2** 并开启硬件加速的新版 Edge 或 Chrome。
- AI 手势功能需要摄像头权限、**WebGL2** 与 **WebAssembly SIMD** 支持；无摄像头时可直接用鼠标、触屏和界面按钮完成全部操作。

### 方式二：本地静态服务（摄像头权限受限时）

若浏览器禁止 `file://` 页面调用摄像头，可在项目目录启动本地回环服务后访问 `http://127.0.0.1:8098/`：

```bash
cd scenes3d/pocketIsles
python -m http.server 8098 --bind 127.0.0.1
```

## 操作与交互

| 操作 / 按键 | 功能 |
| --- | --- |
| 鼠标拖动 / 单指拖动 | 旋转视角 |
| 滚轮 / 双指捏合 | 缩放镜头 |
| `1` / `2` / `3` | 在三座岛屿间切换 |
| `Space` | 画面聚焦时拆散或重组小岛 |
| `R` | 重置视角并重组小岛 |
| `B` / 点击「搭建」 | 进入或退出体素搭建模式（小屏为工具栏立方体按钮） |
| `Ctrl` / `Cmd` + `Z` | 撤销搭建（加按 `Shift` 重做） |
| `Esc` | 退出搭建模式或关闭手势识别 |
| 月亮按钮 / 相机按钮 | 切换昼夜模式 / 保存当前视角无 UI 的 PNG 照片 |

### 搭建与 AI 手势说明

- **自由搭建**：提供 10 种颜色，轻点方块表面即可吸附堆叠；橡皮擦与清空仅作用于用户新增方块。每座岛最多新增 1,200 块，支持 80 步撤销/重做，新增方块分别保存在浏览器本地存储中。
- **AI 手势**：退出搭建后打开「AI 手势」并开启摄像头，在光线充足处单手正对镜头——**张开手掌**拆散小岛，**握拳**重组，**拇指与食指捏合移动**旋转视角（其余三指尽量伸展以区分握拳）。模型仅在启用时于本地加载推理，不上传或保存视频；切后台或进入搭建时会自动停止摄像头。

![樱花岛的夜晚](night.jpg)

## 场景内容与实现亮点

### 三座体素岛屿

| 岛屿 | 特色景物 |
| --- | --- |
| 灯塔湾 | 红白航标、随风起伏的旗帜、海面帆船与木栈桥 |
| 风车谷 | 秋林、旋转风车与飘落的橙色落叶 |
| 樱花岛 | 樱树、飘落花瓣、朱红鸟居与石灯笼 |

### 实现要点

- **体素场景与拆散动画**：`js/view.js` 采用 Three.js 正交相机、实例化网格、软阴影、发光精灵与射线拾取；拆散时每个体素沿确定方向飞散，重组时平滑归位。
- **搭建与存档**：`js/blocks.js` 负责网格吸附、碰撞检测、本地存档校验与撤销/重做历史栈。
- **离线手势推理**：`js/hands.js` 管理摄像头生命周期与本地 MediaPipe Hand Landmarker 推理，连续三帧动作一致才触发状态切换，避免抖动误判。
- **天空与环境**：`js/sky.js` 绘制像素云、海鸟、星空与日月，配合昼夜切换。

## 目录结构

```text
pocketIsles/
├── index.html                      # 页面入口（可离线双击打开）
├── mark.svg                        # 页面标识图标
├── preview.jpg                     # 预览图：灯塔湾白昼
├── night.jpg                       # 预览图：樱花岛星夜
├── css/
│   └── style.css                   # 界面与响应式样式
├── js/
│   ├── world.js                    # 三座岛地形、建筑、动效及手部关键点映射
│   ├── view.js                     # 正交渲染、实例化体素网格、拆散动画与射线拾取
│   ├── blocks.js                   # 用户方块吸附、碰撞、存档与撤销历史
│   ├── sky.js                      # 像素云、海鸟、星空与日月
│   ├── hands.js                    # 摄像头管理与本地手势识别推理
│   └── main.js                     # 输入调度、界面状态与照片导出
├── vendor/
│   ├── three.min.js                # Three.js 0.160.0
│   ├── three-LICENSE.txt           # Three.js MIT 许可
│   ├── vision.js                   # MediaPipe Tasks Vision 0.10.21 浏览器适配层
│   ├── vision_wasm_internal.js     # WASM 加载器封装
│   ├── wasm.js                     # SIMD 版 WASM 二进制封装
│   ├── model.js                    # Hand Landmarker FP16 模型（Base64）
│   └── Apache-2.0.txt              # MediaPipe Apache 2.0 许可
└── test/
    ├── run.js                      # 零依赖 Node 单元测试
    └── browser.js                  # 可选 Playwright 浏览器与离线推理测试
```

## 测试与验证

本项目已登记在仓库统一测试清单中，零依赖单元测试需要 Node.js 18+：

```bash
# 仓库根目录
npm test -- pocketIsles

# 或在项目目录直接运行
cd scenes3d/pocketIsles
node test/run.js
```

可选浏览器测试需本机 Edge（可通过 `BROWSER_PATH` 指定其他 Chromium 浏览器）与 `playwright-core`，测试不会调用实体摄像头：

```bash
cd scenes3d/pocketIsles
npm install --no-save --no-package-lock playwright-core
node test/browser.js
```

若同时指定环境变量 `OPEN_HAND` 与 `FIST` 为两张本地 JPEG 手势照片路径（参考开发期使用的 MediaPipe 样图 [right_hands.jpg](https://storage.googleapis.com/mediapipe-assets/right_hands.jpg) 与 [fist.jpg](https://storage.googleapis.com/mediapipe-assets/fist.jpg)，未随包分发），会改用画布视频流验证张手与握拳识别。

## 说明与许可

- 设计参考：体素岛屿与实例化建模参考 [Voxel-Art](https://github.com/TranHuuDat2004/Voxel-Art) 与 [Voxel Hollow](https://github.com/meow2149/voxel-hollow)，手势拆散/聚合交互参考 [Lingxi Particle Art](https://github.com/seele0d00/saturn-gesture-particle-art)；三座岛几何、动画、搭建逻辑与界面均为独立实现。
- 本地组件许可：
  - [Three.js 0.160.0](https://www.npmjs.com/package/three/v/0.160.0)：[MIT 许可](vendor/three-LICENSE.txt)。
  - [MediaPipe Tasks Vision 0.10.21](https://www.npmjs.com/package/@mediapipe/tasks-vision/v/0.10.21) 与 [Hand Landmarker FP16 v1](https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task)（原始文件 SHA-256：`fbc2a30080c3c557093b5ddfc334698132eb341044ccee322ccf8bcf3607cde1`）：[Apache 2.0 许可](vendor/Apache-2.0.txt)。
